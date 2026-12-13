// L-24 unsubscribe from seeker job alerts. The alert's link opens the app page
// /alerts/unsubscribe, whose button POSTs { token } here; the page works signed out.
// verify_jwt = false (config.toml): the signed per-seeker token IS the auth, checked by
// verifyUnsubscribeToken. Only POST changes consent; GET changes nothing (mail scanners
// pre-open links). All of it lives in handleUnsubscribeRequest, which vitest runs.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleUnsubscribeRequest } from '../_shared/seekerAlerts.ts'

const ALERT_UNSUBSCRIBE_SECRET = Deno.env.get('ALERT_UNSUBSCRIBE_SECRET') ?? ''

Deno.serve(async (req) => {
  const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  return await handleUnsubscribeRequest(req, client, ALERT_UNSUBSCRIBE_SECRET)
})
