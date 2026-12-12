import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { MatchBand } from '@/components/ui/MatchBand'
import { Button } from '@/components/ui/Button'
import type { MatchScore, JobListing, ApplicationStatus } from '@/types/domain'
import { ACTIVE_STATUSES } from '@/types/domain'
import { Textarea } from '@/components/ui/Textarea'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { DIMENSIONS, dimensionWord } from '@/components/ui/MatchBreakdown'

type TabId = 'details' | 'match' | 'apply'

interface ExpandableCardTabsProps {
  job: JobListing
  matchBreakdown: MatchScore['breakdown'] | null
  totalScore: number | null
  isLoggedIn: boolean
  appliedStatus: ApplicationStatus | null
  onApply: (coverNote: string) => Promise<void>
  /**
   * Who is reading this. Same gate, same default, same reason as
   * `MatchBreakdown` — v11-DIRECTIVE §1.4 permits the number for employers and
   * forbids it for workers, and this card is the seeker-facing sibling of that
   * breakdown. 'worker' is the default so a call site that forgets to say gets
   * the safe one; the number has to be asked for.
   */
  audience?: 'worker' | 'employer'
}

export function ExpandableCardTabs({
  job,
  matchBreakdown,
  totalScore,
  isLoggedIn,
  appliedStatus,
  onApply,
  audience = 'worker',
}: ExpandableCardTabsProps) {
  const showNumbers = audience === 'employer'
  // Apply tab is hidden only when an ACTIVE application exists.
  // Terminal statuses (declined / withdrawn / hired) re-enable the Apply tab — re-apply allowed.
  const hasActiveApplication = appliedStatus !== null && ACTIVE_STATUSES.includes(appliedStatus)

  // Determine available tabs
  const tabs: { id: TabId; label: string }[] = [{ id: 'details', label: 'Details' }]
  if (isLoggedIn && totalScore !== null) tabs.push({ id: 'match', label: 'My Match' })
  if (isLoggedIn && !hasActiveApplication) tabs.push({ id: 'apply', label: 'Apply' })

  const [activeTab, setActiveTab] = useState<TabId>('details')
  const [coverNote, setCoverNote] = useState('')
  const [applying, setApplying] = useState(false)

  async function handleApply() {
    setApplying(true)
    try {
      await onApply(coverNote)
      setCoverNote('')
    } catch {
      toast.error(
        'Your application could not be submitted. Please check your connection and try again.',
      )
    } finally {
      setApplying(false)
    }
  }

  // Top 3 strongest dimensions for the simplified My Match view, ranked by share of weight.
  // Driven by MatchBreakdown's v3 DIMENSIONS, so only real numeric dimensions are read: the
  // jsonb `gates` and `_meta` objects (which Postgres returns 2nd and 3rd, shortest key first)
  // never become rows, and the maxima are v3's, not the stale v2 table this used to copy.
  const dimensionEntries = matchBreakdown
    ? DIMENSIONS.flatMap((d) => {
        const points = matchBreakdown[d.key]
        return typeof points === 'number' ? [{ ...d, points }] : []
      }).sort((a, b) => b.points / b.max - a.points / a.max)
    : []

  return (
    <div className="border-border border-t" onClick={(e) => e.stopPropagation()}>
      {/* Tab bar */}
      <div className="border-border flex border-b">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'font-body outline-brand min-h-11 px-4 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
              activeTab === tab.id
                ? 'text-brand-hover border-brand border-b-2'
                : 'text-text-muted hover:text-text',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-4">
        {/* Details tab */}
        {activeTab === 'details' && (
          <div>
            {job.description_overview ? (
              <p className="font-body text-text-muted line-clamp-4 text-[14px] leading-relaxed">
                {job.description_overview}
              </p>
            ) : (
              <p className="font-body text-text-subtle text-[14px] italic">
                No description available.
              </p>
            )}
            <Link
              to={`/jobs/${job.id}`}
              className="font-body text-brand-hover hover:text-brand-900 mt-3 inline-block text-[13px] font-medium transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              View full listing &rarr;
            </Link>
          </div>
        )}

        {/* My Match tab */}
        {activeTab === 'match' && totalScore !== null && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MatchBand score={totalScore} />
              <span className="font-body text-text text-[14px] font-medium">Overall match</span>
            </div>
            {dimensionEntries.slice(0, 3).map((d) => (
              <div key={d.key} className="flex items-center gap-3">
                <span className="font-body text-text-muted w-28 flex-shrink-0 text-[13px]">
                  {d.label}
                </span>
                {/* Green-only bar (W4-match-02): no amber or red grade of the worker. */}
                <ProgressBar progress={(d.points / d.max) * 100} className="h-2 flex-1" />
                <span className="font-body text-text-subtle w-14 text-right text-[12px] tabular-nums">
                  {showNumbers ? `${d.points}/${d.max}` : dimensionWord(d.points, d.max)}
                </span>
              </div>
            ))}
            <Link
              to={`/jobs/${job.id}`}
              className="font-body text-brand-hover inline-block text-[12px] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              See the full breakdown &rarr;
            </Link>
          </div>
        )}

        {/* Apply tab */}
        {activeTab === 'apply' && !hasActiveApplication && (
          <div className="space-y-3">
            <Textarea
              aria-label="Cover note"
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Add a cover note (optional)…"
              rows={3}
              maxLength={500}
              showCount
            />
            <div className="flex items-center justify-end">
              <Button variant="primary" size="sm" onClick={handleApply} pending={applying}>
                Apply
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
