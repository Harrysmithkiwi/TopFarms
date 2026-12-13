// ============================================================
// send-document-status-email — Phase 21 Track B (plan 21-06)
//
// Sends a transactional email to the seeker after admin takes an action on
// their uploaded document (approve / reject / request-more-info).
//
// Triggered from the /admin/documents queue page (Wave 5 plan 21-07) after a
// successful admin RPC call (admin_approve_document, admin_reject_document,
// admin_request_more_info). Best-effort by design: invocation failure does
// NOT roll back the admin RPC — the queue page catches the error and toasts
// a warning but proceeds, because the canonical state change is already
// committed at the DB layer (RPC + admin_audit_log row).
//
// Auth gates (defence-in-depth):
//   1. verify_jwt: true (gateway upstream) — see supabase/config.toml entry
//      `[functions.send-document-status-email]`. Admin caller has a valid
//      user JWT; gateway validates signature before this handler runs.
//   2. BFIX-05 gateway-trust JWT decode (CLAUDE.md (Supabase, verify_jwt)) — atob decode, validate
//      payload.aud === 'authenticated'. Do NOT call adminClient.auth.getUser
//      (rejects valid ES256 tokens on service-role-keyed clients).
//   3. user_roles.role === 'admin' check (only admin invokes this fn).
//
// NOTE: A shared-header secret gate was considered for defence-in-depth
// (matching send-followup-emails / notify-job-filled), but those functions
// have verify_jwt = false (pg_cron caller, no JWT context) — different threat
// model. This fn has verify_jwt = true and is invoked from the admin browser
// via supabase.functions.invoke, where the gateway already validates the user
// JWT and the admin role check below is the load-bearing gate. A browser-side
// shared secret cannot live safely in the admin SPA without defeating its
// purpose, so we rely on (1) + (3) above. Locked in plan 21-07.
//
// Best-effort failure modes (200 responses so admin RPC isn't rolled back):
//   - RESEND_API_KEY unset → returns 200 { skipped: true, reason: 'no_resend_key' }
//     so the admin action path succeeds even if email infra is unconfigured.
//     Matches Phase 15 MAIL-02 partial-close discipline (CLAUDE.md (Ground rules)) — deploy
//     + secret-set are decoupled, and missing secret should not break admin UX.
//
// Hard failure modes:
//   - Missing/invalid Authorization → 401
//   - Invalid JSON body / missing fields / unknown action → 400
//   - Caller not admin → 403
//   - DB lookup error → 500
//   - Resend API error (key set but send failed) → 500
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { escapeHtml } from '../_shared/email.ts'
import {
  appUrl,
  note,
  para,
  renderEmail,
  standardFooter,
  wrapToken,
  type RenderedEmail,
} from '../_shared/email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') ?? 'TopFarms <hello@topfarms.co.nz>'

type DocAction = 'approved' | 'rejected' | 'needs_resubmission'

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// ---------------------------------------------------------------------------
// Resend email helper
// ---------------------------------------------------------------------------

async function sendEmail(to: string, { subject, html, text }: RenderedEmail): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.warn('send-document-status-email: RESEND_API_KEY not set — skipping send to', to)
    return false
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, html, text }),
  })
  if (!res.ok) {
    const error = await res.text()
    console.error(`send-document-status-email: Resend error for ${to}: ${error}`)
    return false
  }
  return true
}

// ---------------------------------------------------------------------------
// Three templates: approved / rejected (with reason) / needs_resubmission.
// One shell for every email: ../_shared/email.ts (W7-shell-16). Filenames and the
// admin's reason are escaped and wrapped so a long unbroken token cannot widen the
// card (W7-doc-status-01/02). Subjects share one form, no suffix (W7-doc-status-03).
// ---------------------------------------------------------------------------

const documentsCta = (label: string) => ({ href: `${appUrl()}/dashboard/seeker/documents`, label })
const FOOTER = standardFooter('You received this because you uploaded a document on TopFarms.')
const file = (filename: string) => `<strong>${wrapToken(escapeHtml(filename))}</strong>`

function approvedTemplate(filename: string): RenderedEmail {
  return renderEmail('Your document has been verified', {
    preheader: 'Employers viewing your applications now see it as verified.',
    heading: 'Your document has been verified',
    body:
      para(`Our team has reviewed and approved ${file(filename)}.`) +
      note('Employers viewing your applications now see a Documents Verified badge on your profile.'),
    cta: documentsCta('View my documents'),
    footer: FOOTER,
  })
}

function rejectedTemplate(filename: string, reason: string): RenderedEmail {
  return renderEmail('Your document was not accepted', {
    preheader: "Here's why, and how to upload a replacement.",
    heading: 'Your document was not accepted',
    body:
      para(`Our team has reviewed ${file(filename)} but couldn't accept it.`) +
      para(`<strong>Reason:</strong> ${wrapToken(escapeHtml(reason))}`) +
      note("Upload a replacement when you're ready."),
    cta: documentsCta('Upload a replacement'),
    footer: FOOTER,
  })
}

