-- 123: distance cap and a lower neutral default in compute_match_score (Harry's ruling Q3).
--
-- Regions are whole regional councils and v3 had no distance gate, so a Northland Farm Hand
-- against a sparse Canterbury dairy Farm Hand job scored 62 ("Good"): location paid 0 but every
-- blank field still paid 60% of its points. Seeker alerts and the operator digest send Good.
--
--   1. Neutral default 60% -> 40% (v_neutral). Every "either side left it blank" branch, all ten
--      of them, and nothing else. The preferred-skills weight (15.0 * 0.6) is not a blank branch
--      and is unchanged. Worked examples for a Farm Hand role match, no contract preference,
--      sparse job (role 18, accommodation 10, everything else blank):
--        local (same region)   77 -> 66   still Good: the role and the place both fit
--        neighbour (adjacent)  71 -> 60   Good only just: right role, next region over
--        open_to_relocate      73 -> 62
--        Northland (far)       62 -> 51   Possible even before the cap
--      At 50% the far seeker would be 57 and the neighbour 66; at 40% blanks stop carrying a
--      far seeker toward Good while a sparse local or neighbour match stays Good. A full profile
--      against a full listing barely moves (94 -> 91 with skills left blank).
--      All figures proven on prod in a rolled-back transaction 2026-12-14.
--   2. Distance cap: both regions known, not the same, not a neighbour (get_adjacent_regions,
--      either direction: the table is one-way for Auckland/Waikato),
--      and open_to_relocate not true (the column is NOT NULL, default false) -> total_score tops out at 59, one under match_band's
--      'good' (60). A blank region on either side is "unknown", not "far", and is not capped.
--      Not a gate: a capped pair is still matched and shown as Possible. _meta.distance_capped
--      is true when the cap actually lowered the score.
--
-- Districts are deferred (Q3). Gates and their multipliers are unchanged. algorithm_version stays
-- 3: the breakdown shape gains one _meta key and nothing reads the version to branch.
--
-- Body is the live pg_get_functiondef of 2026-12-14 (project inlagtgpynemhipnqvty, one overload,
-- identical to 115's body) plus the changes above. CREATE OR REPLACE keeps the owner (postgres),
-- SECURITY DEFINER and search_path; the grants are restated to match 080: EXECUTE for postgres
-- and service_role only. Stored scores: prod held 0 match_scores rows on 2026-12-14; any rows
-- refresh through nightly-match-score-recompute (03:00 UTC, upserts where total_score differs)
-- and the rescore triggers.

BEGIN;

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
  -- 123 (Q3): a side left blank earns 40% of the dimension (was 60%).
  v_neutral constant numeric := 0.4;
  v_distance_capped boolean := false;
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
    v_role := 18 * v_neutral;
  ELSIF v_job.role_type = ANY(v_seeker.role_type_pref) THEN
    v_role := 18;
  ELSIF EXISTS (SELECT 1 FROM unnest(v_seeker.role_type_pref) AS pref
                WHERE v_job.role_type = ANY(public.get_adjacent_roles(pref))) THEN
    v_role := 11;
  END IF;

  IF v_job.contract_type IS NULL OR coalesce(array_length(v_seeker.contract_type_pref, 1), 0) = 0 THEN
    v_contract := 12 * v_neutral;
  ELSIF v_job.contract_type = ANY(v_seeker.contract_type_pref) THEN
    v_contract := 12;
  ELSE
    v_contract := 0; v_gate_terms := true;
  END IF;

  SELECT count(*) INTO v_job_skill_count FROM public.job_skills WHERE job_id = p_job_id;
  IF v_job_skill_count = 0 THEN
    v_skills := 15 * v_neutral;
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
    v_location := 15 * v_neutral;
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
    v_accom := 10 * v_neutral;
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
    v_exp := 10 * v_neutral;
  ELSIF v_floor IS NOT NULL AND v_seeker.years_experience < v_floor THEN
    v_exp := GREATEST(0, 10 - 10.0 * (v_floor - v_seeker.years_experience) / GREATEST(v_floor, 1));
  ELSIF v_ceiling IS NOT NULL AND v_seeker.years_experience > v_ceiling THEN
    v_exp := GREATEST(4, 10 - 6.0 * (v_seeker.years_experience - v_ceiling) / GREATEST(v_ceiling, 1));
  ELSE
    v_exp := 10;
  END IF;

  -- 115 (Q45): seeker min_salary is yearly; an hourly job's pay scores as not stated.
  IF v_seeker.min_salary IS NULL OR v_job.salary_max IS NULL OR v_job.pay_unit = 'hour' THEN
    v_salary := 8 * v_neutral;
  ELSIF v_job.salary_max >= v_seeker.min_salary THEN
    v_salary := 8;
  ELSE
    v_salary := GREATEST(0, 8 - 8.0 * (v_seeker.min_salary - v_job.salary_max)::numeric / v_seeker.min_salary);
  END IF;

  v_ready := v_seeker.availability_date;
  IF v_ready IS NULL OR v_job.start_date IS NULL THEN
    v_timing := 6 * v_neutral;
  ELSE
    v_late := v_ready - v_job.start_date;
    IF v_late <= 0 THEN v_timing := 6;
    ELSE v_timing := GREATEST(0, 6 - 6.0 * LEAST(v_late, 90) / 90); END IF;
  END IF;

  IF coalesce(array_length(v_seeker.herd_sizes_worked, 1), 0) = 0
     OR (v_job.herd_size_min IS NULL AND v_job.herd_size_max IS NULL) THEN
    v_herd := 3 * v_neutral;
  ELSIF public._herd_bucket_overlaps(v_seeker.herd_sizes_worked, v_job.herd_size_min, v_job.herd_size_max) THEN
    v_herd := 3;
  END IF;

  IF coalesce(array_length(v_job.shed_type, 1), 0) = 0
     OR coalesce(array_length(v_seeker.shed_types_experienced, 1), 0) = 0 THEN
    v_shed := 3 * v_neutral;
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

  -- 123 (Q3): both regions known, not the same, not a neighbour, and the seeker has not said
  -- they will move (v_location fell through to 0). Tops out at 59, one under match_band's 'good'.
  -- Neighbours are checked both ways: get_adjacent_regions is not symmetric (Auckland lists
  -- Waikato, Waikato does not list Auckland), and Q3 reads from the job's side.
  IF v_seeker.region IS NOT NULL AND v_job.region IS NOT NULL AND v_location = 0
     AND NOT (v_seeker.region = ANY(public.get_adjacent_regions(v_job.region))) THEN
    v_distance_capped := v_total > 59;
    v_total := LEAST(v_total, 59);
  END IF;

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
                                  'gate_multiplier', v_multiplier, 'algorithm_version', 3,
                                  'distance_capped', v_distance_capped)
    )
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.compute_match_score(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compute_match_score(uuid, uuid) TO service_role;

COMMIT;
