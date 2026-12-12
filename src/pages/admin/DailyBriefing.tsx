import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/tremor/Card'
import { AreaChart } from '@/components/tremor/AreaChart'
import { Tag } from '@/components/ui/Tag'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { KpiCard } from '@/components/admin/KpiCard'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { PanelSkeleton } from '@/components/ui/Skeleton'
import { supabase } from '@/lib/supabase'

interface DailyBriefingPayload {
  signups_yesterday: number
  signups_prior: number
  jobs_posted_yesterday: number
  jobs_posted_prior: number
  applications_yesterday: number
  applications_prior: number
  placements_acked_yesterday: number
  placements_acked_prior: number
  revenue_snapshot: {
    placements_acked_this_month: number
    placements_confirmed_this_month: number
  }
  resend_stats:
    | { unavailable: true }
    | { stale: true; cached_at: string; value: { rate: number; total: number } }
    | { fresh: true; cached_at: string; value: { rate: number; total: number } }
}

interface SystemAlertsPayload {
  // From net._http_response (migration 023:185-189): the database's own outbound HTTP
  // calls. The RPC returns no endpoint, so the column shows the response instead.
  webhook_failures: Array<{
    id: string
    status_code: number | null
    error_body: string | null
    created: string
  }>
  cron_health: Array<{
    jobname: string
    last_status: string | null
    last_message: string | null
    last_start: string | null
    last_end: string | null
  }>
}

/**
 * DailyBriefing — `/admin` landing page.
 *
 * Data sources (RPCs from migration 023):
 *   - admin_get_daily_briefing  → counts + revenue + Resend cache snapshot
 *   - admin_get_system_alerts   → webhook_failures + cron_health
 *   - admin_get_signups_trend   → daily signups
 */

/**
 * Is this PostgREST error the admin gate refusing us, rather than a fault?
 * 42501 = anonymous (ACL), P0001 "Forbidden…" = signed-in non-admin.
 * ponytail: copy of AdminTable's private isAuthFailure; import it once AdminTable exports it.
 */
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: shared with the other wave-6 admin pages; admin page, HMR full-reload is fine
export function isAdminAuthFailure(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  if (error.code === '42501') return true
  return error.code === 'P0001' && /forbidden|not authenticated/i.test(error.message ?? '')
}

/** §5 Unauthorised view. Same copy as AdminTable's, so the admin says it one way. */
export function AdminAccessDenied({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="py-12 text-center">
      <p className="text-text text-xl font-bold">Access denied</p>
      <p className="text-text-muted mx-auto mt-2 max-w-sm text-sm">
        Your account no longer has admin access to this data. If you were just signed in as an
        admin, your session may have changed. Try again, or sign in again.
      </p>
      <Button variant="outline" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

/** en-NZ day, month and time, no seconds, independent of the device locale. */
function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-NZ', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Eyebrow + title header, consistent across every admin card. */
function CardHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <div className="text-text-subtle text-micro font-medium tracking-[0.04em] uppercase">
        {eyebrow}
      </div>
      {/* h2, not a div: heading navigation is how a screen-reader user moves
          around a dashboard. The eyebrow labels the group; the title names it. */}
      <h2 className="text-text mt-0.5 text-base font-bold">{title}</h2>
    </div>
  )
}

/**
 * Percentage change yesterday vs the prior day. Null when there's no usable
 * baseline, so we render an honest "—" rather than a fabricated number.
 *
 * The floor matters as much as the divide-by-zero guard. One signup on Monday
 * and none on Tuesday is a -100% red alarm pill, which is arithmetically true
 * and informationally worthless. Below DELTA_MIN_BASE a percentage says more
 * about the denominator than the trend.
 *
 * Exported for unit coverage of both no-baseline branches.
 */
const DELTA_MIN_BASE = 5

// eslint-disable-next-line react-refresh/only-export-components -- deliberate: exported for unit coverage; admin page, HMR full-reload is fine
export function pctDelta(today: number, prior: number): number | null {
  if (!prior || prior < DELTA_MIN_BASE) return null // 0 / undefined / NaN / too small to rate
  return Math.round(((today - prior) / prior) * 100)
}

const TREND_DAYS = 14
const ALERTS_SHOWN = 5

/** One day in the signups timeseries from admin_get_signups_trend (ISO date + count). */
interface SignupsTrendRow {
  date: string // 'YYYY-MM-DD' (UTC calendar day)
  signups: number
}

/** Map RPC rows to the AreaChart shape: short day label + capitalised category. */
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: exported for unit coverage; admin page, HMR full-reload is fine
export function formatTrend(rows: SignupsTrendRow[]): { date: string; Signups: number }[] {
  return rows.map((r) => ({
    // append T00:00:00 so the ISO date parses as local midnight, not UTC —
    // keeps the day label from drifting a day under NZ's UTC+12/13 offset.
    date: new Date(r.date + 'T00:00:00').toLocaleDateString('en-NZ', {
      day: '2-digit',
      month: 'short',
    }),
    Signups: r.signups,
  }))
}

/** Good news has to look like good news (DESIGN.md §5 Empty). */
function AllClear({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <CheckCircle2 className="text-success mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="text-text text-sm font-medium">{children}</p>
    </div>
  )
}

