-- 118 — column-scoped client writes on the seeker tables; message tables closed to clients
--
-- Follows 117 (same method, same review). After 117, `authenticated` and `anon` still held
-- table-wide INSERT and UPDATE on every other public table (pg_catalog, 2026-12-14). RLS limits
-- rows, not columns, so on a table with a client write policy a user could set any column of a
-- row they own:
--   seeker_profiles   profile_complete_pct, open_to_work, created_at, job_alert_consent_updated_at
--                     (the consent record's own timestamp), document_urls;
--   seeker_contacts   email by UPDATE (operator-curated; useSeekerContact.ts:96-106 avoids
--                     rewriting it). DELETE stays granted, so delete-and-reinsert can still set
--                     it: open, not closed here;
--   message_threads   contact_released, on a thread the user is party to (policy is FOR ALL TO
--                     public); no UI uses messaging at all.
--
-- What this does:
--   1. Tables the client writes: REVOKE INSERT, UPDATE from anon and authenticated, then GRANT
--      back to authenticated only the columns src/ sends (file:line beside each list).
--   2. Tables the client never writes (every writer is service role or a SECURITY DEFINER
--      function owned by postgres; pg_proc scan 2026-12-14): REVOKE INSERT, UPDATE, no grant.
--      RLS already denies most of these (no write policy); this removes the second layer's hole.
--   3. message_threads, messages: REVOKE ALL from anon and authenticated. Nothing in src/,
--      supabase/functions/ or scripts/ reads or writes them; no policy, view or invoker function
--      elsewhere references them; prod holds 0 rows. admin_delete_account (definer) still can.
--
-- A NEW COLUMN THE CLIENT WRITES MUST BE ADDED TO THESE GRANTS, or the write fails with 42501.
-- The seeker upserts spread the whole loaded profile, so a field added to setProfileData /
-- setProfile must join the seeker_profiles grant in the same PR.
-- tests/column-scoped-writes.test.ts fails if a table-wide grant comes back.

BEGIN;

-- ── 1. seeker_profiles ─────────────────────────────────────────────────────────
-- Both writes are `upsert(..., { onConflict: 'user_id' })` of the profile loaded from the row
-- plus the step's changes, so the list is the load list, not just the step payloads:
--   onboarding  SeekerOnboarding.tsx:206 — user_id, onboarding_step, onboarding_complete, and
--               the setProfileData keys at :120-152 (incl. job_alert_consent);
--   profile     SeekerProfile.tsx:293 — user_id and the setProfile keys at :246-268;
--   consent     SeekerProfile.tsx:324 — job_alert_consent;
--   matches     121 (live in prod, on feat/email-budget, not yet on main) granted
--               UPDATE (matches_seen_at) for SeekerDashboard.tsx:374 on that branch. The table-wide
--               REVOKE below also revokes column grants, so it is granted again here.
-- user_id is in UPDATE because the upsert's SET list carries it; the policy's WITH CHECK pins it
-- to auth.uid(). job_alert_consent_updated_at is stamped by the BEFORE trigger
-- stamp_job_alert_consent (column privileges are checked on the statement, not the trigger).
-- Not granted: id, created_at, profile_complete_pct, open_to_work, notice_period (superseded by
-- notice_period_text), document_urls (deprecated, 019), job_alert_consent_updated_at.
REVOKE INSERT, UPDATE ON public.seeker_profiles FROM anon, authenticated;
GRANT INSERT (
  user_id, onboarding_step, onboarding_complete,
  sector_pref, role_type_pref, contract_type_pref, years_experience, shed_types_experienced,
  herd_sizes_worked, dairynz_level, region, open_to_relocate, accommodation_needed,
  housing_type_pref, pets, couples_seeking, family, visa_status, min_salary, availability_date,
  licence_types, certifications, housing_sub_options, preferred_regions, notice_period_text,
  job_alert_consent
), UPDATE (
  user_id, onboarding_step, onboarding_complete,
  sector_pref, role_type_pref, contract_type_pref, years_experience, shed_types_experienced,
  herd_sizes_worked, dairynz_level, region, open_to_relocate, accommodation_needed,
  housing_type_pref, pets, couples_seeking, family, visa_status, min_salary, availability_date,
  licence_types, certifications, housing_sub_options, preferred_regions, notice_period_text,
  job_alert_consent, matches_seen_at
) ON public.seeker_profiles TO authenticated;

-- ── 2. seeker_contacts ─────────────────────────────────────────────────────────
-- INSERT: useSeekerContact.ts:107 — upsert { user_id, email } with ignoreDuplicates, i.e.
--   INSERT ... ON CONFLICT DO NOTHING (no UPDATE privilege needed).
-- UPDATE: useSeekerContact.ts:112 — first_name, last_name, phone.
-- email is not in UPDATE: once the row exists it is operator-curated. (A seeker can still
-- DELETE their row and re-insert it with another email; that is left open, see the PR.)
REVOKE INSERT, UPDATE ON public.seeker_contacts FROM anon, authenticated;
GRANT INSERT (user_id, email) ON public.seeker_contacts TO authenticated;
GRANT UPDATE (first_name, last_name, phone) ON public.seeker_contacts TO authenticated;
-- Delete-and-reinsert would let a seeker swap the email an employer receives; nothing in src/ deletes this row.
REVOKE DELETE ON public.seeker_contacts FROM anon, authenticated;

-- ── 3. the other client-written tables ─────────────────────────────────────────
-- saved_jobs: useSavedJobs.ts:42, SavedJobs.tsx:152 (insert only).
REVOKE INSERT, UPDATE ON public.saved_jobs FROM anon, authenticated;
GRANT INSERT (user_id, job_id) ON public.saved_jobs TO authenticated;

-- saved_searches: insert SaveSearchModal.tsx:63, ReplaceOldestModal.tsx:71; the undo at
-- SavedSearches.tsx:316 re-inserts the deleted row with its id, created_at and updated_at.
-- rename SavedSearches.tsx:339.
REVOKE INSERT, UPDATE ON public.saved_searches FROM anon, authenticated;
GRANT INSERT (id, user_id, name, search_params, created_at, updated_at)
  ON public.saved_searches TO authenticated;
GRANT UPDATE (name, updated_at) ON public.saved_searches TO authenticated;

-- job_skills: JobStep3Skills.tsx:130, EmployerDashboard.tsx:353 (insert only; edits delete
-- and re-insert).
REVOKE INSERT, UPDATE ON public.job_skills FROM anon, authenticated;
GRANT INSERT (job_id, skill_id, requirement_level) ON public.job_skills TO authenticated;

-- training_demand: TrainingDemandCard.tsx:116, upsert onConflict user_id.
REVOKE INSERT, UPDATE ON public.training_demand FROM anon, authenticated;
GRANT INSERT (user_id, audience, skill_ids, other_text, context, updated_at),
  UPDATE (user_id, audience, skill_ids, other_text, context, updated_at)
  ON public.training_demand TO authenticated;

-- ── 4. tables the client never writes ──────────────────────────────────────────
-- seeker_skills: save_my_seeker_skills (112, definer) since L-11; SeekerStep4Skills.tsx:82.
-- user_roles: handle_new_user / set_user_role / admin_set_user_active (definer).
-- employer_verifications: employer_* and admin_* RPCs (definer); authenticated already had
--   no INSERT/UPDATE, anon did.
-- match_scores: recompute triggers (definer); generate-match-explanation (service role).
-- listing_fees, placement_fees: stripe-webhook, create-payment-intent,
--   acknowledge-placement-fee, create-placement-invoice, send-followup-emails (service role).
-- analytics_events, skills: no writer outside the service role.
REVOKE INSERT, UPDATE ON
  public.seeker_skills, public.user_roles, public.employer_verifications, public.match_scores,
  public.listing_fees, public.placement_fees, public.analytics_events, public.skills
  FROM anon, authenticated;

-- ── 5. message tables: closed to clients ───────────────────────────────────────
REVOKE ALL ON public.message_threads, public.messages FROM anon, authenticated;

COMMIT;
