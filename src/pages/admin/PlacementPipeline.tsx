import { useCallback, useEffect, useState } from 'react'
import { AdminTable } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { KpiCard } from '@/components/admin/KpiCard'
import { Tag } from '@/components/ui/Tag'
import { supabase } from '@/lib/supabase'
import { ErrorState } from '@/components/ui/ErrorState'
import { Shimmer } from '@/components/ui/Skeleton'

interface PlacementsSummary {
  count: number
  overdue: number
  /**
   * CENTS, despite the name. `admin_get_placements_summary` returns
   * `sum(placement_fees.amount_nzd)`, and that column stores cents — Stripe's
   * invoiceItems.create takes cents, and PLACEMENT_FEE_AMOUNTS is 20000/40000/80000
   * for $200/$400/$800. `admin_revenue_reconciliation` names the same value
   * `*_cents`; this RPC does not, which is what made the 100× render below possible.
   */
  value_nzd: number
}

const nzd = new Intl.NumberFormat('en-NZ', {
  style: 'currency',
  currency: 'NZD',
  maximumFractionDigits: 0,
})

/** Always divide before formatting — see the unit note on PlacementsSummary.value_nzd. */
const fromCents = (cents: number) => nzd.format(cents / 100)

const days = (n: number) => (n === 1 ? '1 day' : `${n} days`)

// type (not interface): AdminTable<TRow extends Record<string, unknown>> needs
// the implicit index signature that only type-alias object literals get.
type PlacementRow = {
  id: string
  employer_id: string
  employer_name: string | null
  acknowledged_at: string
  days_since_ack: number
  is_overdue: boolean
  confirmed_at: string | null
  stripe_customer_id: string | null
  stripe_invoice_id: string | null
  fee_tier: 'entry' | 'experienced' | 'senior' | null
}

/**
 * Stripe URL builder — no mode prefix per RESEARCH.md Pitfall 6.
 *
 * Stripe routes test/live based on the dashboard's last-active mode, so the
 * no-prefix form (https://dashboard.stripe.com/{customers,invoices}/<id>)
 * works in both environments without coupling the frontend to which mode is
 * currently active. Hard-coding a mode-specific path would 404 once Stripe
 * is swapped to live (Phase 18 carryforward #13).
 *
 * Prefer the invoice link when available — operator's most common
 * destination is the invoice itself; fall back to the customer page when no
 * invoice has been issued yet.
 */
function stripeUrl(row: PlacementRow): string | null {
  if (row.stripe_invoice_id) {
    return `https://dashboard.stripe.com/invoices/${row.stripe_invoice_id}`
  }
  if (row.stripe_customer_id) {
    return `https://dashboard.stripe.com/customers/${row.stripe_customer_id}`
  }
  return null
}

/**
 * PlacementPipeline — `/admin/placements`.
 *
 * Composes <AdminTable rpc="admin_list_placements"> for the read-only
 * placement-fee pipeline. RPC returns rows where acknowledged_at IS NOT NULL
 * AND confirmed_at IS NULL (in-flight placements only); >14d ack age flagged
 * is_overdue=true server-side.
 *
 * Drawer is NOT wired here — placements are not people. Per CONTEXT.md MVP
 * scope item 6, drawer is wired on views 2/3/4 (employers, seekers, jobs);
 * placements (view 5) is the lone read-only pipeline view with click-through
 * to Stripe instead of a profile drawer.
 *
 * searchable={false} matches the RPC signature (admin_list_placements takes
 * only p_limit + p_offset; no p_search arg per migration 023).
 *
 * Copy locked by UI-SPEC §"Per-view primary actions and states" — Placement
 * pipeline.
 */
