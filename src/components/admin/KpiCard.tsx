import { ArrowUp, ArrowDown } from 'lucide-react'
import { Card } from '@/components/tremor/Card'
import { Tag } from '@/components/ui/Tag'

/**
 * Delta vs the prior day. Every state names the comparison (W6-daily-briefing-09):
 * the pill used to show a bare "+25%" with no baseline named, and the no-baseline
 * state was a dangling "vs prior day —".
 */
function DeltaPill({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-micro text-text-subtle">No figure vs prior day</span>
  }
  const up = delta >= 0
  return (
    <span className="text-micro text-text-subtle inline-flex items-center gap-1.5 whitespace-nowrap">
      <Tag variant={up ? 'green' : 'red'} className="gap-0.5">
        {up ? <ArrowUp size={11} aria-hidden="true" /> : <ArrowDown size={11} aria-hidden="true" />}
        <span className="sr-only">{up ? 'Up' : 'Down'} </span>
        {Math.abs(delta)}%
      </Tag>
      vs prior day
    </span>
  )
}

/**
 * KpiCard — big tabular number in an equal-height Tremor Card, with an optional
 * delta pill. Shared across admin screens (Daily Briefing KPI strip, Placement
 * Pipeline summary, Revenue, Seeker Staging).
 *
 * - `value` accepts a string so callers can pass a pre-formatted figure
 *   (e.g. "$12,500") as well as a raw count.
 * - `period` names the window the figure covers ("This month", "All time") when
 *   the label does not already say it. A number with no period is ambiguous.
 * - `delta` is optional: omit it entirely for cards that have no prior-period
 *   comparison (the pill disappears); pass `null` for "baseline unknown".
 */
export function KpiCard({
  label,
  value,
  period,
  delta,
}: {
  label: string
  value: string | number
  period?: string
  delta?: number | null
}) {
  return (
    // h-full + grid stretch = equal-height cards; mt-auto pins the number row to
    // the bottom so numbers stay aligned even when a label wraps to two lines.
    <Card className="flex h-full flex-col">
      {/* h2 so each KPI is reachable by heading navigation. A dashboard read
          through a screen reader is a list of headings; when these were divs the
          list was empty. */}
      <h2
        className="text-micro text-text-subtle font-medium text-balance uppercase"
        style={{ letterSpacing: '0.04em' }}
      >
        {label}
      </h2>
      {period && <p className="text-label text-text-muted mt-1">{period}</p>}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
        <span className="text-text text-2xl leading-7 font-bold tabular-nums">{value}</span>
        {delta !== undefined && <DeltaPill delta={delta} />}
      </div>
    </Card>
  )
}
