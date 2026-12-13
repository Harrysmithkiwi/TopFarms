-- 120 · mark_job_filled refuses an applicant who cannot be the hire (fix/mark-filled-one-hire-path).
--
-- The bug, confirmed on prod: the Mark as filled popup listed every applicant and passed the
-- pick here. Step 4 writes status = 'hired', and 097's _enforce_application_transition runs
-- with the employer's uid (auth.uid() is still set inside this SECURITY DEFINER function), so
-- only offered -> hired passes. Any other pick raised a raw check_violation and rolled back
-- the whole fill, and the employer saw "Failed to mark listing as filled".
--
-- The client now lists only Offered and Hired applicants and hires an Offered pick through
-- src/lib/hire.ts (create-placement-invoice, then hired) BEFORE calling this. So by the time
-- this runs from the app the pick is already 'hired' and step 4 is hired -> hired, which the
-- guard passes as no change. 'offered' is still accepted so an older client keeps working.
--
-- This migration adds one check before step 4: the applicant must be offered or hired. Anything
-- else is refused with a message that says what to do, instead of the guard's internal one.
-- Body is the live pg_get_functiondef of 2026-12-14 with that check added; nothing else moves.
-- CREATE OR REPLACE keeps the ACL from 037 (EXECUTE to authenticated only).
--
-- Apply timing: either side of the PR merge. The new client never sends anything but
-- offered/hired, and the old client's offered picks still pass.
BEGIN;

CREATE OR REPLACE FUNCTION public.mark_job_filled(p_job_id uuid, p_applicant_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_caller_user_id uuid;
  v_owner_user_id  uuid;
  v_current_status text;
  v_app_status     text;
BEGIN
  -- 1. Auth — must be authenticated
  v_caller_user_id := auth.uid();
  IF v_caller_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  -- 2. Ownership — caller must own the job
  --    jobs.employer_id -> employer_profiles.id (FK)
  --    employer_profiles.user_id -> auth.users.id (1:1 unique)
  SELECT ep.user_id
    INTO v_owner_user_id
    FROM public.jobs j
    JOIN public.employer_profiles ep ON ep.id = j.employer_id
   WHERE j.id = p_job_id;

  IF v_owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Job not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_owner_user_id <> v_caller_user_id THEN
    RAISE EXCEPTION 'Not authorised to mark this job filled' USING ERRCODE = '42501';
  END IF;

  -- 3. Idempotency — re-marking a filled job is a no-op
  SELECT status INTO v_current_status FROM public.jobs WHERE id = p_job_id;
  IF v_current_status = 'filled' THEN
    RAISE NOTICE 'mark_job_filled: job % already filled — no-op', p_job_id;
    RETURN;
  END IF;

  -- 4. Mark applicant hired FIRST (matches MarkFilledModal ordering rationale —
  --    hired applicant must be excluded from the notify-job-filled NOTIFY_STATUSES sweep
  --    that fires from the on_job_filled trigger on the UPDATE jobs below).
  IF p_applicant_id IS NOT NULL THEN
    -- 120: only someone at offered (097: offered -> hired is the one move to hired) or
    -- already hired (the app hires through create-placement-invoice first) can be the hire.
    SELECT status INTO v_app_status
      FROM public.applications
     WHERE id = p_applicant_id
       AND job_id = p_job_id;
    -- Defensive: applicant must belong to this job.
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Applicant % not found for job %', p_applicant_id, p_job_id
        USING ERRCODE = 'P0002';
    END IF;
    IF v_app_status NOT IN ('offered', 'hired') THEN
      RAISE EXCEPTION 'This applicant is at %, not Offered. Move them to Offered on the applicants board first.', v_app_status
        USING ERRCODE = 'check_violation';
    END IF;

    UPDATE public.applications
       SET status = 'hired'
     WHERE id = p_applicant_id
       AND job_id = p_job_id;
  END IF;

  -- 5. Mark job filled — fires on_job_filled trigger inside the same transaction.
  --    pg_net.http_post is async (queued in net._http_response); the trigger does not
  --    block the UPDATE on Edge fn response. If the trigger function itself raises,
  --    the entire RPC rolls back (steps 4 + 5 atomic).
  UPDATE public.jobs
     SET status = 'filled'
   WHERE id = p_job_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to mark job % filled', p_job_id USING ERRCODE = 'P0001';
  END IF;
END;
$function$;

COMMIT;
