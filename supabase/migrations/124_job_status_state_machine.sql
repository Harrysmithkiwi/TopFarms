-- 124 — Job listings get the state machine applications got in 097
--
-- Proven on prod 2026-12-14 in one rolled-back transaction, 19/19: client insert-as-active,
-- draft -> active, and reopening filled / expired / archived are refused; publish (service),
-- expiry cron, pause, resume, archive, duplicate-as-draft and mark_job_filled still pass.
--
-- Live on prod 2026-12-14 (pg_catalog, not the files):
--   has_column_privilege('authenticated','public.jobs','status','INSERT')  = true
--   has_column_privilege('authenticated','public.jobs','status','UPDATE')  = true
--   policy "jobs: employers manage own jobs" checks ownership only; no BEFORE trigger reads
--   status except jobs_stamp_filled_at.
-- So an employer, calling the REST API directly, can:
--   * insert a job already 'active', or move draft -> active, skipping create-payment-intent:
--     no listing_fees row (the Job Check advertising record) and expires_at stays NULL, so the
--     expire-job-listings cron (WHERE expires_at IS NOT NULL) never expires it;
--   * reopen filled / expired / archived listings, re-firing handle_job_activated.
-- Listings are free, so no fee is lost; the harm is listings that never expire and a record
-- that no longer matches what happened.
--
-- ── WHAT IS ALLOWED, AND WHERE EACH EDGE COMES FROM ──────────────────────────────────────
-- Read from the shipped writers, not from intent:
--   insert draft            PostJob.tsx:368, duplicate EmployerDashboard.tsx:336
--   active <-> paused       EmployerDashboard.tsx:262 (buttons: JobCard.tsx:60-61)
--   * -> archived           EmployerDashboard.tsx:280 (JobCard.tsx:63: any but archived)
--   active|paused|expired -> filled
--                           mark_job_filled (definer, but auth.uid() is the EMPLOYER inside it,
--                           so these must be employer edges; JobCard.tsx:64-65)
--   draft -> active         create-payment-intent:108, stripe-webhook:124 (service key)
--   active -> expired       cron expire-job-listings (no JWT)
-- Service context (auth.uid() IS NULL) passes, as in 097. Both functions build a plain
-- service-role client (no forwarded Authorization), so auth.uid() is NULL there. But
-- create-payment-intent had NO status gate (draft -> archived, then publish, re-activated it).
-- It ships with this migration: activate only from draft, success if already active, 409 else.
-- Direct -> filled stays possible; it equals mark_job_filled(job, NULL), which the RPC
-- accepts ("hired elsewhere"), so the trigger cannot and need not tell them apart.
-- Deliberately NOT allowed for clients: draft -> active, any -> expired, and leaving
-- filled / expired / archived for a live state. No UI offers a reopen today; if one ships,
-- it adds a row here in the same PR.
--
-- Known breakage: scripts/placement-path-probe.mjs inserts status 'active' with an employer
-- JWT. It must insert 'draft' and publish through create-payment-intent. Not CI.

BEGIN;

CREATE TABLE IF NOT EXISTS public.job_status_transitions (
  from_status text NOT NULL,
  to_status   text NOT NULL,
  actor       text NOT NULL CHECK (actor IN ('employer', 'admin')),
  PRIMARY KEY (from_status, to_status, actor)
);

COMMENT ON TABLE public.job_status_transitions IS
  '124: the job listing state machine, as data (same shape as application_status_transitions, 097). Client inserts must be draft; publish (draft -> active) and expiry are service-only. Changes with a migration.';

REVOKE ALL ON public.job_status_transitions FROM anon, authenticated;
ALTER TABLE public.job_status_transitions ENABLE ROW LEVEL SECURITY;

INSERT INTO public.job_status_transitions (from_status, to_status, actor) VALUES
  ('draft',   'archived', 'employer'),
  ('active',  'paused',   'employer'),
  ('active',  'filled',   'employer'),
  ('active',  'archived', 'employer'),
  ('paused',  'active',   'employer'),
  ('paused',  'filled',   'employer'),
  ('paused',  'archived', 'employer'),
  ('expired', 'filled',   'employer'),
  ('expired', 'archived', 'employer'),
  ('filled',  'archived', 'employer')
ON CONFLICT DO NOTHING;

INSERT INTO public.job_status_transitions (from_status, to_status, actor)
SELECT from_status, to_status, 'admin' FROM public.job_status_transitions
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public._enforce_job_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_actor text;
BEGIN
  -- Service context: create-payment-intent, stripe-webhook, the expiry cron.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'draft' THEN
      RAISE EXCEPTION 'A new listing starts as a draft; publish it to make it live'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  v_actor := public.get_user_role(auth.uid());

  IF NOT EXISTS (
    SELECT 1 FROM public.job_status_transitions t
    WHERE t.from_status = OLD.status AND t.to_status = NEW.status AND t.actor = v_actor
  ) THEN
    RAISE EXCEPTION 'Listing status change % -> % is not permitted for %',
      OLD.status, NEW.status, coalesce(v_actor, 'an unknown role')
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS jobs_enforce_transition ON public.jobs;
CREATE TRIGGER jobs_enforce_transition
  BEFORE INSERT OR UPDATE OF status ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public._enforce_job_transition();

COMMIT;
