-- 121 · Email budget retry sweep + seeker "new matches" marker.
--
-- NOT APPLIED. Additive: apply before the feat/email-budget PR merges, on Harry's go.
-- Schema read from prod (pg_catalog, read-only) 2026-12-14.

-- 1. When the seeker last looked at their matches. The dashboard reads it, shows matches on jobs
--    posted since, then stamps it. NULL = never looked: every current match counts as new.
--    Not a scoring input: the live trigger_recompute_seeker_scores body (pg_proc, read 2026-12-14)
--    returns early unless one of the fifteen columns compute_match_score reads changed, so
--    stamping this does not rescore.
ALTER TABLE public.seeker_profiles
  ADD COLUMN IF NOT EXISTS matches_seen_at timestamptz;

COMMENT ON COLUMN public.seeker_profiles.matches_seen_at IS
  'When the seeker last viewed their matches on the dashboard. Client-written (own row, RLS "seekers manage own").';

-- authenticated holds table-wide UPDATE on seeker_profiles today (relacl read 2026-12-14), so
-- this is redundant now; it is here so the column stays writable when the table's writes are
-- column-scoped the way 117 (PR #109) scopes applications, jobs and employer_profiles.
GRANT UPDATE (matches_seen_at) ON public.seeker_profiles TO authenticated;

-- 2. Daily sweep for seeker alerts the email budget deferred (_shared/notify.ts EMAIL_BUDGET).
--    Seeker alerts only fire on a job's first activation, so without this a deferred alert would
--    never send. 18:00 UTC = 07:00 NZDT / 06:00 NZST, just after the NZ day's budget resets.
--    Same shape as job 9 (placement-followup-send): secret from the vault, never inline.
SELECT cron.schedule(
  'seeker-alerts-retry-deferred',
  '0 18 * * *',
  $cron$
  SELECT net.http_post(
    url     := 'https://inlagtgpynemhipnqvty.functions.supabase.co/notify-job-matches',
    headers := jsonb_build_object(
      'Content-Type',     'application/json',
      'X-Webhook-Secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'WEBHOOK_SECRET')
    ),
    body    := '{"retry":"deferred_alerts"}'::jsonb
  );
  $cron$
);
