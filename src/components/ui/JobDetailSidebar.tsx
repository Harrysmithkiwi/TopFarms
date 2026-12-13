import { Bookmark, Share2, Clock, MapPin, Briefcase, DollarSign } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { StarRating } from '@/components/ui/StarRating'
// GUARD NOTE (2026-08-24). These were `!== undefined`. Postgres returns NULL for an
// unanswered optional number, and `null !== undefined` is true, so the guard passed and
// `null.toLocaleString()` threw - 500ing /jobs/:id for every visitor, on any listing whose
// employer left herd size blank. Found by pre-launch UAT on live prod. `!= null` is the
// only comparison that covers both, and the prop types now admit null so the compiler
// keeps them honest.
import { MatchBand } from '@/components/ui/MatchBand'
import type { JobListing, MatchBandWord } from '@/types/domain'

interface SimilarJob {
  id: string
  title: string
  farm_name: string
  region: string
  salary_min?: number
  salary_max?: number
  /** Server-computed band (L-10). Never a score: this is the seeker's view. */
  band?: MatchBandWord | null
}

interface FarmProfile {
  id: string
  farm_name: string
  region: string
  farm_type?: string
  herd_size?: number | null
  rating?: number | null
  total_jobs?: number | null
  total_hires?: number | null
}

interface JobDetailSidebarProps {
  job: JobListing
  farm: FarmProfile
  similarJobs: SimilarJob[]
  isSaved: boolean
  onSaveToggle: () => void
  onShare: () => void
}

function formatSalaryShort(min?: number, max?: number): string {
  if (!min && !max) return 'Negotiable'
  const fmt = (n: number) => `$${Math.round(n / 1000)}k`
  if (min && max) return `${fmt(min)} – ${fmt(max)}`
  if (min) return `From ${fmt(min)}`
  if (max) return `Up to ${fmt(max)}`
  return 'Negotiable'
}

const closingSoon = (iso: string) => new Date(iso).getTime() - Date.now() <= 7 * 86_400_000

