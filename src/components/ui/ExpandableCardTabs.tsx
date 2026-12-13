import { useId, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { MatchBand } from '@/components/ui/MatchBand'
import { Button } from '@/components/ui/Button'
import type { SeekerMatch, JobListing, ApplicationStatus } from '@/types/domain'
import { ACTIVE_STATUSES } from '@/types/domain'
import { Textarea } from '@/components/ui/Textarea'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { DIMENSIONS, DIMENSION_WORDS } from '@/components/ui/MatchBreakdown'

type TabId = 'details' | 'match' | 'apply'

interface ExpandableCardTabsProps {
  job: JobListing
  /**
   * The seeker's own match, words only (`get_my_match_bands`, L-10). This card is seeker-facing
   * and v11-DIRECTIVE §1.4 forbids the worker a number, so there is no numeric variant.
   */
  match: SeekerMatch | null
  isLoggedIn: boolean
  appliedStatus: ApplicationStatus | null
  onApply: (coverNote: string) => Promise<void>
}

export function ExpandableCardTabs({
  job,
  match,
  isLoggedIn,
  appliedStatus,
  onApply,
}: ExpandableCardTabsProps) {
  // Apply tab is hidden only when an ACTIVE application exists.
  // Terminal statuses (declined / withdrawn / hired) re-enable the Apply tab — re-apply allowed.
  const hasActiveApplication = appliedStatus !== null && ACTIVE_STATUSES.includes(appliedStatus)

  // Determine available tabs
  const tabs: { id: TabId; label: string }[] = [{ id: 'details', label: 'Details' }]
  if (isLoggedIn && match !== null) tabs.push({ id: 'match', label: 'My match' })
  if (isLoggedIn && !hasActiveApplication) tabs.push({ id: 'apply', label: 'Apply' })

  const [chosenTab, setActiveTab] = useState<TabId>('details')
  // A tab can vanish under the selection (Apply, after a successful apply). With a roving
  // tabindex that would leave no tab stop and an empty panel, so fall back to Details.
  const activeTab: TabId = tabs.some((t) => t.id === chosenTab) ? chosenTab : 'details'
  // useId, not job.id: ResultsArea mounts every card twice (desktop and mobile columns).
  const uid = useId()
  const tabId = (id: TabId) => `${uid}-tab-${id}`
  const panelId = `${uid}-panel`

  // WAI-ARIA tabs, the Wave 4 pattern (SeekerDashboard.tsx): Arrow keys wrap, Home/End jump,
  // selection follows focus. P4 audit S4.
  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const i = tabs.findIndex((t) => t.id === activeTab)
    const next =
      e.key === 'ArrowRight'
        ? (i + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : null
    if (next === null) return
    e.preventDefault()
    setActiveTab(tabs[next].id)
    document.getElementById(tabId(tabs[next].id))?.focus()
  }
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

  // Top 3 strongest dimensions for the simplified My Match view: by word, then by weight
  // (DIMENSIONS is weight order and sort is stable). Words only: L-10 keeps points off the
  // seeker's wire. A null word (pre-v3 row) is not counted, so it never becomes a row.
  const dimensionEntries = match
    ? DIMENSIONS.flatMap((d) => {
        const word = match.dimensions[d.key]
        return word ? [{ ...d, word }] : []
      }).sort((a, b) => DIMENSION_WORDS[a.word].rank - DIMENSION_WORDS[b.word].rank)
    : []

  return (
    <div className="border-border border-t" onClick={(e) => e.stopPropagation()}>
      {/* Tab bar */}
      <div className="border-border flex border-b" role="tablist" aria-label={job.title}>
        {tabs.map((tab) => {
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              id={tabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={onTabKeyDown}
              className={cn(
                'font-body outline-brand text-label min-h-11 px-4 py-2.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                selected
                  ? 'text-brand-hover border-brand border-b-2'
                  : 'text-text-muted hover:text-text',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={tabId(activeTab)}
        tabIndex={0}
        className="focus-visible:outline-brand rounded-8 p-4 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {/* Details tab */}
        {activeTab === 'details' && (
          <div>
            {job.description_overview ? (
              <p className="font-body text-text-muted line-clamp-4 text-sm leading-relaxed">
                {job.description_overview}
              </p>
            ) : (
              <p className="font-body text-text-subtle text-sm italic">
                No description available.
              </p>
            )}
            <Link
              to={`/jobs/${job.id}`}
              className="font-body text-brand-hover hover:text-brand-900 mt-1 inline-flex min-h-11 items-center text-label font-medium transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              View full listing &rarr;
            </Link>
          </div>
        )}

        {/* My Match tab */}
        {activeTab === 'match' && match !== null && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MatchBand band={match.band} />
              <span className="font-body text-text text-sm font-medium">Overall match</span>
            </div>
            {dimensionEntries.slice(0, 3).map((d) => (
              <div key={d.key} className="flex items-center gap-3">
                <span className="font-body text-text-muted w-28 flex-shrink-0 text-label">
                  {d.label}
                </span>
                {/* Green-only bar (W4-match-02): no amber or red grade of the worker. */}
                <ProgressBar progress={DIMENSION_WORDS[d.word].fill} className="h-2 flex-1" />
                <span className="font-body text-text-subtle w-14 text-right text-xs">
                  {DIMENSION_WORDS[d.word].label}
                </span>
              </div>
            ))}
            <Link
              to={`/jobs/${job.id}`}
              className="font-body text-brand-hover inline-flex min-h-11 items-center text-label hover:underline"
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
