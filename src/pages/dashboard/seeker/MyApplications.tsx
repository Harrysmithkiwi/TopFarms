import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { SlidersHorizontal } from 'lucide-react'
import { Dialog, DialogClose, Sheet } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ApplicationCard } from '@/components/ui/ApplicationCard'
import { MyApplicationsSidebar } from '@/components/ui/MyApplicationsSidebar'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { useSavedJobs } from '@/hooks/useSavedJobs'
import { computeProfileStrength, PROFILE_STRENGTH_SELECT } from '@/lib/profileStrength'
import type {
  Application,
  ApplicationEvent,
  ApplicationStatus,
  MatchScore,
  JobListing,
} from '@/types/domain'
import { ACTIVE_STATUSES, COMPLETED_STATUSES } from '@/types/domain'
import { ErrorState } from '@/components/ui/ErrorState'

type ApplicationWithJob = Application & {
  jobs: JobListing & { employer_profiles: { farm_name: string; region: string } }
} & { viewed_at?: string | null }

/** Mirrors ApplicationCard's body line boxes (title row 24 with its status
 *  tag, farm 20 at mt-0.5, applied date 16 at mt-1, response line 18 at mt-1,
 *  Withdraw 20 at mt-2; match word top right) so nothing shifts when the cards
 *  land. A status banner, when a card has one, still adds height; that is the
 *  card's, not a list placeholder's. Shapes are aria-hidden; the page
 *  announces the wait once. */
function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-surface border-border animate-pulse rounded-12 border-[1.5px] p-4 motion-reduce:animate-none"
    >
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex h-6 items-center justify-between gap-2">
            <div className="bg-surface-2 h-4 w-1/2 rounded-8" />
            <div className="bg-surface-2 h-6 w-20 rounded-full" />
          </div>
          <div className="mt-0.5 flex h-5 items-center">
            <div className="bg-surface-2 h-3 w-1/3 rounded-8" />
          </div>
          <div className="mt-1 flex h-4 items-center">
            <div className="bg-surface-2 h-3 w-24 rounded-8" />
          </div>
          <div className="mt-1 flex h-[18px] items-center">
            <div className="bg-surface-2 h-3 w-28 rounded-8" />
          </div>
          <div className="mt-2 flex h-5 items-center">
            <div className="bg-surface-2 h-3 w-16 rounded-8" />
          </div>
        </div>
        <div className="bg-surface-2 h-6 w-16 flex-shrink-0 self-start rounded-full" />
      </div>
    </div>
  )
}

