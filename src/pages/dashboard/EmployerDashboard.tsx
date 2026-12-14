import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Plus, AlertCircle, Wheat, Pin } from 'lucide-react'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card } from '@/components/ui/Card'
import { TrainingDemandCard } from '@/components/ui/TrainingDemandCard'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { JobCard } from '@/components/ui/JobCard'
import { VerificationBadge } from '@/components/ui/VerificationBadge'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { MarkFilledModal } from '@/pages/jobs/MarkFilledModal'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useVerifications } from '@/hooks/useVerifications'
import type { JobListing, JobStatus } from '@/types/domain'
import { ErrorState } from '@/components/ui/ErrorState'
import { NewApplicationsBadge } from '@/components/ui/NewApplicationsBadge'
import { useNewApplicationCounts } from '@/lib/newApplicants'
import { Shimmer } from '@/components/ui/Skeleton'

const TOTAL_STEPS = 8

// The page h1 (Wave 4 token): Satoshi 900 at display-m; break-words so a long farm name wraps.
const H1 = 'font-display text-brand-900 text-display-m font-black break-words'

/** Listing cards in their real shape, announced once (DESIGN §5 Loading). */
function ListingsSkeleton({ label }: { label: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <span role="status" aria-live="polite" className="sr-only">
        {label}
      </span>
      {[0, 1].map((i) => (
        <div key={i} className="bg-surface border-border space-y-3 rounded-12 border-[1.5px] p-5">
          <Shimmer className="h-4 w-2/3" />
          <Shimmer className="h-3 w-1/3" />
          <Shimmer className="h-3 w-1/2" />
          <div className="border-border flex gap-2 border-t pt-3">
            <Shimmer className="h-8 w-16 rounded-full" />
            <Shimmer className="h-8 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** The page while the profile loads: heading, then listings. */
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2" aria-hidden="true">
        <Shimmer className="h-8 w-2/3 max-w-md" />
        <Shimmer className="h-4 w-1/2 max-w-xs" />
      </div>
      <ListingsSkeleton label="Loading your dashboard" />
    </div>
  )
}

type FilterTab = 'all' | 'active' | 'drafts' | 'paused' | 'filled_expired'

// `empty` is what the list says when the filter matches nothing.
const FILTER_TABS: { id: FilterTab; label: string; empty: string }[] = [
  { id: 'all', label: 'All', empty: 'Nothing published yet' },
  { id: 'active', label: 'Active', empty: 'No active listings' },
  { id: 'drafts', label: 'Drafts', empty: 'No drafts' },
  { id: 'paused', label: 'Paused', empty: 'No paused listings' },
  { id: 'filled_expired', label: 'Filled or expired', empty: 'No filled or expired listings' },
]

function filterJobs(jobs: JobListing[], tab: FilterTab): JobListing[] {
  switch (tab) {
    case 'active':
      return jobs.filter((j) => j.status === 'active')
    case 'drafts':
      return jobs.filter((j) => j.status === 'draft')
    case 'paused':
      return jobs.filter((j) => j.status === 'paused')
    case 'filled_expired':
      return jobs.filter((j) => j.status === 'filled' || j.status === 'expired')
    default:
      return jobs
  }
}

interface EmployerProfile {
  id: string
  farm_name: string
  onboarding_step: number
  onboarding_complete: boolean
}

export function EmployerDashboard() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<EmployerProfile | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [jobs, setJobs] = useState<JobListing[]>([])
  // Starts true: the render between "profile loaded" and "loadJobs ran" would otherwise
  // flash the no-listings empty state for a frame.
  const [loadingJobs, setLoadingJobs] = useState(true)
  // Phase 5.6 — failed is not empty. Without this an employer whose request
  // dropped is told they have no listings, next to a "post your first job" CTA.
  const [jobsError, setJobsError] = useState(false)
  const [appCountMap, setAppCountMap] = useState<Map<string, number>>(new Map())
  // W5-dashboard-11: a failed count used to hide every "View applicants" link silently.
  const [countsError, setCountsError] = useState(false)
  // Unopened applications per job (migration 119). Page load only; hidden until ready.
  const newApps = useNewApplicationCounts()

  // The filter lives in the URL (?tab=) so back, reload and a shared link keep it.
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const activeTab: FilterTab = FILTER_TABS.some((t) => t.id === tabParam)
    ? (tabParam as FilterTab)
    : 'all'
  function setActiveTab(tab: FilterTab) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (tab === 'all') next.delete('tab')
        else next.set('tab', tab)
        return next
      },
      { replace: true },
    )
  }

  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null)
  const [archiving, setArchiving] = useState(false)
  // The listing an action (pause, resume, duplicate) is in flight on; its buttons disable.
  const [busyJobId, setBusyJobId] = useState<string | null>(null)

  const [markFilledJobId, setMarkFilledJobId] = useState<string | null>(null)
  const [isMarkFilledOpen, setIsMarkFilledOpen] = useState(false)

  // Load verifications only once profile.id is known
  const { verifications, trustLevel } = useVerifications(profile?.id ?? null)

  // Load employer profile on mount
  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) {
        setLoadingProfile(false)
        return
      }

      const { data, error } = await supabase
        .from('employer_profiles')
        .select('id, farm_name, onboarding_step, onboarding_complete')
        .eq('user_id', session.user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        // Phase 5.6: profile null => onboardingProgress 0 and loadJobs bails, so
        // an onboarded employer is shown the onboarding prompt with no listings.
        console.error('EmployerDashboard: failed to load profile', error)
        setProfileError(true)
        setLoadingProfile(false)
        return
      }

      if (data) {
        setProfile({
          id: data.id,
          farm_name: data.farm_name ?? 'Your Farm',
          onboarding_step: data.onboarding_step ?? 0,
          onboarding_complete: data.onboarding_complete ?? false,
        })
      } else {
        setProfile({ id: '', farm_name: '', onboarding_step: 0, onboarding_complete: false })
      }

      setLoadingProfile(false)
    }

    loadProfile()
  }, [session?.user?.id, reloadNonce])

  // Load jobs when profile is ready and onboarding complete
  const loadJobs = useCallback(async () => {
    if (!profile?.id || !profile.onboarding_complete) return

    setLoadingJobs(true)
    try {
      setJobsError(false)
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('employer_id', profile.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('EmployerDashboard: failed to load jobs', error)
        setJobsError(true)
        return
      }

      const jobList = (data as JobListing[]) ?? []
      setJobs(jobList)

      // Load application counts per job
      const jobIds = jobList.map((j) => j.id)
      setCountsError(false)
      if (jobIds.length > 0) {
        const { data: appCounts, error: countsErr } = await supabase
          .from('applications')
          .select('job_id, id')
          .in('job_id', jobIds)

        if (countsErr) {
          console.error('EmployerDashboard: failed to load applicant counts', countsErr)
          setCountsError(true)
        } else if (appCounts) {
          const countMap = new Map<string, number>()
          for (const row of appCounts) {
            countMap.set(row.job_id, (countMap.get(row.job_id) ?? 0) + 1)
          }
          setAppCountMap(countMap)
        }
      }
    } finally {
      setLoadingJobs(false)
    }
  }, [profile?.id, profile?.onboarding_complete])

  useEffect(() => {
    loadJobs()
  }, [loadJobs])

  const onboardingProgress = profile ? Math.round((profile.onboarding_step / TOTAL_STEPS) * 100) : 0

  const isOnboardingComplete = profile?.onboarding_complete ?? false

  // Quick stats. Only rendered once there is at least one listing: three zeros on a new
  // account were a template, not information (W5-dashboard-05).
  const activeCount = jobs.filter((j) => j.status === 'active').length
  const totalApplicants = [...appCountMap.values()].reduce((sum, n) => sum + n, 0)
  const totalViews = jobs.reduce((sum, j) => sum + (j.views_count ?? 0), 0)
  const fmt = (n: number) => n.toLocaleString('en-NZ')

  // Drafts get their own section below unless the Drafts tab is selected, so every other
  // tab lists only non-draft listings.
  const draftJobs = jobs.filter((j) => j.status === 'draft')
  const listedJobs = filterJobs(jobs, activeTab).filter((j) =>
    activeTab === 'drafts' ? true : j.status !== 'draft',
  )
  const emptyFilterText = FILTER_TABS.find((t) => t.id === activeTab)?.empty

  // Action handlers
  async function handlePauseResume(job: JobListing) {
    if (busyJobId) return
    const newStatus: JobStatus = job.status === 'active' ? 'paused' : 'active'
    setBusyJobId(job.id)
    const { error } = await supabase.from('jobs').update({ status: newStatus }).eq('id', job.id)
    setBusyJobId(null)

    if (error) {
      toast.error('Failed to update listing status')
      console.error('handlePauseResume error', error)
      return
    }

    toast.success(newStatus === 'active' ? 'Listing resumed' : 'Listing paused')
    loadJobs()
  }

  async function handleArchive(jobId: string) {
    if (archiving) return
    setArchiving(true)
    const { error } = await supabase.from('jobs').update({ status: 'archived' }).eq('id', jobId)
    setArchiving(false)
    setConfirmArchiveId(null)

    if (error) {
      toast.error('Failed to archive listing')
      console.error('handleArchive error', error)
      return
    }

    toast.success('Listing archived')
    loadJobs()
  }

  async function handleDuplicate(job: JobListing) {
    if (busyJobId) return
    setBusyJobId(job.id)
    try {
      await duplicate(job)
    } finally {
      setBusyJobId(null)
    }
  }

  async function duplicate(job: JobListing) {
    // Re-fetch the full row — the dashboard list already has select('*'), but a
    // fresh read avoids duplicating from stale state.
    const { data: src, error } = await supabase.from('jobs').select('*').eq('id', job.id).single()

    if (error || !src) {
      toast.error('Failed to duplicate listing')
      console.error('handleDuplicate load error', error)
      return
    }

    // Strip server-managed fields; the copy starts life as a fresh draft.
    // start_date is dropped too — edit resumes past the Basics step, so a
    // stale date from the original could otherwise publish unreviewed.
    const {
      id: _id,
      created_at: _createdAt,
      status: _status,
      views_count: _views,
      expires_at: _expiresAt,
      listing_tier: _tier,
      confidence_score: _confidence,
      start_date: _startDate,
      ...copy
    } = src

    const { data: dup, error: insertError } = await supabase
      .from('jobs')
      .insert({
        ...copy,
        // Cut the title, not the suffix: the column holds 100 and " (copy)" is 7.
        title: `${src.title.slice(0, 93)} (copy)`,
        status: 'draft',
        start_date: null,
      })
      .select('id')
      .single()

    if (insertError || !dup) {
      toast.error('Failed to duplicate listing')
      console.error('handleDuplicate insert error', insertError)
      return
    }

    // Copy required skills across so Step 3 arrives pre-filled. The draft already exists, so
    // a failure here doesn't undo it, but the employer is told the skills need adding again
    // rather than finding Step 3 empty after a "duplicated" message.
    const { data: skills, error: readError } = await supabase
      .from('job_skills')
      .select('skill_id, requirement_level')
      .eq('job_id', job.id)

    let skillsError = readError
    if (!readError && skills && skills.length > 0) {
      ;({ error: skillsError } = await supabase
        .from('job_skills')
        .insert(skills.map((s) => ({ ...s, job_id: dup.id }))))
    }

    if (skillsError) {
      console.error('handleDuplicate skills copy error', skillsError)
      toast.warning('Listing duplicated as a draft, but its skills did not copy. Add them again in Step 3.')
    } else {
      toast.success('Listing duplicated as a draft')
    }
    navigate(`/jobs/${dup.id}/edit`)
  }

  function handleMarkFilled(jobId: string) {
    setMarkFilledJobId(jobId)
    setIsMarkFilledOpen(true)
  }

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState
          message="We could not load your profile"
          onRetry={() => {
            // Back to loading, never through the dashboard: with profile null the render
            // would otherwise flash the "Welcome to TopFarms" onboarding branch.
            setProfileError(false)
            setLoadingProfile(true)
            setReloadNonce((n) => n + 1)
          }}
        />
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Onboarding prompt (only if not complete) */}
        {!isOnboardingComplete && (
          <>
            {/* The page-level h1 lives in BOTH branches (tests/dashboard-heading-structure):
                a brand-new employer's dashboard once rendered with no h1 at all. */}
            <div>
              <h1 className={H1}>Welcome to TopFarms</h1>
              <p className="text-text-muted mt-1 text-sm">Your farm dashboard</p>
            </div>
            <Card className="p-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-center">
                <div className="bg-brand-50 flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-16">
                  <Wheat className="text-brand-900 h-8 w-8" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-text mb-1 text-lg font-bold">
                    Complete your farm profile to start posting jobs
                  </h2>
                  <ProgressBar progress={onboardingProgress} className="mt-3 mb-4" />
                  <p className="text-text-subtle text-xs">
                    {profile?.onboarding_step ?? 0} of {TOTAL_STEPS} steps completed
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <Link to="/onboarding/employer" className={buttonClasses()}>
                    {(profile?.onboarding_step ?? 0) > 0 ? 'Continue setup' : 'Start setup'}
                  </Link>
                </div>
              </div>
            </Card>
          </>
        )}

        {/* Full dashboard (when onboarding complete) */}
        {isOnboardingComplete && (
          <>
            {/* Header. Stacks below sm so a long farm name wraps instead of squeezing the
                button into a column (W5-dashboard-12). */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className={H1}>Welcome back, {profile?.farm_name || 'your farm'}</h1>
                <p className="text-text-muted mt-1 text-sm">
                  Manage your job listings and applications
                </p>
              </div>
              <Link to="/jobs/new" className={buttonClasses({ className: 'shrink-0 gap-1.5 self-start' })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Post a job
              </Link>
            </div>

            {/* Verification nudge card (if not fully verified) */}
            {trustLevel !== 'fully_verified' && (
              <Card className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <AlertCircle className="text-text-muted h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-body text-text text-sm font-bold">Boost your trust level</p>
                        <VerificationBadge
                          verifications={verifications}
                          trustLevel={trustLevel}
                          expandable={false}
                        />
                      </div>
                      <p className="text-text-muted mt-0.5 text-xs">
                        Complete your verification to attract more candidates
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/dashboard/employer/verification"
                    className={buttonClasses({ variant: 'outline', size: 'sm', className: 'shrink-0' })}
                  >
                    Improve trust level
                  </Link>
                </div>
              </Card>
            )}

            {/* Quick stats: only once there is a listing to count. */}
            {!loadingJobs && !jobsError && jobs.length > 0 && (
              <dl className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  { label: 'Active listings', value: fmt(activeCount) },
                  { label: 'Applicants', value: countsError ? '–' : fmt(totalApplicants) },
                  { label: 'Views', value: fmt(totalViews) },
                ].map((kpi) => (
                  <Card key={kpi.label} className="p-4 sm:p-5">
                    <dt className="text-micro text-text-subtle font-medium tracking-wide uppercase">
                      {kpi.label}
                    </dt>
                    <dd className="text-brand-900 mt-1 text-2xl font-bold tabular-nums">
                      {kpi.value}
                    </dd>
                  </Card>
                ))}
              </dl>
            )}

            {/* Job listings */}
            <section aria-labelledby="listings-heading">
              <h2 id="listings-heading" className="font-body text-text mb-4 text-lg font-bold">
                Your listings
              </h2>

              {/* Filter. Only once there is something to filter. */}
              {!loadingJobs && !jobsError && jobs.length > 0 && (
                <div
                  role="group"
                  aria-label="Filter listings"
                  className="mb-4 flex flex-wrap gap-1.5"
                >
                  {FILTER_TABS.map((tab) => {
                    const selected = activeTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          'font-body text-label inline-flex min-h-11 items-center rounded-full px-4 font-medium transition-colors',
                          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
                          selected
                            ? 'bg-brand-50 text-brand-900 font-bold'
                            : 'text-text-muted hover:bg-surface-2 hover:text-text',
                        )}
                      >
                        {tab.label}
                      </button>
                    )
                  })}
                </div>
              )}

              {loadingJobs ? (
                <ListingsSkeleton label="Loading listings" />
              ) : jobsError ? (
                <ErrorState message="We could not load your listings" onRetry={loadJobs} />
              ) : jobs.length === 0 ? (
                // No listings at all: one next action.
                <Card className="p-10 text-center">
                  <div className="bg-brand-50 mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-16">
                    <Pin className="text-brand-900 h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-body text-text mb-1 text-base font-bold">No job listings yet</h3>
                  <p className="text-text-muted mb-5 text-sm">
                    Post your first job and we will match it to workers who fit.
                  </p>
                  <Link to="/jobs/new" className={buttonClasses({ className: 'gap-1.5' })}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Post a job
                  </Link>
                </Card>
              ) : listedJobs.length === 0 ? (
                // Listings exist, none under this filter (W5-dashboard-08/-09).
                <Card className="p-8 text-center">
                  <p className="text-text text-sm font-bold">{emptyFilterText}</p>
                  <p className="text-text-muted mt-1 text-sm">
                    {activeTab === 'all'
                      ? 'Your drafts are below. Finish one to publish it.'
                      : 'Try another filter, or see every listing.'}
                  </p>
                  {activeTab !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('all')}
                      className={buttonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
                    >
                      Show all listings
                    </button>
                  )}
                </Card>
              ) : (
                <>
                  {(countsError || newApps.status === 'error') && (
                    <ErrorState
                      compact
                      className="mb-4"
                      message="We could not load applicant counts"
                      onRetry={() => {
                        void loadJobs()
                        newApps.reload()
                      }}
                    />
                  )}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {listedJobs.map((job) => {
                      const appCount = appCountMap.get(job.id) ?? 0
                      return (
                        <div key={job.id}>
                          <JobCard
                            job={job}
                            busy={busyJobId === job.id}
                            onPause={() => handlePauseResume(job)}
                            onEdit={() => navigate(`/jobs/${job.id}/edit`)}
                            onArchive={() => setConfirmArchiveId(job.id)}
                            onMarkFilled={() => handleMarkFilled(job.id)}
                            onDuplicate={() => handleDuplicate(job)}
                          />
                          {appCount > 0 && (
                            <div className="mt-1.5 px-1">
                              <Link
                                to={`/dashboard/employer/jobs/${job.id}/applicants`}
                                className="font-body text-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center rounded-8 text-sm font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                              >
                                View applicants ({fmt(appCount)})
                                {newApps.status === 'ready' && (
                                  <>
                                    {' '}
                                    <NewApplicationsBadge
                                      count={newApps.byJob.get(job.id) ?? 0}
                                      className="ml-2"
                                    />
                                  </>
                                )}
                              </Link>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>

            {/* Drafts section (shown separately when not on drafts tab) */}
            {!loadingJobs && !jobsError && activeTab !== 'drafts' && draftJobs.length > 0 && (
              <section aria-labelledby="drafts-heading">
                <h2 id="drafts-heading" className="font-body text-text mb-4 text-lg font-bold">
                  Drafts
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {draftJobs.map((job) => (
                    <div
                      key={job.id}
                      className="bg-surface border-border flex items-center justify-between gap-4 rounded-12 border-[1.5px] p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="font-body text-text truncate text-base font-bold">
                          {job.title}
                        </h3>
                        <p className="font-body text-text-muted mt-0.5 text-xs">
                          {[job.region, 'Draft'].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <Link
                        to={`/jobs/${job.id}/edit`}
                        className={buttonClasses({ variant: 'outline', size: 'sm', className: 'shrink-0' })}
                      >
                        Continue editing
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Training demand capture (go-live S1). Last on the page, as on the seeker
                dashboard (Wave 4 ticket C): an optional survey of 24 chips sat above the
                employer's own listings (W5-dashboard-07). Still dismissible. */}
            <TrainingDemandCard role="employer" context="employer-dashboard" />
          </>
        )}
      </div>

      {/* Archive confirmation dialog */}
      <Dialog
        open={confirmArchiveId !== null}
        onOpenChange={(o) => !o && !archiving && setConfirmArchiveId(null)}
        tone="destructive"
        size="sm"
        title="Archive this listing?"
        description="Archived listings are hidden from job seekers and cannot be resumed."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="outline" size="md" disabled={archiving}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              size="md"
              pending={archiving}
              onClick={() => confirmArchiveId && handleArchive(confirmArchiveId)}
              className="bg-danger hover:bg-danger-text-on-bg"
            >
              Archive
            </Button>
          </>
        }
      />

      {/* Mark as Filled modal */}
      <MarkFilledModal
        jobId={markFilledJobId ?? ''}
        isOpen={isMarkFilledOpen}
        onClose={() => {
          setIsMarkFilledOpen(false)
          setMarkFilledJobId(null)
        }}
        onFilled={() => {
          loadJobs()
        }}
      />
    </DashboardLayout>
  )
}
