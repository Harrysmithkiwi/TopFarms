// @vitest-environment node
//
// Executes the two money-path Edge Functions (stripe-webhook, create-placement-invoice) under
// vitest. The older tests for these paths read the source as text; these run the handler.
//
// How: each function registers its handler with Deno.serve at import. A stub Deno captures it,
// and the two esm.sh imports are replaced, so the handler runs against a fake Stripe and a fake
// Supabase client. Nothing here reaches a network, a database or Stripe.

import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'

type Q = {
  table: string
  op: 'select' | 'insert' | 'update' | 'upsert'
  cols?: string
  payload?: Record<string, unknown>
  options?: unknown
  filters: [string, string, unknown][]
}
type Result = { data?: unknown; error?: unknown; count?: number }

const h = vi.hoisted(() => ({
  db: null as unknown,
  stripe: null as unknown,
}))

vi.mock('https://esm.sh/stripe@14', () => {
  function Stripe() {
    return h.stripe
  }
  Stripe.createSubtleCryptoProvider = () => ({})
  return { default: Stripe }
})
vi.mock('https://esm.sh/@supabase/supabase-js@2', () => ({ createClient: () => h.db }))

/** Chainable, awaitable stand-in for supabase-js. Every query is recorded; `resolve` answers it. */
function fakeDb(resolve: (q: Q) => Result, getUserById?: () => Result) {
  const calls: Q[] = []
  const from = (table: string) => {
    const q: Q = { table, op: 'select', filters: [] }
    calls.push(q)
    const b = {
      select: (cols?: string) => ((q.cols ??= cols), b),
      insert: (p: Record<string, unknown>) => ((q.op = 'insert'), (q.payload = p), b),
      update: (p: Record<string, unknown>) => ((q.op = 'update'), (q.payload = p), b),
      upsert: (p: Record<string, unknown>, o?: unknown) => (
        (q.op = 'upsert'), (q.payload = p), (q.options = o), b
      ),
      eq: (c: string, v: unknown) => (q.filters.push(['eq', c, v]), b),
      is: (c: string, v: unknown) => (q.filters.push(['is', c, v]), b),
      gte: (c: string, v: unknown) => (q.filters.push(['gte', c, v]), b),
      maybeSingle: () => b,
      single: () => b,
      then: (ok: (r: Result) => unknown, ko: (e: unknown) => unknown) =>
        Promise.resolve()
          .then(() => ({ data: null, error: null, ...resolve(q) }))
          .then(ok, ko),
    }
    return b
  }
  return {
    calls,
    from,
    auth: { admin: { getUserById: async () => getUserById?.() ?? { data: null, error: null } } },
  }
}

const ENV: Record<string, string> = {
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_x',
  SUPABASE_URL: 'http://localhost',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
}

let webhook: (req: Request) => Promise<Response>
let createInvoice: (req: Request) => Promise<Response>

beforeAll(async () => {
  let captured: ((req: Request) => Promise<Response>) | undefined
  vi.stubGlobal('Deno', {
    serve: (fn: typeof captured) => {
      captured = fn
    },
    env: { get: (k: string) => ENV[k] },
  })
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await import('../supabase/functions/stripe-webhook/index.ts')
  webhook = captured!
  await import('../supabase/functions/create-placement-invoice/index.ts')
  createInvoice = captured!
})

// ─── stripe-webhook ──────────────────────────────────────────────────────────

