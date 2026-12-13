// L-24 one-click unsubscribe from seeker job alerts. The link in every alert carries a signed
// per-seeker token (_shared/seekerAlerts.ts); opening it sets job_alert_consent = false with no
// sign-in. verify_jwt = false (config.toml): the token IS the auth, checked by
// verifyUnsubscribeToken inside handleUnsubscribe. GET is the link. POST is accepted too, ready
// for a List-Unsubscribe header, which sendOnceEmail does not send yet.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleUnsubscribe } from '../_shared/seekerAlerts.ts'

const ALERT_UNSUBSCRIBE_SECRET = Deno.env.get('ALERT_UNSUBSCRIBE_SECRET') ?? ''

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }
  const token = new URL(req.url).searchParams.get('token')
  const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  return await handleUnsubscribe(client, token, ALERT_UNSUBSCRIBE_SECRET)
})
