-- 113 · L-14 · `ref` stored on signup (rulings Q25, Q50, Q56)
--
-- One `?ref=` param, two readings. A lead id (8 hex or a UUID) stays in
-- raw_user_meta_data->>'ref' exactly as before; migration 082's signed_up match is untouched.
-- Anything else is a signup channel: the client normalises it (src/lib/signupRef.ts) and sends
-- it as raw_user_meta_data->>'signup_channel'; this trigger copies it to user_roles.
--
-- Why user_roles: it is the one per-user row created server-side at signup, and its only
-- client policy is SELECT on the own row, so RLS stops a client from editing the channel
-- later. User metadata alone would not: supabase.auth.updateUser can rewrite it.
--
-- The trigger fires on every auth.users insert and its input is client-supplied, so it must
-- never raise: it coerces rather than relying on the CHECK (NULL/blank -> NULL, the three
-- channels -> themselves, anything else -> 'other'). The CHECK is the backstop.
--
-- Body is the LIVE handle_new_user (pg_get_functiondef, 2026-12-13) plus one column.
-- CREATE OR REPLACE keeps the existing ACL (EXECUTE for postgres and service_role only).

BEGIN;

ALTER TABLE public.user_roles
  ADD COLUMN IF NOT EXISTS signup_channel text
  CONSTRAINT user_roles_signup_channel_check
  CHECK (signup_channel IN ('fb', 'email', 'friend', 'other'));

COMMENT ON COLUMN public.user_roles.signup_channel IS
  'L-14: channel from ?ref= at signup (fb, email, friend, other). NULL = no ref, or a lead-id ref (that attribution lives in raw_user_meta_data->>''ref'', see 082). Written once by handle_new_user.';

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_channel text := lower(btrim(NEW.raw_user_meta_data->>'signup_channel'));
BEGIN
  INSERT INTO public.user_roles (user_id, role, signup_channel)
  VALUES (
    NEW.id,
    -- Signup metadata is client-controlled (supabase.auth.signUp options.data), so only the two
    -- self-serve roles are accepted. Anything else, 'admin' included, becomes 'seeker'.
    -- Before this, signUp({ data: { role: 'admin' } }) made the caller an admin (found 2026-12-13).
    CASE
      WHEN NEW.raw_user_meta_data->>'role' IN ('employer', 'seeker') THEN NEW.raw_user_meta_data->>'role'
      ELSE 'seeker'
    END,
    CASE
      WHEN nullif(v_channel, '') IS NULL THEN NULL
      WHEN v_channel IN ('fb', 'email', 'friend') THEN v_channel
      ELSE 'other'
    END
  );
  RETURN NEW;
END;
$function$;

COMMIT;
