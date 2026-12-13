-- 119_new_application_counts.sql
--
-- Employers see new applications in their dashboard (Harry's ruling 2026-12-14: no email
-- for now). "New" = applications.viewed_at IS NULL on the caller's own jobs. Withdrawn
-- applications are left out: a seeker who withdrew is not someone waiting on the employer.
--
-- One read path for every badge: get_my_new_application_counts() returns one row per job
-- that has at least one new application, (job_id, new_count). The client sums it for the
-- nav badge and keys it by job for the jobs list (src/lib/newApplicants.ts). Counts load on
-- page load only; no realtime.
--
-- viewed_at is already written by the employer on first expand of an applicant
-- (ApplicantDashboard.tsx, the onToggle handler); 117 (PR #109) keeps that column
-- employer-writable. This migration writes nothing.
--
-- Security:
--   * SECURITY DEFINER with search_path = '': every name is schema-qualified.
--   * Scoped to auth.uid() through employer_profiles.user_id; the caller passes nothing.
--   * Definer bypasses RLS, so the role half of "applications: employers view for own
--     jobs" (get_user_role(auth.uid()) = 'employer') is re-checked here; anyone else gets
--     42501, the same error a missing grant gives.
--   * EXECUTE for authenticated only.
--
-- Additive: apply BEFORE the PR merges (Vercel deploys on merge and the client calls it).
-- Until it exists the badges stay hidden and the jobs list shows a retryable error.

BEGIN;

CREATE OR REPLACE FUNCTION public.get_my_new_application_counts()
RETURNS TABLE (job_id uuid, new_count integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR public.get_user_role(v_uid) IS DISTINCT FROM 'employer' THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT a.job_id, count(*)::integer
  FROM public.applications a
  JOIN public.jobs j ON j.id = a.job_id
  JOIN public.employer_profiles ep ON ep.id = j.employer_id
  WHERE ep.user_id = v_uid
    AND a.viewed_at IS NULL
    AND a.status <> 'withdrawn'
  GROUP BY a.job_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_new_application_counts() FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_new_application_counts() TO authenticated;

COMMIT;
