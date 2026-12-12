import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ErrorState } from '@/components/ui/ErrorState'
import { Shimmer } from '@/components/ui/Skeleton'

/**
 * LeadsFunnel — pipeline visibility on /admin/leads (Admin Portal v2 #4).
 * Reuses the existing admin_analytics_leads RPC (no new migration): shows the
 * lifecycle progression New → Contacted → Onboarded with proportion bars, plus
 * Dead + pending-review as side stats. Turns the leads table from a filing
 * cabinet into a readable pipeline.
 */

interface Analytics {
  total: number
  by_status: { new: number; contacted: number; onboarded: number; dead: number }
  converted: number
  pending_review: number
}

const STAGES: { key: 'new' | 'contacted' | 'onboarded'; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'onboarded', label: 'Onboarded' },
]

export function LeadsFunnel({ refreshKey }: { refreshKey?: number }) {
  const [data, setData] = useState<Analytics | null>(null)
  // Phase 5.6: without this the widget renders nothing and reads as "no leads".
  const [loadError, setLoadError] = useState(false)
  // Retry used to clear the error and nothing else, so it left a blank space
  // forever. Bumping this re-runs the fetch.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    void supabase.rpc('admin_analytics_leads' as never).then(({ data, error }) => {
      if (!live) return
      if (error) {
        console.error('admin_analytics_leads failed', error)
        setLoadError(true)
        return
      }
      setData(data as unknown as Analytics)
    })
    return () => {
      live = false
    }
  }, [refreshKey, attempt])

  if (loadError)
    return (
      <ErrorState
        message="We could not load the leads funnel"
        onRetry={() => {
          setLoadError(false)
          setData(null)
          setAttempt((n) => n + 1)
        }}
        compact
      />
    )
  if (!data)
    return (
      <div>
        <span role="status" aria-live="polite" className="sr-only">
          Loading the leads funnel
        </span>
        <Shimmer className="h-[120px]" />
      </div>
    )
  // Bar width is relative to the largest stage so the funnel shape reads at a glance.
  const peak = Math.max(1, data.by_status.new, data.by_status.contacted, data.by_status.onboarded)

  return (
    <div className="border-border bg-surface rounded-8 border p-4">
      {/* Wraps at 390: the summary used to run past the card edge (W6-leads-05). */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-label text-text-muted font-medium">Pipeline</h2>
        <p className="text-label text-text-muted min-w-0">
          {data.total} leads · {data.converted} converted
        </p>
      </div>
      <div className="flex items-stretch gap-2">
        {STAGES.map((s, i) => {
          const n = data.by_status[s.key]
          return (
            <div key={s.key} className="flex min-w-0 flex-1 items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-label text-text-muted truncate">{s.label}</span>
                  <span
                    className="text-text text-[20px] leading-6 font-bold"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {n}
                  </span>
                </div>
                <div className="bg-surface-2 mt-1 h-1.5 rounded-full" aria-hidden="true">
                  <div
                    className="bg-brand h-1.5 rounded-full"
                    style={{ width: `${Math.round((n / peak) * 100)}%` }}
                  />
                </div>
              </div>
              {i < STAGES.length - 1 && (
                <ChevronRight size={16} className="text-text-subtle shrink-0" aria-hidden="true" />
              )}
            </div>
          )
        })}
      </div>
      {/* Off the bar on purpose, and said so (W6-leads-04): review is still in
          staging and dead has left the funnel. */}
      <p className="text-label text-text-muted mt-3">
        Not in the funnel: {data.pending_review} awaiting review in staging · {data.by_status.dead}{' '}
        dead
      </p>
    </div>
  )
}