export function MyApplications() {
  const { session } = useAuth()
  const { toggleSave } = useSavedJobs(session?.user?.id ?? null)

  const [applications, setApplications] = useState<ApplicationWithJob[]>([])
  const [scoreMap, setScoreMap] = useState<Map<string, MatchScore>>(new Map())
  const [loading, setLoading] = useState(true)
  // Phase 5.6 — failed is not empty.
  const [loadError, setLoadError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [sidebarFilter, setSidebarFilter] = useState('all')
  const [sidebarSheetOpen, setSidebarSheetOpen] = useState(false)
  const [eventsMap, setEventsMap] = useState<Map<string, ApplicationEvent[]>>(new Map())
  const [savedJobDetails, setSavedJobDetails] = useState<
    { job_id: string; title: string; farm_name: string }[]
  >([])
  const [profileStrength, setProfileStrength] = useState(0)
  const [declineId, setDeclineId] = useState<string | null>(null)
  const [declining, setDeclining] = useState(false)

  useEffect(() => {
    async function loadData() {
      if (!session?.user) {
        setLoading(false)
        return
      }

      // Get seeker profile ID
      const { data: profileData, error: profileError } = await supabase
        .from('seeker_profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .single()

      if (profileError && profileError.code !== 'PGRST116') {
        reportError('seeker applications: load profile', profileError)
        setLoadError(true)
        setLoading(false)
        return
      }
      if (!profileData) {
        setLoading(false)
        return
      }

      const profileId = profileData.id

      // Load applications with job details
      const { data, error } = await supabase
        .from('applications')
        .select('*, jobs(*, employer_profiles:marketplace_employer_profiles(farm_name, region))')
        .eq('seeker_id', profileId)
        .order('created_at', { ascending: false })

      if (error) {
        reportError('seeker applications: load applications', error)
        setLoadError(true)
        setLoading(false)
        return
      }

      const apps = (data ?? []) as ApplicationWithJob[]
      setApplications(apps)

      // Timeline: the append-only application_events rows (migration 107),
      // batched in one query and grouped per application.
      if (apps.length > 0) {
        const { data: eventRows } = await supabase
          .from('application_events')
          .select('id, application_id, event_type, from_status, to_status, actor, created_at')
          .in('application_id', apps.map((a) => a.id))
          .order('created_at', { ascending: true })
        if (eventRows) {
          const map = new Map<string, ApplicationEvent[]>()
          for (const ev of eventRows as ApplicationEvent[]) {
            const list = map.get(ev.application_id) ?? []
            list.push(ev)
            map.set(ev.application_id, list)
          }
          setEventsMap(map)
        }
      }

      // Fetch batch match scores for all unique job IDs
      if (apps.length > 0) {
        const jobIds = [...new Set(apps.map((a) => a.job_id))]
        const { data: scores } = await supabase
          .from('match_scores')
          .select('job_id, total_score, breakdown')
          .eq('seeker_id', profileId)
          .in('job_id', jobIds)

        if (scores && Array.isArray(scores)) {
          const map = new Map<string, MatchScore>()
          for (const row of scores as {
            job_id: string
            total_score: number
            breakdown: MatchScore['breakdown']
          }[]) {
            map.set(row.job_id, { total_score: row.total_score, breakdown: row.breakdown })
          }
          setScoreMap(map)
        }
      }

      // Fetch saved jobs with titles for sidebar
      const { data: savedData } = await supabase
        .from('saved_jobs')
        .select('job_id, jobs(title, employer_profiles:marketplace_employer_profiles(farm_name))')
        .eq('user_id', session.user.id)
      // Untyped nested-join shape; `any` goes away with generated DB types
      // (audit task 2.3).
      setSavedJobDetails(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (savedData ?? []).map((s: any) => ({
          job_id: s.job_id,
          // A saved job whose listing is gone comes back with jobs: null; say
          // so, as SavedJobs does, rather than "Unknown" (W4-apps-10).
          title: s.jobs?.title ?? 'This listing has been removed',
          farm_name: s.jobs?.employer_profiles?.farm_name ?? '',
        })),
      )

      // Profile strength: shared formula (src/lib/profileStrength.ts). This page
      // used to count 6 fields while the dashboard counted 8, so the same seeker
      // read two different percentages on two screens.
      const { data: profileRow } = await supabase
        .from('seeker_profiles')
        .select(PROFILE_STRENGTH_SELECT)
        .eq('user_id', session.user.id)
        .single()
      if (profileRow) {
        setProfileStrength(computeProfileStrength(profileRow as unknown as Record<string, unknown>))
      }

      setLoading(false)
    }

    loadData()
  }, [session?.user?.id, reloadNonce])

  async function handleWithdraw(applicationId: string) {
    // Confirmation is handled by ApplicationCard before this fires.
    const { error } = await supabase
      .from('applications')
      .update({ status: 'withdrawn' })
      .eq('id', applicationId)

    if (error) {
      toast.error('Failed to withdraw application')
      return
    }

    toast.success('Application withdrawn')
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId ? { ...a, status: 'withdrawn' as ApplicationStatus } : a,
      ),
    )
  }

  async function handleAcceptInterview(applicationId: string) {
    // accept_interview() (migration 107) validates ownership + status server-side,
    // stamps interview_accepted_at, and writes the timeline event. Idempotent.
    const { data, error } = await supabase.rpc('accept_interview', {
      p_application_id: applicationId,
    })

    if (error) {
      toast.error('Could not accept the interview — please try again')
      return
    }

    const acceptedAt = (data as string | null) ?? new Date().toISOString()
    toast.success('Interview accepted — the employer will be in touch shortly.')
    setApplications((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, interview_accepted_at: acceptedAt } : a)),
    )
    // Refetch this application's events so the timeline shows the acceptance
    // as the server recorded it (not a client-side fabrication).
    const { data: eventRows } = await supabase
      .from('application_events')
      .select('id, application_id, event_type, from_status, to_status, actor, created_at')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: true })
    if (eventRows) {
      setEventsMap((prev) => {
        const next = new Map(prev)
        next.set(applicationId, eventRows as ApplicationEvent[])
        return next
      })
    }
  }

  // Declining asks first, in the shared Dialog (it was window.confirm).
  function handleDeclineInterview(applicationId: string) {
    setDeclineId(applicationId)
  }

  async function confirmDecline(applicationId: string) {
    // Declining an interview is the CANDIDATE stepping away, so it maps to the
    // seeker's own edge in the state machine: -> withdrawn. The old handler
    // wrote status='declined' — an employer-only transition that migration
    // 097's trigger has been rejecting since it shipped, so this button
    // errored for every seeker who pressed it.
    setDeclining(true)
    const { error } = await supabase
      .from('applications')
      .update({ status: 'withdrawn' })
      .eq('id', applicationId)
    setDeclining(false)

    if (error) {
      toast.error('Failed to decline interview')
      return
    }

    setDeclineId(null)
    toast.success('Interview declined — application withdrawn')
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId ? { ...a, status: 'withdrawn' as ApplicationStatus } : a,
      ),
    )
  }

  // Retry re-enters loading before it clears the error, so the refetch shows
  // the skeleton, never the empty copy (W4-apps-01).
  function handleRetry() {
    setLoading(true)
    setLoadError(false)
    setReloadNonce((n) => n + 1)
  }

  const declineTitle = applications.find((a) => a.id === declineId)?.jobs?.title

  // Compute status counts
  const statusCounts: Record<string, number> = {}
  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1
  }

  // Filter applications by sidebar filter
  const filteredApplications = applications.filter((app) => {
    if (sidebarFilter === 'all') return true
    if (sidebarFilter === 'active') return ACTIVE_STATUSES.includes(app.status)
    if (sidebarFilter === 'shortlisted') return app.status === 'shortlisted'
    if (sidebarFilter === 'closed') return COMPLETED_STATUSES.includes(app.status)
    return true
  })

  return (
    <DashboardLayout>
      <div className="flex gap-6">
        {/* Main content */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Header: wraps at 390px rather than squeezing the title (W4-apps-07) */}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-brand-900 text-display-m font-black">
              My applications
            </h1>
            {!loading && !loadError && applications.length > 0 && (
              <span className="font-body bg-surface-2 text-text-muted rounded-full px-2.5 py-1 text-xs font-medium">
                {applications.length}
              </span>
            )}

            {/* Below xl: status filters + saved jobs live in a side sheet
                (Phase 4.2, same pattern as JobSearch's filter drawer). The
                breakpoint is xl, not md, now that the seeker nav sidebar shows:
                nav 240 + rail 260 leave the list ~450px at 1024, ~700 at 1280. */}
            <div className="ml-auto xl:hidden">
              <Sheet
                open={sidebarSheetOpen}
                onOpenChange={setSidebarSheetOpen}
                title="Filters and saved jobs"
                trigger={
                  <button
                    type="button"
                    className={buttonClasses({ variant: 'outline', size: 'sm', className: 'gap-2' })}
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    Filters &amp; saved
                  </button>
                }
              >
                <div className="p-4">
                  <MyApplicationsSidebar
                    className="w-full"
                    statusCounts={statusCounts}
                    totalCount={applications.length}
                    activeFilter={sidebarFilter}
                    onFilterChange={(filter) => {
                      setSidebarSheetOpen(false)
                      setSidebarFilter(filter)
                    }}
                    savedJobs={savedJobDetails}
                    profileStrength={profileStrength}
                    onRemoveSavedJob={(jobId) => {
                      toggleSave(jobId)
                      setSavedJobDetails((prev) => prev.filter((sj) => sj.job_id !== jobId))
                    }}
                  />
                </div>
              </Sheet>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="space-y-3">
              <span role="status" aria-live="polite" className="sr-only">
                Loading your applications
              </span>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          )}

          {/* Error state */}
          {!loading && loadError && (
            <ErrorState message="We could not load your applications" onRetry={handleRetry} />
          )}

          {/* Empty state */}

          {!loading && !loadError && applications.length === 0 && (
            <div className="bg-surface border-border rounded-12 border p-12 text-center">
              <p className="font-body text-text mb-2 text-base font-bold">
                You haven't applied to any jobs yet.
              </p>
              <p className="text-text-muted mb-5 text-sm">
                When you apply for a job, you can follow it from here.
              </p>
              <Link to="/jobs" className={buttonClasses({ size: 'md' })}>
                Find work
              </Link>
            </div>
          )}

          {/* Application list */}
          {!loading && !loadError && filteredApplications.length > 0 && (
            <div className="space-y-3">
              {filteredApplications.map((app) => (
                <ApplicationCard
                  key={app.id}
                  application={app}
                  matchScore={scoreMap.get(app.job_id) ?? null}
                  events={eventsMap.get(app.id)}
                  onWithdraw={handleWithdraw}
                  onAcceptInterview={handleAcceptInterview}
                  onDeclineInterview={handleDeclineInterview}
                />
              ))}
            </div>
          )}

          {/* Filtered empty state (when filter active but no matches) */}
          {!loading && !loadError && applications.length > 0 && filteredApplications.length === 0 && (
            <div className="bg-surface border-border rounded-12 border p-8 text-center">
              <p className="font-body text-text-muted text-sm">
                No applications match this filter.
              </p>
            </div>
          )}
        </div>

        {/* Rail: xl and up; below that it lives in the sheet (Phase 4.2) */}
        <MyApplicationsSidebar
          className="hidden xl:block"
          statusCounts={statusCounts}
          totalCount={applications.length}
          activeFilter={sidebarFilter}
          onFilterChange={setSidebarFilter}
          savedJobs={savedJobDetails}
          profileStrength={profileStrength}
          onRemoveSavedJob={(jobId) => {
            toggleSave(jobId)
            setSavedJobDetails((prev) => prev.filter((sj) => sj.job_id !== jobId))
          }}
        />
      </div>

      <Dialog
        open={declineId !== null}
        onOpenChange={(o) => !o && !declining && setDeclineId(null)}
        size="sm"
        title="Decline this interview?"
        description={`This withdraws your application for ${declineTitle ?? 'this job'}. You can apply again later if you change your mind.`}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="outline" size="md" disabled={declining}>
                Keep it
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              size="md"
              pending={declining}
              onClick={() => declineId && confirmDecline(declineId)}
            >
              Decline interview
            </Button>
          </>
        }
      />
    </DashboardLayout>
  )
}