describe('stripe-webhook (executed)', () => {
  type Fee = { id: string; paid_at: string | null; stripe_invoice_id: string; stripe_invoice_status?: string }
  let fee: Fee | null
  let failWrite: string | null
  let db: ReturnType<typeof fakeDb>
  let constructEventAsync: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fee = { id: 'pf-1', paid_at: null, stripe_invoice_id: 'in_1' }
    failWrite = null
    constructEventAsync = vi.fn(async (body: string, sig: string) => {
      if (sig !== 'valid-sig') throw new Error('No signatures found matching the expected signature')
      return JSON.parse(body)
    })
    h.stripe = { webhooks: { constructEventAsync } }
    db = fakeDb((q) => {
      if (failWrite === q.table && q.op !== 'select') return { error: { message: 'db down' } }
      if (q.table === 'placement_fees' && q.op === 'select') return { data: fee }
      if (q.table === 'placement_fees' && q.op === 'update') {
        // The non-paid branch filters .is('paid_at', null) and selects what it changed.
        if (q.filters.some(([f, c]) => f === 'is' && c === 'paid_at') && fee?.paid_at) return { data: [] }
        Object.assign(fee!, q.payload)
        return { data: [{ id: fee!.id }] }
      }
      return {}
    })
    h.db = db
  })

  const invoiceEvent = (type: string, id = 'in_1') => ({
    type,
    data: { object: { id, amount_paid: 92000, metadata: { application_id: 'app-1' } } },
  })
  const post = (event: unknown, sig: string | null = 'valid-sig') =>
    webhook(
      new Request('http://x/stripe-webhook', {
        method: 'POST',
        headers: sig ? { 'stripe-signature': sig } : {},
        body: JSON.stringify(event),
      }),
    )
  const writes = (table: string) => db.calls.filter((q) => q.table === table && q.op !== 'select')

  it('rejects a request with no stripe-signature header, before touching the database', async () => {
    const res = await post(invoiceEvent('invoice.paid'), null)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Missing stripe-signature header' })
    expect(db.calls).toHaveLength(0)
  })

  it('rejects a bad signature with 400 and writes nothing', async () => {
    const res = await post(invoiceEvent('invoice.paid'), 'forged')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Webhook signature verification failed' })
    expect(constructEventAsync).toHaveBeenCalledWith(
      JSON.stringify(invoiceEvent('invoice.paid')),
      'forged',
      'whsec_x',
      undefined,
      expect.anything(),
    )
    expect(db.calls).toHaveLength(0)
  })

  for (const type of ['invoice.payment_succeeded', 'invoice.paid']) {
    it(`${type} sets paid_at once; a second delivery is a no-op`, async () => {
      expect((await post(invoiceEvent(type))).status).toBe(200)
      expect(fee!.paid_at).toEqual(expect.any(String))
      expect(fee!.stripe_invoice_status).toBe('paid')
      const firstPaidAt = fee!.paid_at

      expect((await post(invoiceEvent(type))).status).toBe(200)
      expect(writes('placement_fees')).toHaveLength(1)
      expect(fee!.paid_at).toBe(firstPaidAt)
      expect(writes('stripe_unmatched_invoices')).toHaveLength(0)
    })
  }

  it("invoice.voided records 'void' and leaves paid_at empty", async () => {
    expect((await post(invoiceEvent('invoice.voided'))).status).toBe(200)
    expect(writes('placement_fees')).toEqual([
      expect.objectContaining({ payload: { stripe_invoice_status: 'void' } }),
    ])
    expect(fee!.stripe_invoice_status).toBe('void')
    expect(fee!.paid_at).toBeNull()
  })

  it('a paid invoice with no placement_fees row is recorded in stripe_unmatched_invoices', async () => {
    fee = null
    expect((await post(invoiceEvent('invoice.paid', 'in_orphan'))).status).toBe(200)
    expect(writes('stripe_unmatched_invoices')).toEqual([
      expect.objectContaining({
        op: 'upsert',
        payload: {
          stripe_invoice_id: 'in_orphan',
          application_id: 'app-1',
          event_type: 'invoice.paid',
          amount_paid: 92000,
        },
      }),
    ])
    expect(writes('placement_fees')).toHaveLength(0)
  })

  it('a failed paid_at write returns 500 so Stripe retries', async () => {
    failWrite = 'placement_fees'
    const res = await post(invoiceEvent('invoice.paid'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Failed to record payment' })
  })

  it('a failed unmatched-invoice write returns 500 so Stripe retries', async () => {
    fee = null
    failWrite = 'stripe_unmatched_invoices'
    const res = await post(invoiceEvent('invoice.paid', 'in_orphan'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Failed to record unmatched invoice' })
  })
})

// ─── create-placement-invoice ────────────────────────────────────────────────

describe('create-placement-invoice (executed)', () => {
  let appStatus: string
  let appLoadFails = false
  let db: ReturnType<typeof fakeDb>
  let stripe: {
    customers: { list: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> }
    taxRates: { list: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> }
    invoices: { create: ReturnType<typeof vi.fn>; finalizeInvoice: ReturnType<typeof vi.fn> }
    invoiceItems: { create: ReturnType<typeof vi.fn> }
  }

  beforeEach(() => {
    appStatus = 'offered'
    stripe = {
      customers: { list: vi.fn(), create: vi.fn() },
      taxRates: { list: vi.fn(async () => ({ data: [] })), create: vi.fn(async () => ({ id: 'txr_gst' })) },
      invoices: {
        create: vi.fn(async () => ({ id: 'in_new' })),
        finalizeInvoice: vi.fn(async () => ({ hosted_invoice_url: 'https://invoice' })),
      },
      invoiceItems: { create: vi.fn(async () => ({})) },
    }
    h.stripe = stripe
    db = fakeDb(
      (q) => {
        const cols = q.cols ?? ''
        switch (q.table) {
          case 'user_roles':
            return { data: { role: 'employer' } }
          case 'employer_profiles':
            return cols.includes('stripe_customer_id')
              ? { data: { stripe_customer_id: 'cus_1', farm_name: 'Hill Farm' } }
              : { data: { id: 'emp-1' } }
          case 'applications':
            if (cols.startsWith('id, job_id'))
              return { data: { id: 'app-1', job_id: 'job-1', seeker_id: 'seek-1', jobs: { id: 'job-1', employer_id: 'emp-1' } } }
            if (cols.startsWith('status'))
              return appLoadFails ? { data: null, error: { message: 'boom' } } : { data: { status: appStatus, seeker_profiles: { user_id: null }, jobs: { created_at: '2026-12-01T00:00:00Z' } } }
            return { count: 3 }
          case 'placement_fees':
            return q.op === 'select' ? { data: null } : {}
          case 'jobs':
            // $90k salary: the senior band, $800.
            return { data: { id: 'job-1', title: 'Dairy hand', salary_min: 90000, salary_max: 90000, pay_unit: 'year' } }
          case 'placements':
            return { data: { id: 'pl-1' } }
          default:
            return {}
        }
      },
      () => ({ data: { user: { email: 'boss@hillfarm.nz' } }, error: null }),
    )
    h.db = db
  })

  const jwt = (sub: string) =>
    `x.${Buffer.from(JSON.stringify({ aud: 'authenticated', sub })).toString('base64url')}.sig`
  const call = (body: Record<string, unknown>) =>
    createInvoice(
      new Request('http://x/create-placement-invoice', {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwt('user-1')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
  const stripeCalls = () =>
    Object.values(stripe).flatMap((group) => Object.values(group).flatMap((fn) => fn.mock.calls))

  it('returns 500, not 409, when the application lookup fails', async () => {
    appLoadFails = true
    const res = await call({ application_id: 'app-1' })
    appLoadFails = false
    expect(res.status).toBe(500)
    expect(stripeCalls()).toHaveLength(0)
  })

  for (const status of ['applied', 'shortlisted', 'withdrawn', 'declined']) {
    it(`refuses an application that is ${status} with 409 and never calls Stripe`, async () => {
      appStatus = status
      const res = await call({ application_id: 'app-1' })
      expect(res.status).toBe(409)
      expect((await res.json()).error).toContain(`This applicant is ${status}, not Offered`)
      expect(stripeCalls()).toHaveLength(0)
      expect(db.calls.filter((q) => q.op !== 'select')).toHaveLength(0)
    })
  }

  it('bills the band derived from the job row, not the one in the request body', async () => {
    const res = await call({ application_id: 'app-1', fee_tier: 'entry', amount_nzd: 1 })
    expect(res.status).toBe(200)
    expect(stripe.invoiceItems.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 80000, currency: 'nzd' }),
      expect.anything(),
    )
    const feeWrite = db.calls.find((q) => q.table === 'placement_fees' && q.op === 'upsert')
    expect(feeWrite?.payload).toMatchObject({ fee_tier: 'senior', amount_nzd: 80000, stripe_invoice_id: 'in_new' })
  })

  it('passes a per-operation idempotency key to every Stripe write', async () => {
    expect((await call({ application_id: 'app-1' })).status).toBe(200)
    expect(stripe.invoices.create).toHaveBeenCalledWith(expect.anything(), {
      idempotencyKey: 'placement:invoice:app-1',
    })
    expect(stripe.invoiceItems.create).toHaveBeenCalledWith(expect.anything(), {
      idempotencyKey: 'placement:item:app-1',
    })
    expect(stripe.invoices.finalizeInvoice).toHaveBeenCalledWith('in_new', {}, {
      idempotencyKey: 'placement:finalize:app-1',
    })
    expect(stripe.taxRates.create).toHaveBeenCalledWith(expect.anything(), {
      idempotencyKey: 'placement:gst-rate:app-1',
    })
  })
})
