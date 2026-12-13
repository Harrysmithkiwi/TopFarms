-- 112_save_seeker_skills_rpc.sql
--
-- L-11 (launch-pilot audit 2026-12-13, Q15): atomic seeker skills save.
--
-- Before: SeekerStep4Skills deleted every seeker_skills row from the client, then
-- inserted the new selection in a second request. If the insert failed (network drop,
-- bad row, CHECK violation) the delete had already committed and the seeker lost every
-- skill, and with them the skills share of their match score. The client cannot make
-- two PostgREST requests atomic.
--
-- After: one RPC, save_my_seeker_skills(p_skills jsonb), replaces the set server-side.
--
-- Why "fails halfway leaves old skills intact" holds:
--   A PostgREST rpc call runs as ONE statement in ONE transaction. The function has
--   no EXCEPTION block, so any error raised anywhere inside it (input validation, the
--   proficiency CHECK, the skill_id FK, the primary key, or the AFTER-statement rescore
--   triggers on seeker_skills) aborts that transaction, and Postgres rolls back the
--   DELETE together with everything else. There is no committed state in which the old
--   rows are gone and the new ones are not. Input is also validated BEFORE the delete,
--   so a malformed payload never reaches it. Do not add an EXCEPTION WHEN handler here:
--   catching an error inside plpgsql would let the function return normally with a
--   partial write.
--
-- Security:
--   * SECURITY DEFINER with search_path = '': every name is schema-qualified.
--   * The profile is resolved from auth.uid(); the caller never passes a profile id.
--   * Definer bypasses RLS, so the RLS gate on seeker_skills ("seekers manage own":
--     own profile AND get_user_role(auth.uid()) = 'seeker', active roles only) is
--     re-checked here explicitly.
--   * EXECUTE for authenticated only.
--
-- Concurrency: the seeker_profiles row is locked FOR UPDATE, so a double submit
-- serialises instead of interleaving two replaces.
--
-- Behaviour notes:
--   * An empty array is valid and clears the seeker's skills (same as before).
--   * Rows whose skill stays selected keep willing_to_learn (upsert, not
--     delete-and-reinsert); new rows take the column default. The client never
--     sends willing_to_learn.
--   * Table grants on seeker_skills are unchanged. Revoking client INSERT/DELETE goes
--     in a separate migration after this PR merges (additive first, revokes after).
--
-- Apply BEFORE the client change deploys: the new client calls this RPC and every
-- skills save fails until it exists.

BEGIN;

CREATE OR REPLACE FUNCTION public.save_my_seeker_skills(p_skills jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_seeker_id uuid;
BEGIN
  IF v_uid IS NULL OR public.get_user_role(v_uid) IS DISTINCT FROM 'seeker' THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  SELECT sp.id INTO v_seeker_id
  FROM public.seeker_profiles sp
  WHERE sp.user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Seeker profile not found' USING ERRCODE = 'P0002';
  END IF;

  -- Shape: an array of at most 200 objects, each {skill_id: uuid string,
  -- proficiency: basic|intermediate|advanced}, no skill twice.
  IF p_skills IS NULL OR jsonb_typeof(p_skills) <> 'array' THEN
    RAISE EXCEPTION 'p_skills must be a JSON array' USING ERRCODE = '22023';
  END IF;

  IF jsonb_array_length(p_skills) > 200 THEN
    RAISE EXCEPTION 'Too many skills' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_skills) e
    WHERE jsonb_typeof(e) <> 'object'
       OR jsonb_typeof(e -> 'skill_id') IS DISTINCT FROM 'string'
       OR (e ->> 'skill_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       OR (e ->> 'proficiency') IS NULL
       OR (e ->> 'proficiency') NOT IN ('basic', 'intermediate', 'advanced')
  ) THEN
    RAISE EXCEPTION 'Each skill needs a skill_id and a proficiency of basic, intermediate or advanced'
      USING ERRCODE = '22023';
  END IF;

  IF (SELECT count(*) FROM jsonb_array_elements(p_skills))
     <> (SELECT count(DISTINCT (e ->> 'skill_id')::uuid) FROM jsonb_array_elements(p_skills) e) THEN
    RAISE EXCEPTION 'A skill appears more than once' USING ERRCODE = '22023';
  END IF;

  -- Replace: drop deselected skills, then upsert the selection. Same transaction.
  DELETE FROM public.seeker_skills ss
  WHERE ss.seeker_id = v_seeker_id
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_skills) e
      WHERE (e ->> 'skill_id')::uuid = ss.skill_id
    );

  INSERT INTO public.seeker_skills (seeker_id, skill_id, proficiency)
  SELECT v_seeker_id, (e ->> 'skill_id')::uuid, e ->> 'proficiency'
  FROM jsonb_array_elements(p_skills) e
  ON CONFLICT (seeker_id, skill_id) DO UPDATE
    SET proficiency = EXCLUDED.proficiency;
END;
$$;

REVOKE ALL ON FUNCTION public.save_my_seeker_skills(jsonb) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.save_my_seeker_skills(jsonb) TO authenticated;

COMMIT;
