import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sendOnceEmail } from '../_shared/notify.ts'
import { retryDeferredAlerts, runSeekerAlerts } from '../_shared/seekerAlerts.ts'
import { appUrl, C, escapeHtml, FONT, link, note, para, renderEmail, type RenderedEmail } from '../_shared/email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Operator alert destination. hello@ routes to the same inbox via Cloudflare,
// but sending Resend mail from hello@ TO hello@ invites loop/spam heuristics —
// deliver straight to the Gmail the routing lands on.
const OPERATOR_EMAIL = Deno.env.get('OPERATOR_EMAIL') ?? 'admin.topfarms@gmail.com'

// Defence-in-depth header validation (verify_jwt:false fn).
// Pattern: notify-job-filled:15,118-130 — guarded by tests/webhook-secret-presence.test.ts.
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET') ?? ''

// L-24: signs the one-click unsubscribe link in seeker alerts. Unset = no seeker alerts (fail
// closed: an alert without a working unsubscribe must not go out). The operator digest still sends.
const ALERT_UNSUBSCRIBE_SECRET = Deno.env.get('ALERT_UNSUBSCRIBE_SECRET') ?? ''

// ---------------------------------------------------------------------------
// Resend email helper (notify-job-filled:21-40)
// ---------------------------------------------------------------------------

// Sending lives in ../_shared/notify.ts now — audit F-19. The local sendEmail() that used to
// sit here sent whenever it was called, and `handle_job_activated` calls it whenever a job's
// status BECOMES 'active'. `paused` is employer-reachable, so pause -> resume re-sent this
// digest. It goes to the operator alone, so it was noise rather than harm — but it is the same
// defect as notify-job-filled's, and one of them lands on seekers.

// ---------------------------------------------------------------------------
// Operator match-list email. The shell is ../_shared/email.ts (W7-shell-16).
//
// The numeric score is shown on purpose: the only recipient is the operator
// (OPERATOR_EMAIL), never a worker (W7-match-digest-03). Do not reuse this body for
// seekers — workers never see a score.
// ---------------------------------------------------------------------------

interface MatchLine {
  score: number
  name: string
  email: string
  phone: string
  region: string
  roles: string
  /** The terms they asked for. 9 of the 23 corpus posts state these; nothing showed them. */
  terms: string
}

