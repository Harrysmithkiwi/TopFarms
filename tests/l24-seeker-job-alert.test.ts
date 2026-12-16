import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// L-24 — seeker job-alert email (Q48, Q55; A3). Exercises the real `_shared/seekerAlerts.ts`
// branches with a fake client that enforces migration 102's partial unique claim key.

const SECRET = 'test-secret-not-real'
const OTHER_SECRET = 'a-different-secret'
const JOB = { id: '11111111-1111-4111-8111-111111111111', title: 'Farm Assistant', region: 'Canterbury' }
const SEEKER_A = '22222222-2222-4222-8222-222222222222'
const SEEKER_B = '33333333-3333-4333-8333-333333333333'

function fakeClient() {
  const rows: Array<Record<string, unknown>> = []
  const live = new Set<string>()
  const updates: Array<{ table: string; values: Record<string, unknown>; id: string }> = []
  let n = 1
  const key = (r: Record<string, unknown>) => `${r.kind}|${r.subject_id}|${String(r.recipient).toLowerCase()}`
  return {
    rows,
    updates,
    from(table: string) {
      return {
        insert(values: Record<string, unknown>) {
          return {
            select() {
              return {
                maybeSingle: async () => {
                  if (!values.failed_at && live.has(key(values))) return { data: null, error: null }
                  const row = { id: `n${n++}`, ...values }
                  rows.push(row)
                  if (!values.failed_at) live.add(key(values))
                  return { data: { id: row.id as string }, error: null }
                },
              }
            },
          }
        },
        // The daily budget's count (_shared/notify.ts): today's rows not failed. Time is ignored.
        select() {
          return { is: () => ({ gte: async () => ({ data: rows.filter((r) => !r.failed_at), error: null }) }) }
        },
        update(values: Record<string, unknown>) {
          return {
            eq: async (_c: string, id: string) => {
              updates.push({ table, values, id })
              const row = rows.find((r) => r.id === id)
              if (row) Object.assign(row, values)
              // Mirrors notification_sends_claim_key: partial on failed_at IS NULL, so a failure frees the claim.
              if (row && values.failed_at) live.delete(key(row))
              return { error: null }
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
  return await import('../supabase/functions/_shared/seekerAlerts.ts')
}

const cand = (over: Record<string, unknown> = {}) => ({
  seeker_id: SEEKER_A,
  email: 'seeker@example.co.nz',
  first_name: 'Aroha',
  band: 'strong',
  job_alert_consent: true,
  ...over,
})

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'r1' }), text: async () => '' })
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

const send = async (candidates: Array<Record<string, unknown>>, client = fakeClient()) => {
  const m = await load()
  const counts = await m.sendJobAlerts(client, {
    job: JOB,
    farmName: 'Hillside Dairy',
    candidates: candidates as never,
    secret: SECRET,
    pauseMs: 0,
  })
  return { counts, client }
}

describe('who gets an alert', () => {
  it('a consenting Strong match gets one email', async () => {
    const { counts } = await send([cand()])
    expect(counts.sent).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('no consent, no email', async () => {
    const { counts } = await send([cand({ job_alert_consent: false }), cand({ job_alert_consent: null })])
    expect(counts.sent).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('a Possible match gets no email; a Good match does', async () => {
    const { counts } = await send([cand({ band: 'possible' }), cand({ seeker_id: SEEKER_B, email: 'b@example.co.nz', band: 'good' })])
    expect(counts).toMatchObject({ sent: 1, skipped: 1 })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.to).toEqual(['b@example.co.nz'])
  })
})

describe('a resumed job sends nothing again', () => {
  it('only the first activation is an alert trigger', async () => {
    const { isFirstActivation } = await load()
    expect(isFirstActivation({ type: 'INSERT', record: { status: 'active' } })).toBe(true)
    expect(isFirstActivation({ type: 'UPDATE', record: { status: 'active' }, old_record: { status: 'draft' } })).toBe(true)
    for (const from of ['paused', 'expired', 'filled', 'archived']) {
      expect(isFirstActivation({ type: 'UPDATE', record: { status: 'active' }, old_record: { status: from } })).toBe(false)
    }
    expect(isFirstActivation({ type: 'INSERT', record: { status: 'draft' } })).toBe(false)
  })

  it('a repeated delivery for the same job emails nobody twice', async () => {
    const client = fakeClient()
    await send([cand()], client)
    const { counts } = await send([cand()], client)
    expect(counts).toMatchObject({ sent: 0, duplicate: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('runSeekerAlerts — the step notify-job-matches runs', () => {
  const withRpc = (rows: unknown[]) => {
    const c = fakeClient() as ReturnType<typeof fakeClient> & { rpc: ReturnType<typeof vi.fn> }
    c.rpc = vi.fn().mockResolvedValue({ data: rows, error: null })
    return c
  }
  const opts = { secret: SECRET, farmName: 'Hillside Dairy' }
  const live = (old: string | null) => ({
    type: old === null ? 'INSERT' : 'UPDATE',
    record: { ...JOB, status: 'active' },
    old_record: old === null ? null : { status: old },
  })

  it('a resumed job asks for nobody and emails nobody, even a newly consenting Strong match', async () => {
    const m = await load()
    for (const from of ['paused', 'expired', 'filled']) {
      const c = withRpc([cand()])
      expect(await m.runSeekerAlerts(c, live(from), opts)).toBeNull()
      expect(c.rpc).not.toHaveBeenCalled()
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('first publish emails the consenting Strong match', async () => {
    const m = await load()
    const c = withRpc([cand(), cand({ seeker_id: SEEKER_B, email: 'b@example.co.nz', band: 'possible' })])
    expect(await m.runSeekerAlerts(c, live('draft'), opts)).toMatchObject({ sent: 1, skipped: 1 })
    expect(c.rpc).toHaveBeenCalledWith('job_alert_candidates', { p_job_id: JOB.id })
  })

  it('no secret, or a throwing RPC, sends nothing and does not throw', async () => {
    const m = await load()
    const c = withRpc([cand()])
    expect(await m.runSeekerAlerts(c, live(null), { ...opts, secret: '' })).toBeNull()
    c.rpc = vi.fn().mockRejectedValue(new Error('boom'))
    expect(await m.runSeekerAlerts(c, live(null), opts)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('the email', () => {
  it('shows neither the band word nor the score', async () => {
    // A leaked total_score on the row must not reach the inbox.
    await send([cand({ total_score: 87, band: 'strong' })])
    const raw = fetchMock.mock.calls[0][1].body as string
    expect(raw).not.toMatch(/total_score/)
    expect(raw).not.toContain('87')
    const { html, text, subject } = JSON.parse(raw)
    // A worker never sees a band for themselves (STRATEGY.md § Vision).
    expect(text).not.toMatch(/Strong match|Good match/)
    expect(html).not.toMatch(/Strong match|Good match/)
    expect(text).toContain('matches your profile')
    expect(subject).toContain('Farm Assistant at Hillside Dairy')
    expect(html).toContain(`/jobs/${JOB.id}`)
    // The link opens an app page with a button. It never points at the function, because a
    // mail scanner pre-opening a GET link would otherwise unsubscribe the seeker.
    expect(html).toContain('https://www.topfarms.co.nz/alerts/unsubscribe?token=v1.')
    expect(html).not.toContain('/functions/v1/')
    // Copy rules: matching, never scoring/sorting/ranking; the CTA is "Find work".
    expect(text).not.toMatch(/scor|sort|rank|triage|%/i)
    expect(text).toContain('Find work:')
  })
})

describe('the unsubscribe token', () => {
  it('a good token sets consent false', async () => {
    const m = await load()
    const client = fakeClient()
    const token = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    const res = await m.handleUnsubscribe(client, token, SECRET)
    expect(res.status).toBe(200)
    expect(client.updates).toEqual([{ table: 'seeker_profiles', values: { job_alert_consent: false }, id: SEEKER_A }])
  })

  it('a forged, tampered, malformed or old-version token is refused and changes nothing', async () => {
    const m = await load()
    const good = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    const [, , sig] = good.split('.')
    const bad = [
      await m.signUnsubscribeToken(SEEKER_A, OTHER_SECRET), // forged with another key
      `v1.${SEEKER_B}.${sig}`, // signature for A, id swapped to B
      `v0.${SEEKER_A}.${sig}`, // old version
      `v1.${SEEKER_A}`, // malformed
      `v1.not-a-uuid.${sig}`,
      `v1.${SEEKER_A}.!!!`,
      '',
      undefined,
    ]
    for (const t of bad) {
      const client = fakeClient()
      const res = await m.handleUnsubscribe(client, t, SECRET)
      expect(res.status, String(t)).toBe(400)
      expect(client.updates).toHaveLength(0)
    }
  })

  it('fails closed when the secret is unset', async () => {
    const m = await load()
    const client = fakeClient()
    const token = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    expect((await m.handleUnsubscribe(client, token, '')).status).toBe(503)
    expect(client.updates).toHaveLength(0)
  })
})

describe('alert-unsubscribe request handling — only a POST changes consent', () => {
  const req = (method: string, token: string | null, where: 'body' | 'query' = 'body') =>
    new Request(
      `https://example.supabase.co/functions/v1/alert-unsubscribe${where === 'query' && token ? `?token=${encodeURIComponent(token)}` : ''}`,
      {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'POST' && where === 'body' ? JSON.stringify({ token }) : undefined,
      },
    )

  it('a GET with a good token changes nothing (a mail scanner pre-opening the link)', async () => {
    const m = await load()
    const client = fakeClient()
    const token = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    const res = await m.handleUnsubscribeRequest(req('GET', token, 'query'), client, SECRET)
    expect(res.status).toBe(405)
    expect(client.updates).toHaveLength(0)
  })

  it('a POST with a good token in the JSON body sets consent false', async () => {
    const m = await load()
    const client = fakeClient()
    const token = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    const res = await m.handleUnsubscribeRequest(req('POST', token), client, SECRET)
    expect(res.status).toBe(200)
    expect(client.updates).toEqual([{ table: 'seeker_profiles', values: { job_alert_consent: false }, id: SEEKER_A }])
  })

  it('a POST falls back to the query token, and refuses a bad one', async () => {
    const m = await load()
    const client = fakeClient()
    const token = await m.signUnsubscribeToken(SEEKER_A, SECRET)
    expect((await m.handleUnsubscribeRequest(req('POST', token, 'query'), client, SECRET)).status).toBe(200)
    const other = fakeClient()
    expect((await m.handleUnsubscribeRequest(req('POST', 'v1.nope.x'), other, SECRET)).status).toBe(400)
    expect(other.updates).toHaveLength(0)
  })

  it('answers the browser preflight with the app origin', async () => {
    const m = await load()
    const res = await m.handleUnsubscribeRequest(req('OPTIONS', null), fakeClient(), SECRET)
    expect(res.status).toBe(200)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://www.topfarms.co.nz')
  })
})

describe('wiring', () => {
  const fn = (p: string) => readFileSync(resolve(__dirname, '..', 'supabase', p), 'utf8')

  it('notify-job-matches runs the shared seeker-alert step', () => {
    expect(fn('functions/notify-job-matches/index.ts')).toMatch(/runSeekerAlerts\(supabaseClient, payload,/)
  })

  it('alert-unsubscribe is verify_jwt = false and goes through the shared handler', () => {
    expect(fn('config.toml')).toMatch(/\[functions\.alert-unsubscribe\][\s\S]*?verify_jwt = false/)
    expect(fn('functions/alert-unsubscribe/index.ts')).toMatch(/handleUnsubscribeRequest\(/)
  })

  it('the band RPC returns no score and is service_role only', () => {
    const sql = fn('migrations/116_seeker_job_alerts.sql')
    const returns = sql.match(/RETURNS TABLE \(([\s\S]*?)\)/)?.[1] ?? ''
    expect(returns).not.toMatch(/score/)
    expect(sql).toMatch(/public\.match_band\(ms\.total_score\)/)
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.job_alert_candidates\(uuid\) TO service_role;/)
  })
})

describe('a failed send is retried once (only first activation alerts, so there is no later retry)', () => {
  it('a Resend 429 then success counts as sent', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}), text: async () => 'rate limited' })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ id: 'r2' }), text: async () => '' })
    const { counts } = await send([cand()])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(counts.sent).toBe(1)
    expect(counts.failed).toBe(0)
  })
})
