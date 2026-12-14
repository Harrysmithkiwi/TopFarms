-- 122 — billing gaps (launch-pilot review 2026-12-14: Q1, Q2, M3, M4, O2, O3).
--
-- No BEGIN/COMMIT in this file on purpose: the rolled-back proof pastes it between its own
-- BEGIN and ROLLBACK, and a COMMIT in here would write to prod. The connector wraps it.
--
-- 1. Q1   jobs_salary_min_unless_casual: a published permanent or fixed-term job states at least
--         salary_min. Drafts are exempt (the wizard inserts the draft at step 1, before pay).
-- 2. Q2   jobs.filled_at, stamped by trigger; admin_billing_flags() lists jobs filled with no
--         TopFarms hire after contacts were opened.
-- 3. M3   'void' joins placement_fees.stripe_invoice_status; admin_revenue_reconciliation stops
--         counting a voided invoice as outstanding.
-- 4. M4   stripe_unmatched_invoices: a paid invoice the webhook cannot match to a placement fee.
-- 5. O2   lead_harvest_notify_check logs its send in notification_sends and respects the budget.
-- 6. O3   admin_leads_staging_list loses anon EXECUTE (082 recreated it without 065's revoke).

-- ── 1. Q1 salary rule ──────────────────────────────────────────────────────────────────────
-- Prod held 0 jobs on 2026-12-14, so no NOT VALID. Casual may leave pay blank and bills at the
-- $200 band (Q44). The form enforces the same rule (JobStep4Compensation.tsx).
ALTER TABLE public.jobs
  ADD CONSTRAINT jobs_salary_min_unless_casual
  CHECK (status = 'draft' OR contract_type = 'casual' OR salary_min IS NOT NULL);

-- ── 2. Q2 filled date + outside-hire flag ──────────────────────────────────────────────────
ALTER TABLE public.jobs ADD COLUMN filled_at timestamptz;
-- No client grant: 117 column-scoped jobs writes, and this column is not in that list.

CREATE OR REPLACE FUNCTION public.jobs_stamp_filled_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'filled' AND OLD.status IS DISTINCT FROM 'filled' THEN
    NEW.filled_at := now();
  ELSIF NEW.status IS DISTINCT FROM 'filled' THEN
    NEW.filled_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER jobs_stamp_filled_at
  BEFORE UPDATE OF status ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.jobs_stamp_filled_at();

-- ── 4. M4 unmatched paid invoices (before the RPC that reads it) ───────────────────────────
-- Written by stripe-webhook (service role) when a paid invoice has no placement_fees row with
-- its stripe_invoice_id: create-placement-invoice's reconciliation_required case. A row drops
-- out of the admin list by itself once a placement fee carries that invoice id.
CREATE TABLE public.stripe_unmatched_invoices (
  stripe_invoice_id text PRIMARY KEY,
  application_id uuid,            -- from invoice metadata; no FK, the row may not exist
  event_type text NOT NULL,
  amount_paid integer,            -- cents, as Stripe reports it (GST included)
  received_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.stripe_unmatched_invoices ENABLE ROW LEVEL SECURITY;
-- Default privileges hand new public tables to anon and authenticated; take that back.
REVOKE ALL ON public.stripe_unmatched_invoices FROM PUBLIC, anon, authenticated;

-- ── 2b. admin_billing_flags: outside hires + unmatched invoices, one admin read ────────────
CREATE OR REPLACE FUNCTION public.admin_billing_flags()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public._admin_gate();

  RETURN jsonb_build_object(
    -- Filled with nobody hired through TopFarms ("Hired outside TopFarms", fillJob(jobId, null))
    -- after at least one placement fee was acknowledged, i.e. contacts were opened.
    'outside_hires', COALESCE((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.filled_at DESC NULLS LAST)
      FROM (
        SELECT j.id AS job_id,
               j.title AS job_title,
               ep.farm_name,
               j.filled_at,
               count(*)::int AS contacts_opened
          FROM public.jobs j
          JOIN public.employer_profiles ep ON ep.id = j.employer_id
          JOIN public.placement_fees pf ON pf.job_id = j.id AND pf.acknowledged_at IS NOT NULL
         WHERE j.status = 'filled'
           AND NOT EXISTS (
                 SELECT 1 FROM public.applications a
                  WHERE a.job_id = j.id AND a.status = 'hired')
         GROUP BY j.id, j.title, ep.farm_name, j.filled_at
      ) t
    ), '[]'::jsonb),
    'unmatched_invoices', COALESCE((
      SELECT jsonb_agg(to_jsonb(u) ORDER BY u.received_at DESC)
      FROM (
        SELECT s.stripe_invoice_id,
               s.application_id,
               s.event_type,
               s.amount_paid,
               s.received_at,
               ep.farm_name,
               j.title AS job_title
          FROM public.stripe_unmatched_invoices s
          LEFT JOIN public.applications a ON a.id = s.application_id
          LEFT JOIN public.jobs j ON j.id = a.job_id
          LEFT JOIN public.employer_profiles ep ON ep.id = j.employer_id
         WHERE NOT EXISTS (
                 SELECT 1 FROM public.placement_fees pf
                  WHERE pf.stripe_invoice_id = s.stripe_invoice_id)
      ) u
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_billing_flags() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_billing_flags() TO authenticated;

-- ── 3. M3 voided invoices ──────────────────────────────────────────────────────────────────
ALTER TABLE public.placement_fees DROP CONSTRAINT placement_fees_stripe_invoice_status_check;
ALTER TABLE public.placement_fees ADD CONSTRAINT placement_fees_stripe_invoice_status_check
  CHECK (stripe_invoice_status = ANY (ARRAY['open', 'paid', 'payment_failed', 'uncollectible', 'void']));

-- Live pg_get_functiondef of 2026-12-14; the one change is NOT IN ('uncollectible', 'void')
-- (was <> 'uncollectible') in outstanding_cents and overdue_cents. ACL is unchanged by REPLACE.
CREATE OR REPLACE FUNCTION public.admin_revenue_reconciliation()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_summary jsonb;
  v_rows jsonb;
BEGIN
  PERFORM public._admin_gate();

  SELECT jsonb_build_object(
    'placements_total',      (SELECT count(*) FROM public.placements),
    'invoiced_cents',        COALESCE(sum(amount_nzd) FILTER (WHERE confirmed_at IS NOT NULL), 0),
    'paid_cents',            COALESCE(sum(amount_nzd) FILTER (WHERE paid_at IS NOT NULL), 0),
    'outstanding_cents',     COALESCE(sum(amount_nzd) FILTER (WHERE confirmed_at IS NOT NULL AND paid_at IS NULL AND COALESCE(stripe_invoice_status, 'open') NOT IN ('uncollectible', 'void') AND amount_nzd > 0), 0),
    'overdue_cents',         COALESCE(sum(amount_nzd) FILTER (WHERE confirmed_at IS NOT NULL AND paid_at IS NULL AND COALESCE(stripe_invoice_status, 'open') NOT IN ('uncollectible', 'void') AND amount_nzd > 0 AND confirmed_at < now() - interval '14 days'), 0),
    'uncollectible_cents',   COALESCE(sum(amount_nzd) FILTER (WHERE stripe_invoice_status = 'uncollectible'), 0),
    'waived_count',          count(*) FILTER (WHERE waived_reason IS NOT NULL OR (confirmed_at IS NOT NULL AND amount_nzd = 0)),
    'acknowledged_uninvoiced_cents', COALESCE(sum(amount_nzd) FILTER (WHERE acknowledged_at IS NOT NULL AND confirmed_at IS NULL), 0),
    'listing_revenue_cents', (SELECT COALESCE(sum(amount_nzd), 0) FROM public.listing_fees)
  )
  INTO v_summary
  FROM public.placement_fees;

  SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.days_outstanding DESC NULLS LAST), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      pf.id,
      ep.farm_name,
      j.title AS job_title,
      pf.fee_tier,
      pf.amount_nzd,
      pf.discount_pct,
      pf.waived_reason,
      pf.acknowledged_at,
      pf.confirmed_at,
      pf.paid_at,
      COALESCE(pf.stripe_invoice_status, CASE WHEN pf.confirmed_at IS NOT NULL THEN 'open' END) AS stripe_invoice_status,
      pf.stripe_invoice_id,
      CASE
        WHEN pf.confirmed_at IS NOT NULL AND pf.paid_at IS NULL
        THEN EXTRACT(day FROM now() - pf.confirmed_at)::int
      END AS days_outstanding
    FROM public.placement_fees pf
    JOIN public.employer_profiles ep ON ep.id = pf.employer_id
    LEFT JOIN public.jobs j ON j.id = pf.job_id
    WHERE pf.acknowledged_at IS NOT NULL OR pf.confirmed_at IS NOT NULL
  ) t;

  RETURN jsonb_build_object('summary', v_summary, 'rows', v_rows);
END;
$function$;

-- ── 5. O2 the SQL-sent harvest digest counts against the daily email budget ────────────────
-- Live pg_get_functiondef of 2026-12-14 plus the budget check and the notification_sends row
-- before and after the send. 56 = the tracked ceiling (96 - 30 auth reserve = 66) less the 10
-- an operator digest leaves for transactional mail: EMAIL_BUDGET in _shared/notify.ts, kept in
-- step by tests/email-budget.test.ts. A deferred digest is recorded, not retried.
CREATE OR REPLACE FUNCTION public.lead_harvest_notify_check(p_dry_run boolean DEFAULT false)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r           record;
  v_new       int;
  v_err       int;
  v_scraped   int;
  v_inserted  int;
  v_skipped   int;
  v_notify    boolean := false;
  v_reason    text;
  v_subject   text;
  v_body      text;
  v_to        text := 'harry.symmans.smith@gmail.com';
  v_send_id   uuid;
BEGIN
  SELECT * INTO r
  FROM public.lead_harvest_runs
  WHERE started_at > now() - interval '40 minutes'
  ORDER BY started_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    v_notify  := true;
    v_reason  := 'no harvest run in last 40m (cron miss / function 403 / pg_net failure)';
    v_subject := 'TopFarms harvest — NO RUN recorded';
    v_body    := v_reason;
    v_send_id := gen_random_uuid();
  ELSE
    v_send_id := r.id;
    SELECT COALESCE(SUM((b.value->>'new')::int), 0),
           COALESCE(SUM((b.value->>'error')::int), 0),
           COALESCE(SUM((b.value->>'scraped')::int), 0),
           COALESCE(SUM((b.value->>'inserted')::int), 0),
           COALESCE(SUM((b.value->>'skipped_over_budget')::int), 0)
      INTO v_new, v_err, v_scraped, v_inserted, v_skipped
    FROM jsonb_each(r.tally) AS b
    WHERE jsonb_typeof(b.value) = 'object';

    IF r.status = 'running' AND r.started_at < now() - interval '10 minutes' THEN
      v_notify := true;
      v_reason := 'stale running row — worker likely killed at wall-clock';
    ELSIF r.status IN ('error', 'partial') THEN
      v_notify := true;
      v_reason := 'run status=' || r.status
               || CASE WHEN v_skipped > 0 THEN ' (' || v_skipped || ' over-budget)' ELSE '' END;
    ELSIF v_new > 0 OR v_err > 0 OR v_skipped > 0 THEN
      v_notify := true;
      v_reason := v_new || ' new, ' || v_err || ' scrape error(s)'
               || CASE WHEN v_skipped > 0 THEN ', ' || v_skipped || ' skipped over budget' ELSE '' END;
    END IF;

    IF v_notify THEN
      v_subject := format('TopFarms harvest — %s new, %s error(s)%s%s',
                          v_new, v_err,
                          CASE WHEN v_skipped > 0 THEN ', ' || v_skipped || ' over-budget' ELSE '' END,
                          CASE WHEN r.status = 'complete' THEN '' ELSE ' [' || r.status || ']' END);
      v_body := format(E'Run %s\nstatus=%s  new=%s  scraped=%s  inserted=%s  error=%s  skipped_over_budget=%s\n\nReview: %s/admin/leads/staging',
                       r.id, r.status, v_new, v_scraped, v_inserted, v_err, v_skipped, 'https://topfarms.co.nz');
    END IF;
  END IF;

  IF NOT v_notify THEN
    RETURN 'quiet';
  END IF;

  IF p_dry_run THEN
    RETURN 'would send → ' || v_reason || ' | subject: ' || v_subject;
  END IF;

  IF (SELECT count(*) FROM public.notification_sends
       WHERE failed_at IS NULL
         AND claimed_at >= (date_trunc('day', now() AT TIME ZONE 'Pacific/Auckland') AT TIME ZONE 'Pacific/Auckland')
     ) >= 56 THEN
    INSERT INTO public.notification_sends (kind, subject_id, recipient, failed_at, error)
    VALUES ('lead_harvest_digest', v_send_id, v_to, now(), 'deferred: daily email budget');
    RETURN 'deferred (daily email budget) → ' || v_reason;
  END IF;

  PERFORM net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'resend_api_key'),
      'Content-Type',  'application/json'
    ),
    body := jsonb_build_object(
      'from',    'TopFarms <hello@topfarms.co.nz>',
      'to',      jsonb_build_array(v_to),
      'subject', v_subject,
      'text',    v_body
    )
  );
  -- pg_net is fire-and-forget, so this records the attempt; it is what the budget counts.
  INSERT INTO public.notification_sends (kind, subject_id, recipient, sent_at)
  VALUES ('lead_harvest_digest', v_send_id, v_to, now())
  ON CONFLICT DO NOTHING;
  RETURN 'sent → ' || v_reason;
END
$function$;

REVOKE ALL ON FUNCTION public.lead_harvest_notify_check(boolean) FROM PUBLIC, anon, authenticated;

-- ── 6. O3 anon EXECUTE on admin_* ──────────────────────────────────────────────────────────
-- Sweep of pg_proc on 2026-12-14: admin_leads_staging_list was the only public.admin_* function
-- anon could execute. _admin_gate still refused it; this closes the door as well.
REVOKE EXECUTE ON FUNCTION public.admin_leads_staging_list(text, integer, integer, text, text, text, boolean, text, text) FROM PUBLIC, anon;
