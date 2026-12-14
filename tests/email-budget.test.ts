import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// The daily email budget in `_shared/notify.ts` (Resend free plan: 100/day, 3,000/month).
// Exercises the real sendOnceEmail and retryDeferredAlerts with a fake postgrest client that
// enforces migration 102's partial unique claim key (a row holds the key only while failed_at is null).

const JOB = { id: '11111111-1111-4111-8111-111111111111', title: 'Farm Assistant', region: 'Canterbury' }
const SEEKER_A = '22222222-2222-4222-8222-222222222222'
const SEEKER_B = '33333333-3333-4333-8333-333333333333'
const SECRET = 'test-secret-not-real'

type Row = Record<string, unknown>
const key = (r: Row) => `${r.kind}|${r.subject_id}|${String(r.recipient).toLowerCase()}`

function fakeClient(opts: { countError?: unknown; insertError?: unknown; jobs?: Row[]; candidates?: Row[] } = {}) {
  const rows: Row[] = []
  let n = 1
  const live = () => new Set(rows.filter((r) => !r.failed_at).map(key))
  const matches = (r: Row, q: Row) => Object.entries(q).every(([k, v]) => r[k] === v)
  return {
    rows,
    rpc: vi.fn(async () => ({ data: opts.candidates ?? [], error: null })),
    /** Seed `count` rows already sent today. */
    seed(kind: string, count: number) {
      for (let i = 0; i < count; i++)
        rows.push({ id: `s${i}${kind}`, kind, subject_id: `job-${i}`, recipient: `x${i}@e.nz`, failed_at: null, claimed_at: 'today' })
    },
    from(table: string) {
      const source = table === 'jobs' ? (opts.jobs ?? []) : rows
      return {
        insert(values: Row) {
          return {
            select: () => ({
              maybeSingle: async () => {
                if (opts.insertError) return { data: null, error: opts.insertError }
                if (!values.failed_at && live().has(key(values))) return { data: null, error: null }
                const row = { id: `n${n++}`, failed_at: null, ...values }
                rows.push(row)
                return { data: { id: row.id as string }, error: null }
              },
            }),
          }
        },
        update(values: Row) {
          return {
            eq: async (_c: string, id: string) => {
              Object.assign(rows.find((r) => r.id === id) ?? {}, values)
              return { error: null }
            },
          }
        },
        select() {
          return {
            // budget count: today's rows not failed (time ignored by the fake)
            is: () => ({
              gte: async () =>
                opts.countError ? { data: null, error: opts.countError } : { data: rows.filter((r) => !r.failed_at), error: null },
            }),
            match(q: Row) {
              const result = { data: source.filter((r) => matches(r, q)), error: null }
              return Object.assign(Promise.resolve(result), { gte: async () => result })
            },
          }
        },
      }
    },
  }
}

async function load() {
  vi.resetModules()
  vi.stubGlobal('Deno', { env: { get: (k: string) => (k === 'RESEND_API_KEY' ? 're_test' : undefined) } })
  const notify = await import('../supabase/functions/_shared/notify.ts')
  const alerts = await import('../supabase/functions/_shared/seekerAlerts.ts')
  return { ...notify, ...alerts }
}

