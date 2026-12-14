import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DailyBriefing } from '@/pages/admin/DailyBriefing'
import { AdminRevenue } from '@/pages/admin/AdminRevenue'
import { AdminAnalytics } from '@/pages/admin/AdminAnalytics'

// Wave 6 ticket B: the four states on the three hand-rolled admin fetches.
// rpc is mocked by function name (not call order) because retry calls every RPC again.
const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: rpcMock } }))

type Res = { data: unknown; error: { code?: string; message?: string } | null }
const ok = (data: unknown): Res => ({ data, error: null })
const fail: Res = { data: null, error: { code: 'XX000', message: 'boom' } }
const forbidden: Res = {
  data: null,
  error: { code: 'P0001', message: 'Forbidden: admin role required' },
}

const BRIEFING = {
  signups_yesterday: 0,
  signups_prior: 0,
  jobs_posted_yesterday: 0,
  jobs_posted_prior: 0,
  applications_yesterday: 0,
  applications_prior: 0,
  placements_acked_yesterday: 0,
  placements_acked_prior: 0,
  revenue_snapshot: { placements_acked_this_month: 0, placements_confirmed_this_month: 0 },
  resend_stats: { unavailable: true },
}
const ALERTS_EMPTY = {
  webhook_failures: [],
  cron_health: [
    {
      jobname: 'resend-poll',
      last_status: 'succeeded',
      last_message: null,
      last_start: null,
      last_end: null,
    },
  ],
}
const TREND_ZERO = [{ date: '2026-12-10', signups: 0 }]

const REVENUE_SUMMARY = {
  placements_total: 0,
  invoiced_cents: 0,
  paid_cents: 0,
  outstanding_cents: 0,
  overdue_cents: 0,
  uncollectible_cents: 0,
  waived_count: 0,
  acknowledged_uninvoiced_cents: 0,
  listing_revenue_cents: 0,
}

const ANALYTICS: Record<string, unknown> = {
  admin_analytics_funnel: {
    range: { from: null, to: null },
    seekers: { signed_up: 0, onboarded: 0, applied_ever: 0, hired: 0 },
    employers: { signed_up: 0, onboarded: 0, posted_job: 0, filled_job: 0 },
    pipeline: {},
    placements_confirmed: 0,
  },
  admin_analytics_cohorts: { note: '', cohorts: [] },
  admin_analytics_match_quality: {
    completed_total: 0,
    low_n_warning: true,
    mean_score_hired: null,
    mean_score_declined: null,
    bands: [],
  },
  admin_analytics_revenue: {
    range: { from: null, to: null },
    listing_fees: { monthly: [], by_tier: [] },
    placement_fees: {
      monthly: [{ month: '2026-11', confirmed: 1, total_nzd: 1250 }],
      by_region: [],
      by_tier: [],
    },
    pipeline: { acknowledged_unconfirmed: 0, value_nzd: 0 },
  },
  admin_analytics_leads: {
    total: 0,
    by_status: { new: 0, contacted: 0, onboarded: 0, dead: 0 },
    by_type: { employer: 0, seeker: 0 },
    converted: 0,
    pending_review: 0,
  },
}

/** Route rpc by name; `override` wins for the names it lists. */
function routeRpc(base: Record<string, Res>, override: Record<string, () => Promise<Res>> = {}) {
  rpcMock.mockImplementation((name: string) =>
    override[name] ? override[name]() : Promise.resolve(base[name] ?? fail),
  )
}

const BRIEFING_OK = {
  admin_get_daily_briefing: ok(BRIEFING),
  admin_get_system_alerts: ok(ALERTS_EMPTY),
  admin_get_signups_trend: ok(TREND_ZERO),
}
const ANALYTICS_OK = Object.fromEntries(Object.entries(ANALYTICS).map(([k, v]) => [k, ok(v)]))

// Braces matter: a function returned from beforeEach is run as teardown.
beforeEach(() => {
  rpcMock.mockReset()
})

/** Error → click retry → the page is loading again (announced) while the call is held. */
async function expectRetryReentersLoading(loadingText: string, rpcName: string, okRes: Res) {
  const retryBtn = await screen.findByRole('button', { name: /try again/i })
  let release!: (r: Res) => void
  const held = new Promise<Res>((r) => (release = r))
  const prev = rpcMock.getMockImplementation()!
  rpcMock.mockImplementation((name: string) => (name === rpcName ? held : prev(name)))
  fireEvent.click(retryBtn)
  expect(screen.getByRole('status')).toHaveTextContent(loadingText)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  release(okRes)
  await waitFor(() => expect(screen.queryByText(loadingText)).not.toBeInTheDocument())
}

