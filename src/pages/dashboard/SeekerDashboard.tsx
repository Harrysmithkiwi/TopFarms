/**
 * Candidate Home — the seeker's default signed-in surface.
 *
 * 2026-08-28 redesign (candidate-UX brief): built around "what should I do next", with jobs,
 * not statistics, at the centre. The "Profile Views 0" tile is gone: a statistic nobody
 * records is a fabrication, not a metric.
 *
 * Wave 4 ticket C (2026-12-12), priority order: greeting, then what's new for the worker
 * (a pending interview, then the For you / Saved / Applied strip), then what to do next on
 * their profile, and the training survey last. The h1 greets by first name; the region is a
 * fact in the subline, never a stand-in for a name.
 *
 * §1.4 discipline: no number grades the worker. "For you" rows show MatchBand words, and
 * profile strength is a list of next steps, not a percentage.
 *
 * Waitlist mode is keyed on the LIVE JOB COUNT, not a flag, so it retires itself the day
 * real inventory lands.
 */
import { useEffect, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { UserRound, Search, MapPin, Bookmark } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card } from '@/components/ui/Card'
import { TrainingDemandCard } from '@/components/ui/TrainingDemandCard'
import { ApplicationCard } from '@/components/ui/ApplicationCard'
import { MatchBand } from '@/components/ui/MatchBand'
import { Tag } from '@/components/ui/Tag'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { fetchMyTopMatches } from '@/lib/seekerMatches'
import { useAuth } from '@/hooks/useAuth'
import { useSeekerContact } from '@/hooks/useSeekerContact'
import { NZ_REGIONS, CONTRACT_TYPE_PREFS } from '@/lib/constants'
import type { ProfileStrengthField } from '@/lib/profileStrength'
import type {
  Application,
  ApplicationStatus,
  JobListing,
  JobStatus,
  SeekerMatch,
} from '@/types/domain'
import { ACTIVE_STATUSES, dairynzLabel, labelFrom, visaLabel } from '@/types/domain'
import { ErrorState } from '@/components/ui/ErrorState'
import { Shimmer } from '@/components/ui/Skeleton'

interface SeekerProfile {
  id: string
  user_id: string
  onboarding_complete: boolean
  onboarding_step: number
  sector_pref?: string[]
  years_experience?: number
  dairynz_level?: string
  region?: string
  visa_status?: string
  shed_types_experienced?: string[]
  herd_sizes_worked?: string[]
  min_salary?: number
  /** When they last looked at their matches here (migration 121). Null: never. */
  matches_seen_at?: string | null
}

type ApplicationWithJob = Application & {
  jobs: JobListing & { employer_profiles: { farm_name: string; region: string } }
}

type RecommendedJob = SeekerMatch & {
  isNew?: boolean
  jobs: {
    id: string
    title: string
    region: string
    status: JobStatus
    contract_type: string
    employer_profiles: { farm_name: string } | null
  }
}

interface SavedJobEntry {
  job_id: string
  created_at: string
  jobs: {
    id: string
    title: string
    region: string
    status: JobStatus
    employer_profiles: { farm_name: string } | null
  } | null
}

/** Profile strength as next steps (W4-dash-06). Keyed on the same fields as
 *  computeProfileStrength, so tsc fails if the shared formula gains one. Listed in the order a
 *  worker gains most from filling them. */
const NEXT_STEPS: Record<ProfileStrengthField, string> = {
  years_experience: 'Add your experience to be matched to more farms',
  sector_pref: 'Add the kinds of farm work you want',
  region: 'Add the region you want to work in',
  visa_status: 'Add your visa or work rights',
  min_salary: 'Add the pay you are after',
  dairynz_level: 'Add your DairyNZ qualification, if you have one',
  shed_types_experienced: 'Add the dairy sheds you have worked in',
  herd_sizes_worked: 'Add the herd sizes you have worked with',
}
/** Onboarding only asks these of dairy seekers (SeekerStep2Experience, SeekerStep3Qualifications),
 *  so a sheep and beef worker is never nagged for them. */
