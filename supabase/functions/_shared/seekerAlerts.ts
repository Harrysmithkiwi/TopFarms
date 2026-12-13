// Seeker job alerts — L-24 (rulings Q29, Q47, Q48, Q55; A3).
//
// A3: consent, the signed unsubscribe token and the send-once guard live here, in `_shared`, so
// every later seeker email reuses them instead of re-deriving them. Pure TS (WebCrypto, no Deno
// or remote imports) so vitest exercises the real branches, same as email.ts and notify.ts.
//
// Who gets an alert: a seeker whose `job_alert_consent` is true AND who matches the job at
// Strong or Good. The band arrives as a WORD from SQL (`job_alert_candidates`, migration 116,
// built on L-10's match_band); the number never reaches this module, so it cannot reach an inbox.
//
// When: only on a job's FIRST activation (insert as active, or draft -> active). A resume,
// relist or re-activation sends nothing (Q55: a seeker who joined after the job went live is not
// told about it, and send-once alone would not stop that, because they have no claim row yet).
// Per (seeker, job) send-once still guards pg_net delivering the same webhook twice.

import { DEFERRED_ERROR, sendOnceEmail, type SendOutcome } from './notify.ts'
import { appUrl, esc, link, note, para, renderEmail, type RenderedEmail } from './email.ts'

/** notification_sends.kind for these emails. One row per (job, recipient). */
export const ALERT_KIND = 'seeker_job_alert'

/** Bump to refuse every token issued so far (e.g. after a leak). Rotating the secret does too. */
export const TOKEN_VERSION = 'v1'

export interface AlertCandidate {
  seeker_id: string
  email: string | null
  first_name: string | null
  band: string
  job_alert_consent: boolean | null
}

// ── consent ──────────────────────────────────────────────────────────────────────────────

/** The one consent check for seeker email. Only an explicit true counts (Q29, Q47). */
export function hasAlertConsent(c: { job_alert_consent: boolean | null }): boolean {
  return c.job_alert_consent === true
}

const ALERT_BANDS = new Set(['strong', 'good'])

export function isAlertable(c: AlertCandidate): boolean {
  return hasAlertConsent(c) && ALERT_BANDS.has(c.band) && !!c.email
}

interface JobWebhook {
  type?: string
  record?: { status?: string } | null
  old_record?: { status?: string } | null
}

/** True only when the job goes live for the first time. Resume (paused), relist (expired) and
 *  re-open (filled) are not first activations. */
export function isFirstActivation(p: JobWebhook): boolean {
  if (p.record?.status !== 'active') return false
  if (p.type === 'INSERT') return true
  return p.type === 'UPDATE' && p.old_record?.status === 'draft'
}

// ── signed unsubscribe token ────────────────────────────────────────────────────────────
//
// `v1.<seeker uuid>.<base64url HMAC-SHA256 of "v1.<seeker uuid>">`. No expiry on purpose: an
// unsubscribe link in a year-old email must still work. Old tokens are refused by version.
// crypto.subtle.verify compares in constant time.

const enc = new TextEncoder()
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function hmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage])
}

function toB64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromB64url(s: string): ArrayBuffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return null
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
    const buf = new ArrayBuffer(bin.length)
    const view = new Uint8Array(buf)
    for (let i = 0; i < bin.length; i++) view[i] = bin.charCodeAt(i)
    return buf
  } catch {
    return null
  }
}

export async function signUnsubscribeToken(seekerId: string, secret: string): Promise<string> {
  if (!secret) throw new Error('unsubscribe secret unset')
  const msg = `${TOKEN_VERSION}.${seekerId}`
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), enc.encode(msg))
  return `${msg}.${toB64url(sig)}`
}