describe('DailyBriefing states', () => {
  it('announces loading', () => {
    rpcMock.mockReturnValue(new Promise(() => {}))
    render(<DailyBriefing />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading daily briefing')
  })

  it('error shows ErrorState, retry re-enters loading, then renders', async () => {
    routeRpc({ ...BRIEFING_OK, admin_get_daily_briefing: fail })
    render(<DailyBriefing />)
    expect(await screen.findByText("We could not load the daily briefing")).toBeInTheDocument()
    await expectRetryReentersLoading(
      'Loading daily briefing',
      'admin_get_daily_briefing',
      ok(BRIEFING),
    )
    expect(await screen.findByRole('heading', { name: 'Signups yesterday' })).toBeInTheDocument()
  })

  it('gate refusal is the unauthorised state, not an error', async () => {
    routeRpc({ ...BRIEFING_OK, admin_get_daily_briefing: forbidden })
    render(<DailyBriefing />)
    expect(await screen.findByText('Access denied')).toBeInTheDocument()
  })

  it('empty: all-clear reads as good news, flat trend says so in words', async () => {
    routeRpc(BRIEFING_OK)
    render(<DailyBriefing />)
    expect(await screen.findByText(/All clear: no failed calls/)).toBeInTheDocument()
    expect(screen.getByText(/None of 1 scheduled job failed/)).toBeInTheDocument()
    expect(screen.getByText('No signups in the last 14 days.')).toBeInTheDocument()
    expect(screen.queryByText(/last 24 hours/)).not.toBeInTheDocument()
  })

  it('alerts label the response honestly and count what is hidden', async () => {
    const failures = Array.from({ length: 7 }, (_, i) => ({
      id: String(i),
      status_code: i === 0 ? null : 500,
      error_body: i === 0 ? null : 'upstream exploded',
      created: '2026-12-12T00:15:00Z',
    }))
    routeRpc({
      ...BRIEFING_OK,
      admin_get_system_alerts: ok({ webhook_failures: failures, cron_health: [] }),
    })
    render(<DailyBriefing />)
    expect(await screen.findByRole('columnheader', { name: 'Response' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Endpoint' })).not.toBeInTheDocument()
    expect(screen.getByText('No response')).toBeInTheDocument()
    expect(screen.getByText('No response body')).toBeInTheDocument()
    expect(screen.getByText('Showing 5 of 7 recent failures.')).toBeInTheDocument()
  })
})

describe('AdminRevenue states', () => {
  const REV_OK = ok({ summary: REVENUE_SUMMARY, rows: [] })
  const FLAGS_EMPTY = ok({ outside_hires: [], unmatched_invoices: [] })

  it('announces loading', () => {
    rpcMock.mockReturnValue(new Promise(() => {}))
    render(<AdminRevenue />)
    const statuses = screen.getAllByRole('status')
    expect(statuses.some((el) => el.textContent?.includes('Loading revenue'))).toBe(true)
    expect(screen.getByRole('status', { name: 'Loading billing flags' })).toBeInTheDocument()
  })

  it('error shows ErrorState, retry re-enters loading, then renders', async () => {
    routeRpc({ admin_revenue_reconciliation: fail, admin_billing_flags: FLAGS_EMPTY })
    render(<AdminRevenue />)
    expect(await screen.findByText("We could not load revenue")).toBeInTheDocument()
    await expectRetryReentersLoading('Loading revenue', 'admin_revenue_reconciliation', REV_OK)
    expect(await screen.findByText('No placement fees yet')).toBeInTheDocument()
  })

  it('gate refusal is the unauthorised state', async () => {
    routeRpc({ admin_revenue_reconciliation: forbidden, admin_billing_flags: FLAGS_EMPTY })
    render(<AdminRevenue />)
    expect(await screen.findByText('Access denied')).toBeInTheDocument()
  })

  it('empty, with every KPI stating its period and NZD formatting', async () => {
    routeRpc({ admin_revenue_reconciliation: REV_OK, admin_billing_flags: FLAGS_EMPTY })
    render(<AdminRevenue />)
    expect(await screen.findByText('No placement fees yet')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Invoiced, all time' })).toBeInTheDocument()
    expect(screen.getByText(/excluding GST/)).toBeInTheDocument()
    expect(screen.getAllByText('$0').length).toBeGreaterThan(0)
  })

  it('a fee row shows NZD, the tier label and an ex-GST header', async () => {
    routeRpc({
      admin_billing_flags: FLAGS_EMPTY,
      admin_revenue_reconciliation: ok({
        summary: { ...REVENUE_SUMMARY, invoiced_cents: 20000 },
        rows: [
          {
            id: 'r1',
            farm_name: 'Hill Farm',
            job_title: 'Milker',
            fee_tier: 'entry',
            amount_nzd: 20000,
            discount_pct: 0,
            waived_reason: null,
            acknowledged_at: '2026-12-01T00:00:00Z',
            confirmed_at: '2026-12-02T00:00:00Z',
            paid_at: null,
            stripe_invoice_status: 'open',
            stripe_invoice_id: null,
            days_outstanding: 3,
          },
        ],
      }),
    })
    render(<AdminRevenue />)
    expect(await screen.findByRole('columnheader', { name: 'Fee (ex GST)' })).toBeInTheDocument()
    expect(screen.getByText('Milker · Entry Level')).toBeInTheDocument()
    expect(screen.getAllByText('$200').length).toBe(2) // KPI + row
  })

  it('billing flags: empty, error, unauthorised, and both lists', async () => {
    routeRpc({ admin_revenue_reconciliation: REV_OK, admin_billing_flags: FLAGS_EMPTY })
    const { unmount } = render(<AdminRevenue />)
    expect(await screen.findByText('Nothing to check')).toBeInTheDocument()
    unmount()

    routeRpc({ admin_revenue_reconciliation: REV_OK, admin_billing_flags: fail })
    const second = render(<AdminRevenue />)
    expect(await screen.findByText('We could not load billing flags')).toBeInTheDocument()
    second.unmount()

    routeRpc({ admin_revenue_reconciliation: REV_OK, admin_billing_flags: forbidden })
    const third = render(<AdminRevenue />)
    expect(await screen.findByText('Access denied')).toBeInTheDocument()
    third.unmount()

    routeRpc({
      admin_revenue_reconciliation: REV_OK,
      admin_billing_flags: ok({
        outside_hires: [
          { job_id: 'j1', job_title: 'Relief Milker', farm_name: 'Hill Farm', filled_at: '2026-12-10T00:00:00Z', contacts_opened: 2 },
        ],
        unmatched_invoices: [
          { stripe_invoice_id: 'in_1', event_type: 'invoice.paid', amount_paid: 23000, received_at: '2026-12-11T00:00:00Z', farm_name: 'Hill Farm', job_title: 'Relief Milker' },
        ],
      }),
    })
    render(<AdminRevenue />)
    expect(await screen.findByRole('table', { name: /hired outside topfarms/i })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: /paid invoices with no placement fee/i })).toBeInTheDocument()
    expect(screen.getByText('$230')).toBeInTheDocument()
  })
})


describe('AdminAnalytics states', () => {
  it('announces loading', () => {
    rpcMock.mockReturnValue(new Promise(() => {}))
    render(<AdminAnalytics />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading analytics')
  })

  it('error shows ErrorState (no raw message), retry re-enters loading, then renders', async () => {
    routeRpc({ ...ANALYTICS_OK, admin_analytics_cohorts: fail })
    render(<AdminAnalytics />)
    expect(await screen.findByText("We could not load analytics")).toBeInTheDocument()
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument()
    await expectRetryReentersLoading(
      'Loading analytics',
      'admin_analytics_cohorts',
      ANALYTICS_OK.admin_analytics_cohorts,
    )
    expect(await screen.findByRole('heading', { name: 'Cohort retention' })).toBeInTheDocument()
  })

  it('gate refusal is the unauthorised state', async () => {
    routeRpc({ ...ANALYTICS_OK, admin_analytics_funnel: forbidden })
    render(<AdminAnalytics />)
    expect(await screen.findByText('Access denied')).toBeInTheDocument()
  })

  it('empty tables say so, labels are words, money is NZD, no internal refs', async () => {
    routeRpc(ANALYTICS_OK)
    const { container } = render(<AdminAnalytics />)
    expect(await screen.findByText('No signup cohorts yet.')).toBeInTheDocument()
    expect(screen.getByText('No completed applications to band yet.')).toBeInTheDocument()
    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument()
    expect(screen.getByText('Applied')).toBeInTheDocument()
    expect(screen.getByText('Placements confirmed')).toBeInTheDocument()
    expect(screen.getByText('$12.50')).toBeInTheDocument()
    expect(screen.getByText('Nov 2026 · 1 confirmed')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/§|PEND-01|\(\$\)/)
  })
})
