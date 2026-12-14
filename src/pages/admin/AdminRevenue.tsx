import { useCallback, useEffect, useState } from 'react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { KpiCard } from '@/components/admin/KpiCard'
import { Card } from '@/components/tremor/Card'
import { Tag } from '@/components/ui/Tag'
import { ErrorState } from '@/components/ui/ErrorState'
import { PanelSkeleton, TableSkeleton } from '@/components/ui/Skeleton'
import { PLACEMENT_FEE_TIERS, type PlacementFeeTier } from '@/types/domain'
import { supabase } from '@/lib/supabase'
import { AdminAccessDenied, isAdminAuthFailure } from '@/pages/admin/DailyBriefing'

interface RevenueSummary {
  placements_total: number
  invoiced_cents: number
  paid_cents: number
  outstanding_cents: number
  overdue_cents: number
  uncollectible_cents: number
  waived_count: number
  acknowledged_uninvoiced_cents: number
  listing_revenue_cents: number
}

interface RevenueRow {
  id: string
  farm_name: string | null
  job_title: string | null
  fee_tier: string | null
  amount_nzd: number | null
  discount_pct: number
  waived_reason: string | null
  acknowledged_at: string | null
  confirmed_at: string | null
  paid_at: string | null
  stripe_invoice_status: string | null
  stripe_invoice_id: string | null
  days_outstanding: number | null
}

const nzd = new Intl.NumberFormat('en-NZ', {
  style: 'currency',
  currency: 'NZD',
  maximumFractionDigits: 0,
})

// All money in placement_fees / listing_fees is NZD CENTS (20000 = $200).
// Placement fees are GST-exclusive (PLACEMENT_FEE_TIERS, DECISIONS P3-5).
const fromCents = (cents: number) => nzd.format(cents / 100)

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function tierLabel(tier: string | null): string | null {
  if (!tier) return null
  return PLACEMENT_FEE_TIERS[tier as PlacementFeeTier]?.label ?? tier.replace(/_/g, ' ')
}

function statusTag(row: RevenueRow) {
  if (row.paid_at) return <Tag variant="green">Paid</Tag>
  if (row.stripe_invoice_status === 'uncollectible') return <Tag variant="grey">Uncollectible</Tag>
  if (row.stripe_invoice_status === 'void') return <Tag variant="grey">Voided</Tag>
  if (row.stripe_invoice_status === 'payment_failed') return <Tag variant="red">Payment failed</Tag>
  if (row.waived_reason || (row.confirmed_at && row.amount_nzd === 0))
    return <Tag variant="grey">Waived</Tag>
  if (row.confirmed_at && (row.days_outstanding ?? 0) > 14)
    return <Tag variant="warn">{`Overdue · ${row.days_outstanding}d`}</Tag>
  if (row.confirmed_at) return <Tag variant="blue">Invoiced</Tag>
  return <Tag variant="purple">Acknowledged</Tag>
}

const COLUMNS = [
  { key: 'employer', label: 'Employer' },
  { key: 'job', label: 'Job' },
  { key: 'amount', label: 'Fee (ex GST)' },
  { key: 'status', label: 'Status' },
  { key: 'invoiced', label: 'Invoiced' },
  { key: 'paid', label: 'Paid' },
  { key: 'invoice', label: 'Invoice' },
]

type Status = 'loading' | 'ready' | 'error' | 'unauthorised'

interface OutsideHire {
  job_id: string
  job_title: string | null
  farm_name: string | null
  filled_at: string | null
  contacts_opened: number
}

interface UnmatchedInvoice {
  stripe_invoice_id: string
  event_type: string
  amount_paid: number | null
  received_at: string
  farm_name: string | null
  job_title: string | null
}

const thClass =
  'text-text-subtle text-micro px-4 py-3 font-medium tracking-[0.04em] whitespace-nowrap uppercase'

/**
 * Billing flags (migration 122, admin_billing_flags): two lists that need a person, not a sum.
 * Jobs closed "Hired outside TopFarms" after contacts were opened (Q2: allowed, but worth a call),
 * and paid Stripe invoices the webhook could not match to a placement fee (M4: the
 * create-placement-invoice reconciliation_required case). Both clear themselves when resolved.
 */