/** The seeker id the token was issued for, or null for a forged, malformed or old token. */
export async function verifyUnsubscribeToken(token: unknown, secret: string): Promise<string | null> {
  if (!secret || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [version, seekerId, sigText] = parts
  if (version !== TOKEN_VERSION || !UUID_RE.test(seekerId)) return null
  const sig = fromB64url(sigText)
  if (!sig) return null
  const ok = await crypto.subtle.verify(
    'HMAC',
    await hmacKey(secret, 'verify'),
    sig,
    enc.encode(`${version}.${seekerId}`),
  )
  return ok ? seekerId : null
}

/** The app page with the Stop button (src/pages/alerts/AlertUnsubscribe.tsx). Never the function
 *  itself: mail scanners pre-open links, and a GET that unsubscribed would turn alerts off for
 *  seekers who never clicked. The token starts `v1.`, so no `=` + two hex digits follows `token`
 *  and the quoted-printable double-decode that broke ConfirmEmail's links cannot bite. */
export function unsubscribeUrl(token: string): string {
  return `${appUrl()}/alerts/unsubscribe?token=${encodeURIComponent(token)}`
}

// ── unsubscribe ─────────────────────────────────────────────────────────────────────────

interface UnsubscribeClient {
  from(table: string): {
    update(values: Record<string, unknown>): {
      eq(column: string, value: string): PromiseLike<{ error: unknown }>
    }
  }
}

// CORS for the app origin only. The token is the auth, so this is not a security boundary;
// it keeps the endpoint to the one page that calls it.
function cors(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': appUrl(),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

const TEXT = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }

/**
 * Turn job alerts off for the seeker the token names. No sign-in. Plain text because Supabase
 * rewrites text/html from a function GET to text/plain anyway.
 *
 * The same answer whether or not the seeker row exists, so a token cannot probe for accounts.
 * The update goes through stamp_job_alert_consent (111), which records when it changed.
 */
export async function handleUnsubscribe(
  client: UnsubscribeClient,
  token: unknown,
  secret: string,
): Promise<Response> {
  if (!secret) {
    console.error('alert-unsubscribe: ALERT_UNSUBSCRIBE_SECRET unset — refusing')
    return new Response('Unsubscribe is unavailable right now. Reply to any TopFarms email and we will turn alerts off for you.', { status: 503, headers: { ...TEXT, ...cors() } })
  }
  const seekerId = await verifyUnsubscribeToken(token, secret)
  if (!seekerId) {
    return new Response('This unsubscribe link is not valid. You can turn job alerts off in your TopFarms profile settings.', { status: 400, headers: { ...TEXT, ...cors() } })
  }
  const { error } = await client.from('seeker_profiles').update({ job_alert_consent: false }).eq('id', seekerId)
  if (error) {
    console.error('alert-unsubscribe: update failed', error)
    return new Response('Something went wrong. Please try the link again in a minute.', { status: 500, headers: { ...TEXT, ...cors() } })
  }
  return new Response(
    `You're unsubscribed. TopFarms won't email you when a new job matches you.\n\nChanged your mind? Turn job alerts back on in your profile settings at ${appUrl()}.`,
    { status: 200, headers: { ...TEXT, ...cors() } },
  )
}

/**
 * The function's whole request handler. Only POST changes anything: the token comes from the
 * JSON body `{ token }`, with `?token=` as a fallback. GET answers 405 with a pointer to the
 * page and changes nothing, so a scanner opening the link is harmless.
 */
export async function handleUnsubscribeRequest(
  req: Request,
  client: UnsubscribeClient,
  secret: string,
): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() })
  if (req.method !== 'POST') {
    return new Response(
      `Nothing has changed. To stop job alert emails, open the link in your email and press the button: ${appUrl()}/alerts/unsubscribe`,
      { status: 405, headers: { ...TEXT, ...cors(), Allow: 'POST, OPTIONS' } },
    )
  }
  let token: unknown = null
  try {
    token = ((await req.json()) as { token?: unknown } | null)?.token ?? null
  } catch {
    // No or non-JSON body: fall through to the query string.
  }
  token ??= new URL(req.url).searchParams.get('token')
  return await handleUnsubscribe(client, token, secret)
}

// ── the email ───────────────────────────────────────────────────────────────────────────

const BAND_WORD: Record<string, string> = { strong: 'Strong match', good: 'Good match' }

export function jobAlertEmail(a: {
  firstName: string | null
  band: string
  jobId: string
  jobTitle: string | null
  farmName: string | null
  region: string | null
  unsubscribeHref: string
}): RenderedEmail {
  const band = BAND_WORD[a.band] ?? 'Match'
  const title = a.jobTitle ?? 'A new job'
  const farm = a.farmName ?? 'a farm'
  const where = a.region ? ` in ${a.region}` : ''
  return renderEmail(`A new job matches you: ${title} at ${farm}`, {
    preheader: `${band}: ${title} at ${farm}${where}.`,
    heading: 'A new job matches you',
    body:
      para(`Hi ${esc(a.firstName?.trim() || 'there')},`) +
      para(`<strong>${esc(title)}</strong> at <strong>${esc(farm)}</strong>${esc(where)} has just gone live, and it's a <strong>${esc(band)}</strong> for you.`) +
      note('Have a look and apply if it suits.'),
    cta: { href: `${appUrl()}/jobs/${encodeURIComponent(a.jobId)}`, label: 'Find work' },
    footer:
      `${esc('You get these emails because you asked TopFarms to tell you when a new job matches you.')} ` +
      link(a.unsubscribeHref, 'Unsubscribe from job alerts'),
  })
}