function formatDateShort(dateStr?: string): string | null {
  if (!dateStr) return null
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function JobDetailSidebar({
  job,
  farm,
  similarJobs,
  isSaved,
  onSaveToggle,
  onShare,
}: JobDetailSidebarProps) {
  return (
    <div className="space-y-4">
      {/* Section 1: Quick Facts card */}
      <div className="bg-surface border-border rounded-12 border p-4">
        <h3 className="font-body text-text mb-3 text-[13px] font-bold">Quick facts</h3>
        <ul className="mb-4 space-y-2.5">
          {job.contract_type && (
            <li className="flex items-center gap-2">
              <Briefcase className="text-text-subtle h-4 w-4 flex-shrink-0" />
              <span className="font-body text-text-muted text-[13px] capitalize">
                {job.contract_type}
              </span>
            </li>
          )}
          {farm.region && (
            <li className="flex items-center gap-2">
              <MapPin className="text-text-subtle h-4 w-4 flex-shrink-0" />
              <span className="font-body text-text-muted text-[13px]">{farm.region}</span>
            </li>
          )}
          {(job.salary_min || job.salary_max) && (
            <li className="flex items-center gap-2">
              <DollarSign className="text-text-subtle h-4 w-4 flex-shrink-0" />
              <span className="font-body text-text-muted text-[13px]">
                {formatSalaryShort(job.salary_min, job.salary_max)}
              </span>
            </li>
          )}
          {job.start_date && (
            <li className="flex items-center gap-2">
              <Clock className="text-text-subtle h-4 w-4 flex-shrink-0" />
              <span className="font-body text-text-muted text-[13px]">
                Starts {formatDateShort(job.start_date)}
              </span>
            </li>
          )}
        </ul>

        {/* Save / Share buttons */}
        <div className="border-border flex items-center gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onSaveToggle}
            aria-label={isSaved ? 'Job saved' : 'Save this job'}
            className={cn(
              'font-body flex min-h-11 items-center gap-1.5 text-[13px] font-medium transition-colors',
              // contrast-exempt-non-text: an icon-only button. The colour reaches the
              // Bookmark glyph below; the accessible name comes from aria-label, not a word.
              isSaved ? 'text-brand' : 'text-text-muted hover:text-brand',
            )}
            aria-pressed={isSaved}
          >
            <Bookmark className={cn('h-4 w-4', isSaved ? 'fill-brand text-brand' : '')} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share this job"
            className="font-body text-text-muted hover:text-brand-hover ml-auto flex min-h-11 items-center gap-1.5 text-[13px] font-medium transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        </div>
      </div>

      {/* Section 2: Deadline notice */}
      {job.expires_at && (
        // Caution only in the last 7 days, as JobCard does; otherwise a routine fact (final
        // audit F-15, DESIGN.md §2 Sparing-Status).
        <div
          className={cn(
            'rounded-12 flex items-center gap-2 p-3',
            closingSoon(job.expires_at) ? 'bg-warn-bg' : 'bg-surface-2',
          )}
        >
          <Clock
            className={cn(
              'h-4 w-4 flex-shrink-0',
              closingSoon(job.expires_at) ? 'text-warn' : 'text-text-muted',
            )}
          />
          <span className="font-body text-text text-[13px]">
            Applications close {formatDateShort(job.expires_at)}
          </span>
        </div>
      )}

      {/* Section 3: Similar Jobs card */}
      {similarJobs.length > 0 && (
        <div className="bg-surface border-border rounded-12 border p-4">
          <h3 className="font-body text-text mb-3 text-[13px] font-bold">Similar jobs</h3>
          <ul className="space-y-3">
            {similarJobs.slice(0, 3).map((sj) => (
              <li key={sj.id}>
                <Link
                  to={`/jobs/${sj.id}`}
                  className="group flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-body text-text group-hover:text-brand-hover truncate text-[13px] leading-snug font-bold transition-colors">
                      {sj.title}
                    </p>
                    <p className="font-body text-text-muted truncate text-[12px]">
                      {sj.farm_name}
                      {sj.region ? ` · ${sj.region}` : ''}
                    </p>
                    {(sj.salary_min || sj.salary_max) && (
                      <p className="font-body text-text-subtle text-[12px]">
                        {formatSalaryShort(sj.salary_min, sj.salary_max)}
                      </p>
                    )}
                  </div>
                  {sj.band != null && (
                    <div className="flex-shrink-0">
                      <MatchBand band={sj.band} />
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Section 4: Farm Profile card */}
      <div className="border-border rounded-12 overflow-hidden border">
        {/* Header */}
        <div className="bg-brand-900 rounded-t-12 px-4 py-3">
          {/* 16px is below the 20px display floor, and a farm name in a sidebar card is a
              CARD TITLE: Inter 600 on every surface (Brand_and_Design.md, Typography). */}
          <h3 className="font-body text-base leading-snug font-bold text-white">
            {farm.farm_name}
          </h3>
          {farm.region && (
            <p className="font-body mt-0.5 text-[12px] text-white/70">{farm.region}</p>
          )}
        </div>

        {/* Body */}
        <div className="bg-surface space-y-3 px-4 py-4">
          {/* Stats grid */}
          {(farm.total_jobs != null || farm.herd_size != null || farm.total_hires != null) && (
            <div className="border-border grid grid-cols-3 gap-2 border-b pb-3">
              {farm.total_jobs != null && (
                <div className="text-center">
                  <p className="font-body text-text text-[15px] font-bold">{farm.total_jobs}</p>
                  <p className="font-body text-text-subtle text-[11px]">Jobs</p>
                </div>
              )}
              {farm.herd_size != null && (
                <div className="text-center">
                  <p className="font-body text-text text-[15px] font-bold">
                    {farm.herd_size.toLocaleString()}
                  </p>
                  <p className="font-body text-text-subtle text-[11px]">Herd Size</p>
                </div>
              )}
              {farm.total_hires != null && (
                <div className="text-center">
                  <p className="font-body text-text text-[15px] font-bold">{farm.total_hires}</p>
                  <p className="font-body text-text-subtle text-[11px]">Hires</p>
                </div>
              )}
            </div>
          )}

          {/* Tags row */}
          {(farm.farm_type || farm.region) && (
            <div className="flex flex-wrap gap-1.5">
              {farm.farm_type && (
                <span className="bg-surface-2 font-body text-text-muted inline-flex items-center rounded-full px-2 py-0.5 text-[11px] capitalize">
                  {farm.farm_type}
                </span>
              )}
              {farm.region && (
                <span className="bg-surface-2 font-body text-text-muted inline-flex items-center rounded-full px-2 py-0.5 text-[11px]">
                  {farm.region}
                </span>
              )}
            </div>
          )}

          {/* Star rating */}
          {farm.rating != null && <StarRating value={farm.rating} size={14} />}

          {/* 'View Farm Profile' link removed (UAT 2026-07-23): /farms/:id has no
              route and 404'd. Re-add when a farm profile page exists. */}
        </div>
      </div>
    </div>
  )
}