/**
 * ResendIndicator — Resend delivery-rate stat from admin_metrics_cache.
 * Branches: unavailable → honest copy; no sends → "No sends yet"; else delivered of total,
 * rate, last-checked.
 * Tag: >=95% healthy, 80-94% watch, <80% low. A word, since the number sits beside it.
 */
function ResendIndicator({ resend }: { resend: DailyBriefingPayload['resend_stats'] }) {
  if ('unavailable' in resend) {
    return (
      <div className="text-text-muted text-label">
        Delivery data unavailable. Check Resend dashboard.
      </div>
    )
  }
  const isStale = 'stale' in resend
  const total = resend.value?.total ?? 0
  if (total === 0) {
    return <div className="text-text-muted text-label">No sends yet.</div>
  }
  // A rate always carries its denominator (DESIGN.md §6, final audit F-16).
  const delivered = Math.round((resend.value?.rate ?? 0) * total)
  const ratePct = Math.round((resend.value?.rate ?? 0) * 100)
  const [variant, word]: ['green' | 'warn' | 'red', string] =
    ratePct >= 95 ? ['green', 'Healthy'] : ratePct >= 80 ? ['warn', 'Watch'] : ['red', 'Low']
  return (
    <div className="space-y-1">
      <div className="flex items-baseline gap-2">
        <span className="text-text text-2xl font-bold tabular-nums">
          {delivered} of {total}
        </span>
        <span className="text-text-muted text-label">delivered ({ratePct}%)</span>
        <Tag variant={variant}>{word}</Tag>
      </div>
      <div className="text-text-muted text-label">
        {isStale ? 'Stale · ' : ''}Last checked {formatWhen(resend.cached_at)}
      </div>
    </div>
  )
}