// ── sending ─────────────────────────────────────────────────────────────────────────────

const SEND_PAUSE_MS = 600
const pause = (ms: number) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve())

/**
 * Email every alertable candidate once for this job. Returns a count per outcome, plus
 * `skipped` for candidates who were not alertable.
 *
 * ponytail: sequential, one Resend call per seeker. A Resend 429 marks that send failed and,
 * because only first activation sends, it is not retried. Batch or queue when a job matches
 * more seekers than Resend's rate limit allows.
 */
export async function sendJobAlerts(
  client: Parameters<typeof sendOnceEmail>[0],
  a: {
    job: { id: string; title: string | null; region: string | null }
    farmName: string | null
    candidates: AlertCandidate[]
    secret: string
    /** Gap between sends; Resend's default limit is 2 requests a second. Tests pass 0. */
    pauseMs?: number
  },
): Promise<Record<SendOutcome | 'skipped', number>> {
  const counts: Record<SendOutcome | 'skipped', number> = { sent: 0, duplicate: 0, failed: 0, claim_error: 0, deferred: 0, skipped: 0 }
  let sent = 0
  for (const c of a.candidates) {
    if (!isAlertable(c)) {
      counts.skipped++
      continue
    }
    const token = await signUnsubscribeToken(c.seeker_id, a.secret)
    const email = jobAlertEmail({
      firstName: c.first_name,
      band: c.band,
      jobId: a.job.id,
      jobTitle: a.job.title,
      farmName: a.farmName,
      region: a.job.region,
      unsubscribeHref: unsubscribeUrl(token),
    })
    const send = () =>
      sendOnceEmail(client, {
        kind: ALERT_KIND,
        subjectId: a.job.id,
        recipient: c.email as string,
        subject: email.subject,
        html: email.html,
        text: email.text,
      })
    // Only first activation alerts, so a failed send is never retried later. A failure releases
    // its claim (notification_sends_claim_key is partial on failed_at IS NULL), so one paced
    // retry here is safe. ponytail: one retry and a fixed pace; a queue if pilot volume outgrows it.
    // A deferral (daily budget, _shared/notify.ts) calls no provider, so it needs no pause and no
    // retry here: the daily sweep, retryDeferredAlerts, sends it on a later day.
    if (sent > 0) await pause(a.pauseMs ?? SEND_PAUSE_MS)
    let r = await send()
    if (r.outcome === 'failed') {
      await pause((a.pauseMs ?? SEND_PAUSE_MS) * 3)
      r = await send()
    }
    if (r.outcome !== 'deferred') sent++
    counts[r.outcome]++
  }
  return counts
}

interface AlertClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>
}

/**
 * The whole seeker-alert step for one job webhook, as notify-job-matches runs it.
 *
 * First activation only (draft -> active, or inserted active): a resumed or relisted job alerts
 * nobody, including seekers who joined since it first went live (Q55). An unset secret sends
 * nothing (an alert without a working unsubscribe must not go out). Never throws: the caller's
 * operator digest must not depend on this step. Returns null when nothing was attempted.
 */
export async function runSeekerAlerts(
  client: AlertClient & Parameters<typeof sendOnceEmail>[0],
  payload: JobWebhook & { record?: { id?: string; title?: string | null; region?: string | null } | null },
  a: { secret: string; farmName: string | null },
): Promise<Record<SendOutcome | 'skipped', number> | null> {
  if (!isFirstActivation(payload)) return null
  const jobId = payload.record?.id
  if (!jobId) return null
  if (!a.secret) {
    console.error('seekerAlerts: ALERT_UNSUBSCRIBE_SECRET unset — seeker alerts NOT sent')
    return null
  }
  try {
    const { data, error } = await client.rpc('job_alert_candidates', { p_job_id: jobId })
    if (error) {
      console.error('seekerAlerts: job_alert_candidates failed — seeker alerts NOT sent', error)
      return null
    }
    const counts = await sendJobAlerts(client, {
      job: { id: jobId, title: payload.record?.title ?? null, region: payload.record?.region ?? null },
      farmName: a.farmName,
      candidates: (data ?? []) as AlertCandidate[],
      secret: a.secret,
    })
    console.log(`seekerAlerts: job=${jobId} ${JSON.stringify(counts)}`)
    return counts
  } catch (e) {
    console.error('seekerAlerts: threw — seeker alerts NOT completed', e)
    return null
  }
}

