-- 114 — STOP deletes the lead and keeps only a hash (L-15; rulings Q36, Q39, Q40, Q46, Q57)
--
-- What was live before this migration (read with pg_get_functiondef, 2026-12-13):
--   * `admin_lead_suppress` (087) marked the lead `dead` and KEPT the row.
--   * Its key, `_lead_suppression_key`, is plaintext `name|type`, and the seeker body key (092)
--     is plaintext `body:<md5>`. Both were stored as-is in `lead_suppression.fingerprint`.
--   * It wrote `display_name` into `admin_audit_log`, which is never purged.
--   * Seeker leads live only in `lead_staging`, which it did not touch.
-- Q36: a STOP is a deletion request and removes the row. Q40: only a hash of the email or
-- profile URL survives. Q57: hash the key, no `display_name` in the audit, cover staging.
--
-- ── what this migration does ────────────────────────────────────────────────────────────
-- 1. Every `lead_suppression.fingerprint` is now sha256 hex. A CHECK makes that structural:
--    no writer, present or future, can store a plaintext key.
-- 2. Keys per lead, built by ONE function, `_lead_identity_keys`, so the writers and the
--    intake check cannot drift apart:
--      name   sha256(_lead_suppression_key(name, type))   (skipped for blank, "(unnamed)", or a
--                                                           name that is just the job title)
--      body   sha256(_lead_body_key(raw_excerpt))           (seekers only, as in 092)
--      email  sha256('email:' || lower(trim(email)))         (contact.email, application_email)
--      fb     sha256('fb:' || normalised facebook URL)       (contact.url, facebook hosts only)
--      ref    sha256('ref:' || source_ref)                   (post or ad URL)
--    `ref` exists because deleting the row forgets its source_ref: lead-harvest's `dropKnown`
--    would re-scrape the ad, and harvest falls back to job_title for the name, so a STOPped ad
--    with no email could come straight back.
-- 3. `admin_lead_stop(p_lead_id, p_staging_id)`: admin-gated. Takes exactly one id. Deletes:
--      * the target row;
--      * its origin: the staging row a lead was promoted from (the `lead_approve` audit entry
--        records staging_id → lead id; fallback same source_ref AND same name key), or the
--        lead a staging row was promoted to;
--      * every leads / lead_staging row sharing the TARGET'S OWN email or Facebook profile key.
--    It stores the keys of the target and its origin, and logs counts only.
--    Name, body and ref keys are stored for refusal but NEVER drive a delete. Measured on prod
--    2026-12-13: 2 name keys repeat across staging rows, 4 source_refs are shared (a pasted
--    post with several leads), and a multi-post paste shares one raw_text. Those keys can
--    span different people; deleting on them would remove people who never said STOP.
--    Email does repeat across differently named rows (26 addresses, recruiters placing for
--    several farms). Deleting all of those is deliberate: the address is the person who said
--    STOP, and every row reachable through it would otherwise still be contactable.
-- 4. `_lead_intake` (the one door for lead-intake, i.e. the Facebook import, and lead-harvest)
--    refuses a lead if ANY of its keys is listed.
-- 5. `admin_lead_reject` (reject + suppress at review) writes the same hashed keys.
--    `admin_lead_suppress` becomes a wrapper over `admin_lead_stop`, because the frontend that
--    calls it stays live until this PR merges (additive migrations go in first).
-- 6. `_lead_suppressed(lead_id)` for lead-draft-email, which used to rebuild the plaintext key
--    in TypeScript and would silently stop matching once keys are hashed.
--
-- ── existing plaintext keys ─────────────────────────────────────────────────────────────
-- Re-keyed in place as sha256(old_key), no prefix. That is exactly what the new name and body
-- keys compute, so an old suppression keeps matching. Idempotent (only non-hex rows). Prod had
-- 0 rows in `lead_suppression` on 2026-12-13, and 0 `admin_audit_log` rows carrying
-- `display_name` (the only lead actions logged are 2 `lead_approve`, payload staging_id +
-- source), so nothing needs scrubbing from the audit log.
--
-- ── guarantees, and why they hold ───────────────────────────────────────────────────────
-- * No plaintext key can be stored: CHECK lead_suppression_fingerprint_is_sha256.
-- * Writers and reader agree: all three call `_lead_identity_keys`.
-- * Blank input never becomes a key: `_lead_hash` returns NULL for NULL/blank, and the
--   collector drops NULLs. Otherwise sha256('') would suppress every lead without an email.
-- * `profile.php?id=` keeps its id, so numeric-id profiles do not collapse to one key.
-- * The audit entry carries ids and counts only (the deleted row's id as target_id).
-- * Known trade-off, inherited from 087: two different farms with the same name and type share
--   a name key, so they SUPPRESS together (future intake of the other is refused). They do not
--   DELETE together: deletes follow email and profile keys only.
-- * Known trade-off, inherited from 092: a multi-post paste shares one raw_text, so a seeker's
--   body key can refuse a re-capture of the other seekers in that same paste.
-- SQL-level tests: the repo has no SQL test harness. This file was executed end to end against
-- a throwaway local Postgres 17 with stub tables built from the live definitions (2026-12-13):
-- 31 assertions passed, including STOP then refusal by hashed email, profile URL and ad URL,
-- and a same-name stranger and a two-hop email chain that both survive a STOP.

BEGIN;

-- ── hashing ─────────────────────────────────────────────────────────────────────────────
-- extensions.digest is schema-qualified: the admin_* functions run with search_path = public.
CREATE OR REPLACE FUNCTION public._lead_hash(p text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE WHEN nullif(btrim(p), '') IS NULL THEN NULL
              ELSE encode(extensions.digest(p, 'sha256'), 'hex') END;
$$;

-- Facebook profile URL → canonical form, or NULL if it is not a facebook profile URL.
-- Strips scheme, www./m./mbasic./web., query, fragment and trailing slash; fb.com → facebook.com;
-- keeps only the id on profile.php?id=.
CREATE OR REPLACE FUNCTION public._lead_fb_profile(p_url text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v text := lower(btrim(coalesce(p_url, '')));
  v_id text;
BEGIN
  v := regexp_replace(v, '^[a-z]+://', '');
  v := regexp_replace(v, '^(www\.|m\.|mbasic\.|web\.)', '');
  v := regexp_replace(v, '^fb\.com/', 'facebook.com/');
  IF v !~ '^facebook\.com/' THEN
    RETURN NULL;
  END IF;
  IF v ~ '^facebook\.com/profile\.php' THEN
    v_id := substring(v from '[?&]id=([0-9]+)');
    RETURN CASE WHEN v_id IS NULL THEN NULL ELSE 'facebook.com/profile.php?id=' || v_id END;
  END IF;
  v := regexp_replace(v, '[?#].*$', '');
  v := regexp_replace(v, '/+$', '');
  RETURN CASE WHEN v = 'facebook.com' THEN NULL ELSE v END;
END;
$$;

-- The keys that identify a PERSON: email and Facebook profile. These, and only these, decide
-- which other rows a STOP deletes.
CREATE OR REPLACE FUNCTION public._lead_contact_keys(p_structured jsonb)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT array_remove(ARRAY[
    CASE WHEN p_structured->'contact'->>'email' LIKE '%@%'
         THEN public._lead_hash('email:' || lower(btrim(p_structured->'contact'->>'email'))) END,
    CASE WHEN p_structured->>'application_email' LIKE '%@%'
         THEN public._lead_hash('email:' || lower(btrim(p_structured->>'application_email'))) END,
    CASE WHEN public._lead_fb_profile(p_structured->'contact'->>'url') IS NOT NULL
         THEN public._lead_hash('fb:' || public._lead_fb_profile(p_structured->'contact'->>'url')) END
  ], NULL);
$$;

-- Every hashed key a lead is known by: the contact keys plus name, body and ref. NULLs dropped.
CREATE OR REPLACE FUNCTION public._lead_identity_keys(p_structured jsonb, p_raw_excerpt text, p_source_ref text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  WITH s AS (
    SELECT p_structured->>'type' AS t,
           p_structured->>'display_name' AS n,
           p_structured->>'role_or_category' AS r
  )
  SELECT array_remove(ARRAY[
    -- No name key for a blank name, "(unnamed)", or a name that is only the job title
    -- (harvest falls back to job_title): those are not identity, and one STOP would refuse
    -- every future untitled "Farm Manager" ad.
    CASE WHEN regexp_replace(coalesce(n, ''), '[^a-zA-Z0-9]+', '', 'g') <> ''
          AND lower(btrim(n)) NOT IN ('(unnamed)', 'unnamed')
          AND lower(btrim(n)) IS DISTINCT FROM lower(btrim(r))
         THEN public._lead_hash(public._lead_suppression_key(n, t)) END,
    CASE WHEN t = 'seeker' THEN public._lead_hash(public._lead_body_key(p_raw_excerpt)) END,
    CASE WHEN nullif(btrim(p_source_ref), '') IS NOT NULL
         THEN public._lead_hash('ref:' || btrim(p_source_ref)) END
  ], NULL) || public._lead_contact_keys(p_structured)
  FROM s;
$$;

-- A promoted lead in the same shape as a staging row, so one collector serves both tables.
-- (leads.contact is the staging row's structured.contact, copied by admin_lead_approve.)
CREATE OR REPLACE FUNCTION public._lead_row_keys(p_lead public.leads)
RETURNS text[]
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT public._lead_identity_keys(
    jsonb_build_object('type', p_lead.type, 'display_name', p_lead.display_name,
                       'role_or_category', p_lead.role_or_category, 'contact', p_lead.contact),
    NULL, p_lead.source_ref);
$$;

CREATE OR REPLACE FUNCTION public._lead_row_contact_keys(p_lead public.leads)
RETURNS text[]
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT public._lead_contact_keys(jsonb_build_object('contact', p_lead.contact));
$$;

-- ── existing plaintext keys → hashes, then make plaintext impossible ────────────────────
UPDATE public.lead_suppression
   SET fingerprint = encode(extensions.digest(fingerprint, 'sha256'), 'hex')
 WHERE fingerprint !~ '^[0-9a-f]{64}$';

ALTER TABLE public.lead_suppression
  DROP CONSTRAINT IF EXISTS lead_suppression_fingerprint_is_sha256;
ALTER TABLE public.lead_suppression
  ADD CONSTRAINT lead_suppression_fingerprint_is_sha256 CHECK (fingerprint ~ '^[0-9a-f]{64}$');

COMMENT ON TABLE public.lead_suppression IS
  'Do-not-contact list (L-15). sha256 hex keys only, never plaintext: name|type, seeker post body, email, Facebook profile URL, source_ref. Built by _lead_identity_keys.';

-- ── intake: refuse any listed key (from the live 092 body; only the first check changed) ─
CREATE OR REPLACE FUNCTION public._lead_intake(p_source text, p_source_ref text, p_raw_excerpt text, p_structured jsonb, p_confidence numeric DEFAULT 1, p_missing_fields text[] DEFAULT '{}'::text[])
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_name text := p_structured->>'display_name';
  v_region text := p_structured->>'region';
  v_type text := p_structured->>'type';
  v_fp text := public._lead_fingerprint(p_structured->>'display_name', p_structured->>'region', p_structured->>'type');
  -- NULL on every employer post and on any seeker post too short to identify. Every use
  -- below is guarded on IS NOT NULL, so a NULL here is exactly the pre-092 behaviour.
  v_body_key text := CASE WHEN v_type = 'seeker'
                          THEN public._lead_body_key(p_raw_excerpt) END;
  v_dupe_id uuid;
  v_suspect_id uuid;
  v_staging_id uuid;
  v_dedupe text := 'unique';
BEGIN
  -- 114 (L-15): one hashed key set — name|type, seeker body, email, Facebook profile URL,
  -- source_ref. Any match refuses the lead. The same function builds what STOP stores.
  IF EXISTS (SELECT 1 FROM lead_suppression s
              WHERE s.fingerprint = ANY (public._lead_identity_keys(p_structured, p_raw_excerpt, p_source_ref))) THEN
    RETURN jsonb_build_object('outcome', 'suppressed');
  END IF;

  SELECT l.id INTO v_dupe_id FROM leads l
  WHERE (p_source_ref IS NOT NULL AND l.source_ref = p_source_ref)
     OR l.fingerprint = v_fp
  LIMIT 1;
  IF v_dupe_id IS NOT NULL THEN
    RETURN jsonb_build_object('outcome', 'exact_duplicate', 'duplicate_of', v_dupe_id);
  END IF;

  -- `leads` carries no raw_excerpt, so the body check can only run against staging. That is
  -- where the seeker lane lives anyway — seeker rows are messaged from lead_staging and are
  -- never promoted.
  IF EXISTS (SELECT 1 FROM lead_staging st
             WHERE st.review_status = 'pending'
               AND (public._lead_fingerprint(st.structured->>'display_name',
                                             st.structured->>'region',
                                             st.structured->>'type') = v_fp
                    OR (v_body_key IS NOT NULL
                        AND st.structured->>'type' = 'seeker'
                        AND public._lead_body_key(st.raw_excerpt) = v_body_key))) THEN
    RETURN jsonb_build_object('outcome', 'exact_duplicate');
  END IF;

  IF v_name IS NOT NULL THEN
    SELECT l.id INTO v_suspect_id FROM leads l
    WHERE l.type = v_type
      AND coalesce(l.region, '') = coalesce(v_region, '')
      AND similarity(l.display_name, v_name) >= 0.6
    ORDER BY similarity(l.display_name, v_name) DESC
    LIMIT 1;

    IF v_suspect_id IS NOT NULL THEN
      v_dedupe := 'suspect_duplicate';
    ELSIF EXISTS (
      SELECT 1 FROM lead_staging st
      WHERE st.review_status = 'pending'
        AND st.structured->>'type' = v_type
        AND (
          similarity(st.structured->>'display_name', v_name) >= 0.9
          OR (similarity(st.structured->>'display_name', v_name) >= 0.6
              AND (v_region IS NULL
                   OR st.structured->>'region' IS NULL
                   OR st.structured->>'region' = v_region))
        )
    ) THEN
      v_dedupe := 'suspect_duplicate';
    END IF;
  END IF;

  INSERT INTO lead_staging (source, source_ref, raw_excerpt, structured,
                            confidence, missing_fields, dedupe_status, dedupe_match_id)
  VALUES (p_source, p_source_ref, p_raw_excerpt, p_structured,
          coalesce(p_confidence, 1), coalesce(p_missing_fields, '{}'), v_dedupe, v_suspect_id)
  RETURNING id INTO v_staging_id;

  RETURN jsonb_build_object('outcome', 'inserted', 'staging_id', v_staging_id,
                            'dedupe_status', v_dedupe, 'suspect_of', v_suspect_id);
END;
$function$;

-- ── STOP ────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_lead_stop(p_lead_id uuid DEFAULT NULL, p_staging_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid := auth.uid();
  v_lead public.leads;
  v_st public.lead_staging;
  v_contact text[];      -- the target's own email / profile keys: these drive deletes
  v_lead_ids uuid[];     -- leads to delete
  v_staging_ids uuid[];  -- staging rows to delete
  v_keys text[];         -- what survives: hashes of the target and its origin
  v_leads_deleted int;
  v_staging_deleted int;
BEGIN
  PERFORM public._admin_gate();

  IF (p_lead_id IS NULL) = (p_staging_id IS NULL) THEN
    RAISE EXCEPTION 'Pass exactly one of p_lead_id or p_staging_id';
  END IF;

  IF p_lead_id IS NOT NULL THEN
    SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
    IF v_lead.id IS NULL THEN
      RAISE EXCEPTION 'Lead not found';
    END IF;
    v_contact := public._lead_row_contact_keys(v_lead);
    -- Origin staging row: recorded by admin_lead_approve's audit entry; fallback for rows
    -- approved before that was logged: same source_ref AND same name key (a shared
    -- source_ref alone can be a multi-lead paste).
    v_staging_ids := array(
      SELECT (a.payload->>'staging_id')::uuid FROM public.admin_audit_log a
       WHERE a.action = 'lead_approve' AND a.target_id = p_lead_id
         AND a.payload->>'staging_id' IS NOT NULL
      UNION
      SELECT st.id FROM public.lead_staging st
       WHERE v_lead.source_ref IS NOT NULL AND st.source_ref = v_lead.source_ref
         AND public._lead_suppression_key(st.structured->>'display_name', st.structured->>'type')
           = public._lead_suppression_key(v_lead.display_name, v_lead.type));
    v_lead_ids := ARRAY[p_lead_id];
  ELSE
    SELECT * INTO v_st FROM public.lead_staging WHERE id = p_staging_id FOR UPDATE;
    IF v_st.id IS NULL THEN
      RAISE EXCEPTION 'Staging row not found';
    END IF;
    v_contact := public._lead_contact_keys(v_st.structured);
    v_staging_ids := ARRAY[p_staging_id];
    -- The lead it was promoted to, if any.
    v_lead_ids := array(
      SELECT a.target_id FROM public.admin_audit_log a
       WHERE a.action = 'lead_approve' AND a.payload->>'staging_id' = p_staging_id::text
         AND a.target_id IS NOT NULL);
  END IF;

  -- Survivors: hashes of the target and its origin only. Rows reached through a shared
  -- email are deleted below, but their name keys are not stored: they belong to other farms.
  v_keys := array(SELECT DISTINCT k FROM (
      SELECT unnest(public._lead_identity_keys(st.structured, st.raw_excerpt, st.source_ref)) k
        FROM public.lead_staging st WHERE st.id = ANY (v_staging_ids)
      UNION ALL
      SELECT unnest(public._lead_row_keys(l)) FROM public.leads l WHERE l.id = ANY (v_lead_ids)
    ) x);

  -- One hop on the target's OWN contact keys, never on name, body or ref.
  IF coalesce(array_length(v_contact, 1), 0) > 0 THEN
    v_staging_ids := v_staging_ids || array(
      SELECT st.id FROM public.lead_staging st
       WHERE public._lead_contact_keys(st.structured) && v_contact);
    v_lead_ids := v_lead_ids || array(
      SELECT l.id FROM public.leads l WHERE public._lead_row_contact_keys(l) && v_contact);
  END IF;

  INSERT INTO public.lead_suppression (fingerprint, reason)
  SELECT k, 'stop' FROM unnest(v_keys) k
  ON CONFLICT (fingerprint) DO UPDATE SET reason = 'stop';

  DELETE FROM public.lead_staging WHERE id = ANY (v_staging_ids);
  GET DIAGNOSTICS v_staging_deleted = ROW_COUNT;
  DELETE FROM public.leads WHERE id = ANY (v_lead_ids);
  GET DIAGNOSTICS v_leads_deleted = ROW_COUNT;

  -- Ids and counts only. No name, no key: the deleted row's id is all the audit keeps.
  INSERT INTO public.admin_audit_log (admin_id, action, target_table, target_id, payload)
  VALUES (v_caller_id, 'lead_stop',
          CASE WHEN p_lead_id IS NOT NULL THEN 'leads' ELSE 'lead_staging' END,
          coalesce(p_lead_id, p_staging_id),
          jsonb_build_object('leads_deleted', v_leads_deleted,
                             'staging_deleted', v_staging_deleted,
                             'keys_stored', coalesce(array_length(v_keys, 1), 0)));

  RETURN jsonb_build_object('stopped', true,
                            'leads_deleted', v_leads_deleted,
                            'staging_deleted', v_staging_deleted,
                            'keys_stored', coalesce(array_length(v_keys, 1), 0));
END;
$$;

COMMENT ON FUNCTION public.admin_lead_stop(uuid, uuid) IS
  'L-15 STOP (Q36/Q40/Q57). Admin-gated. Pass a leads id or a lead_staging id. Stores the hashed keys of the target and its origin row in lead_suppression; deletes the target, its origin, and every leads/lead_staging row sharing its email or Facebook profile key; audits ids and counts only.';

-- ── the 087 entry point stays callable until the old frontend is gone ───────────────────
-- ponytail: wrapper, not a drop. Drop it in a revoke migration after this PR merges.
CREATE OR REPLACE FUNCTION public.admin_lead_suppress(p_lead_id uuid, p_reason text DEFAULT 'opted_out'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public._admin_gate();
  RETURN public.admin_lead_stop(p_lead_id, NULL);
END;
$$;

COMMENT ON FUNCTION public.admin_lead_suppress(uuid, text) IS
  'Superseded by admin_lead_stop (114). Kept as a wrapper so the pre-114 frontend keeps working; p_reason is ignored.';

-- ── reject + suppress at review writes the same hashed keys (from the live 092 body) ────
CREATE OR REPLACE FUNCTION public.admin_lead_reject(p_staging_id uuid, p_suppress boolean DEFAULT false, p_reason text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_caller_id uuid := auth.uid();
  v_st record;
BEGIN
  PERFORM public._admin_gate();

  SELECT * INTO v_st FROM lead_staging WHERE id = p_staging_id AND review_status = 'pending';
  IF v_st.id IS NULL THEN
    RAISE EXCEPTION 'Staging row not found or already reviewed';
  END IF;

  UPDATE lead_staging SET review_status = 'rejected', reviewed_at = now()
  WHERE id = p_staging_id;

  IF p_suppress THEN
    -- 114: every hashed key, from the same collector _lead_intake reads.
    INSERT INTO lead_suppression (fingerprint, reason)
    SELECT k, coalesce(p_reason, 'rejected_at_review')
      FROM unnest(public._lead_identity_keys(v_st.structured, v_st.raw_excerpt, v_st.source_ref)) k
    ON CONFLICT (fingerprint) DO NOTHING;
  END IF;

  INSERT INTO public.admin_audit_log (admin_id, action, target_table, target_id, payload)
  VALUES (v_caller_id, CASE WHEN p_suppress THEN 'lead_reject_suppress' ELSE 'lead_reject' END,
          'lead_staging', p_staging_id, jsonb_build_object('reason', p_reason));

  RETURN jsonb_build_object('rejected', true, 'suppressed', p_suppress);
END;
$function$;

-- ── lead-draft-email's check, in SQL so there is one hashing implementation ─────────────
CREATE OR REPLACE FUNCTION public._lead_suppressed(p_lead_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.leads l, public.lead_suppression s
     WHERE l.id = p_lead_id AND s.fingerprint = ANY (public._lead_row_keys(l)));
$$;

-- ── grants: default ACLs hand new functions to anon and authenticated; take them back ───
REVOKE ALL ON FUNCTION public._lead_hash(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_fb_profile(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_identity_keys(jsonb, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_contact_keys(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_row_contact_keys(public.leads) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_row_keys(public.leads) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_suppressed(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._lead_suppressed(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.admin_lead_stop(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_lead_stop(uuid, uuid) TO authenticated;

COMMIT;
