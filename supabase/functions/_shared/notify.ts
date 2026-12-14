// Send an email at most once — audit F-19.
//
// Every sender in this project decided whether to send from DERIVED STATE: a status transition,
// a due flag. Derived state repeats. `handle_job_filled` fires whenever a job's status becomes
// 'filled', so an employer who fills a job, reopens it because the hire fell through, and fills
// it again emails every unresolved applicant twice — and nothing anywhere recorded the first
// send, so nothing could tell.
//
// `sendOnceEmail` makes the DELIVERY RECORD the thing that decides, not the trigger.
//
// ── the claim ───────────────────────────────────────────────────────────────────────────
//
// `INSERT ... ON CONFLICT DO NOTHING RETURNING id` hands a row to exactly one caller and
// nothing to everyone else. That is atomic in Postgres with no lock and no read-then-write
// race, which matters here because pg_net can deliver the same webhook twice and two Edge
// invocations can overlap on a retry.
//
// The unique index behind it (migration 102) is PARTIAL on `failed_at IS NULL`:
//
//   claimed -> in the index -> a duplicate is refused; a send is in flight
//   sent    -> in the index -> refused forever
//   failed  -> LEAVES the index -> the next attempt may claim again
//
// So a provider rejection does not become a permanent silence, and it does not have to be
// deleted to allow a retry either — the failure stays on the table as history. That is the
// other half of what F-19 asked for: the audit found "Resend failure returns 200" and "no
// delivery record" and they are one problem.
//
// ── what a caller must know ─────────────────────────────────────────────────────────────
//
// A `false` return means already sent, the send failed, or it was deferred by the daily budget. Callers that care about the
// difference should read `outcome`. What no caller should do is treat `false` as a reason to
// try again in the same invocation: a duplicate claim will refuse it, and a failed claim has
// already recorded why.

// ── the daily budget ────────────────────────────────────────────────────────────────────
//
// TopFarms stays on Resend's free plan: 100 emails a day and 3,000 a month (resend.com/pricing,
// read 2026-12-14). One account carries everything: Supabase auth email (Resend is its SMTP),
// seeker job alerts, transactional notices and the operator digest.
//
// Every function-sent email counts: all of them go through sendOnceEmail and so write
// notification_sends, and the one SQL sender (lead_harvest_notify_check, migration 122) writes
// the same table. Priority near the ceiling, highest first:
//   1. transactional (application, document, hire, follow-up, job filled): ALWAYS sends. It
//      counts toward today's total but is never deferred: someone is waiting on it, and it fires
//      once with no retry path;
//   2. auth email: the `authReserve` the deferrable kinds below never reach into;
//   3. operator digests (`digestKinds`): stop `digestHeadroom` below TRACKED_CEILING;
//   4. seeker alerts (`perKind`): stop `alertHeadroom` below it, or at their own cap, and are
//      retried by `retryDeferredAlerts` (seekerAlerts.ts, cron in migration 121).
// A deferred digest is recorded and not retried.
//
// ponytail: the ceiling is 100/day and, over a 31-day month, 3,000/31 ≈ 96/day. The count is per
// NZ day, which may not be Resend's reset window. Two sends racing at the cap can each pass the
// check: at most one over.
export const EMAIL_BUDGET = {
  resendDailyCeiling: 96,
  authReserve: 30,
  digestKinds: ['job_match_digest', 'lead_harvest_digest'] as readonly string[],
  digestHeadroom: 10,
  alertHeadroom: 16,
  perKind: {
    seeker_job_alert: 40,
  } as Record<string, number>,
} as const

/** Sends from notification_sends that are not failed may use at most this many a day. */
export const TRACKED_CEILING = EMAIL_BUDGET.resendDailyCeiling - EMAIL_BUDGET.authReserve

/** Today's total at which a send of `kind` stops; Infinity for transactional kinds, which always
 *  send. lead_harvest_notify_check (migration 122) hard-codes the digest line, 56;
 *  tests/email-budget.test.ts keeps them equal. */
export function stopsAt(kind: string): number {
  if (EMAIL_BUDGET.perKind[kind] !== undefined) return TRACKED_CEILING - EMAIL_BUDGET.alertHeadroom
  if (EMAIL_BUDGET.digestKinds.includes(kind)) return TRACKED_CEILING - EMAIL_BUDGET.digestHeadroom
  return Infinity
}

