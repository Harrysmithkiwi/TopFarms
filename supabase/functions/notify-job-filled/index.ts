import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sendOnceEmail } from '../_shared/notify.ts'
import { emailWrapper, jobFilledEmailBody } from './template.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Phase 18.1 #3 — defence-in-depth header validation (verify_jwt:false fn).
// Pattern: get-resend-stats:27,43-49 (production precedent). Plain !== comparator
// matches that precedent — see 18.1-RESEARCH §Pattern 3 explicit note.
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET') ?? ''

// ---------------------------------------------------------------------------
// Sending lives in ../_shared/notify.ts now — audit F-19.
//
// The local sendEmail() that used to sit here would send whenever it was called, and
// `handle_job_filled` calls it whenever a job's status BECOMES 'filled'. An employer who fills
// a job, reopens it because the hire fell through, and fills it again therefore emailed every
// unresolved applicant "this job has been filled" a second time — and nothing recorded the
// first send, so nothing could tell. RESEND_API_KEY and FROM_EMAIL are read there too.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Defence-in-depth: validate X-Webhook-Secret (Phase 18.1 #15).
  // Mirrors get-resend-stats:43-49 precedent.
  if (!WEBHOOK_SECRET) {
    console.error('notify-job-filled: WEBHOOK_SECRET unset — refusing to process')
    return new Response(JSON.stringify({ error: 'Server misconfigured (secret unset)' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  if (req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const payload = await req.json()

    // Guard: only process when status transitions TO 'filled'
    if (
      payload.type !== 'UPDATE' ||
      payload.old_record?.status === 'filled' ||
      payload.record?.status !== 'filled'
    ) {
      return new Response(JSON.stringify({ skipped: true, reason: 'not a filled transition' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const filledJobId = payload.record.id
    const employerId = payload.record.employer_id

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    // Fetch job title
    const { data: job } = await supabaseClient
      .from('jobs')
      .select('title')
      .eq('id', filledJobId)
      .single()
    const jobTitle = job?.title ?? 'a position'

    // Fetch farm name
    const { data: employer } = await supabaseClient
      .from('employer_profiles')
      .select('farm_name')
      .eq('id', employerId)
      .single()
    const farmName = employer?.farm_name ?? 'The employer'

    // Fetch unresolved applicants (MUST match domain.ts ACTIVE_STATUSES)
    const NOTIFY_STATUSES = ['applied', 'review', 'interview', 'shortlisted', 'offered']
    const { data: applications, error: appErr } = await supabaseClient
      .from('applications')
      .select('id, seeker_id')
      .eq('job_id', filledJobId)
      .in('status', NOTIFY_STATUSES)

    if (appErr) {
      console.error('Error querying applications:', appErr)
      return new Response(JSON.stringify({ error: 'Failed to query applications' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let sent = 0
    let alreadySent = 0
    let failed = 0

    for (const app of applications ?? []) {
      // Get seeker user_id from seeker_profiles
      const { data: seekerProfile } = await supabaseClient
        .from('seeker_profiles')
        .select('user_id')
        .eq('id', app.seeker_id)
        .single()

      if (!seekerProfile?.user_id) {
        console.warn(`No seeker profile found for seeker_id ${app.seeker_id} — skipping`)
        failed++
        continue
      }

      // Get seeker email from seeker_contacts
      const { data: seekerContact } = await supabaseClient
        .from('seeker_contacts')
        .select('email')
        .eq('user_id', seekerProfile.user_id)
        .maybeSingle()
      const seekerEmail = seekerContact?.email

      if (!seekerEmail) {
        console.warn(`No email found for seeker ${app.seeker_id} — skipping`)
        failed++
        continue
      }

      const subject = `Update on your application — ${jobTitle} at ${farmName}`

      // Keyed on (job, applicant): a second applicant on the same job is a different email, and
      // the same applicant on the same job never is — however many times the status flips.
      const result = await sendOnceEmail(supabaseClient, {
        kind: 'job_filled',
        subjectId: filledJobId,
        recipient: seekerEmail,
        subject,
        html: emailWrapper(jobFilledEmailBody(jobTitle, farmName)),
      })
      if (result.outcome === 'sent') sent++
      // A duplicate is a SUCCESS — the applicant already heard from us. Counting it as a
      // failure would make a correctly-suppressed re-fire look like an outage.
      else if (result.outcome === 'duplicate') alreadySent++
      else failed++
    }

    console.log(
      `notify-job-filled: job=${filledJobId}, sent=${sent}, already_sent=${alreadySent}, failed=${failed}`,
    )

    return new Response(JSON.stringify({ sent, already_sent: alreadySent, failed, job_id: filledJobId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Unexpected error in notify-job-filled:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