const DAIRY_ONLY: ProfileStrengthField[] = [
  'dairynz_level',
  'shed_types_experienced',
  'herd_sizes_worked',
]

function isMissing(v: unknown) {
  return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
}

const H1 = 'font-display text-brand-900 text-display-m font-black break-words'

/** Compact job row for the home tabs: title, farm, match word. */
function JobRow({
  to,
  title,
  subtitle,
  right,
}: {
  to: string
  title: string
  subtitle: string
  right?: React.ReactNode
}) {
  return (
    <li className="border-border flex items-center justify-between gap-3 border-b py-3 last:border-b-0">
      <div className="min-w-0">
        <Link
          to={to}
          className="font-body text-text hover:text-brand-hover text-base font-bold break-words"
        >
          {title}
        </Link>
        <p className="text-text-muted text-label mt-0.5 truncate">{subtitle}</p>
      </div>
      {right && <div className="flex-shrink-0">{right}</div>}
    </li>
  )
}

/** Empty tab: says plainly there is nothing, and offers one next action. */
function EmptyPanel({
  title,
  body,
  action,
}: {
  title: string
  body?: string
  action: React.ReactNode
}) {
  return (
    <div className="py-8 text-center">
      <p className="text-text text-base font-bold">{title}</p>
      {body && <p className="text-text-muted mx-auto mt-1 max-w-[46ch] text-sm">{body}</p>}
      <div className="mt-4">{action}</div>
    </div>
  )
}

function Announce({ label }: { label: string }) {
  return (
    <span role="status" aria-live="polite" className="sr-only">
      {label}
    </span>
  )
}

/** Rows that hold the job strip's shape while it loads. */
function StripRowsSkeleton() {
  return (
    <ul aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li key={i} className="border-border space-y-2 border-b py-3 last:border-b-0">
          <Shimmer className="h-4 w-1/2" />
          <Shimmer className="h-3.5 w-1/3" />
        </li>
      ))}
    </ul>
  )
}

/** Whole-page wait, in the page's own shape: h1, search, job strip, profile. */
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Announce label="Loading your dashboard" />
      <div aria-hidden="true" className="space-y-2">
        <Shimmer className="h-8 w-2/3 max-w-sm" />
        <Shimmer className="h-4 w-1/2 max-w-xs" />
      </div>
      <Shimmer className="h-11 w-full" />
      <Card className="p-6">
        <div aria-hidden="true" className="border-border mb-2 flex gap-2 border-b pb-3">
          <Shimmer className="h-11 w-24" />
          <Shimmer className="h-11 w-20" />
          <Shimmer className="h-11 w-24" />
        </div>
        <StripRowsSkeleton />
      </Card>
      <Card className="p-6">
        <div aria-hidden="true" className="space-y-3">
          <Shimmer className="h-5 w-32" />
          <Shimmer className="h-4 w-3/4" />
          <Shimmer className="h-4 w-2/3" />
        </div>
      </Card>
    </div>
  )
}

type HomeTab = 'foryou' | 'saved' | 'applied'
const TAB_KEYS: HomeTab[] = ['foryou', 'saved', 'applied']

