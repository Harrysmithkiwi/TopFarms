-- 116 · L-24 · seeker job-alert email (rulings Q48, Q55; A3, A4).
--
-- Needs 109 (public.match_band) and 111 (seeker_profiles.job_alert_consent) applied first.
--
-- public.job_alert_candidates(uuid) hands the alert sender (notify-job-matches, service role) the
-- seekers matched to one job as WORDS: seeker id, email, first name, band and consent. The number
-- never leaves the database, so it cannot reach a seeker's inbox by accident, and the 80/60
-- cut-offs stay in match_band (A4) rather than being copied into TypeScript.
--
-- Deliberately NOT filtered here: consent and band. The sender's `_shared/seekerAlerts.ts`
-- decides who is emailed (consent true AND band strong/good), in one place that vitest watches.
-- Filtered here: gate-blocked pairs (breakdown.gates, scoring v3 / 093), the same exclusion the
-- operator digest and get_my_match_bands (109) apply. A seeker who cannot take the job is not a
-- match, whatever the band says. Pre-v3 rows carry no `gates` key and pass.
--
-- No limit: every matched seeker is considered. The operator digest's limit(100) is a display cap
-- for one inbox, not a recipient cap.
--
-- EXECUTE to service_role only. It returns contact details across seekers.
BEGIN;

CREATE OR REPLACE FUNCTION public.job_alert_candidates(p_job_id uuid)
RETURNS TABLE (
  seeker_id uuid,
  email text,
  first_name text,
  band text,
  job_alert_consent boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    ms.seeker_id,
    sc.email,
    sc.first_name,
    public.match_band(ms.total_score),
    sp.job_alert_consent
  FROM public.match_scores ms
  JOIN public.seeker_profiles sp ON sp.id = ms.seeker_id
  JOIN public.seeker_contacts sc ON sc.user_id = sp.user_id
  WHERE ms.job_id = p_job_id
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_each(coalesce(ms.breakdown -> 'gates', '{}'::jsonb)) AS g
      WHERE g.value = 'true'::jsonb
    )
$$;

COMMENT ON FUNCTION public.job_alert_candidates(uuid) IS
  'L-24: seekers matched to a job, as band words with consent, for the alert sender. No numeric '
  'score. Gate-blocked pairs excluded. service_role only.';

REVOKE ALL ON FUNCTION public.job_alert_candidates(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.job_alert_candidates(uuid) TO service_role;

COMMIT;