/** `error` text on a row deferred by the budget. The retry sweep finds rows by it. */
export const DEFERRED_ERROR = 'deferred: daily email budget'

/** Start of the current New Zealand calendar day, as an ISO instant.
 *  ponytail: uses the offset at `now`; on the two DST-change days that is an hour off midnight. */
export function nzDayStart(now: Date = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-NZ', {
      timeZone: 'Pacific/Auckland',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  )
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  const offset = asUtc - Math.floor(now.getTime() / 1000) * 1000
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day) - offset).toISOString()
}

/** True when a send of `kind` today would go over budget.
 *  A count we cannot read counts as over: deferring costs a day, overspending costs auth email. */
async function overBudget(client: ClaimClient, kind: string): Promise<boolean> {
  // Transactional: always sends, no count needed (its row still counts against the others).
  if (stopsAt(kind) === Infinity) return false
  const cap = EMAIL_BUDGET.perKind[kind]
  const { data, error } = await client
    .from('notification_sends')
    .select('kind')
    .is('failed_at', null)
    .gte('claimed_at', nzDayStart())
  if (error || !data) {
    console.error(`sendOnceEmail: could not count today's sends — deferring ${kind}`, error)
    return true
  }
  const ofKind = data.filter((r) => r.kind === kind).length
  return (cap !== undefined && ofKind >= cap) || data.length >= stopsAt(kind)
}

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') ?? 'TopFarms <hello@topfarms.co.nz>'

/** Minimal shape of the supabase-js client these helpers need. Typed structurally so the Edge
 *  Functions can pass their existing service-role client without a cast.
 *
 *  `PromiseLike`, not `Promise`: PostgrestBuilder is a thenable, not a Promise instance, so a
 *  `Promise<...>` return type here rejects the real client with a missing-`catch` error. */
interface ClaimClient {
  from(table: string): {
    insert(values: Record<string, unknown>): {
      select(columns: string): {
        maybeSingle(): PromiseLike<{ data: { id: string } | null; error: unknown }>
      }
    }
    update(values: Record<string, unknown>): {
      eq(column: string, value: string): PromiseLike<{ error: unknown }>
    }
    select(columns: string): {
      is(column: string, value: null): {
        gte(column: string, value: string): PromiseLike<{ data: { kind: string }[] | null; error: unknown }>
      }
    }
  }
}

/** `deferred`: over today's budget. Recorded as a released row (failed_at + DEFERRED_ERROR), so
 *  it holds no claim and the retry sweep can send it on a later day. */
export type SendOutcome = 'sent' | 'duplicate' | 'failed' | 'claim_error' | 'deferred'

export interface SendOnceResult {
  ok: boolean
  outcome: SendOutcome
  /** The notification_sends row, when one was claimed. */
  id?: string
}

/**
 * Send `subject`/`html` to `recipient` exactly once for this `(kind, subjectId)`.
 *
 * Returns `{ok:false, outcome:'duplicate'}` when this email has already gone out — which is a
 * SUCCESS from the caller's point of view, not an error. Callers should count outcomes rather
 * than treat every falsy result as a failure.
 */
