import { MapPin, Bookmark } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MatchBand } from '@/components/ui/MatchBand'
import { VerificationBadge } from '@/components/ui/VerificationBadge'
import { Tag } from '@/components/ui/Tag'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import type {
  JobListing,
  MatchScore,
  EmployerVerification,
  TrustLevel,
  ApplicationStatus,
} from '@/types/domain'
import { APPLICATION_STATUS_LABELS, COMPLETED_STATUSES } from '@/types/domain'

interface SearchJobCardProps {
  job: JobListing & {
    employer_profiles: { farm_name: string; region: string; id: string }
  }
  matchScore?: MatchScore | null
  verifications?: EmployerVerification[]
  trustLevel?: TrustLevel
  // Phase 9 accordion props:
  isExpanded?: boolean
  onToggle?: () => void
  isLoggedIn?: boolean
  appliedStatus?: ApplicationStatus | null
  onApply?: (coverNote: string) => Promise<void>
  isSaved?: boolean
  onSaveToggle?: () => void
}

function formatSalaryRange(min?: number, max?: number): string | null {
  if (!min && !max) return null
  const fmt = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(0)}k` : `$${n.toLocaleString()}`)
  if (min && max) return `${fmt(min)} – ${fmt(max)} /yr`
  if (min) return `From ${fmt(min)} /yr`
  if (max) return `Up to ${fmt(max)} /yr`
  return null
}

const CONTRACT_LABELS: Record<string, string> = {
  permanent: 'Permanent',
  contract: 'Contract',
  casual: 'Casual',
}

const SHED_TYPE_LABELS: Record<string, string> = {
  rotary: 'Rotary',
  herringbone: 'Herringbone',
  other: 'Other shed',
}

export function SearchJobCard({
  job,
  matchScore,
  verifications = [],
  trustLevel = 'unverified',
  isExpanded = false,
  onToggle,
  isLoggedIn = false,
  appliedStatus = null,
  onApply,
  isSaved = false,
  onSaveToggle,
}: SearchJobCardProps) {
  const isTerminalApplication = appliedStatus !== null && COMPLETED_STATUSES.includes(appliedStatus)
  const appliedBadgeLabel =
    appliedStatus === null
      ? null
      : isTerminalApplication
        ? `Applied · ${APPLICATION_STATUS_LABELS[appliedStatus]}`
        : 'Applied'
  const salary = formatSalaryRange(job.salary_min, job.salary_max)
  const shedTypes: string[] = Array.isArray((job as unknown as Record<string, unknown>).shed_type)
    ? ((job as unknown as Record<string, unknown>).shed_type as string[])
    : []
  const accommodationAvailable =
    job.accommodation &&
    typeof job.accommodation === 'object' &&
    (job.accommodation as Record<string, unknown>).available === true

  return (
    <div
      className={cn(
        'bg-surface border-border rounded-12 border',
        'hover:border-brand/30 transition-colors',
        isExpanded && 'border-brand/30',
      )}
    >
      {/* Card header — the accordion toggle is the TITLE button, stretched over
          the header via after:inset-0 (Phase 4.3). The old markup nested the
          bookmark <button> inside a header-wide <button> — invalid HTML,
          unpredictable for keyboard/screen readers. The bookmark now sits
          above the stretched hit area on z-10; nothing interactive nests. */}
      <div className="relative p-4">
        <div className="flex items-start gap-4">
          {/* Left: content */}
          <div className="min-w-0 flex-1">
            {/* Title: single interactive toggle for the whole header. The focus ring is drawn on
                the stretched ::after (positioned by the card, outside the truncating h3), because
                a ring on the button itself is clipped by the h3's overflow (final audit F-01). */}
            <h3 className="font-body text-text truncate text-[15px] leading-snug font-bold">
              <button
                type="button"
                onClick={onToggle}
                aria-expanded={isExpanded}
                className="block max-w-full truncate text-left after:absolute after:inset-0 after:rounded-12 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand"
              >
                {job.title}
              </button>
            </h3>

            {/* Farm name + verification badge */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-body text-text-muted text-sm">
                {job.employer_profiles?.farm_name}
              </span>
              {verifications.length > 0 && (
                <VerificationBadge
                  verifications={verifications}
                  trustLevel={trustLevel}
                  expandable={false}
                />
              )}
              {appliedBadgeLabel !== null && (
                <span
                  className="font-body inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: isTerminalApplication
                      ? 'var(--color-border)'
                      : 'var(--color-brand-hover)',
                    color: isTerminalApplication
                      ? 'var(--color-text-muted)'
                      : 'var(--color-text-on-brand)',
                  }}
                >
                  {appliedBadgeLabel}
                </span>
              )}
            </div>

            {/* Tags row: job attributes are facts, so every chip is the meta family (grey), never a
                status colour (CLAUDE.md §10, final audit F-02). */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {/* Region */}
              <Tag variant="grey">
                <MapPin className="mr-0.5 inline-block h-3 w-3" />
                {job.employer_profiles?.region || job.region}
              </Tag>

              {/* Contract type */}
              {job.contract_type && (
                <Tag variant="grey">{CONTRACT_LABELS[job.contract_type] ?? job.contract_type}</Tag>
              )}

              {/* Shed types */}
              {shedTypes.map((shedType) => (
                <Tag key={shedType} variant="grey">
                  {SHED_TYPE_LABELS[shedType] ?? shedType}
                </Tag>
              ))}

              {/* Accommodation */}
              {accommodationAvailable && <Tag variant="grey">Accommodation</Tag>}

              {/* Visa sponsorship */}
              {job.visa_sponsorship && <Tag variant="grey">Visa sponsorship</Tag>}

              {/* Couples welcome */}
              {job.couples_welcome && <Tag variant="grey">Couples welcome</Tag>}
            </div>

            {/* Salary */}
            {salary && <p className="font-body text-text-muted mt-2 text-sm">{salary}</p>}
          </div>

          {/* Right: bookmark + match score */}
          <div className="flex flex-shrink-0 flex-col items-center gap-2">
            {/* Bookmark — z-10 lifts it above the title's stretched hit area;
                h-11/w-11 gives the 44px target (Brand_and_Design.md:53) with
                negative margin so the glyph stays put */}
            <button
              type="button"
              onClick={() => onSaveToggle?.()}
              className={cn(
                'relative z-10 -m-3.5 flex h-11 w-11 flex-shrink-0 items-center justify-center',
                // contrast-exempt-non-text: icon-only save button, same as JobDetailSidebar.
              isSaved ? 'text-brand' : 'text-text-muted hover:text-brand',
              )}
              aria-label={isSaved ? 'Job saved' : 'Save this job'}
              aria-pressed={isSaved}
            >
              <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
            </button>

            {/* Match circle */}
            <div className="flex w-[52px] flex-col items-center justify-center">
              {matchScore !== null && matchScore !== undefined ? (
                <MatchBand score={matchScore.total_score} />
              ) : (
                /* Subtle placeholder for visitors */
                <div className="border-border bg-surface-2 flex h-[50px] w-[50px] items-center justify-center rounded-full border-[1.5px]">
                  <span aria-hidden="true" className="font-body text-text-subtle text-base">?</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable area: always rendered so max-height can transition. `inert` while
          collapsed, so its tabs and link leave the Tab order and the accessibility tree
          (P4 audit S1). Reduced motion keeps only the fade. */}
      <div
        inert={!isExpanded}
        className={cn(
          'overflow-hidden ease-out transition-[max-height,opacity] duration-200 motion-reduce:transition-opacity',
          isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0',
        )}
      >
        <ExpandableCardTabs
          job={job}
          matchBreakdown={matchScore?.breakdown ?? null}
          totalScore={matchScore?.total_score ?? null}
          isLoggedIn={isLoggedIn}
          appliedStatus={appliedStatus}
          onApply={onApply ?? (async () => {})}
        />
      </div>
    </div>
  )
}