// ── deferred alerts ─────────────────────────────────────────────────────────────────────

// One `from` covering every call the sweep makes, so the client type is a single interface. An
// intersection with notify.ts's ClaimClient made `from` an overload pair, and deno check gave up
// matching the real supabase-js client against it (TS2589).
type Rows = PromiseLike<{ data: unknown; error: unknown }>
type ClaimFrom = ReturnType<Parameters<typeof sendOnceEmail>[0]['from']>
interface RetryClient {
  rpc(fn: string, args: Record<string, unknown>): Rows
  from(table: string): Omit<ClaimFrom, 'select'> & {
    select(columns: string): ReturnType<ClaimFrom['select']> & {
      // Rows, then .gte for the deferral read; awaited bare for the one-job read. `.in()` is not
      // used: its generic signature alone trips TS2589 against supabase-js.
      match(query: Record<string, string>): Rows & { gte(column: string, value: string): Rows }
    }
  }
}

/** How far back the sweep looks. A deferral older than this is dropped as stale news. */
export const DEFERRED_WINDOW_DAYS = 7

/**
 * Send the seeker alerts the daily budget deferred. Run once a day by cron (migration 121), via
 * notify-job-matches with body `{"retry":"deferred_alerts"}`.
 *
 * Only the recipients a deferral row names are retried, never a fresh candidate list: a seeker
 * who joined after the job went live is not told about it (Q55). Consent and band are re-checked
 * through job_alert_candidates, so an unsubscribe in between holds. Jobs no longer active are
 * skipped. A recipient already sent comes back `duplicate` from the claim, so a deferral row that
 * was sent later costs one refused insert. Over budget again: deferred again, new row, next day.
 *
 * ponytail: re-reads every deferral row in the window each run. Fine at the pilot's tens a day;
 * mark rows done if the window ever holds thousands.
 */
export async function retryDeferredAlerts(
  client: RetryClient,
  a: { secret: string; pauseMs?: number; now?: Date },
): Promise<Record<SendOutcome | 'skipped', number> | null> {
  if (!a.secret) {
    console.error('seekerAlerts: ALERT_UNSUBSCRIBE_SECRET unset — deferred alerts NOT retried')
    return null
  }
  const since = new Date((a.now ?? new Date()).getTime() - DEFERRED_WINDOW_DAYS * 864e5).toISOString()
  const { data: rows, error } = await client
    .from('notification_sends')
    .select('subject_id, recipient')
    .match({ kind: ALERT_KIND, error: DEFERRED_ERROR })
    .gte('claimed_at', since)
  if (error) {
    console.error('seekerAlerts: could not read deferred alerts', error)
    return null
  }
  const byJob = new Map<string, Set<string>>()
  for (const r of (rows ?? []) as { subject_id: string; recipient: string }[]) {
    const set = byJob.get(r.subject_id) ?? new Set<string>()
    set.add(r.recipient.toLowerCase())
    byJob.set(r.subject_id, set)
  }
  const total: Record<SendOutcome | 'skipped', number> = { sent: 0, duplicate: 0, failed: 0, claim_error: 0, deferred: 0, skipped: 0 }
  if (byJob.size === 0) return total

  for (const [jobId, wanted] of byJob) {
    const { data: jobRows, error: jobErr } = await client
      .from('jobs')
      .select('id, title, region, status, employer_profiles(farm_name)')
      .match({ id: jobId })
    if (jobErr) {
      console.error(`seekerAlerts: could not read deferred job ${jobId}`, jobErr)
      continue
    }
    const job = ((jobRows ?? []) as {
      id: string; title: string | null; region: string | null; status: string
      employer_profiles: { farm_name: string | null } | null
    }[])[0]
    if (job?.status !== 'active') continue
    const { data, error: candErr } = await client.rpc('job_alert_candidates', { p_job_id: job.id })
    if (candErr) {
      console.error(`seekerAlerts: job_alert_candidates failed for deferred job ${job.id}`, candErr)
      continue
    }
    const candidates = ((data ?? []) as AlertCandidate[]).filter((c) => c.email && wanted.has(c.email.toLowerCase()))
    const counts = await sendJobAlerts(client, {
      job: { id: job.id, title: job.title, region: job.region },
      farmName: job.employer_profiles?.farm_name ?? null,
      candidates,
      secret: a.secret,
      pauseMs: a.pauseMs,
    })
    for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += counts[k]
  }
  console.log(`seekerAlerts: deferred retry ${JSON.stringify(total)}`)
  return total
}
