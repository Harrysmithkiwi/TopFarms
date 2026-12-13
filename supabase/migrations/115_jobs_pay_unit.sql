-- 115: jobs.pay_unit (L-09; rulings Q38, Q44, Q45, Q53).
--
-- A job's salary_min/salary_max were always read as a YEARLY salary, so a relief milker at
-- $28 an hour could only be listed as "$28 a year" or not priced at all. This adds the unit.
--
--   1. jobs.pay_unit: 'year' (default, every existing row) or 'hour'.
--   2. Q53: hourly pay only on casual jobs, enforced here and not just in the form. Without it
--      a permanent role could be posted at "$40 an hour" to land in the $200 fee band (Q44).
--   3. Q45: compute_match_score v3 treats hourly pay as pay NOT STATED (the neutral 60% branch),
--      the same as a job with no salary. A seeker's min_salary is yearly; comparing it with an
--      hourly figure would score every hourly job 0/8.
--   4. trigger_recompute_job_scores gains pay_unit in its "columns the score reads" list, or a
--      unit-only edit on an active job would never rescore.
--
-- Both functions are the LIVE definitions read from pg_proc on 2026-12-13 (project
-- inlagtgpynemhipnqvty), each changed by exactly one condition / one line. algorithm_version
-- stays 3: the weights are unchanged; only an input is newly read as unknown.
--
-- Additive: prod held 0 jobs when this was written; every existing row passes both checks with
-- the default. Apply BEFORE the L-09 PR merges: the app and _shared/pricing.ts select pay_unit.

BEGIN;

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS pay_unit text NOT NULL DEFAULT 'year';

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_pay_unit_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_pay_unit_check
  CHECK (pay_unit IN ('year', 'hour'));

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_pay_unit_casual_only;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_pay_unit_casual_only
  CHECK (pay_unit = 'year' OR contract_type = 'casual');

COMMENT ON COLUMN public.jobs.pay_unit IS
  'Unit of salary_min/salary_max: year or hour. hour only on casual jobs (Q53). Hourly jobs take '
  'the $200 placement band before the title bump (Q44) and score as pay not stated (Q45). L-09, 115.';

