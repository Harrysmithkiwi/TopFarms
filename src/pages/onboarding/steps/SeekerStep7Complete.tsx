import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { consumeReturnTo } from '@/lib/returnTo'
import { CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Pending'
import { MatchBand } from '@/components/ui/MatchBand'
import { ErrorState } from '@/components/ui/ErrorState'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import type { SeekerProfileData } from '@/types/domain'
import { FARM_TYPE_OPTIONS, labelFrom, visaLabel } from '@/types/domain'

interface SeekerStep7CompleteProps {
  profileData?: Partial<SeekerProfileData>
  seekerProfileId?: string
  /** The seeker's own first name (seeker_contacts.first_name). Omitted or blank means no
   *  name at all: never a stand-in like "Seeker". */
  firstName?: string
}

// Qualifications are any of the three, not dairynz_level alone: a non-dairy seeker could
// never tick it (W3-seeker-step7-08). licence_types and certifications only count once the
// shell passes them in profileData.
const CHECKLIST_ITEMS: { label: string; keys: (keyof SeekerProfileData)[] }[] = [
  { label: 'Farm type preferences set', keys: ['sector_pref'] },
  { label: 'Experience added', keys: ['years_experience'] },
  { label: 'Qualifications complete', keys: ['dairynz_level', 'licence_types', 'certifications'] },
  { label: 'Life situation details added', keys: ['accommodation_needed'] },
]

const nzd = new Intl.NumberFormat('en-NZ', {
  style: 'currency',
  currency: 'NZD',
  maximumFractionDigits: 0,
})

function salaryText(min: number | null, max: number | null): string | null {
  if (min && max) return `${nzd.format(min)}–${nzd.format(max)}`
  if (min) return `From ${nzd.format(min)}`
  if (max) return `Up to ${nzd.format(max)}`
  return null
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

interface MatchedJob {
  total_score: number
  jobs: {
    id: string
    title: string
    region: string
    salary_min: number | null
    salary_max: number | null
    // Nullable: embedded via marketplace_employer_profiles view; an employer
    // with no listed jobs yields null (same edge as JobDetail).
    employer_profiles: {
      farm_name: string
    } | null
  }
}

function useMatchScoresPoll(seekerProfileId: string | null) {
  const [matches, setMatches] = useState<MatchedJob[]>([])
  // No profile id means nothing to poll: start settled, or the spinner never ends.
  const [loading, setLoading] = useState(seekerProfileId != null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!seekerProfileId) return

    let cancelled = false
    let attempts = 0
    const MAX_ATTEMPTS = 10 // 10 × 3s = 30s

    const poll = async () => {
      attempts++
      // !inner on jobs: RLS policy 'jobs: authenticated users view active' (status='active')
      // hides non-active jobs from the embed, returning the parent row with jobs=null. !inner
      // drops those rows server-side instead — prevents null-crash in render. See Phase 18 cleanup.
      // employer_profiles embeds through the marketplace view: seekers can't read
      // employer_profiles under RLS (a direct embed returns null and crashed this
      // screen — UAT 2026-07-23). Same pattern as JobSearch/JobDetail (RLS-MKT-01).
      const { data, error } = await supabase
        .from('match_scores')
        .select(
          `
          total_score,
          jobs!inner (
            id, title, region, salary_min, salary_max,
            employer_profiles:marketplace_employer_profiles ( farm_name )
          )
        `,
        )
        .eq('seeker_id', seekerProfileId)
        .order('total_score', { ascending: false })
        .limit(3)

      if (cancelled) return
      // A failed read is not "no matches yet". It used to read as calculating for 30s,
      // then "check back soon" (W3-seeker-step7-03).
      if (error) {
        reportError('seeker onboarding step 7: load matches', error)
        setFailed(true)
        setLoading(false)
        clearInterval(interval)
        return
      }
      if (data && data.length > 0) {
        setMatches(data as unknown as MatchedJob[])
        setLoading(false)
        clearInterval(interval)
        return
      }
      if (attempts >= MAX_ATTEMPTS) {
        setLoading(false)
        clearInterval(interval)
      }
    }

    // First poll immediately
    poll()
    const interval = setInterval(poll, 3000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [seekerProfileId, attempt])

  function retry() {
    setFailed(false)
    setLoading(true)
    setAttempt((n) => n + 1)
  }

  return { matches, loading, failed, retry }
}

export function SeekerStep7Complete({
  profileData,
  seekerProfileId,
  firstName,
}: SeekerStep7CompleteProps) {
  const navigate = useNavigate()
  const {
    matches,
    loading: matchesLoading,
    failed: matchesFailed,
    retry: retryMatches,
  } = useMatchScoresPoll(seekerProfileId ?? null)
  const name = firstName?.trim() || null

  function isItemComplete(keys: (keyof SeekerProfileData)[]): boolean {
    if (!profileData) return false
    return keys.some((key) => {
      const val = profileData[key]
      if (Array.isArray(val)) return val.length > 0
      return val !== undefined && val !== null && val !== ''
    })
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Left column — success + checklist + match loading + CTAs */}
      <div className="space-y-6">
        {/* Success icon + heading */}
        <div className="flex items-center gap-3">
          {/* Straw, the seeker side's highlight fill (D3), not amber warn-bg: amber is the
              caution colour. The icon is brand-900 because green-ui on straw is 2.29:1. */}
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-straw"
          >
            <CheckCircle aria-hidden="true" className="h-6 w-6 text-brand-900" />
          </div>
          <div>
            {/* The page h1 already says the profile is ready; this card says what happens next. */}
            <h2 className="font-body text-2xl font-bold text-brand-900">
              {name ? `Thanks, ${name}` : 'What happens next'}
            </h2>
            <p className="font-body mt-1 text-[16px] text-text-muted">
              We're finding your best matches
            </p>
          </div>
        </div>

        {/* Profile completeness checklist */}
        <div className="space-y-3">
          {CHECKLIST_ITEMS.map((item) => {
            const complete = isItemComplete(item.keys)
            return (
              <div key={item.label} className="flex items-center gap-3">
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded-full ${complete ? 'bg-brand-hover' : 'bg-surface-2'}`}
                >
                  {complete && (
                    <svg
                      aria-hidden="true"
                      className="h-3 w-3 text-white"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M2 6l3 3 5-5" />
                    </svg>
                  )}
                </div>
                <span
                  className={`font-body text-label ${complete ? 'text-text' : 'text-text-subtle'}`}
                >
                  {item.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Your matches — polling state */}
        <div className="border-border bg-surface-2 rounded-12 border p-4">
          <p className="font-body text-[16px] font-bold text-text">
            Your matches
          </p>

          {matchesLoading ? (
            <div className="mt-2 flex items-center gap-2">
              <Spinner size="sm" className="text-brand-hover" />
              <p className="font-body text-label text-text-muted">
                We're calculating your matches
              </p>
            </div>
          ) : matchesFailed ? (
            <ErrorState
              compact
              className="mt-2"
              message="We could not load your matches"
              onRetry={retryMatches}
            />
          ) : matches.length === 0 ? (
            <div className="mt-2">
              <p className="font-body text-label text-text-muted">
                We're still calculating your matches. Check back soon.
              </p>
              <Link
                to="/jobs"
                className={`font-body mt-2 inline-flex min-h-11 items-center text-label font-bold text-brand-hover underline ${FOCUS_RING}`}
              >
                Find work
              </Link>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {matches.map((match) => (
                <li key={match.jobs.id}>
                  {/* The action lives on a real link inside the row, not on the <li>.
                      An `onClick` on the list item left keyboard and switch users with
                      no way to open their own matches (W3-seeker-step7-01). */}
                  <Link
                    to={`/jobs/${match.jobs.id}`}
                    className={`bg-surface border-border hover:border-brand flex items-center gap-3 rounded-12 border p-3 transition-colors ${FOCUS_RING}`}
                  >
                    <MatchBand score={match.total_score} />
                    <div className="min-w-0 flex-1">
                      <p
                        className="font-body truncate text-sm font-bold text-text"
                      >
                        {match.jobs.title}
                      </p>
                      <p
                        className="font-body text-xs text-text-muted"
                      >
                        {match.jobs.employer_profiles?.farm_name
                          ? `${match.jobs.employer_profiles.farm_name} · ${match.jobs.region}`
                          : match.jobs.region}
                      </p>
                      {salaryText(match.jobs.salary_min, match.jobs.salary_max) && (
                        <p className="font-body text-xs text-text-subtle">
                          {salaryText(match.jobs.salary_min, match.jobs.salary_max)}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
              {matches.length > 0 && matches.length < 3 && (
                <li>
                  <Link
                    to="/jobs"
                    className={`font-body inline-flex min-h-11 items-center text-label font-bold text-brand-hover underline ${FOCUS_RING}`}
                  >
                    Find work
                  </Link>
                </li>
              )}
            </ul>
          )}
        </div>

        {/* CTAs */}
        <div className="space-y-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            // A seeker who started from a job's Apply button has that job
            // parked as the return target — take them straight back to it.
            onClick={() => navigate(consumeReturnTo() ?? '/jobs')}
          >
            Find work
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => navigate('/dashboard/seeker/profile')}
          >
            Edit profile
          </Button>
        </div>
      </div>

      {/* Right column — mini candidate card preview */}
      <div className="hidden md:block">
        <div className="border-border bg-surface overflow-hidden rounded-12 border">
          <div className="space-y-3 p-4">
            {/* The seeker's own name, or none: never a stand-in "S" / "Seeker Profile". */}
            <div className="flex items-center gap-3">
              {name && (
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2"
                >
                  <span className="font-body text-[16px] font-bold text-brand-hover">
                    {name[0].toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                {name && (
                  <p className="font-body text-[16px] font-bold text-text">{name}</p>
                )}
                <p className="font-body text-label text-text-subtle">
                  {profileData?.region || 'Location not set'}
                </p>
              </div>
            </div>

            {/* Sector tags */}
            {profileData?.sector_pref && profileData.sector_pref.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profileData.sector_pref.map((s) => (
                  <span
                    key={s}
                    className="border-border font-body rounded-full border px-2 py-0.5 text-micro text-text-muted"
                  >
                    {labelFrom(FARM_TYPE_OPTIONS, s)}
                  </span>
                ))}
              </div>
            )}

            {/* Experience */}
            {/* Nothing for 0: "0+ years experience" reads as a fault, not a fact. */}
            {profileData?.years_experience != null && profileData.years_experience > 0 && (
              <p className="font-body text-label text-text-muted">
                {profileData.years_experience}+ years experience
              </p>
            )}

            {/* Accommodation badge */}
            {profileData?.accommodation_needed && (
              <span
                className="border-brand-hover font-body inline-block rounded-full border px-2 py-0.5 text-micro text-brand-hover"
              >
                Needs accommodation
              </span>
            )}

            {/* Visa */}
            {profileData?.visa_status && (
              <p className="font-body text-xs text-text-subtle">
                {visaLabel(profileData.visa_status)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