export function SeekerDashboard() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const { firstName } = useSeekerContact()

  const [profile, setProfile] = useState<SeekerProfile | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [liveJobCount, setLiveJobCount] = useState<number | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [recentApplications, setRecentApplications] = useState<ApplicationWithJob[]>([])
  const [applicationCounts, setApplicationCounts] = useState<Record<ApplicationStatus, number>>(
    {} as Record<ApplicationStatus, number>,
  )
  const [pendingInterviews, setPendingInterviews] = useState(0)
  const [recommended, setRecommended] = useState<RecommendedJob[]>([])
  const [newMatchCount, setNewMatchCount] = useState(0)
  const [savedJobs, setSavedJobs] = useState<SavedJobEntry[]>([])
  const [savedTotal, setSavedTotal] = useState(0)
  const [tabsLoading, setTabsLoading] = useState(true)
  const [tabLoadError, setTabLoadError] = useState(false)
  const [tabsNonce, setTabsNonce] = useState(0)

  // The selected tab lives in the URL, so refresh and back keep it (W4-dash-16).
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') as HomeTab | null
  const tab: HomeTab = tabParam && TAB_KEYS.includes(tabParam) ? tabParam : 'foryou'
  function selectTab(next: HomeTab) {
    setSearchParams(
      (p) => {
        if (next === 'foryou') p.delete('tab')
        else p.set('tab', next)
        return p
      },
      { replace: true },
    )
  }

  const [searchQ, setSearchQ] = useState('')
  const [searchRegion, setSearchRegion] = useState('')

  // Profile + live job count. Retry sets loading in its click handler, so the refetch never
  // renders the profile-less "Welcome to TopFarms" branch (W4-dash-01).
  const userId = session?.user?.id
  useEffect(() => {
    let cancelled = false
    async function loadProfile() {
      if (!userId) {
        setLoadingProfile(false)
        return
      }

      // Waitlist state, keyed on the LIVE JOB COUNT. A failed count stays null
      // (unresolved), never 0, or a network error would show the waitlist.
      const { count: liveJobs, error: liveJobsError } = await supabase
        .from('jobs')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active')
      if (cancelled) return
      setLiveJobCount(liveJobsError ? null : (liveJobs ?? 0))

      const { data: profileData, error: profileError } = await supabase
        .from('seeker_profiles')
        .select('*')
        .eq('user_id', userId)
        .single()
      if (cancelled) return

      if (profileError && profileError.code !== 'PGRST116') {
        // An unknown must not render as a known: a null profile would show an onboarded
        // seeker the "finish your profile" prompt.
        console.error('SeekerDashboard: failed to load profile', profileError)
        setLoadError(true)
      } else {
        setProfile((profileData as SeekerProfile | null) ?? null)
      }
      setLoadingProfile(false)
    }
    loadProfile()
    return () => {
      cancelled = true
    }
  }, [userId, reloadNonce])

  // The job strip, once the profile says the seeker is onboarded. Its own loading flag, so
  // its retry shows the strip skeleton and never an empty tab (W4-dash-02).
  const seekerId = profile?.onboarding_complete ? profile.id : null
  // Read once with the profile, before this visit stamps it: "new" means since the LAST visit.
  // `undefined` (column not there yet) reads as never looked.
  const matchesSeenAt = profile?.matches_seen_at ?? null
  useEffect(() => {
    if (!seekerId || !userId) return
    let cancelled = false
    async function loadTabs() {
      const [appsRes, allAppsRes, recRes, savedRes, savedCountRes] = await Promise.all([
        supabase
          .from('applications')
          .select(
            '*, jobs(title, region, employer_profiles:marketplace_employer_profiles(farm_name))',
          )
          .eq('seeker_id', seekerId)
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('applications')
          .select('status, interview_accepted_at')
          .eq('seeker_id', seekerId),
        // "For you": the seeker's own precomputed matches against live jobs, best first.
        // Words only (§1.4, L-10): the band is computed on the server, no number on the wire.
        fetchMyTopMatches<RecommendedJob['jobs']>(
          'id, title, region, status, contract_type, employer_profiles:marketplace_employer_profiles(farm_name)',
          5,
          matchesSeenAt,
        ),
        supabase
          .from('saved_jobs')
          .select(
            'job_id, created_at, jobs(id, title, region, status, employer_profiles:marketplace_employer_profiles(farm_name))',
          )
          .eq('user_id', userId!)
          .order('created_at', { ascending: false })
          .limit(5),
        // True total: the list above is capped at 5, and a capped length must not
        // masquerade as the count on the tab label.
        supabase
          .from('saved_jobs')
          .select('job_id', { count: 'exact', head: true })
          .eq('user_id', userId!),
      ])
      if (cancelled) return

      // §5: a failed fetch must not render as an empty state.
      setTabLoadError(!!(appsRes.error || allAppsRes.error || recRes.error || savedRes.error))
      if (appsRes.data) setRecentApplications(appsRes.data as ApplicationWithJob[])
      if (allAppsRes.data) {
        const rows = allAppsRes.data as {
          status: ApplicationStatus
          interview_accepted_at: string | null
        }[]
        const counts = {} as Record<ApplicationStatus, number>
        for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1
        setApplicationCounts(counts)
        setPendingInterviews(
          rows.filter((r) => r.status === 'interview' && !r.interview_accepted_at).length,
        )
      }
      if (recRes.data) {
        setRecommended(recRes.data)
        setNewMatchCount(recRes.newCount ?? 0)
        // They have now seen these. Not awaited and not fatal: a failed stamp only means the
        // same matches read as new next visit.
        void supabase
          .from('seeker_profiles')
          .update({ matches_seen_at: new Date().toISOString() })
          .eq('id', seekerId!)
          .then(({ error }) => {
            if (error) console.error('SeekerDashboard: could not record matches seen', error)
          })
      }
      if (savedRes.data) setSavedJobs(savedRes.data as unknown as SavedJobEntry[])
      if (!savedCountRes.error) setSavedTotal(savedCountRes.count ?? 0)
      setTabsLoading(false)
    }
    loadTabs()
    return () => {
      cancelled = true
    }
  }, [seekerId, userId, tabsNonce, matchesSeenAt])

  function retryProfile() {
    setLoadError(false)
    setLoadingProfile(true)
    setReloadNonce((n) => n + 1)
  }

  function retryTabs() {
    setTabLoadError(false)
    setTabsLoading(true)
    setTabsNonce((n) => n + 1)
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchQ.trim()) params.set('q', searchQ.trim())
    if (searchRegion) params.set('region', searchRegion)
    const qs = params.toString()
    navigate(qs ? `/jobs?${qs}` : '/jobs')
  }

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TAB_KEYS.indexOf(tab)
    const next =
      e.key === 'ArrowRight'
        ? (i + 1) % TAB_KEYS.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + TAB_KEYS.length) % TAB_KEYS.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? TAB_KEYS.length - 1
              : null
    if (next === null) return
    e.preventDefault()
    selectTab(TAB_KEYS[next])
    document.getElementById(`home-tab-${TAB_KEYS[next]}`)?.focus()
  }

  if (loadError) {
    return (
      <DashboardLayout>
        <ErrorState message="We could not load your profile" onRetry={retryProfile} />
      </DashboardLayout>
    )
  }

  if (loadingProfile) {
    return (
      <DashboardLayout>
        <DashboardSkeleton />
      </DashboardLayout>
    )
  }

  const isOnboardingComplete = profile?.onboarding_complete ?? false
  const onboardingStep = profile?.onboarding_step ?? 0
  const name = firstName.trim()

  const activeApplicationCount = ACTIVE_STATUSES.reduce(
    (sum, status) => sum + (applicationCounts[status] ?? 0),
    0,
  )

  // Waiting, not empty. `null` means the count has not resolved, so do not guess.
  const isWaitlisted = liveJobCount === 0

  const isDairy = !profile?.sector_pref?.length || profile.sector_pref.includes('dairy')
  const nextSteps = profile
    ? (Object.entries(NEXT_STEPS) as [ProfileStrengthField, string][])
        .filter(([field]) => isMissing(profile[field]) && (isDairy || !DAIRY_ONLY.includes(field)))
        .map(([, text]) => text)
    : []

  const tabs: { key: HomeTab; label: string }[] = [
    { key: 'foryou', label: newMatchCount > 0 ? `For you (${newMatchCount} new)` : 'For you' },
    { key: 'saved', label: savedTotal > 0 ? `Saved (${savedTotal})` : 'Saved' },
    {
      key: 'applied',
      label: activeApplicationCount > 0 ? `Applied (${activeApplicationCount})` : 'Applied',
    },
  ]

  // Straw is the seeker-side highlight fill (Brand_and_Design.md: seeker highlight panels).
  // Text on straw is ink only.
  const waitlistPanel = isWaitlisted ? (
    <section aria-labelledby="waitlist-heading" className="bg-straw rounded-16 px-5 py-4">
      <h2 id="waitlist-heading" className="text-text text-base font-bold">
        You&rsquo;re on the list. Farms are being added now.
      </h2>
      <p className="text-text mt-1 max-w-[62ch] text-sm">
        When a farm posts a job that matches you, we&rsquo;ll email you. No need to check back.
      </p>
    </section>
  ) : null

  // Only reachable with live jobs, so "Find work" never leads to an empty board.
  const findWork = (
    <Link to="/jobs" className={buttonClasses()}>
      Find work
    </Link>
  )
  const editProfile = (
    <Link to="/dashboard/seeker/profile" className={buttonClasses({ variant: 'outline' })}>
      Edit profile
    </Link>
  )

  function renderPanel() {
    if (tabsLoading) {
      return (
        <>
          <Announce label="Loading your jobs" />
          <StripRowsSkeleton />
        </>
      )
    }
    if (tabLoadError) {
      return (
        <ErrorState message="We could not load your jobs" onRetry={retryTabs} className="py-8" />
      )
    }

    if (tab === 'foryou') {
      if (recommended.length === 0) {
        return isWaitlisted ? (
          <EmptyPanel
            title="No matches yet"
            body="Your matches will show here as farms post jobs."
            action={editProfile}
          />
        ) : (
          <EmptyPanel
            title="No matches yet"
            body="Look at what's live, or add to your profile so we can match you."
            action={findWork}
          />
        )
      }
      return (
        <>
          <ul>
            {recommended.map((rec) => (
              <JobRow
                key={rec.job_id}
                to={`/jobs/${rec.jobs.id}`}
                title={rec.jobs.title}
                subtitle={[
                  rec.jobs.employer_profiles?.farm_name,
                  rec.jobs.region,
                  labelFrom(CONTRACT_TYPE_PREFS, rec.jobs.contract_type),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                right={
                  rec.isNew ? (
                    <span className="flex items-center gap-1.5">
                      <Tag variant="blue">New</Tag>
                      <MatchBand band={rec.band} />
                    </span>
                  ) : (
                    <MatchBand band={rec.band} />
                  )
                }
              />
            ))}
          </ul>
          <Link
            to="/jobs?sort=match"
            className="font-body text-brand-hover mt-3 inline-flex min-h-11 items-center text-sm font-bold"
          >
            See all matches
          </Link>
        </>
      )
    }

    if (tab === 'saved') {
      if (savedJobs.length === 0) {
        return (
          <EmptyPanel
            title="No saved jobs yet"
            body="Tap the bookmark on any job to keep it here."
            action={isWaitlisted ? editProfile : findWork}
          />
        )
      }
      return (
        <>
          <ul>
            {savedJobs.map((sj) => (
              <JobRow
                key={sj.job_id}
                to={sj.jobs ? `/jobs/${sj.jobs.id}` : '/dashboard/seeker/saved'}
                title={sj.jobs?.title ?? 'This listing has been removed'}
                subtitle={[sj.jobs?.employer_profiles?.farm_name, sj.jobs?.region]
                  .filter(Boolean)
                  .join(' · ')}
                right={
                  <Bookmark
                    size={16}
                    className="text-brand-accent fill-brand-accent"
                    aria-hidden="true"
                  />
                }
              />
            ))}
          </ul>
          <Link
            to="/dashboard/seeker/saved"
            className="font-body text-brand-hover mt-3 inline-flex min-h-11 items-center text-sm font-bold"
          >
            View all saved jobs
          </Link>
        </>
      )
    }

    if (recentApplications.length === 0) {
      return (
        <EmptyPanel
          title="No applications yet"
          body={
            isWaitlisted ? "No jobs are live yet. We'll email you when one matches." : undefined
          }
          action={isWaitlisted ? editProfile : findWork}
        />
      )
    }
    return (
      <>
        <div className="space-y-3">
          {recentApplications.map((app) => (
            <ApplicationCard key={app.id} application={app} />
          ))}
        </div>
        <Link
          to="/dashboard/seeker/applications"
          className="font-body text-brand-hover mt-3 inline-flex min-h-11 items-center text-sm font-bold"
        >
          View all applications
        </Link>
      </>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Onboarding prompt (only if not complete) */}
        {!isOnboardingComplete && (
          <>
            <h1 className={H1}>Welcome to TopFarms</h1>
            {waitlistPanel}
            <Card className="p-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-center">
                <div className="bg-brand-50 rounded-16 flex h-16 w-16 flex-shrink-0 items-center justify-center">
                  <UserRound className="text-brand-accent h-8 w-8" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-text mb-1 text-lg font-bold">
                    Finish your profile to be matched to farms
                  </h2>
                  <p className="text-text-muted text-sm">
                    {onboardingStep > 0
                      ? 'You have made a start. Pick up where you left off.'
                      : 'Tell us the work you are after and we will match you to farms.'}
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <Link to="/onboarding/seeker" className={buttonClasses()}>
                    {onboardingStep > 0 ? 'Finish your profile' : 'Complete your profile'}
                  </Link>
                </div>
              </div>
            </Card>
          </>
        )}

        {/* Candidate Home (when onboarding complete) */}
        {isOnboardingComplete && (
          <>
            <div>
              <h1 className={H1}>{name ? `Welcome back, ${name}` : 'Welcome back'}</h1>
              {(profile?.region || !isWaitlisted) && (
                <p className="text-text-muted mt-1 text-sm">
                  {profile?.region && `Your region: ${profile.region}. `}
                  {!isWaitlisted && 'Here’s where your job search is up to.'}
                </p>
              )}
            </div>

            {waitlistPanel}

            {/* Search: the front door to the marketplace, submitting into the real /jobs
                search. A row, not a card, so the strip below stays the focal point. Hidden
                while waitlisted: "Find work" must never lead to an empty board. */}
            {!isWaitlisted && (
              <form
                onSubmit={handleSearch}
                role="search"
                aria-label="Job search"
                className="flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <div className="border-border-strong bg-surface focus-within:outline-brand rounded-8 flex min-h-11 flex-1 items-center gap-2 border px-3 focus-within:outline-2 focus-within:outline-offset-2">
                  <Search size={16} className="text-text-subtle flex-shrink-0" aria-hidden="true" />
                  <label htmlFor="home-search-q" className="sr-only">
                    Search jobs by title or keyword
                  </label>
                  <input
                    id="home-search-q"
                    type="search"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Job title or keyword"
                    className="font-body text-text placeholder:text-text-subtle min-h-11 w-full min-w-0 bg-transparent text-sm outline-none"
                  />
                </div>
                <div className="border-border-strong bg-surface focus-within:outline-brand rounded-8 flex min-h-11 items-center gap-2 border px-3 focus-within:outline-2 focus-within:outline-offset-2 sm:w-56">
                  <MapPin size={16} className="text-text-subtle flex-shrink-0" aria-hidden="true" />
                  <label htmlFor="home-search-region" className="sr-only">
                    Region
                  </label>
                  <select
                    id="home-search-region"
                    value={searchRegion}
                    onChange={(e) => setSearchRegion(e.target.value)}
                    className="font-body text-text min-h-11 w-full bg-transparent text-sm outline-none"
                  >
                    <option value="">All regions</option>
                    {NZ_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className={buttonClasses()}>
                  Find work
                </button>
              </form>
            )}

            {/* What's new first: an interview the worker has not answered. The dashboard
                card has no accept/decline (W4-dash-07), so this sends them where they can. */}
            {pendingInterviews > 0 && !tabsLoading && !tabLoadError && (
              <section
                aria-labelledby="interview-heading"
                className="bg-straw rounded-16 flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <h2 id="interview-heading" className="text-text text-base font-bold">
                  {pendingInterviews === 1
                    ? 'A farm wants to interview you'
                    : 'Farms want to interview you'}
                </h2>
                <Link
                  to="/dashboard/seeker/applications"
                  className="font-body text-text focus-visible:outline-text inline-flex min-h-11 items-center text-sm font-bold underline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Reply on your applications page
                </Link>
              </section>
            )}

            {/* The job strip: one tabbed surface for discovery and tracking. Full WAI-ARIA
                tabs: roles, aria-selected, roving tabindex, Arrow/Home/End. */}
            <Card className="p-6">
              <h2 id="home-jobs-heading" className="sr-only">
                Your jobs
              </h2>
              <div
                role="tablist"
                aria-labelledby="home-jobs-heading"
                className="border-border mb-2 flex flex-wrap gap-1.5 border-b pb-3"
              >
                {tabs.map((t) => {
                  const selected = tab === t.key
                  return (
                    <button
                      key={t.key}
                      id={`home-tab-${t.key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={selected ? `home-panel-${t.key}` : undefined}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => selectTab(t.key)}
                      onKeyDown={onTabKeyDown}
                      className={cn(
                        'font-body text-label inline-flex min-h-11 items-center rounded-full px-4 font-medium transition-colors',
                        'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
                        selected
                          ? 'bg-brand-50 text-brand-900 font-bold'
                          : 'text-text-muted hover:bg-surface-2 hover:text-text',
                      )}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
              <div
                id={`home-panel-${tab}`}
                role="tabpanel"
                aria-labelledby={`home-tab-${tab}`}
                tabIndex={0}
                className="focus-visible:outline-brand rounded-8 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {renderPanel()}
              </div>
            </Card>

            {/* Profile: facts, then what to do next. No percentage (W4-dash-06). */}
            <Card className="p-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-text text-base font-bold">Your profile</h2>
                <Link
                  to="/dashboard/seeker/profile"
                  className="font-body text-brand-hover inline-flex min-h-11 items-center text-sm font-bold"
                >
                  Edit profile
                </Link>
              </div>
              <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {profile?.years_experience != null && (
                  <div>
                    <dt className="text-micro text-text-subtle font-medium tracking-wide uppercase">
                      Experience
                    </dt>
                    <dd className="text-text mt-0.5 text-sm font-medium">
                      {profile.years_experience} {profile.years_experience === 1 ? 'year' : 'years'}
                    </dd>
                  </div>
                )}
                {profile?.dairynz_level && profile.dairynz_level !== 'none' && (
                  <div>
                    <dt className="text-micro text-text-subtle font-medium tracking-wide uppercase">
                      DairyNZ
                    </dt>
                    <dd className="text-text mt-0.5 text-sm font-medium">
                      {dairynzLabel(profile.dairynz_level)}
                    </dd>
                  </div>
                )}
                {profile?.region && (
                  <div>
                    <dt className="text-micro text-text-subtle font-medium tracking-wide uppercase">
                      Region
                    </dt>
                    <dd className="text-text mt-0.5 text-sm font-medium">{profile.region}</dd>
                  </div>
                )}
                {profile?.visa_status && (
                  <div>
                    <dt className="text-micro text-text-subtle font-medium tracking-wide uppercase">
                      Visa
                    </dt>
                    <dd className="text-text mt-0.5 text-sm font-medium">
                      {visaLabel(profile.visa_status)}
                    </dd>
                  </div>
                )}
              </dl>
              {nextSteps.length > 0 ? (
                <div>
                  <h3 className="text-text text-sm font-bold">Next steps</h3>
                  <ul className="text-text-muted mt-1 list-disc space-y-1 pl-5 text-sm">
                    {nextSteps.slice(0, 3).map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-text-muted text-sm">Your profile has everything we match on.</p>
              )}
            </Card>

            {/* Training demand capture (go-live S1). Last on the page (Wave 4 ticket C): it is
                an optional survey, so it sits below the worker's own jobs and profile. Still
                dismissible and outside every launch funnel. */}
            <TrainingDemandCard role="seeker" context="seeker-dashboard" />
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