CREATE OR REPLACE FUNCTION public.compute_match_score(p_seeker_id uuid, p_job_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_seeker record; v_job record;
  v_role numeric := 0; v_contract numeric := 0; v_skills numeric := 0;
  v_location numeric := 0; v_accom numeric := 0; v_exp numeric := 0;
  v_salary numeric := 0; v_timing numeric := 0; v_herd numeric := 0; v_shed numeric := 0;
  v_gate_visa boolean := false; v_gate_terms boolean := false;
  v_gate_accom boolean := false; v_gate_sector boolean := false;
  v_multiplier numeric := 1.0;
  v_accom_available boolean; v_raw numeric := 0; v_total int;
  v_seeker_skill_ids uuid[];
  v_total_required int := 0; v_matched_required int := 0;
  v_total_preferred int := 0; v_matched_preferred int := 0; v_job_skill_count int := 0;
  v_floor int; v_ceiling int; v_ready date; v_late int;
BEGIN
  SELECT * INTO v_seeker FROM public.seeker_profiles WHERE id = p_seeker_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('total_score', 0, 'breakdown', '{}'::jsonb, 'algorithm_version', 3);
  END IF;
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('total_score', 0, 'breakdown', '{}'::jsonb, 'algorithm_version', 3);
  END IF;

  v_accom_available := v_job.accommodation IS NOT NULL
                       AND (v_job.accommodation->>'available')::boolean = true;

  IF v_job.role_type IS NULL OR coalesce(array_length(v_seeker.role_type_pref, 1), 0) = 0 THEN
    v_role := 18 * 0.6;
  ELSIF v_job.role_type = ANY(v_seeker.role_type_pref) THEN
    v_role := 18;
  ELSIF EXISTS (SELECT 1 FROM unnest(v_seeker.role_type_pref) AS pref
                WHERE v_job.role_type = ANY(public.get_adjacent_roles(pref))) THEN
    v_role := 11;
  END IF;

  IF v_job.contract_type IS NULL OR coalesce(array_length(v_seeker.contract_type_pref, 1), 0) = 0 THEN
    v_contract := 12 * 0.6;
  ELSIF v_job.contract_type = ANY(v_seeker.contract_type_pref) THEN
    v_contract := 12;
  ELSE
    v_contract := 0; v_gate_terms := true;
  END IF;

  SELECT count(*) INTO v_job_skill_count FROM public.job_skills WHERE job_id = p_job_id;
  IF v_job_skill_count = 0 THEN
    v_skills := 15 * 0.6;
  ELSE
    SELECT coalesce(ARRAY_AGG(skill_id), ARRAY[]::uuid[]) INTO v_seeker_skill_ids
    FROM public.seeker_skills WHERE seeker_id = p_seeker_id;
    SELECT COUNT(*) FILTER (WHERE requirement_level = 'required'),
           COUNT(*) FILTER (WHERE requirement_level = 'required'  AND skill_id = ANY(v_seeker_skill_ids)),
           COUNT(*) FILTER (WHERE requirement_level = 'preferred'),
           COUNT(*) FILTER (WHERE requirement_level = 'preferred' AND skill_id = ANY(v_seeker_skill_ids))
    INTO v_total_required, v_matched_required, v_total_preferred, v_matched_preferred
    FROM public.job_skills WHERE job_id = p_job_id;
    IF v_total_required > 0 THEN
      v_skills := 15.0 * v_matched_required::numeric / v_total_required;
      IF v_total_preferred > 0 THEN
        v_skills := v_skills + 15.0 * 0.6 * v_matched_preferred::numeric / v_total_preferred;
      END IF;
    ELSIF v_total_preferred > 0 THEN
      v_skills := 15.0 * v_matched_preferred::numeric / v_total_preferred;
    END IF;
    v_skills := LEAST(15, v_skills);
  END IF;

  IF v_seeker.region IS NULL OR v_job.region IS NULL THEN
    v_location := 15 * 0.6;
  ELSIF v_seeker.region = v_job.region THEN
    v_location := 15;
  ELSIF v_seeker.open_to_relocate = true THEN
    v_location := 11;
  ELSIF v_job.region = ANY(public.get_adjacent_regions(v_seeker.region)) THEN
    v_location := 9;
  END IF;

  IF v_seeker.accommodation_needed IS DISTINCT FROM true THEN
    v_accom := 10;
  ELSIF v_job.accommodation IS NULL THEN
    v_accom := 10 * 0.6;
  ELSIF v_accom_available THEN
    v_accom := 5;
    IF v_seeker.pets IS NOT NULL       AND (v_job.accommodation->>'pets')    = 'true' THEN v_accom := v_accom + 2; END IF;
    IF v_seeker.couples_seeking = true AND (v_job.accommodation->>'couples') = 'true' THEN v_accom := v_accom + 1; END IF;
    IF v_seeker.family IS NOT NULL     AND (v_job.accommodation->>'family')  = 'true' THEN v_accom := v_accom + 1; END IF;
    IF (v_job.accommodation->>'utilities_included') = 'true' THEN v_accom := v_accom + 1; END IF;
    v_accom := LEAST(v_accom, 10);
  ELSE
    v_accom := 0; v_gate_accom := true;
  END IF;

  v_floor := CASE v_job.min_dairy_experience
               WHEN 'none' THEN 0 WHEN '1_year' THEN 1 WHEN '2_years' THEN 2
               WHEN '3_years' THEN 3 WHEN '5_plus' THEN 5 ELSE NULL END;
  v_ceiling := CASE v_job.seniority_level
                 WHEN 'entry' THEN 3 WHEN 'mid' THEN 7 WHEN 'senior' THEN 12 ELSE NULL END;
  IF v_seeker.years_experience IS NULL OR (v_floor IS NULL AND v_ceiling IS NULL) THEN
    v_exp := 10 * 0.6;
  ELSIF v_floor IS NOT NULL AND v_seeker.years_experience < v_floor THEN
    v_exp := GREATEST(0, 10 - 10.0 * (v_floor - v_seeker.years_experience) / GREATEST(v_floor, 1));
  ELSIF v_ceiling IS NOT NULL AND v_seeker.years_experience > v_ceiling THEN
    v_exp := GREATEST(4, 10 - 6.0 * (v_seeker.years_experience - v_ceiling) / GREATEST(v_ceiling, 1));
  ELSE
    v_exp := 10;
  END IF;

  -- 115 (Q45): seeker min_salary is yearly; an hourly job's pay scores as not stated.
  IF v_seeker.min_salary IS NULL OR v_job.salary_max IS NULL OR v_job.pay_unit = 'hour' THEN
    v_salary := 8 * 0.6;
  ELSIF v_job.salary_max >= v_seeker.min_salary THEN
    v_salary := 8;
  ELSE
    v_salary := GREATEST(0, 8 - 8.0 * (v_seeker.min_salary - v_job.salary_max)::numeric / v_seeker.min_salary);
  END IF;

  v_ready := v_seeker.availability_date;
  IF v_ready IS NULL OR v_job.start_date IS NULL THEN
    v_timing := 6 * 0.6;
  ELSE
    v_late := v_ready - v_job.start_date;
    IF v_late <= 0 THEN v_timing := 6;
    ELSE v_timing := GREATEST(0, 6 - 6.0 * LEAST(v_late, 90) / 90); END IF;
  END IF;

  IF coalesce(array_length(v_seeker.herd_sizes_worked, 1), 0) = 0
     OR (v_job.herd_size_min IS NULL AND v_job.herd_size_max IS NULL) THEN
    v_herd := 3 * 0.6;
  ELSIF public._herd_bucket_overlaps(v_seeker.herd_sizes_worked, v_job.herd_size_min, v_job.herd_size_max) THEN
    v_herd := 3;
  END IF;

  IF coalesce(array_length(v_job.shed_type, 1), 0) = 0
     OR coalesce(array_length(v_seeker.shed_types_experienced, 1), 0) = 0 THEN
    v_shed := 3 * 0.6;
  ELSIF v_seeker.shed_types_experienced && v_job.shed_type THEN
    v_shed := 3;
  ELSIF ('rotary' = ANY(v_seeker.shed_types_experienced) AND 'herringbone' = ANY(v_job.shed_type))
     OR ('herringbone' = ANY(v_seeker.shed_types_experienced) AND 'rotary' = ANY(v_job.shed_type)) THEN
    v_shed := 1;
  END IF;

  -- ONLY needs_sponsorship. A working-holiday visa IS the right to work here; gating on it
  -- made every backpacker unmatchable (caught by the rollback probe, 2026-08-18). A student
  -- visa is a limited-HOURS problem, which belongs against hours_min/max, not here.
  IF v_seeker.visa_status = 'needs_sponsorship'
     AND v_job.visa_sponsorship IS DISTINCT FROM true THEN
    v_gate_visa := true;
  END IF;

  IF coalesce(array_length(v_seeker.sector_pref, 1), 0) > 0
     AND v_job.sector IS NOT NULL
     AND NOT (v_job.sector = ANY(v_seeker.sector_pref)) THEN
    v_gate_sector := true;
  END IF;

  IF v_gate_visa   THEN v_multiplier := v_multiplier * 0.15; END IF;
  IF v_gate_terms  THEN v_multiplier := v_multiplier * 0.40; END IF;
  IF v_gate_accom  THEN v_multiplier := v_multiplier * 0.25; END IF;
  IF v_gate_sector THEN v_multiplier := v_multiplier * 0.35; END IF;

  v_raw := v_role + v_contract + v_skills + v_location + v_accom
           + v_exp + v_salary + v_timing + v_herd + v_shed;
  v_total := LEAST(100, GREATEST(0, ROUND(v_raw * v_multiplier)::int));

  RETURN jsonb_build_object(
    'total_score', v_total,
    'algorithm_version', 3,
    'breakdown', jsonb_build_object(
      'role', ROUND(v_role)::int, 'contract', ROUND(v_contract)::int,
      'skills', ROUND(v_skills)::int, 'location', ROUND(v_location)::int,
      'accommodation', ROUND(v_accom)::int, 'experience', ROUND(v_exp)::int,
      'salary', ROUND(v_salary)::int, 'timing', ROUND(v_timing)::int,
      'herd_size', ROUND(v_herd)::int, 'shed_type', ROUND(v_shed)::int,
      'gates', jsonb_build_object('visa', v_gate_visa, 'terms', v_gate_terms,
                                  'accommodation', v_gate_accom, 'sector', v_gate_sector),
      '_meta', jsonb_build_object('raw_total', ROUND(v_raw)::int, 'applicable_max', 100,
                                  'gate_multiplier', v_multiplier, 'algorithm_version', 3)
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.trigger_recompute_job_scores()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status != 'active' THEN
    RETURN NEW;
  END IF;

  -- Every column compute_match_score v3 reads from jobs. views_count is deliberately absent:
  -- it moves on every page view and a rescore is a cross join over every seeker.
  IF TG_OP = 'UPDATE' THEN
    IF (
      OLD.sector               IS NOT DISTINCT FROM NEW.sector AND
      OLD.region               IS NOT DISTINCT FROM NEW.region AND
      OLD.role_type            IS NOT DISTINCT FROM NEW.role_type AND
      OLD.contract_type        IS NOT DISTINCT FROM NEW.contract_type AND
      OLD.shed_type            IS NOT DISTINCT FROM NEW.shed_type AND
      OLD.herd_size_min        IS NOT DISTINCT FROM NEW.herd_size_min AND
      OLD.herd_size_max        IS NOT DISTINCT FROM NEW.herd_size_max AND
      OLD.salary_min           IS NOT DISTINCT FROM NEW.salary_min AND
      OLD.salary_max           IS NOT DISTINCT FROM NEW.salary_max AND
      OLD.pay_unit             IS NOT DISTINCT FROM NEW.pay_unit AND
      OLD.min_dairy_experience IS NOT DISTINCT FROM NEW.min_dairy_experience AND
      OLD.seniority_level      IS NOT DISTINCT FROM NEW.seniority_level AND
      OLD.start_date           IS NOT DISTINCT FROM NEW.start_date AND
      OLD.visa_sponsorship     IS NOT DISTINCT FROM NEW.visa_sponsorship AND
      OLD.couples_welcome      IS NOT DISTINCT FROM NEW.couples_welcome AND
      OLD.accommodation        IS NOT DISTINCT FROM NEW.accommodation AND
      OLD.status               IS NOT DISTINCT FROM NEW.status
    ) THEN
      RETURN NEW;
    END IF;
  END IF;

  INSERT INTO public.match_scores (job_id, seeker_id, total_score, breakdown, calculated_at, algorithm_version)
  SELECT NEW.id, sp.id, (result->>'total_score')::int, result->'breakdown', now(),
         (result->>'algorithm_version')::smallint
  FROM public.seeker_profiles sp
  CROSS JOIN LATERAL public.compute_match_score(sp.id, NEW.id) AS result
  WHERE NEW.sector = ANY(sp.sector_pref)
  ON CONFLICT (job_id, seeker_id) DO UPDATE SET
    total_score       = EXCLUDED.total_score,
    breakdown         = EXCLUDED.breakdown,
    calculated_at     = EXCLUDED.calculated_at,
    algorithm_version = EXCLUDED.algorithm_version;

  RETURN NEW;
END;
$function$;

COMMIT;