function needsResubmissionTemplate(filename: string): RenderedEmail {
  return renderEmail('Please re-upload your document', {
    preheader: 'Our team would like a fresh copy.',
    heading: 'Please re-upload your document',
    body:
      para(`Our team has reviewed ${file(filename)} and would like you to upload a fresh copy.`) +
      note('This is sometimes needed when the file is unclear, the wrong page is captured, or details have changed since your original upload.'),
    cta: documentsCta('Upload again'),
    footer: FOOTER,
  })
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  // Gate 1: BFIX-05 gateway-trust JWT decode (CLAUDE.md (Supabase, verify_jwt); NO auth.getUser).
  // verify_jwt: true in config.toml means the gateway has already validated
  // the signature upstream. Decode locally for `sub`; validate audience.
  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401)
  }
  let callerUserId: string
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.aud !== 'authenticated') {
      throw new Error('Token audience is not user-scoped')
    }
    callerUserId = payload.sub
    if (!callerUserId || typeof callerUserId !== 'string') {
      throw new Error('Missing or invalid sub claim')
    }
  } catch (e) {
    console.error('send-document-status-email: JWT decode failed', e)
    return jsonResponse({ error: 'Invalid auth token' }, 401)
  }

  // Body validation — { document_id, action, rejection_reason? }
  let body: { document_id?: string; action?: DocAction; rejection_reason?: string } = {}
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }
  const { document_id, action, rejection_reason } = body
  if (!document_id || !action) {
    return jsonResponse({ error: 'document_id and action are required' }, 400)
  }
  if (!['approved', 'rejected', 'needs_resubmission'].includes(action)) {
    return jsonResponse({ error: `Invalid action: ${action}` }, 400)
  }
  if (action === 'rejected' && (!rejection_reason || rejection_reason.trim().length === 0)) {
    return jsonResponse({ error: 'rejection_reason is required when action=rejected' }, 400)
  }

  // Gate 2: admin role check via user_roles (canonical role gate; no auth.getUser).
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  const { data: roleRow, error: roleErr } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', callerUserId)
    .maybeSingle()
  if (roleErr) {
    console.error('send-document-status-email: user_roles lookup failed', roleErr)
    return jsonResponse({ error: 'Internal error' }, 500)
  }
  if (roleRow?.role !== 'admin') {
    return jsonResponse({ error: 'Caller is not an admin' }, 403)
  }

  // Fetch document + linked seeker_profiles.user_id (for email lookup).
  const { data: docRow, error: docErr } = await adminClient
    .from('seeker_documents')
    .select('id, filename, seeker_id, seeker_profiles!inner(id, user_id)')
    .eq('id', document_id)
    .maybeSingle()
  if (docErr) {
    console.error('send-document-status-email: seeker_documents lookup failed', docErr)
    return jsonResponse({ error: 'Internal error' }, 500)
  }
  if (!docRow) {
    return jsonResponse({ error: 'Document not found' }, 404)
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sp = (docRow as any).seeker_profiles as { id: string; user_id: string } | null
  if (!sp?.user_id) {
    console.error('send-document-status-email: seeker_profiles missing for doc', document_id)
    return jsonResponse({ error: 'Seeker profile missing' }, 500)
  }

  // Prefer seeker_contacts.email (operator-curated), fallback to auth.users.email.
  // NOTE: auth.admin.getUserById is a data fetch on a service-role-keyed client
  // (NOT JWT validation) — the BFIX-05 audit precedent (Phase 15) explicitly
  // allows this. The gateway-trust prohibition is on auth.getUser(token).
  const { data: contactRow } = await adminClient
    .from('seeker_contacts')
    .select('email')
    .eq('seeker_id', sp.id)
    .maybeSingle()
  let toEmail: string | null = contactRow?.email ?? null
  if (!toEmail) {
    const { data: userRow } = await adminClient.auth.admin.getUserById(sp.user_id)
    toEmail = userRow?.user?.email ?? null
  }
  if (!toEmail) {
    console.error('send-document-status-email: no email found for seeker', sp.user_id)
    return jsonResponse({ error: 'Seeker email missing' }, 500)
  }

  // RESEND_API_KEY unset → skip without failing (best-effort design; admin RPC
  // already succeeded at this point, so we don't want the email layer to
  // surface as a hard error in the admin queue UI).
  if (!RESEND_API_KEY) {
    return jsonResponse(
      {
        skipped: true,
        reason: 'no_resend_key',
        action,
        document_id,
      },
      200,
    )
  }

  // Build + send template
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filename = ((docRow as any).filename as string | null) ?? 'your document'
  let tpl: RenderedEmail
  if (action === 'approved') {
    tpl = approvedTemplate(filename)
  } else if (action === 'rejected') {
    tpl = rejectedTemplate(filename, rejection_reason!.trim())
  } else {
    tpl = needsResubmissionTemplate(filename)
  }

  const ok = await sendEmail(toEmail, tpl)
  return jsonResponse(
    {
      sent: ok,
      action,
      document_id,
    },
    ok ? 200 : 500,
  )
})
