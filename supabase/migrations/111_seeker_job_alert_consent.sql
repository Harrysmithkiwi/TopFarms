-- 111: L-13 · seeker job-alert consent (rulings Q29, Q47; A3).
--
-- One boolean the seeker owns: "Email me when a new job matches me". NOT NULL DEFAULT false,
-- so every existing seeker reads false and stays off until they tick it (Q47). The L-24 alert
-- sender and its `_shared` consent/unsubscribe module (A3) read this column and nothing else.
--
-- Grants and RLS: verified on prod 2026-12-13 (pg_catalog, read-only). seeker_profiles has
-- TABLE-level SELECT/INSERT/UPDATE for authenticated (no per-column list, unlike
-- employer_profiles after 059), so a new column is covered without a GRANT. The policy
-- "seeker_profiles: seekers manage own" (ALL, user_id = auth.uid() AND role seeker) lets the
-- seeker write their own row and nobody else's.
--
-- job_alert_consent_updated_at is stamped by a trigger, never trusted from the client: on
-- insert it is now() only if consent starts true; on update it moves only when the value
-- changes, and any client-sent value is overwritten. NULL means "never changed from the
-- default". The unsubscribe function (L-24) sets consent false through the same trigger.
BEGIN;

ALTER TABLE public.seeker_profiles
  ADD COLUMN IF NOT EXISTS job_alert_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS job_alert_consent_updated_at timestamptz;

COMMENT ON COLUMN public.seeker_profiles.job_alert_consent IS
  'L-13: seeker opted in to job-alert emails (unticked by default, Q29/Q47). Sole consent source for L-24 alerts.';
COMMENT ON COLUMN public.seeker_profiles.job_alert_consent_updated_at IS
  'L-13: when job_alert_consent last changed. Set by trigger stamp_job_alert_consent; client values are ignored. NULL = never changed.';

CREATE OR REPLACE FUNCTION public.stamp_job_alert_consent()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.job_alert_consent_updated_at := CASE WHEN NEW.job_alert_consent THEN now() END;
  ELSIF NEW.job_alert_consent IS DISTINCT FROM OLD.job_alert_consent THEN
    NEW.job_alert_consent_updated_at := now();
  ELSE
    NEW.job_alert_consent_updated_at := OLD.job_alert_consent_updated_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS seeker_profiles_stamp_job_alert_consent ON public.seeker_profiles;
CREATE TRIGGER seeker_profiles_stamp_job_alert_consent
  BEFORE INSERT OR UPDATE ON public.seeker_profiles
  FOR EACH ROW EXECUTE FUNCTION public.stamp_job_alert_consent();

COMMIT;
