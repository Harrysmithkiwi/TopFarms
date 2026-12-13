-- 117 — column-scoped client writes on applications, employer_profiles, jobs, seeker_documents
--
-- Security review 2026-12-14, findings B1, B2, B3, P1, P2. `authenticated` (and `anon`) held
-- table-wide INSERT and UPDATE on these four tables. RLS decides WHICH ROWS a user may write,
-- never WHICH COLUMNS, so a signed-in user could forge any column on a row they own:
--   B1  an employer moved applications.seeker_id on an application to their own job onto any
--       seeker, then acknowledge-placement-fee released that seeker's contact details;
--   B2  an employer set their own inz_accredited_verified_at, rating, verification_tier,
--       subscription_tier and stripe_customer_id;
--   B3  an employer set jobs.created_at (the INZ Job Check advertising record reads it),
--       expires_at, listing_tier, views_count;
--   P1  a seeker set seeker_documents.status = 'approved';
--   P2  a seeker moved an application to another job and overwrote the employer's
--       application_notes. (READING application_notes and ai_summary is a separate finding,
--       not closed here.)
--
-- What this does:
--   1. REVOKE INSERT, UPDATE from anon and authenticated on all four tables, then GRANT INSERT
--      and UPDATE back to authenticated on only the columns the client sends. Each list below
--      is the union of every client write in src/ (file:line beside it); every server write
--      (service role, SECURITY DEFINER RPCs owned by postgres) is unaffected.
--      INSERT is scoped as well as UPDATE because an open INSERT re-opens every finding: a
--      fresh job with a backdated created_at, a deleted-and-reinserted document with
--      status = 'approved', a profile inserted with rating already set.
--   2. A guard trigger on applications for what one `authenticated` role cannot express in
--      grants: PostgREST's upsert writes `ON CONFLICT DO UPDATE SET <every payload column>`, so
--      the seeker's apply upsert needs UPDATE on job_id and seeker_id; and seekers and
--      employers share the role but own different columns. The trigger makes job_id and
--      seeker_id immutable, keeps application_notes and viewed_at employer-only and
--      cover_note seeker-only, and lets a client INSERT only status 'applied' (an insert as
--      'hired' would fire _placement_follows_the_hire). It raises insufficient_privilege, the
--      same error a missing grant gives.
--   3. WITH CHECK on the employer UPDATE policy so the row must stay on the employer's own job.
--      (A policy without WITH CHECK already reuses USING, so this states intent; the seeker_id
--      swap in B1 is closed by the trigger, not by this.)
--
-- A NEW COLUMN THE CLIENT WRITES MUST BE ADDED TO THESE GRANTS, or the write fails with 42501.
-- tests/column-scoped-writes.test.ts fails if a table-wide grant comes back.
--
-- Kept writable on purpose: employer_profiles.inz_accredited / inz_accreditation_expires are
-- the employer's own self-declared claim (091); onboarding resends them on every step
-- (EmployerOnboarding.tsx:168-169, 215-224). The admin stamp inz_accredited_verified_at is not.
-- employer_profiles.user_id is in the upsert's SET list (onConflict user_id) and pinned to
-- auth.uid() by the policy's WITH CHECK.
--
-- file:line references are to the client with the pending pilot PRs merged (topfarms-integ
-- a255349); main differs by a few lines, and its writes are a subset (no pay_unit).

BEGIN;

-- ── 1. applications ────────────────────────────────────────────────────────────
REVOKE INSERT, UPDATE ON public.applications FROM anon, authenticated;
-- INSERT: the apply upsert, JobDetail.tsx:494, JobSearch.tsx:547
GRANT INSERT (job_id, seeker_id, cover_note, status) ON public.applications TO authenticated;
-- UPDATE: upsert SET list (job_id, seeker_id, cover_note, status; guarded below);
--   status: ApplicantDashboard.tsx:441/477/579, MyApplications.tsx:199/262
--   viewed_at: ApplicantDashboard.tsx:891 · application_notes: ApplicantPanel.tsx:212
GRANT UPDATE (job_id, seeker_id, cover_note, status, viewed_at, application_notes)
  ON public.applications TO authenticated;

CREATE OR REPLACE FUNCTION public._applications_client_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Only client writes. Service role and SECURITY DEFINER RPCs (mark_job_filled,
  -- accept_interview, owned by postgres) run as another role and pass through.
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'applied' THEN
      RAISE EXCEPTION 'An application starts as applied'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.job_id IS DISTINCT FROM OLD.job_id OR NEW.seeker_id IS DISTINCT FROM OLD.seeker_id THEN
    RAISE EXCEPTION 'An application cannot move to another job or seeker'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF EXISTS (SELECT 1 FROM public.seeker_profiles sp
             WHERE sp.id = OLD.seeker_id AND sp.user_id = auth.uid()) THEN
    IF NEW.application_notes IS DISTINCT FROM OLD.application_notes
       OR NEW.viewed_at IS DISTINCT FROM OLD.viewed_at THEN
      RAISE EXCEPTION 'Employer notes and viewed time belong to the employer'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  ELSIF NEW.cover_note IS DISTINCT FROM OLD.cover_note THEN
    RAISE EXCEPTION 'The cover note belongs to the seeker'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._applications_client_guard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS applications_client_guard ON public.applications;