function SystemAlerts({ alerts }: { alerts: SystemAlertsPayload }) {
  const failures = alerts.webhook_failures ?? []
  const cron = alerts.cron_health ?? []
  const failedJobs = cron.filter((j) => j.last_status === 'failed')

  return (
    <div className="mt-4 space-y-5">
      <section aria-labelledby="alerts-http">
        <h3 id="alerts-http" className="text-text text-label font-bold">
          Outbound calls
        </h3>
        <p className="text-text-muted text-label mt-0.5">
          HTTP calls the database made that failed or got no response, newest first. Email delivery
          is reported separately by Resend.
        </p>
        <div className="mt-3">
          {failures.length === 0 ? (
            <AllClear>All clear: no failed calls in the response log.</AllClear>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="text-label w-full tabular-nums">
                  <thead>
                    <tr className="border-border border-b">
                      {['Response', 'Status', 'When'].map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="text-text-subtle text-micro px-2 py-2 text-left font-medium tracking-[0.04em] uppercase first:pl-0"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {failures.slice(0, ALERTS_SHOWN).map((f) => {
                      const body = f.error_body?.trim()
                      return (
                        <tr key={f.id} className="border-border border-b last:border-0">
                          <td
                            className="text-text max-w-[220px] truncate px-2 py-2 pl-0"
                            title={body || undefined}
                          >
                            {body || <span className="text-text-muted">No response body</span>}
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <Tag variant="red">
                              {f.status_code != null ? `HTTP ${f.status_code}` : 'No response'}
                            </Tag>
                          </td>
                          <td className="text-text-muted px-2 py-2 whitespace-nowrap">
                            {formatWhen(f.created)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {failures.length > ALERTS_SHOWN && (
                <p className="text-text-muted text-label mt-2">
                  Showing {ALERTS_SHOWN} of {failures.length} recent failures.
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="alerts-cron" className="border-border border-t pt-4">
        <h3 id="alerts-cron" className="text-text text-label font-bold">
          Scheduled jobs
        </h3>
        <div className="mt-2">
          {cron.length === 0 ? (
            <p className="text-text-muted text-label">No scheduled jobs found.</p>
          ) : failedJobs.length === 0 ? (
            <AllClear>
              None of {cron.length} scheduled job{cron.length === 1 ? '' : 's'} failed on its last
              run.
            </AllClear>
          ) : (
            <ul className="space-y-2">
              {failedJobs.map((j) => (
                <li key={j.jobname} className="text-label">
                  <span className="text-text font-bold">{j.jobname}</span>{' '}
                  <Tag variant="red">Failed</Tag>
                  {j.last_end && (
                    <span className="text-text-muted"> · {formatWhen(j.last_end)}</span>
                  )}
                  {j.last_message && (
                    <p className="text-text-muted mt-0.5 truncate" title={j.last_message}>
                      {j.last_message}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

type Status = 'loading' | 'ready' | 'error' | 'unauthorised'

export function DailyBriefing() {
  const [briefing, setBriefing] = useState<DailyBriefingPayload | null>(null)
  const [alerts, setAlerts] = useState<SystemAlertsPayload | null>(null)
  const [trend, setTrend] = useState<SignupsTrendRow[]>([])
  const [status, setStatus] = useState<Status>('loading')

  // Initial state is 'loading'; retry() re-enters it. load itself sets state only
  // after the await, so the mount effect doesn't set state synchronously.
  const load = useCallback(async () => {
    try {
      const [briefingRes, alertsRes, trendRes] = await Promise.all([
        supabase.rpc('admin_get_daily_briefing' as never),
        supabase.rpc('admin_get_system_alerts' as never),
        supabase.rpc('admin_get_signups_trend' as never, { p_days: TREND_DAYS } as never),
      ])
      const error = briefingRes.error ?? alertsRes.error ?? trendRes.error
      const b = briefingRes.data as Partial<DailyBriefingPayload> | null
      const a = alertsRes.data as Partial<SystemAlertsPayload> | null
      // AD5: a payload of the wrong shape (an array, a missing key) used to pass the
      // null check and throw during render, which took down the whole admin shell.
      // It is this panel's error state instead.
      const wellFormed =
        !!b &&
        !Array.isArray(b) &&
        !!b.revenue_snapshot &&
        !!b.resend_stats &&
        !!a &&
        Array.isArray(a.webhook_failures) &&
        Array.isArray(a.cron_health)
      if (error || !wellFormed) {
        console.error('DailyBriefing load failed', error ?? 'malformed payload')
        setStatus(isAdminAuthFailure(error) ? 'unauthorised' : 'error')
        return
      }
      setBriefing(briefingRes.data as DailyBriefingPayload)
      setAlerts(alertsRes.data as SystemAlertsPayload)
      setTrend(Array.isArray(trendRes.data) ? (trendRes.data as SignupsTrendRow[]) : [])
      setStatus('ready')
    } catch (e) {
      console.error('DailyBriefing load failed', e)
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

  const trendTotal = trend.reduce((n, r) => n + (r.signups ?? 0), 0)
  const trendIsEmpty = trendTotal === 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title="Daily briefing"
        description="Yesterday's activity, against the day before."
      />

      {status === 'loading' && (
        <div className="space-y-6">
          <span role="status" aria-live="polite" className="sr-only">
            Loading daily briefing
          </span>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <PanelSkeleton key={i} height={32} />
            ))}
          </div>
          <PanelSkeleton height={200} />
        </div>
      )}

      {status === 'error' && (
        <Card>
          <ErrorState message="We could not load the daily briefing" onRetry={retry} />
        </Card>
      )}

      {status === 'unauthorised' && (
        <Card>
          <AdminAccessDenied onRetry={retry} />
        </Card>
      )}

      {status === 'ready' && briefing && alerts && (
        <>
          {/* Four KPI cards: big tabular number + delta pill vs prior day. */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Signups yesterday"
              value={briefing.signups_yesterday}
              delta={pctDelta(briefing.signups_yesterday, briefing.signups_prior)}
            />
            <KpiCard
              label="Jobs posted yesterday"
              value={briefing.jobs_posted_yesterday}
              delta={pctDelta(briefing.jobs_posted_yesterday, briefing.jobs_posted_prior)}
            />
            <KpiCard
              label="Applications yesterday"
              value={briefing.applications_yesterday}
              delta={pctDelta(briefing.applications_yesterday, briefing.applications_prior)}
            />
            <KpiCard
              label="Placements acknowledged yesterday"
              value={briefing.placements_acked_yesterday}
              delta={pctDelta(briefing.placements_acked_yesterday, briefing.placements_acked_prior)}
            />
          </div>

          <Card>
            <CardHeading eyebrow="Growth" title={`Signups, last ${TREND_DAYS} days`} />
            {trendIsEmpty ? (
              // A flat line on a 0–4 axis is dead space; say it in words.
              <p className="text-text-muted mt-4 text-sm">
                No signups in the last {TREND_DAYS} days.
              </p>
            ) : (
              <AreaChart
                className="mt-4 h-56"
                ariaLabel={`Daily signups over the last ${TREND_DAYS} days`}
                ariaDescription={`Area chart. ${trendTotal} signups in total over the period; daily counts are available on hover.`}
                data={formatTrend(trend)}
                index="date"
                categories={['Signups']}
                colors={['brand']}
                showLegend={false}
                startEndOnly
                // Signups are people. Auto-ticks on a 0-2 domain render 0.5 / 1.5.
                allowDecimals={false}
                fill="gradient"
              />
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeading eyebrow="Monitoring" title="System alerts" />
              <SystemAlerts alerts={alerts} />
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeading eyebrow="Deliverability" title="Email delivery" />
                <div className="mt-4">
                  <ResendIndicator resend={briefing.resend_stats} />
                </div>
              </Card>

              <Card>
                <CardHeading eyebrow="Placements" title="Placements this month" />
                <div className="mt-4 grid grid-cols-2 gap-4 tabular-nums">
                  <div>
                    <div className="text-text-muted text-label">Acknowledged</div>
                    <div className="text-text text-2xl font-bold">
                      {briefing.revenue_snapshot.placements_acked_this_month}
                    </div>
                  </div>
                  <div>
                    <div className="text-text-muted text-label">Invoiced</div>
                    <div className="text-text text-2xl font-bold">
                      {briefing.revenue_snapshot.placements_confirmed_this_month}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
