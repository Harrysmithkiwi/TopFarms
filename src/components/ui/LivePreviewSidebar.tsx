import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Pending } from '@/components/ui/Pending'
import { ErrorState } from '@/components/ui/ErrorState'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'

interface MiniCardData {
  title: string
  farmName: string
  location: string
  salaryRange?: string
  tags?: string[]
}

interface MatchCriteria {
  region?: string
  shedTypes?: string[]
  hasAccommodation?: boolean
}

interface LivePreviewSidebarProps {
  completenessPercent: number
  miniCard?: MiniCardData
  matchCriteria?: MatchCriteria
  className?: string
}

function CompletenessMeter({ percent }: { percent: number }) {
  return (
    <div className="px-4 pt-4 pb-3">
      <div className="flex items-center justify-between">
        <h3 className="font-body text-text text-sm font-bold">Listing preview</h3>
        <span className="font-body text-brand text-sm font-medium tabular-nums">
          {percent}% complete
        </span>
      </div>
      <ProgressBar progress={percent} className="mt-2" />
    </div>
  )
}

function MiniJobCard({ title, farmName, location, salaryRange, tags }: MiniCardData) {
  return (
    <div className="px-4 py-3">
      <p className="font-body text-text text-[17px] leading-[23px] font-bold">{title}</p>
      <p className="text-text-muted font-body mt-1 text-sm">{farmName}</p>
      <p className="text-text-muted font-body mt-0.5 text-sm">
        {location}
        {salaryRange && ` \u00B7 ${salaryRange}`}
      </p>
      {tags && tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="bg-surface-2 text-text-muted font-body text-micro rounded-full px-2 py-0.5 font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function MiniCardPlaceholder() {
  return (
    <div className="px-4 py-3">
      <p className="text-text-muted font-body text-sm">Add a job title to see the card.</p>
    </div>
  )
}

interface EstimateData {
  seekers_in_region: number
  seekers_with_shed: number
  seekers_active: number
}

type EstimateState = 'idle' | 'loading' | 'done' | 'error'

const seekers = (n: number) => `${n} ${n === 1 ? 'seeker' : 'seekers'}`

function MatchPoolEstimate({ criteria }: { criteria?: MatchCriteria }) {
  const [estimate, setEstimate] = useState<EstimateData | null>(null)
  const [state, setState] = useState<EstimateState>('idle')
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    const timer = setTimeout(async () => {
      setState('loading')
      const { data, error } = await supabase.rpc('estimate_match_pool', {
        p_region: criteria?.region ?? null,
        p_shed_types: criteria?.shedTypes ?? null,
        p_accommodation: criteria?.hasAccommodation ?? null,
      })
      if (!error && data) {
        setEstimate(data as EstimateData)
        setState('done')
      } else {
        if (error) reportError('live preview: estimate match pool', error)
        setState('error')
      }
    }, 500)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shedTypes is compared by value
  }, [criteria?.region, criteria?.shedTypes?.join(','), criteria?.hasAccommodation, reloadNonce])

  const noMatches =
    estimate &&
    estimate.seekers_in_region === 0 &&
    estimate.seekers_with_shed === 0 &&
    estimate.seekers_active === 0

  return (
    <div className="px-4 py-3">
      <h3 className="font-body text-text pb-2 text-sm font-bold">Match pool estimate</h3>
      {/* An RPC failure used to fall through to the "fill in fields" copy (the F-25 pattern):
          an unknown read as a known. */}
      {state === 'error' ? (
        <ErrorState
          compact
          message="We could not estimate the match pool"
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      ) : state === 'loading' ? (
        <Pending variant="inline" label="Calculating…" showLabel />
      ) : estimate ? (
        <>
          <ul className="space-y-1">
            <li className="text-text font-body text-sm tabular-nums">
              {seekers(estimate.seekers_in_region)} in the region
            </li>
            <li className="text-text font-body text-sm tabular-nums">
              {estimate.seekers_with_shed} with shed experience
            </li>
            <li className="text-text font-body text-sm tabular-nums">
              {estimate.seekers_active} actively looking
            </li>
          </ul>
          {noMatches && (
            <p className="text-text-muted font-body mt-2 text-sm">
              No seekers match yet. Publishing puts the listing in front of new sign-ups.
            </p>
          )}
        </>
      ) : (
        <p className="text-text-muted font-body text-sm">Pick a region to see an estimate.</p>
      )}
    </div>
  )
}

// A static tip, not AI output, so it no longer wears the purple `ai` semantic.
function TipBox() {
  return (
    <div className="p-4">
      <p className="bg-surface-2 text-text-muted font-body rounded-8 p-3 text-sm">
        Tip: accommodation details are one of the first things seekers look for.
      </p>
    </div>
  )
}

/**
 * LivePreviewSidebar - Sticky sidebar for the Post Job wizard (steps 2-5).
 *
 * IMPORTANT: The parent container must NOT have `overflow: hidden` or `overflow: auto`,
 * as this will break the `position: sticky` behaviour. The sidebar needs the scroll
 * container to be a direct ancestor without overflow clipping.
 */
export function LivePreviewSidebar({
  completenessPercent,
  miniCard,
  matchCriteria,
  className,
}: LivePreviewSidebarProps) {
  return (
    <aside
      aria-label="Listing preview"
      className={cn(
        // top-20 clears the 56px sticky nav; top-6 slid the sidebar under it on scroll.
        'bg-surface border-border rounded-12 sticky top-20 w-[320px] overflow-hidden border',
        className,
      )}
    >
      <CompletenessMeter percent={completenessPercent} />

      <div className="border-border border-t" />

      {miniCard ? <MiniJobCard {...miniCard} /> : <MiniCardPlaceholder />}

      <div className="border-border border-t" />

      <MatchPoolEstimate criteria={matchCriteria} />

      <div className="border-border border-t" />

      <TipBox />
    </aside>
  )
}
