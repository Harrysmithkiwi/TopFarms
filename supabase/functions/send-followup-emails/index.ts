import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  employerDay7,
  employerDay14,
  seekerDay7,
  seekerDay14,
  type EmployerFollowup,
  type SeekerFollowup,
} from './templates.ts'
import type { RenderedEmail } from '../_shared/email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') ?? 'TopFarms <hello@topfarms.co.nz>'

// Phase 18.1 #3 — defence-in-depth header validation (verify_jwt:false fn).
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET') ?? ''

// ---------------------------------------------------------------------------
// Resend email helper
// ---------------------------------------------------------------------------

async function sendEmail(to: string, { subject, html, text }: RenderedEmail): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.error('RESEND_API_KEY not set — skipping email to', to)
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
    console.error(`Resend error for ${to}: ${error}`)
    return false
  }
  return true
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  // Handle OPTIONS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Defence-in-depth: validate X-Webhook-Secret (Phase 18.1 #15).
  if (!WEBHOOK_SECRET) {
    console.error('send-followup-emails: WEBHOOK_SECRET unset — refusing to process')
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
    // Create Supabase service role client (bypasses RLS for server-side operations)
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    let day7Sent = 0
    let day14Sent = 0

    // -------------------------------------------------------------------------
    // Day 7 follow-ups
    // -------------------------------------------------------------------------

    const { data: day7Rows, error: d7Err } = await supabaseClient
      .from('placement_fees')
      .select('id, application_id, job_id, employer_id, seeker_id')
      .eq('followup_7d_due', true)
      .eq('followup_7d_sent', false)
      .is('confirmed_at', null)

    if (d7Err) {
      console.error('Error querying day7 follow-ups:', d7Err)
    } else {
      for (const row of day7Rows ?? []) {
        const { emailSent } = await processFollowup({
          supabaseClient,
          row,
          day: 7,
          employerEmail: employerDay7,
          seekerEmail: seekerDay7,
        })
        if (emailSent) {
          // Mark sent and clear due flag
          const { error: updateErr } = await supabaseClient
            .from('placement_fees')
            .update({ followup_7d_sent: true, followup_7d_due: false })
            .eq('id', row.id)
          if (updateErr) {
            console.error(`Failed to mark day7 sent for placement_fee ${row.id}:`, updateErr)
          } else {
            day7Sent++
          }
        }
      }
    }

    // -------------------------------------------------------------------------
    // Day 14 follow-ups
    // -------------------------------------------------------------------------

    const { data: day14Rows, error: d14Err } = await supabaseClient
      .from('placement_fees')
      .select('id, application_id, job_id, employer_id, seeker_id')
      .eq('followup_14d_due', true)
      .eq('followup_14d_sent', false)
      .is('confirmed_at', null)

    if (d14Err) {
      console.error('Error querying day14 follow-ups:', d14Err)
    } else {
      for (const row of day14Rows ?? []) {
        const { emailSent } = await processFollowup({
          supabaseClient,
          row,
          day: 14,
          employerEmail: employerDay14,
          seekerEmail: seekerDay14,
        })
        if (emailSent) {
          // Mark sent and clear due flag
          const { error: updateErr } = await supabaseClient
            .from('placement_fees')
            .update({ followup_14d_sent: true, followup_14d_due: false })
            .eq('id', row.id)
          if (updateErr) {
            console.error(`Failed to mark day14 sent for placement_fee ${row.id}:`, updateErr)
          } else {
            day14Sent++
          }
        }
      }
    }

    return new Response(JSON.stringify({ day7_sent: day7Sent, day14_sent: day14Sent }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Unexpected error in send-followup-emails:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

// ---------------------------------------------------------------------------
// Shared follow-up processing logic
// ---------------------------------------------------------------------------

interface FollowupRow {
  id: string
  application_id: string
  job_id: string
  employer_id: string
  seeker_id: string
}

interface ProcessFollowupArgs {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseClient: any
  row: FollowupRow
  day: 7 | 14
  employerEmail: EmployerFollowup
  seekerEmail: SeekerFollowup
}

async function processFollowup({
  supabaseClient,
  row,
  employerEmail: renderEmployer,
  seekerEmail: renderSeeker,
}: ProcessFollowupArgs): Promise<{ emailSent: boolean }> {
  // Fetch job details
  const { data: job } = await supabaseClient
    .from('jobs')
    .select('title')
    .eq('id', row.job_id)
    .single()

  // Fetch employer profile
  const { data: employer } = await supabaseClient
    .from('employer_profiles')
    .select('farm_name, user_id')
    .eq('id', row.employer_id)
    .single()

  // Fetch seeker profile
  const { data: seeker } = await supabaseClient
    .from('seeker_profiles')
    .select('region, user_id')
    .eq('id', row.seeker_id)
    .single()

  if (!employer || !seeker || !job) {
    console.error(`Missing required data for placement_fee ${row.id} — skipping`)
    return { emailSent: false }
  }

  // Fetch employer email via admin API (auth.users not exposed via regular queries)
  const { data: empUserData } = await supabaseClient.auth.admin.getUserById(employer.user_id ?? '')
  const employerEmail = empUserData?.user?.email

  // Fetch seeker email from seeker_contacts (service role bypasses RLS)
  const { data: seekerContact } = await supabaseClient
    .from('seeker_contacts')
    .select('email')
    .eq('user_id', seeker.user_id ?? '')
    .maybeSingle()
  const seekerEmail = seekerContact?.email

  // Nulls stay null: the templates word their own fallbacks (W7-followup-02/03).
  const farmName: string | null = employer.farm_name ?? null
  const jobTitle: string | null = job.title ?? null

  let atLeastOneSent = false

  // Send employer email
  if (employerEmail) {
    const sent = await sendEmail(employerEmail, renderEmployer(farmName, jobTitle, row.job_id))
    if (sent) atLeastOneSent = true
  } else {
    console.warn(
      `No employer email found for placement_fee ${row.id} (employer_id=${row.employer_id})`,
    )
  }

  // Send seeker email
  if (seekerEmail) {
    const sent = await sendEmail(seekerEmail, renderSeeker(farmName, jobTitle))
    if (sent) atLeastOneSent = true
  } else {
    console.warn(`No seeker email found for placement_fee ${row.id} (seeker_id=${row.seeker_id})`)
  }

  return { emailSent: atLeastOneSent }
}