export function PlacementPipeline() {
  // Summary KPIs load independently of the table, which owns its own states. Four states
  // here too (W6-placements-01/02): the old retry only cleared the flag and never refetched,
  // and nothing held the KPI row's space while it loaded, so the table jumped.
  const [summary, setSummary] = useState<
    | { state: 'loading' }
    | { state: 'error' | 'unauthorised' }
    | { state: 'ready'; data: PlacementsSummary }
  >({ state: 'loading' })

  // Starts in 'loading'; a retry re-enters it before calling this (retrySummary).
  const loadSummary = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_get_placements_summary' as never)
    if (error) {
      console.error('placements summary load failed', error)
      // Same refusal test as AdminTable's isAuthFailure (not exported): 42501 anonymous,
      // P0001 "Forbidden: admin role required" from _admin_gate().
      const refused =
        error.code === '42501' ||
        (error.code === 'P0001' && /forbidden|not authenticated/i.test(error.message ?? ''))
      setSummary({ state: refused ? 'unauthorised' : 'error' })
      return
    }
    // AD5: a wrong-shaped payload is this panel's error, not a $NaN or a render throw.
    const d = data as Partial<PlacementsSummary> | null
    if (
      typeof d?.count !== 'number' ||
      typeof d.overdue !== 'number' ||
      typeof d.value_nzd !== 'number'
    ) {
      console.error('placements summary: malformed payload', data)
      setSummary({ state: 'error' })
      return
    }
    setSummary({ state: 'ready', data: d as PlacementsSummary })
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount; every setState inside loadSummary() follows an await
    void loadSummary()
  }, [loadSummary])

  const retrySummary = () => {
    setSummary({ state: 'loading' })
    void loadSummary()
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Jobs and revenue"
        title="Placement pipeline"
        description="Placements acknowledged more than 14 days ago are flagged overdue. Open the invoice in Stripe to bill."
      />

      {summary.state === 'loading' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" role="status">
          <span className="sr-only">Loading the placements summary</span>
          {[0, 1, 2].map((i) => (
            <Shimmer key={i} className="rounded-12 h-26" />
          ))}
        </div>
      )}
      {summary.state === 'error' && (
        <ErrorState
          message="Could not load the placements summary"
          onRetry={retrySummary}
          compact
        />
      )}
      {summary.state === 'unauthorised' && (
        <ErrorState
          message="Your account no longer has admin access to this summary. Sign in again if your session changed."
          onRetry={retrySummary}
          compact
        />
      )}
      {summary.state === 'ready' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard label="In-flight placements" value={summary.data.count} />
          <KpiCard label="Overdue (over 14 days)" value={summary.data.overdue} />
          <KpiCard label="Pipeline value" value={fromCents(summary.data.value_nzd)} />
        </div>
      )}

      <AdminTable<PlacementRow>
        rpc="admin_list_placements"
        inCard
        searchable={false}
        emptyHeading="No placements yet"
        emptyBody="Acknowledged placements will appear here."
        errorCopy="We could not load placements."
        columns={[
          { key: 'employer', label: 'Employer' },
          { key: 'acked', label: 'Acknowledged' },
          { key: 'days_since', label: 'Days since acknowledged' },
          { key: 'invoice', label: 'Invoice' },
        ]}
        renderRow={(row) => {
          const link = stripeUrl(row)
          return (
            <>
              <td className="text-text px-4 py-3 text-sm">{row.employer_name ?? '—'}</td>
              <td className="text-text-muted text-label px-4 py-3">
                {new Date(row.acknowledged_at).toLocaleDateString('en-NZ', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              {/* One form for both cases (W6-placements-04): the count reads the same way, the
                  overdue one is a pill that also says so in words. */}
              <td className="text-text px-4 py-3 text-sm">
                {row.is_overdue ? (
                  <Tag variant="warn">{`Overdue · ${days(row.days_since_ack)}`}</Tag>
                ) : (
                  days(row.days_since_ack)
                )}
              </td>
              <td className="px-4 py-3">
                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand text-label focus-visible:outline-brand rounded-8 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View in Stripe
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <span className="text-text-subtle text-label">—</span>
                )}
              </td>
            </>
          )
        }}
      />
    </div>
  )
}
