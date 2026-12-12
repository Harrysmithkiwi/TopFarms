import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/tremor/Card'
import { BarChart } from '@/components/tremor/BarChart'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { PanelSkeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from '@/types/domain'
import { AdminAccessDenied, isAdminAuthFailure } from '@/pages/admin/DailyBriefing'

/**
 * Founder analytics dashboard at /admin/analytics (PHASE-ANALYTICS-DESIGN.md,
 * approved 2026-06-11; access tier: existing admin role).
 *
 * Renders the four read-only admin_analytics_* RPCs (migration 039) —
 * aggregates only, no row-level records. Panels are honest about volume:
 * revenue says so plainly when no billing is recorded yet,
 * match quality warns under 30 completed applications, cohorts note the
 * sign-in/action proxy limitation (no analytics_events stream yet).
 */

// ─── RPC payload shapes (mirror migration 039 jsonb) ──────────────────────────

interface FunnelPayload {
  range: { from: string | null; to: string | null }
  seekers: { signed_up: number; onboarded: number; applied_ever: number; hired: number }
  employers: { signed_up: number; onboarded: number; posted_job: number; filled_job: number }
  pipeline: Record<string, number>
  placements_confirmed: number
}

interface CohortRow {
  cohort_month: string
  role: 'seeker' | 'employer'
  size: number
  active_30d: number
  active_90d: number
  acted_m1: number
  acted_m2: number
  acted_m3: number
}

interface CohortsPayload {
  note: string
  cohorts: CohortRow[]
}

interface MatchBand {
  band: string
  applications: number
  hired: number
  placement_rate: number | null
}

interface MatchQualityPayload {
  completed_total: number
  low_n_warning: boolean
  mean_score_hired: number | null
  mean_score_declined: number | null
  bands: MatchBand[]
}

interface RevenuePayload {
  range: { from: string | null; to: string | null }
  listing_fees: {
    monthly: { month: string; payments: number; total_nzd: number }[]
    by_tier: { tier: number; payments: number; total_nzd: number }[]
  }
  placement_fees: {
    monthly: { month: string; confirmed: number; total_nzd: number }[]
    by_region: { region: string; confirmed: number; total_nzd: number }[]
    by_tier: { fee_tier: string | null; confirmed: number; total_nzd: number }[]
  }
  pipeline: { acknowledged_unconfirmed: number; value_nzd: number }
}

// Pipeline display order = the real state machine (domain.ts VALID_TRANSITIONS).
const PIPELINE_ORDER: ApplicationStatus[] = [
  'applied',
  'review',
  'interview',
  'shortlisted',
  'offered',
  'hired',
  'declined',
  'withdrawn',
]

/** Amounts arrive in NZD cents (migration 039 sums amount_nzd, which is cents).
 *  Whole dollars print bare ("$200"); anything else gets both cents ("$12.50", never "$12.5"). */
const nzd = (cents: number) =>
  new Intl.NumberFormat('en-NZ', {
    style: 'currency',
    currency: 'NZD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
const pct = (num: number, den: number) => (den > 0 ? `${Math.round((num / den) * 100)}%` : '—')

// ─── Shared bits ──────────────────────────────────────────────────────────────

function Panel({
  eyebrow,
  title,
  caption,
  children,
}: {
  eyebrow: string
  title: string
  caption?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <div className="text-text-subtle text-micro font-medium tracking-[0.04em] uppercase">
        {eyebrow}
      </div>
      {/* Phase 5.0c — a panel title IS a heading. This was a <div>, so the four
          analytics panels were invisible to heading navigation and the spec
          asserting getByRole('heading') could never pass. h1 (AdminPageHeader)
          -> h2 keeps the order valid. */}
      <h2 className="text-text mt-0.5 text-base font-bold">{title}</h2>
      {caption && <p className="text-text-muted mt-1 text-xs">{caption}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  )
}

function StageRow({
  label,
  value,
  rate,
}: {
  label: string
  value: number | string
  rate?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <span className="text-text-muted">{label}</span>
      <span className="flex items-baseline gap-2 tabular-nums">
        <span className="text-text font-bold">{value}</span>
        {rate && <span className="text-text-muted text-xs">{rate}</span>}
      </span>
    </div>
  )
}

/** Sub-heading inside a panel. Was opacity-60, which is token-free and unverifiable. */
function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-text-subtle text-xs font-medium tracking-[0.04em] uppercase">{children}</h3>
  )
}

/** Wide tables scroll inside a focusable region instead of colliding at 390. */
function ScrollTable({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="focus-visible:outline-brand rounded-8 -mx-1 overflow-x-auto px-1 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {children}
    </div>
  )
}

const TH = 'text-text-subtle text-xs font-medium tracking-[0.04em] whitespace-nowrap uppercase'

/** '2026-08' → 'Aug 2026'. */
function monthLabel(ym: string): string {
  const d = new Date(`${ym}-01T00:00:00`)
  return Number.isNaN(d.getTime())
    ? ym
    : d.toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' })
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface LeadsPayload {
  total: number
  by_status: { new: number; contacted: number; onboarded: number; dead: number }
  by_type: { employer: number; seeker: number }
  converted: number
  pending_review: number
}

type Status = 'loading' | 'ready' | 'error' | 'unauthorised'

export function AdminAnalytics() {
  const [funnel, setFunnel] = useState<FunnelPayload | null>(null)
  const [cohorts, setCohorts] = useState<CohortsPayload | null>(null)
  const [match, setMatch] = useState<MatchQualityPayload | null>(null)
  const [revenue, setRevenue] = useState<RevenuePayload | null>(null)
  const [leads, setLeads] = useState<LeadsPayload | null>(null)
  const [status, setStatus] = useState<Status>('loading')

  // Initial state is 'loading'; retry() re-enters it. load itself sets state only
  // after the await, so the mount effect doesn't set state synchronously.
  const load = useCallback(async () => {
    try {
      const [f, c, m, r, ld] = await Promise.all([
        supabase.rpc('admin_analytics_funnel', { p_from: null, p_to: null }),
        supabase.rpc('admin_analytics_cohorts'),
        supabase.rpc('admin_analytics_match_quality'),
        supabase.rpc('admin_analytics_revenue', { p_from: null, p_to: null }),
        supabase.rpc('admin_analytics_leads'),
      ])
      const firstError = f.error ?? c.error ?? m.error ?? r.error ?? ld.error
      // AD5: shape, not just presence. A wrong-shaped payload threw during render and
      // took down the admin shell; it is this page's error state instead.
      const fd = f.data as unknown as Partial<FunnelPayload> | null
      const cd = c.data as unknown as Partial<CohortsPayload> | null
      const md = m.data as unknown as Partial<MatchQualityPayload> | null
      const rd = r.data as unknown as Partial<RevenuePayload> | null
      const lt = ld.data as unknown as Partial<LeadsPayload> | null
      const wellFormed =
        !!fd?.seekers &&
        !!fd.employers &&
        Array.isArray(cd?.cohorts) &&
        Array.isArray(md?.bands) &&
        !!rd?.listing_fees &&
        !!rd.placement_fees &&
        !!rd.pipeline &&
        !!lt?.by_status
      if (firstError || !wellFormed) {
        console.error('AdminAnalytics load failed', firstError ?? 'malformed payload')
        setStatus(isAdminAuthFailure(firstError) ? 'unauthorised' : 'error')
        return
      }
      setFunnel(f.data as unknown as FunnelPayload)
      setCohorts(c.data as unknown as CohortsPayload)
      setMatch(m.data as unknown as MatchQualityPayload)
      setRevenue(r.data as unknown as RevenuePayload)
      setLeads(ld.data as unknown as LeadsPayload)
      setStatus('ready')
    } catch (e) {
      console.error('AdminAnalytics load failed', e)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount; every setState inside load() follows an await
    void load()
  }, [load])

  const retry = () => {
    setStatus('loading')
    void load()
  }

  const revenueIsEmpty =
    revenue &&
    revenue.listing_fees.monthly.length === 0 &&
    revenue.placement_fees.monthly.length === 0 &&
    revenue.pipeline.acknowledged_unconfirmed === 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title="Founder analytics"
        description="Aggregates only, all-time range."
      />

      {status === 'loading' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <span role="status" aria-live="polite" className="sr-only">
            Loading analytics
          </span>
          {Array.from({ length: 4 }).map((_, i) => (
            <PanelSkeleton key={i} height={160} />
          ))}
        </div>
      )}

      {status === 'error' && (
        <Card>
          <ErrorState message="We could not load analytics" onRetry={retry} />
        </Card>
      )}

      {status === 'unauthorised' && (
        <Card>
          <AdminAccessDenied onRetry={retry} />
        </Card>
      )}

      {status === 'ready' && funnel && cohorts && match && revenue && leads && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* ── Funnel ── */}
          <Panel
            eyebrow="Acquisition"
            title="Funnel"
            caption="A snapshot. The pipeline has no transition timestamps yet, so time in stage is not shown."
          >
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <GroupLabel>Seekers</GroupLabel>
                <StageRow label="Signed up" value={funnel.seekers.signed_up} />
                <StageRow
                  label="Onboarded"
                  value={funnel.seekers.onboarded}
                  rate={pct(funnel.seekers.onboarded, funnel.seekers.signed_up)}
                />
                <StageRow
                  label="Applied (ever)"
                  value={funnel.seekers.applied_ever}
                  rate={pct(funnel.seekers.applied_ever, funnel.seekers.onboarded)}
                />
                <StageRow
                  label="Hired"
                  value={funnel.seekers.hired}
                  rate={pct(funnel.seekers.hired, funnel.seekers.applied_ever)}
                />
              </div>
              <div>
                <GroupLabel>Employers</GroupLabel>
                <StageRow label="Signed up" value={funnel.employers.signed_up} />
                <StageRow
                  label="Onboarded"
                  value={funnel.employers.onboarded}
                  rate={pct(funnel.employers.onboarded, funnel.employers.signed_up)}
                />
                <StageRow
                  label="Posted a job"
                  value={funnel.employers.posted_job}
                  rate={pct(funnel.employers.posted_job, funnel.employers.onboarded)}
                />
                <StageRow
                  label="Filled a job"
                  value={funnel.employers.filled_job}
                  rate={pct(funnel.employers.filled_job, funnel.employers.posted_job)}
                />
              </div>
            </div>
            <div className="border-border mt-4 border-t pt-3">
              <GroupLabel>Application pipeline (current statuses)</GroupLabel>
              {PIPELINE_ORDER.map((s) => (
                <StageRow
                  key={s}
                  label={APPLICATION_STATUS_LABELS[s]}
                  value={funnel.pipeline[s] ?? 0}
                />
              ))}
              {/* A count of confirmed placement fees, not a sum: "($)" was wrong. */}
              <StageRow label="Placements confirmed" value={funnel.placements_confirmed} />
            </div>
          </Panel>

          {/* ── Cohorts ── */}
          <Panel
            eyebrow="Retention"
            title="Cohort retention"
            caption="Proxies: sign-in recency, and took an action in months 1–3 after joining. True retention curves need event tracking."
          >
            {cohorts.cohorts.length === 0 ? (
              <p className="text-text-muted text-sm">No signup cohorts yet.</p>
            ) : (
              <ScrollTable label="Cohort retention table">
                <table className="w-full text-left text-sm tabular-nums">
                  <thead>
                    <tr>
                      <th scope="col" className={`${TH} py-1 pr-3`}>
                        Cohort
                      </th>
                      <th scope="col" className={`${TH} pr-3`}>
                        Role
                      </th>
                      <th scope="col" className={`${TH} pr-3 text-right`}>
                        Size
                      </th>
                      <th scope="col" className={`${TH} pr-3 text-right`}>
                        Active ≤30d
                      </th>
                      <th scope="col" className={`${TH} pr-3 text-right`}>
                        Active ≤90d
                      </th>
                      <th scope="col" className={`${TH} pr-3 text-right`}>
                        Acted M+1
                      </th>
                      <th scope="col" className={`${TH} pr-3 text-right`}>
                        M+2
                      </th>
                      <th scope="col" className={`${TH} text-right`}>
                        M+3
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cohorts.cohorts.map((c) => (
                      <tr key={`${c.cohort_month}-${c.role}`} className="border-border border-t">
                        <td className="py-1.5 pr-3 whitespace-nowrap">
                          {monthLabel(c.cohort_month)}
                        </td>
                        <td className="pr-3">{c.role === 'seeker' ? 'Seeker' : 'Employer'}</td>
                        <td className="pr-3 text-right font-bold">{c.size}</td>
                        <td className="pr-3 text-right">{pct(c.active_30d, c.size)}</td>
                        <td className="pr-3 text-right">{pct(c.active_90d, c.size)}</td>
                        <td className="pr-3 text-right">{pct(c.acted_m1, c.size)}</td>
                        <td className="pr-3 text-right">{pct(c.acted_m2, c.size)}</td>
                        <td className="text-right">{pct(c.acted_m3, c.size)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollTable>
            )}
            {cohorts.cohorts.length > 0 && cohorts.cohorts.length < 3 && (
              <p className="text-text-muted mt-3 text-xs">
                Trend lines need about 3 months of signups. Early days.
              </p>
            )}
          </Panel>

          {/* ── Match quality ── */}
          <Panel
            eyebrow="Quality"
            title="Match quality"
            caption="Do higher match scores convert to hires? Completed applications only (hired or declined)."
          >
            {match.low_n_warning && (
              <p className="text-warn-text-on-bg mb-3 text-xs">
                Low volume: {match.completed_total} completed application
                {match.completed_total === 1 ? '' : 's'}; needs about 30 for signal.
              </p>
            )}
            {match.bands.length === 0 ? (
              <p className="text-text-muted text-sm">No completed applications to band yet.</p>
            ) : (
              <>
                <BarChart
                  className="mb-4 h-48"
                  ariaLabel="Applications and hires by match-score band"
                  ariaDescription="Grouped bar chart comparing application volume against hires within each match-score band."
                  data={match.bands.map((b) => ({
                    band: b.band,
                    Applications: b.applications,
                    Hired: b.hired,
                  }))}
                  index="band"
                  categories={['Applications', 'Hired']}
                  colors={['brand', 'brandLight']}
                  showLegend
                />
                <ScrollTable label="Match quality table">
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead>
                      <tr>
                        <th scope="col" className={`${TH} py-1 pr-3`}>
                          Score band
                        </th>
                        <th scope="col" className={`${TH} pr-3 text-right`}>
                          Applications
                        </th>
                        <th scope="col" className={`${TH} pr-3 text-right`}>
                          Hired
                        </th>
                        <th scope="col" className={`${TH} text-right`}>
                          Placement rate
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {match.bands.map((b) => (
                        <tr key={b.band} className="border-border border-t">
                          <td className="py-1.5 pr-3">{b.band}</td>
                          <td className="pr-3 text-right">{b.applications}</td>
                          <td className="pr-3 text-right">{b.hired}</td>
                          <td className="text-right">
                            {b.placement_rate != null
                              ? `${Math.round(b.placement_rate * 100)}%`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollTable>
              </>
            )}
            <div className="text-text-muted mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs">
              <span>Mean score (hired): {match.mean_score_hired ?? '—'}</span>
              <span>Mean score (declined): {match.mean_score_declined ?? '—'}</span>
            </div>
          </Panel>

          {/* ── Revenue ── */}
          <Panel
            eyebrow="Billing"
            title="Revenue"
            caption={
              revenueIsEmpty
                ? 'No billing recorded yet. The zeros below are real, not placeholders.'
                : 'Listing fees and placement fees, NZD. Placement fees exclude GST.'
            }
          >
            <div className="grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
              <div>
                <GroupLabel>Listing fees by month</GroupLabel>
                {revenue.listing_fees.monthly.length === 0 ? (
                  <p className="text-text-muted py-1">No payments recorded.</p>
                ) : (
                  revenue.listing_fees.monthly.map((m) => (
                    <StageRow
                      key={m.month}
                      label={`${monthLabel(m.month)} · ${m.payments} paid`}
                      value={nzd(m.total_nzd)}
                    />
                  ))
                )}
              </div>
              <div>
                <GroupLabel>Placement fees by month (ex GST)</GroupLabel>
                {revenue.placement_fees.monthly.length === 0 ? (
                  <p className="text-text-muted py-1">No confirmed placements.</p>
                ) : (
                  revenue.placement_fees.monthly.map((m) => (
                    <StageRow
                      key={m.month}
                      label={`${monthLabel(m.month)} · ${m.confirmed} confirmed`}
                      value={nzd(m.total_nzd)}
                    />
                  ))
                )}
              </div>
            </div>
            <div className="border-border mt-4 border-t pt-3 text-sm">
              <StageRow
                label={`Acknowledged, not yet confirmed · ${revenue.pipeline.acknowledged_unconfirmed}`}
                value={nzd(revenue.pipeline.value_nzd)}
                rate="ex GST"
              />
            </div>
          </Panel>

          {/* ── Leads (top-of-funnel; L4 wiring) ── */}
          <Panel
            eyebrow="Top of funnel"
            title="Leads"
            caption="From discovery to signup. Approved leads only; staging awaits review."
          >
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <GroupLabel>By status</GroupLabel>
                <StageRow label="New" value={leads.by_status.new} />
                <StageRow label="Contacted" value={leads.by_status.contacted} />
                <StageRow
                  label="Onboarded (converted)"
                  value={leads.by_status.onboarded}
                  rate={pct(leads.converted, leads.total)}
                />
                <StageRow label="Dead" value={leads.by_status.dead} />
              </div>
              <div>
                <GroupLabel>Mix</GroupLabel>
                <StageRow label="Employers" value={leads.by_type.employer} />
                <StageRow label="Seekers" value={leads.by_type.seeker} />
                <StageRow label="Total leads" value={leads.total} />
                <StageRow label="Pending review (staging)" value={leads.pending_review} />
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