/** Legacy DB tokens ("farm_assistant") read badly; labels ("Farm Hand") pass through. */
function roleLabel(role: string): string {
  if (!role.includes('_')) return role
  const words = role.split('_').filter(Boolean).join(' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const cell = `padding:10px 8px;border-bottom:1px solid ${C.divider};font-family:${FONT};font-size:14px;line-height:20px;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;`
const head = `padding:8px;border-bottom:2px solid ${C.primaryDark};font-family:${FONT};font-size:13px;line-height:18px;font-weight:700;color:${C.muted};`

function matchesEmail(
  jobTitle: string,
  farmName: string,
  jobRegion: string,
  jobId: string,
  lines: MatchLine[],
): RenderedEmail {
  const n = `${lines.length} ${lines.length === 1 ? 'match' : 'matches'}`
  // Name and contact share a column so the table is three wide and fits a phone
  // without sideways scroll (W7-match-digest-02).
  const rows = lines
    .map(
      (m) => `
      <tr>
        <td class="tf-ink" style="${cell}color:${C.ink};font-weight:700;">${escapeHtml(m.score)}</td>
        <td class="tf-ink" style="${cell}color:${C.ink};"><strong>${escapeHtml(m.name)}</strong><br>${link(`mailto:${m.email}`, m.email)}<br>${escapeHtml(m.phone)}</td>
        <td class="tf-muted" style="${cell}color:${C.muted};">${escapeHtml(m.region)}<br>${escapeHtml(m.roles)}<br>${escapeHtml(m.terms)}</td>
      </tr>`,
    )
    .join('')

  return renderEmail(`${n}: ${jobTitle} at ${farmName} (${jobRegion})`, {
    preheader: `${n} for ${jobTitle} at ${farmName}. The list to email is inside.`,
    // The heading stays short; the employer-supplied title and farm go in the body,
    // where a 100-character title wraps as a sentence, not as a five-line heading
    // (W7-match-digest-04).
    heading: `${n} for a new listing`,
    body:
      para(`<strong>${escapeHtml(jobTitle)}</strong> at <strong>${escapeHtml(farmName)}</strong> just went live in <strong>${escapeHtml(jobRegion)}</strong>, and the match engine found ${lines.length === 1 ? 'a seeker' : 'seekers'} for it.`) +
      note('These people were promised an email when a matching job appears. This is the list to send it to.') +
      `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 24px;table-layout:fixed;">
      <tr>
        <th align="left" width="56" style="${head}">Score</th>
        <th align="left" style="${head}">Name and contact</th>
        <th align="left" style="${head}">Region, roles, terms</th>
      </tr>
      ${rows}
    </table>`,
    cta: { href: `${appUrl()}/jobs/${encodeURIComponent(jobId)}`, label: 'View the listing' },
    footer: escapeHtml('Internal operator alert, sent when a job goes live with matches.'),
  })
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (!WEBHOOK_SECRET) {
    console.error('notify-job-matches: WEBHOOK_SECRET unset — refusing to process')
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

    // Daily sweep (cron, migration 121): send the seeker alerts the email budget deferred.
    // Same secret as the webhook, so it needs no new auth path.
    if (payload?.retry === 'deferred_alerts') {
      const sweepClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      )
      const counts = await retryDeferredAlerts(sweepClient, { secret: ALERT_UNSUBSCRIBE_SECRET })
      return new Response(JSON.stringify({ retried: counts }), {
        status: counts ? 200 : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Guard: only process when a job becomes 'active' (INSERT as active, or
    // UPDATE transitioning to active). Mirrors the DB trigger's own condition.
    const record = payload.record
    const activated =
      record?.status === 'active' &&
      (payload.type === 'INSERT' ||
        (payload.type === 'UPDATE' && payload.old_record?.status !== 'active'))

    if (!activated) {
      return new Response(JSON.stringify({ skipped: true, reason: 'not an activation' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const jobId = record.id
    const jobTitle = record.title ?? 'a position'
    const jobRegion = record.region ?? 'Unknown region'

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    // Farm name for the subject lines (seeker alerts and the operator digest)
    const { data: employer } = await supabaseClient
      .from('employer_profiles')
      .select('farm_name')
      .eq('id', record.employer_id)
      .single()
    const farmName = employer?.farm_name ?? 'an employer'

    // ── L-24 seeker alerts ─────────────────────────────────────────────────────────────
    // First activation only; who is emailed is decided in _shared/seekerAlerts.ts. Never
    // throws, so a failure here never blocks the operator digest below.
    await runSeekerAlerts(supabaseClient, payload, {
      secret: ALERT_UNSUBSCRIBE_SECRET,
      farmName: employer?.farm_name ?? null,
    })

    // Match scores were written synchronously by job_match_rescore in the same
    // transaction that fired this webhook — they are committed by the time
    // pg_net delivers the request.
    const { data: matches, error: matchErr } = await supabaseClient
      .from('match_scores')
      .select('seeker_id, total_score, breakdown')
      .eq('job_id', jobId)
      .order('total_score', { ascending: false })
      .limit(100)

    if (matchErr) {
      console.error('Error querying match_scores:', matchErr)
      return new Response(JSON.stringify({ error: 'Failed to query match_scores' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Scoring v3 (migration 093) records DEALBREAKERS as `breakdown.gates`, applied
    // multiplicatively: a seeker who needs sponsorship on a non-sponsoring job, or who asked
    // for relief work on a permanent role, is not a low match — they are blocked. Emailing
    // the operator "here are your matches" with those names in it is worse than noise: these
    // people were promised an email when a MATCHING job appears, and a farm they cannot
    // legally take is not one. Rows scored before v3 carry no `gates` key and pass through.
    const blocked = (m: { breakdown?: { gates?: Record<string, boolean> } | null }) =>
      Object.values(m.breakdown?.gates ?? {}).some(Boolean)

    const eligible = (matches ?? []).filter((m) => !blocked(m))
    const excluded = (matches ?? []).length - eligible.length
    // Never a silent cap: a drop the operator cannot see reads as "nobody matched".
    if (excluded > 0) {
      console.log(`notify-job-matches: job=${jobId} excluded ${excluded} gate-blocked pair(s)`)
    }

    if (eligible.length === 0) {
      console.log(
        `notify-job-matches: job=${jobId} has 0 sendable matches ` +
          `(${(matches ?? []).length} matched, ${excluded} blocked) — nothing to send`,
      )
      return new Response(
        JSON.stringify({ skipped: true, reason: 'no matches', excluded, job_id: jobId }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Batch-fetch profiles and contacts (two queries, not 2N)
    const seekerIds = eligible.map((m) => m.seeker_id)
    const { data: profiles } = await supabaseClient
      .from('seeker_profiles')
      .select('id, user_id, region, role_type_pref, contract_type_pref')
      .in('id', seekerIds)
    const profileById = new Map((profiles ?? []).map((p) => [p.id, p]))

    const userIds = (profiles ?? []).map((p) => p.user_id).filter(Boolean)
    const { data: contacts } = await supabaseClient
      .from('seeker_contacts')
      .select('user_id, first_name, last_name, email, phone')
      .in('user_id', userIds)
    const contactByUserId = new Map((contacts ?? []).map((c) => [c.user_id, c]))

    const lines: MatchLine[] = eligible.map((m) => {
      const profile = profileById.get(m.seeker_id)
      const contact = profile ? contactByUserId.get(profile.user_id) : undefined
      const name =
        [contact?.first_name, contact?.last_name].filter(Boolean).join(' ') || '(no name on file)'
      return {
        score: m.total_score,
        name,
        email: contact?.email ?? '(no email on file)',
        phone: contact?.phone ?? '(no phone on file)',
        region: profile?.region ?? 'region not stated',
        roles: (profile?.role_type_pref ?? []).map(roleLabel).join(', ') || 'roles not stated',
        // The DB tokens read badly in an email — nobody in these posts writes "casual", they
        // write "relief". Mirrors CONTRACT_TYPE_PREFS in src/lib/constants.ts.
        terms:
          (profile?.contract_type_pref ?? [])
            .map((t: string) =>
              t === 'casual' ? 'Casual, relief or part-time' : t === 'contract' ? 'Fixed term' : 'Permanent',
            )
            .join(' · ') || 'terms not stated',
      }
    })

    const email = matchesEmail(jobTitle, farmName, jobRegion, jobId, lines)
    // One digest per job, whatever the status does afterwards. Keyed on the job rather than on
    // the match set on purpose: if a new seeker matches later, the RIGHT answer is a new kind of
    // email about that seeker, not a re-send of the whole list with one line added.
    const result = await sendOnceEmail(supabaseClient, {
      kind: 'job_match_digest',
      subjectId: jobId,
      recipient: OPERATOR_EMAIL,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })

    console.log(
      `notify-job-matches: job=${jobId}, matches=${lines.length}, blocked=${excluded}, outcome=${result.outcome}`,
    )

    return new Response(
      JSON.stringify({
        sent: result.outcome === 'sent' ? 1 : 0,
        outcome: result.outcome,
        matches: lines.length,
        excluded,
        job_id: jobId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error) {
    console.error('Unexpected error in notify-job-matches:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