const alertArgs = (recipient = 'seeker@example.co.nz') => ({
  kind: 'seeker_job_alert',
  subjectId: JOB.id,
  recipient,
  subject: 'A new job matches you',
  html: '<p>hi</p>',
})

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'r1' }), text: async () => '' })
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('daily email budget', () => {
  it('sends a seeker alert while under its cap', async () => {
    const m = await load()
    const c = fakeClient()
    c.seed('seeker_job_alert', m.EMAIL_BUDGET.perKind.seeker_job_alert - 1)
    const r = await m.sendOnceEmail(c, alertArgs())
    expect(r.outcome).toBe('sent')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('defers, not drops, a seeker alert at its cap: recorded, unsent, and no claim held', async () => {
    const m = await load()
    const c = fakeClient()
    c.seed('seeker_job_alert', m.EMAIL_BUDGET.perKind.seeker_job_alert)
    const r = await m.sendOnceEmail(c, alertArgs())
    expect(r.outcome).toBe('deferred')
    expect(fetchMock).not.toHaveBeenCalled()
    const rec = c.rows.find((x) => x.subject_id === JOB.id)
    expect(rec?.error).toBe(m.DEFERRED_ERROR)
    expect(rec?.failed_at).toBeTruthy()

    // Next day (budget clear): the same alert sends; the deferral did not leave a claim behind.
    c.rows.splice(0, c.rows.length, ...c.rows.filter((x) => x.subject_id === JOB.id))
    const again = await m.sendOnceEmail(c, alertArgs())
    expect(again.outcome).toBe('sent')
  })

  it('keeps headroom for auth email: alerts stop below the ceiling, transactional kinds always send', async () => {
    const m = await load()
    expect(m.TRACKED_CEILING).toBe(m.EMAIL_BUDGET.resendDailyCeiling - m.EMAIL_BUDGET.authReserve)
    expect(m.EMAIL_BUDGET.authReserve).toBeGreaterThan(0)
    const c = fakeClient()
    c.seed('job_filled', m.TRACKED_CEILING) // the account is at its tracked ceiling
    expect((await m.sendOnceEmail(c, alertArgs())).outcome).toBe('deferred')
    expect((await m.sendOnceEmail(c, { ...alertArgs(), kind: 'job_match_digest' })).outcome).toBe('deferred')
    // Someone is waiting on a transactional email: it fires once with no retry, so it sends.
    for (const kind of ['job_filled', 'hire_confirmed', 'document_approved', 'placement_followup_7d']) {
      expect((await m.sendOnceEmail(c, { ...alertArgs(), kind })).outcome).toBe('sent')
    }
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('priority near the ceiling: transactional, then digests, then seeker alerts', async () => {
    const m = await load()
    expect(m.stopsAt('seeker_job_alert')).toBeLessThan(m.stopsAt('job_match_digest'))
    expect(m.stopsAt('job_match_digest')).toBeLessThan(m.TRACKED_CEILING)
    expect(m.stopsAt('job_filled')).toBe(Infinity)
    expect(m.stopsAt('lead_harvest_digest')).toBe(m.stopsAt('job_match_digest'))

    // Between the digest line and the ceiling: transactional sends, a digest and an alert wait.
    const c = fakeClient()
    c.seed('job_filled', m.stopsAt('job_match_digest'))
    expect((await m.sendOnceEmail(c, { ...alertArgs(), kind: 'job_match_digest' })).outcome).toBe('deferred')
    expect((await m.sendOnceEmail(c, alertArgs())).outcome).toBe('deferred')
    expect((await m.sendOnceEmail(c, { ...alertArgs(), kind: 'document_approved' })).outcome).toBe('sent')

    // Between the alert line and the digest line: the digest sends, the alert waits.
    const d = fakeClient()
    d.seed('job_filled', m.stopsAt('seeker_job_alert'))
    expect((await m.sendOnceEmail(d, alertArgs())).outcome).toBe('deferred')
    expect((await m.sendOnceEmail(d, { ...alertArgs(), kind: 'job_match_digest' })).outcome).toBe('sent')
  })

  it('the SQL harvest digest (migration 122) stops at the same line as the TS digest kinds', async () => {
    const m = await load()
    const sql = readFileSync(resolve(__dirname, '../supabase/migrations/122_billing_gaps.sql'), 'utf8')
    expect(sql).toContain(`) >= ${m.stopsAt('lead_harvest_digest')} THEN`)
    expect(sql).toContain(`'${m.DEFERRED_ERROR}'`)
  })

  it('defers when today’s count cannot be read', async () => {
    const m = await load()
    const r = await m.sendOnceEmail(fakeClient({ countError: { message: 'boom' } }), alertArgs())
    expect(r.outcome).toBe('deferred')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reports claim_error, not deferred, when the deferral cannot be recorded (that would be a silent drop)', async () => {
    const m = await load()
    const c = fakeClient({ insertError: { code: '42501' } })
    c.seed('seeker_job_alert', m.EMAIL_BUDGET.perKind.seeker_job_alert)
    const r = await m.sendOnceEmail(c, alertArgs())
    expect(r.outcome).toBe('claim_error')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('counts from the start of the New Zealand day, summer and winter', async () => {
    const m = await load()
    // 18:00 NZDT (+13) on 14 Dec -> NZ midnight is 11:00Z on 13 Dec
    expect(m.nzDayStart(new Date('2026-12-14T05:00:00Z'))).toBe('2026-12-13T11:00:00.000Z')
    // 12:00 NZST (+12) on 1 Jul -> 12:00Z on 30 Jun
    expect(m.nzDayStart(new Date('2026-07-01T00:00:00Z'))).toBe('2026-06-30T12:00:00.000Z')
  })
})

describe('retryDeferredAlerts', () => {
  const cand = (seeker_id: string, email: string) => ({ seeker_id, email, first_name: 'Aroha', band: 'strong', job_alert_consent: true })
  const job = (status: string) => ({ ...JOB, status, employer_profiles: { farm_name: 'Te Awa Farm' } })

  it('sends only the recipients a deferral names, never a fresh candidate (Q55)', async () => {
    const m = await load()
    const c = fakeClient({ jobs: [job('active')], candidates: [cand(SEEKER_A, 'a@e.nz'), cand(SEEKER_B, 'b@e.nz')] })
    c.rows.push({ id: 'd1', kind: m.ALERT_KIND, subject_id: JOB.id, recipient: 'A@e.nz', failed_at: 'x', error: m.DEFERRED_ERROR })
    const counts = await m.retryDeferredAlerts(c, { secret: SECRET, pauseMs: 0 })
    expect(counts?.sent).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).to).toEqual(['a@e.nz'])
  })

  it('skips a job that is no longer active', async () => {
    const m = await load()
    const c = fakeClient({ jobs: [job('filled')], candidates: [cand(SEEKER_A, 'a@e.nz')] })
    c.rows.push({ id: 'd1', kind: m.ALERT_KIND, subject_id: JOB.id, recipient: 'a@e.nz', failed_at: 'x', error: m.DEFERRED_ERROR })
    const counts = await m.retryDeferredAlerts(c, { secret: SECRET, pauseMs: 0 })
    expect(counts?.sent).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