export async function sendOnceEmail(
  client: ClaimClient,
  args: { kind: string; subjectId: string; recipient: string; subject: string; html: string; text?: string },
): Promise<SendOnceResult> {
  const { kind, subjectId, recipient, subject, html, text } = args

  // 0. Budget, BEFORE the claim: a deferral must not hold a live claim, or the retry would come
  //    back `duplicate` forever. The record is inserted already released (failed_at set), so it
  //    sits outside the partial unique index.
  if (await overBudget(client, kind)) {
    const { data: rec, error: recErr } = await client
      .from('notification_sends')
      .insert({ kind, subject_id: subjectId, recipient, failed_at: new Date().toISOString(), error: DEFERRED_ERROR })
      .select('id')
      .maybeSingle()
    if (recErr || !rec) {
      // No record means the sweep can never find it: that is a drop, not a deferral. Say so.
      console.error(`sendOnceEmail: over budget AND could not record deferral of ${kind}/${subjectId} for ${recipient} — NOT sent, NOT queued:`, recErr)
      return { ok: false, outcome: 'claim_error' }
    }
    // Only seeker alerts are retried; for any other kind this deferral is the end of it.
    const log = EMAIL_BUDGET.perKind[kind] !== undefined ? console.log : console.error
    log(`sendOnceEmail: ${kind}/${subjectId} to ${recipient} deferred — daily budget reached`)
    return { ok: false, outcome: 'deferred', id: rec.id }
  }

  // 1. Claim. `.maybeSingle()` rather than `.single()`: a conflict returns zero rows, which is
  //    the expected path for a repeat trigger and must not be reported as an error.
  const { data: claim, error: claimErr } = await client
    .from('notification_sends')
    .insert({ kind, subject_id: subjectId, recipient })
    .select('id')
    .maybeSingle()

  if (claimErr) {
    // 23505 should be impossible here — the REST layer applies ON CONFLICT DO NOTHING via the
    // Prefer header only when asked, so a duplicate surfaces as a unique violation instead.
    // Treat it as the duplicate it is; anything else is a real failure to record.
    const code = (claimErr as { code?: string }).code
    if (code === '23505') {
      console.log(`sendOnceEmail: ${kind}/${subjectId} already sent to ${recipient} — skipping`)
      return { ok: false, outcome: 'duplicate' }
    }
    console.error(`sendOnceEmail: could not claim ${kind}/${subjectId} for ${recipient}:`, claimErr)
    // Deliberately DO NOT send. An email we cannot record is an email we will send again.
    return { ok: false, outcome: 'claim_error' }
  }

  if (!claim) {
    console.log(`sendOnceEmail: ${kind}/${subjectId} already sent to ${recipient} — skipping`)
    return { ok: false, outcome: 'duplicate' }
  }

  // 2. Send.
  if (!RESEND_API_KEY) {
    // Not configured is a failure, not a silent skip: the claim is released so that setting the
    // key later lets the send happen, and the row records why it did not.
    await markFailed(client, claim.id, 'RESEND_API_KEY not set')
    console.error('sendOnceEmail: RESEND_API_KEY not set — skipping email to', recipient)
    return { ok: false, outcome: 'failed', id: claim.id }
  }

  let providerId: string | null = null
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({ from: FROM_EMAIL, to: [recipient], subject, html, text }),
    })
    if (!res.ok) {
      const body = await res.text()
      await markFailed(client, claim.id, `resend ${res.status}: ${body}`.slice(0, 1000))
      console.error(`Resend error for ${recipient}: ${body}`)
      return { ok: false, outcome: 'failed', id: claim.id }
    }
    providerId = ((await res.json().catch(() => null)) as { id?: string } | null)?.id ?? null
  } catch (e) {
    await markFailed(client, claim.id, `fetch threw: ${String(e)}`.slice(0, 1000))
    console.error(`Resend threw for ${recipient}:`, e)
    return { ok: false, outcome: 'failed', id: claim.id }
  }

  // 3. Record the send. If THIS fails the email has already gone out, so the claim stays as it
  //    is — still in the unique index, still blocking a duplicate. Losing sent_at costs us a
  //    timestamp; releasing the claim would cost the recipient a second email.
  const { error: markErr } = await client
    .from('notification_sends')
    .update({ sent_at: new Date().toISOString(), provider_id: providerId })
    .eq('id', claim.id)
  if (markErr) {
    console.error(`sendOnceEmail: sent ${kind}/${subjectId} to ${recipient} but could not mark it:`, markErr)
  }

  return { ok: true, outcome: 'sent', id: claim.id }
}

/** Release a claim by recording why it failed. This REMOVES the row from the partial unique
 *  index, which is what allows a later attempt to claim again. */
async function markFailed(client: ClaimClient, id: string, error: string): Promise<void> {
  const { error: err } = await client
    .from('notification_sends')
    .update({ failed_at: new Date().toISOString(), error })
    .eq('id', id)
  if (err) {
    // The row stays claimed, so this address will never be retried for this subject. Loud,
    // because the failure mode is silence.
    console.error(`sendOnceEmail: could not release claim ${id} — it will block future retries:`, err)
  }
}