CREATE TRIGGER applications_client_guard
  BEFORE INSERT OR UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public._applications_client_guard();

ALTER POLICY "applications: employers update status for own jobs" ON public.applications
  WITH CHECK (job_id IN (
    SELECT j.id FROM public.jobs j
    JOIN public.employer_profiles ep ON ep.id = j.employer_id
    WHERE ep.user_id = (SELECT auth.uid())
  ));

-- ── 2. employer_profiles ───────────────────────────────────────────────────────
-- The onboarding upsert, EmployerOnboarding.tsx:215-224: user_id, onboarding_step,
-- onboarding_complete, plus EmployerProfileData (EmployerOnboarding.tsx:39-74) as sent by
-- steps 1-4 (Step1FarmType.tsx:26, Step2FarmDetails.tsx:36-64, 170, Step3Culture.tsx:73,
-- Step4Accommodation.tsx:30-47, 117).
-- Not granted: id, created_at, verification_tier, subscription_tier, stripe_customer_id,
-- rating, billing_period, distance_from_town, inz_accredited_verified_at.
REVOKE INSERT, UPDATE ON public.employer_profiles FROM anon, authenticated;
GRANT INSERT (
  user_id, onboarding_step, onboarding_complete,
  farm_type, farm_name, region, farm_types, ownership_type, shed_type, herd_size,
  milking_frequency, breed, property_size_ha, inz_accredited, inz_accreditation_expires,
  culture_description, team_size, about_farm, calving_system, nearest_town, distance_from_town_km,
  career_development, hiring_frequency, couples_welcome, partner_role,
  accommodation_available, accommodation_type, accommodation_extras,
  vehicle_provided, vehicle_types, broadband_available, salary_min, salary_max
), UPDATE (
  user_id, onboarding_step, onboarding_complete,
  farm_type, farm_name, region, farm_types, ownership_type, shed_type, herd_size,
  milking_frequency, breed, property_size_ha, inz_accredited, inz_accreditation_expires,
  culture_description, team_size, about_farm, calving_system, nearest_town, distance_from_town_km,
  career_development, hiring_frequency, couples_welcome, partner_role,
  accommodation_available, accommodation_type, accommodation_extras,
  vehicle_provided, vehicle_types, broadband_available, salary_min, salary_max
) ON public.employer_profiles TO authenticated;

-- ── 3. jobs ────────────────────────────────────────────────────────────────────
-- UPDATE: status (EmployerDashboard.tsx:260 pause/resume, :276 archive), step 1
-- (PostJob.tsx:392-403) and steps 2-5 (PostJob.tsx:421-459). Publish and fill go through
-- create-payment-intent (service role) and mark_job_filled (definer).
-- INSERT adds employer_id and source: PostJob.tsx:358-370 and the duplicate at
-- EmployerDashboard.tsx:327, which strips id, created_at, views_count, expires_at,
-- listing_tier and confidence_score from select('*') and inserts every other column.
-- Not granted: id, created_at, expires_at, listing_tier, confidence_score, views_count;
-- employer_id and source are INSERT-only.
REVOKE INSERT, UPDATE ON public.jobs FROM anon, authenticated;
GRANT INSERT (
  employer_id, source,
  status, title, sector, role_type, contract_type, start_date, region,
  shed_type, herd_size_min, herd_size_max, visa_sponsorship, couples_welcome, accommodation,
  salary_min, salary_max, pay_unit, benefits,
  description_overview, description_daytoday, description_offer, description_ideal,
  breed, milking_frequency, calving_system, farm_area_ha, nearest_town, distance_from_town_km,
  min_dairy_experience, seniority_level, qualifications, visa_requirements, pay_frequency,
  on_call_allowance, hours_min, hours_max, weekend_roster
), UPDATE (
  status, title, sector, role_type, contract_type, start_date, region,
  shed_type, herd_size_min, herd_size_max, visa_sponsorship, couples_welcome, accommodation,
  salary_min, salary_max, pay_unit, benefits,
  description_overview, description_daytoday, description_offer, description_ideal,
  breed, milking_frequency, calving_system, farm_area_ha, nearest_town, distance_from_town_km,
  min_dairy_experience, seniority_level, qualifications, visa_requirements, pay_frequency,
  on_call_allowance, hours_min, hours_max, weekend_roster
) ON public.jobs TO authenticated;

-- ── 4. seeker_documents ────────────────────────────────────────────────────────
-- INSERT: DocumentUploader.tsx:160-166 · UPDATE: SeekerDocuments.tsx:121 (document_type).
-- status, rejection_reason and storage_purged_at stay with the admin RPCs.
REVOKE INSERT, UPDATE ON public.seeker_documents FROM anon, authenticated;
GRANT INSERT (seeker_id, storage_path, document_type, filename, file_size_bytes)
  ON public.seeker_documents TO authenticated;
GRANT UPDATE (document_type) ON public.seeker_documents TO authenticated;

COMMIT;