function BillingFlags() {
  const [hires, setHires] = useState<OutsideHire[]>([])
  const [invoices, setInvoices] = useState<UnmatchedInvoice[]>([])
  const [status, setStatus] = useState<Status>('loading')

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('admin_billing_flags' as never)
      const payload = data as unknown as {
        outside_hires?: OutsideHire[]
        unmatched_invoices?: UnmatchedInvoice[]
      } | null
      if (error || !payload) {
        console.error('billing flags load failed', error)
        setStatus(isAdminAuthFailure(error) ? 'unauthorised' : 'error')
        return
      }
      setHires(payload.outside_hires ?? [])
      setInvoices(payload.unmatched_invoices ?? [])
      setStatus('ready')
    } catch (e) {
      console.error('billing flags load failed', e)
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

  return (
    <section aria-labelledby="billing-flags-heading" className="space-y-3">
      <div>
        <h2 id="billing-flags-heading" className="text-text text-lg font-bold">
          Needs a look
        </h2>
        <p className="text-text-muted mt-1 text-sm">
          Jobs closed as hired outside TopFarms after contacts were opened, and paid invoices
          with no placement fee on record.
        </p>
      </div>

      {status === 'loading' && (
        <div role="status" aria-label="Loading billing flags">
          <PanelSkeleton height={24} />
        </div>
      )}

      {status === 'error' && (
        <Card>
          <ErrorState message="We could not load billing flags" onRetry={retry} />
        </Card>
      )}

      {status === 'unauthorised' && (
        <Card>
          <AdminAccessDenied onRetry={retry} />
        </Card>
      )}

      {status === 'ready' && hires.length === 0 && invoices.length === 0 && (
        <Card>
          <p className="text-text text-sm font-medium">Nothing to check</p>
          <p className="text-text-muted mt-1 text-sm">
            No outside hires after opened contacts, and every paid invoice matches a placement fee.
          </p>
        </Card>
      )}

      {status === 'ready' && hires.length > 0 && (
        <Card className="p-0">
          <div
            className="focus-visible:outline-brand rounded-12 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2"
            role="region"
            aria-label="Hired outside TopFarms after contacts were opened"
            tabIndex={0}
          >
            <table className="w-full text-left">
              <caption className="text-text px-4 pt-4 pb-2 text-left text-sm font-medium">
                Hired outside TopFarms after contacts were opened
              </caption>
              <thead>
                <tr className="border-border border-b">
                  <th scope="col" className={thClass}>Employer</th>
                  <th scope="col" className={thClass}>Job</th>
                  <th scope="col" className={thClass}>Filled</th>
                  <th scope="col" className={thClass}>Contacts opened</th>
                </tr>
              </thead>
              <tbody>
                {hires.map((h) => (
                  <tr key={h.job_id} className="border-border border-b last:border-b-0">
                    <td className="text-text px-4 py-3 text-sm">{h.farm_name ?? '—'}</td>
                    <td className="text-text-muted text-label px-4 py-3">{h.job_title ?? '—'}</td>
                    <td className="text-text-muted text-label px-4 py-3 whitespace-nowrap">
                      {fmtDate(h.filled_at)}
                    </td>
                    <td className="text-text px-4 py-3 text-sm tabular-nums">{h.contacts_opened}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {status === 'ready' && invoices.length > 0 && (
        <Card className="p-0">
          <div
            className="focus-visible:outline-brand rounded-12 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2"
            role="region"
            aria-label="Paid invoices with no placement fee"
            tabIndex={0}
          >
            <table className="w-full text-left">
              <caption className="text-text px-4 pt-4 pb-2 text-left text-sm font-medium">
                Paid invoices with no placement fee
              </caption>
              <thead>
                <tr className="border-border border-b">
                  <th scope="col" className={thClass}>Employer</th>
                  <th scope="col" className={thClass}>Job</th>
                  <th scope="col" className={thClass}>Paid (incl GST)</th>
                  <th scope="col" className={thClass}>Received</th>
                  <th scope="col" className={thClass}>Invoice</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.stripe_invoice_id} className="border-border border-b last:border-b-0">
                    <td className="text-text px-4 py-3 text-sm">{inv.farm_name ?? '—'}</td>
                    <td className="text-text-muted text-label px-4 py-3">{inv.job_title ?? '—'}</td>
                    <td className="text-text px-4 py-3 text-sm whitespace-nowrap tabular-nums">
                      {inv.amount_paid != null ? fromCents(inv.amount_paid) : '—'}
                    </td>
                    <td className="text-text-muted text-label px-4 py-3 whitespace-nowrap">
                      {fmtDate(inv.received_at)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a
                        href={`https://dashboard.stripe.com/invoices/${inv.stripe_invoice_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand text-label focus-visible:outline-brand rounded-8 underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        View in Stripe
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  )
}

/**
 * AdminRevenue — `/admin/revenue` (Phase 2 Task 2.4).
 *
 * Invoiced vs paid vs overdue, from admin_revenue_reconciliation() (migration 070):
 * the "who owes us money?" question. Every figure is all-time; placement fees are
 * ex GST. Read-only; billing actions happen in Stripe (click through on the invoice link).
 */
export function AdminRevenue() {
  const [summary, setSummary] = useState<RevenueSummary | null>(null)
  const [rows, setRows] = useState<RevenueRow[]>([])
  const [status, setStatus] = useState<Status>('loading')

  // Initial state is 'loading'; retry() re-enters it. load itself sets state only
  // after the await, so the mount effect doesn't set state synchronously.
  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('admin_revenue_reconciliation' as never)
      const payload = data as unknown as { summary?: RevenueSummary; rows?: RevenueRow[] } | null
      if (error || !payload?.summary) {
        console.error('revenue reconciliation load failed', error)
        setStatus(isAdminAuthFailure(error) ? 'unauthorised' : 'error')
        return
      }
      setSummary(payload.summary)
      setRows(payload.rows ?? [])
      setStatus('ready')
    } catch (e) {
      console.error('revenue reconciliation load failed', e)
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

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Jobs and revenue"
        title="Revenue"
        description="Placement fees, all time, excluding GST. Net-14: open an invoice in Stripe to chase or write it off."
      />

      {status === 'loading' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <PanelSkeleton key={i} height={32} />
            ))}
          </div>
          <Card className="overflow-x-auto p-0">
            <TableSkeleton columns={COLUMNS} rows={4} label="Loading revenue" />
          </Card>
        </>
      )}

      {status === 'error' && (
        <Card>
          <ErrorState message="We could not load revenue" onRetry={retry} />
        </Card>
      )}

      {status === 'unauthorised' && (
        <Card>
          <AdminAccessDenied onRetry={retry} />
        </Card>
      )}

      {status === 'ready' && summary && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Invoiced, all time" value={fromCents(summary.invoiced_cents)} />
            <KpiCard label="Paid, all time" value={fromCents(summary.paid_cents)} />
            <KpiCard label="Outstanding now" value={fromCents(summary.outstanding_cents)} />
            <KpiCard label="Overdue now (>14 days)" value={fromCents(summary.overdue_cents)} />
          </div>

          {/* The secondary figures share one card: seven tiles of $0 was a mosaic
              that pushed the table 800px down at 390 (W6-revenue-05). */}
          <Card>
            <dl className="grid grid-cols-1 gap-4 tabular-nums sm:grid-cols-3">
              <div>
                <dt className="text-text-muted text-label">Placements facilitated, all time</dt>
                <dd className="text-text mt-1 text-xl font-bold">{summary.placements_total}</dd>
              </div>
              <div>
                <dt className="text-text-muted text-label">Acknowledged, not yet invoiced</dt>
                <dd className="text-text mt-1 text-xl font-bold">
                  {fromCents(summary.acknowledged_uninvoiced_cents)}
                </dd>
              </div>
              <div>
                {/* Listing fees are whatever Stripe charged; their GST basis isn't
                    recorded, so this one is not labelled ex GST. */}
                <dt className="text-text-muted text-label">Listing revenue, all time</dt>
                <dd className="text-text mt-1 text-xl font-bold">
                  {fromCents(summary.listing_revenue_cents)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted text-label">Written off (uncollectible)</dt>
                <dd className="text-text mt-1 text-xl font-bold">
                  {fromCents(summary.uncollectible_cents)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted text-label">Fees waived</dt>
                <dd className="text-text mt-1 text-xl font-bold">{summary.waived_count}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-0">
            {rows.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-text text-xl font-bold">No placement fees yet</p>
                <p className="text-text-muted mt-2 text-sm">
                  Acknowledged and invoiced placement fees will appear here.
                </p>
              </div>
            ) : (
              // ponytail: renders every row; admin_revenue_reconciliation has no LIMIT/OFFSET.
              // Paginate when the RPC takes p_limit/p_offset (W6-revenue-04).
              <div
                className="focus-visible:outline-brand rounded-12 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2"
                role="region"
                aria-label="Placement fees"
                tabIndex={0}
              >
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-border border-b">
                      {COLUMNS.map((c) => (
                        <th
                          key={c.key}
                          scope="col"
                          className="text-text-subtle text-micro px-4 py-3 font-medium tracking-[0.04em] whitespace-nowrap uppercase"
                        >
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id} className="border-border border-b last:border-b-0">
                        <td className="text-text px-4 py-3 text-sm">{row.farm_name ?? '—'}</td>
                        <td className="text-text-muted text-label px-4 py-3">
                          {row.job_title ?? '—'}
                          {tierLabel(row.fee_tier) ? ` · ${tierLabel(row.fee_tier)}` : ''}
                        </td>
                        <td className="text-text px-4 py-3 text-sm whitespace-nowrap tabular-nums">
                          {row.amount_nzd != null ? fromCents(row.amount_nzd) : '—'}
                          {row.discount_pct > 0 && (
                            <span className="text-text-subtle text-micro ml-1">
                              (−{row.discount_pct}%)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">{statusTag(row)}</td>
                        <td className="text-text-muted text-label px-4 py-3 whitespace-nowrap">
                          {fmtDate(row.confirmed_at)}
                        </td>
                        <td className="text-text-muted text-label px-4 py-3 whitespace-nowrap">
                          {fmtDate(row.paid_at)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {row.stripe_invoice_id ? (
                            <a
                              href={`https://dashboard.stripe.com/invoices/${row.stripe_invoice_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand text-label focus-visible:outline-brand rounded-8 underline focus-visible:outline-2 focus-visible:outline-offset-2"
                            >
                              View in Stripe
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          ) : (
                            <span className="text-text-subtle text-label">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <BillingFlags />
    </div>
  )
}
