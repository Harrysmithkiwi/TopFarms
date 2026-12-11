import { useEffect, useState } from 'react'
import { ErrorState } from '@/components/ui/ErrorState'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ApplicantPanel } from '@/components/ui/ApplicantPanel'
import { ApplicantDashboardSidebar } from '@/components/ui/ApplicantDashboardSidebar'
import { BulkActionsBar } from '@/components/ui/BulkActionsBar'
import { PlacementFeeModal } from '@/pages/dashboard/employer/PlacementFeeModal'
import { HireConfirmModal } from '@/pages/dashboard/employer/HireConfirmModal'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import type { ApplicationStatus, MatchScore, SeekerContact } from '@/types/domain'
import {
  APPLICATION_STATUS_LABELS,
  PLACEMENT_FEE_TIERS,
  calculatePlacementFee,
} from '@/types/domain'

interface SeekerProfile {
  id: string
  user_id?: string
  region?: string
  years_experience?: number
  sector_pref?: string[]
  visa_status?: string
  dairynz_level?: string
  couples_seeking?: boolean
  accommodation_needed?: boolean
  shed_types_experienced?: string[]
  herd_sizes_worked?: string[]
}

interface SeekerSkill {
  skill_id: string
  seeker_id: string
  proficiency: string
  skills: { name: string; category: string }
}

interface Applicant {
  id: string
  status: ApplicationStatus
  cover_note?: string
  created_at: string
  viewed_at?: string | null
  interview_accepted_at?: string | null
  application_notes?: string
  seeker_profiles: SeekerProfile
  seeker_skills?: Omit<SeekerSkill, 'seeker_id'>[]
}

const STATUS_LABELS: Record<string, string> = {
  all: 'All',
  applied: 'New',
  review: 'Reviewed',
  shortlisted: 'Shortlisted',
  declined: 'Declined',
}

function buildSeekerLabel(app: Applicant): string {
  return [
    app.seeker_profiles.region ? `Seeker from ${app.seeker_profiles.region}` : 'Seeker',
    app.seeker_profiles.years_experience != null
      ? `${app.seeker_profiles.years_experience}yr experience`
      : null,
  ]
    .filter(Boolean)
    .join(' - ')
}

function SkeletonRow() {
  return (
    <div
      className="bg-surface border-border animate-pulse rounded-12 border-[1.5px] p-4"
      aria-hidden="true"
    >
      <div className="flex items-center gap-4">
        <div className="bg-surface-2 h-4 flex-1 rounded-8" />
        <div className="bg-surface-2 h-9 w-9 rounded-full" />
        <div className="bg-surface-2 h-5 w-20 rounded-full" />
      </div>
    </div>
  )
}

export function ApplicantDashboard() {
  const { id: jobId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { session } = useAuth()

  const activeJobId = searchParams.get('job') || jobId || ''

  const [jobTitle, setJobTitle] = useState<string>('')
  const [jobSalaryMin, setJobSalaryMin] = useState<number | null>(null)
  const [jobSalaryMax, setJobSalaryMax] = useState<number | null>(null)
  const [empProfileId, setEmpProfileId] = useState<string | null>(null)
  const [farmName, setFarmName] = useState<string>('')
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [scoreMap, setScoreMap] = useState<Map<string, MatchScore>>(new Map())
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Phase 5.6: failed is not empty. Without this the render below cannot tell
  // "nobody applied" from "we could not find out", and shows the former.
  const [loadError, setLoadError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  // Employer jobs for sidebar listing selector
  const [employerJobs, setEmployerJobs] = useState<
    { id: string; title: string; applicant_count: number }[]
  >([])

  // Filter, sort, view state
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'newest' | 'match'>('newest')
  const [sidebarSheetOpen, setSidebarSheetOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')

  // Bulk actions state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // AI summaries cache
  const [aiSummaries, setAiSummaries] = useState<Map<string, string>>(new Map())

  // Placement fee modal state
  const [pendingShortlistApp, setPendingShortlistApp] = useState<Applicant | null>(null)
  const [showPlacementFeeModal, setShowPlacementFeeModal] = useState(false)
  const [contactsMap, setContactsMap] = useState<Map<string, SeekerContact>>(new Map())

  // Hire confirmation modal state
  const [pendingHireApp, setPendingHireApp] = useState<Applicant | null>(null)
  const [showHireConfirmModal, setShowHireConfirmModal] = useState(false)

  useEffect(() => {
    async function loadData() {
      setLoadError(false)
      if (!session?.user || !activeJobId) {
        setLoading(false)
        return
      }

      // Get employer profile ID and farm name
      const { data: empProfile, error: empError } = await supabase
        .from('employer_profiles')
        .select('id, farm_name')
        .eq('user_id', session.user.id)
        .single()

      // A dropped request is not "this job is not yours". PGRST116 is the
      // genuine no-row case and keeps the redirect; anything else is a failure
      // the employer is entitled to see and retry.
      if (empError && empError.code !== 'PGRST116') {
        reportError('applicant dashboard: load employer profile', empError)
        setLoadError(true)
        setLoading(false)
        return
      }
      if (!empProfile) {
        navigate('/dashboard/employer')
        return
      }

      setEmpProfileId(empProfile.id)
      setFarmName(empProfile.farm_name ?? '')

      // Load job details and verify ownership
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('title, employer_id, salary_min, salary_max')
        .eq('id', activeJobId)
        .single()

      if (jobError && jobError.code !== 'PGRST116') {
        reportError('applicant dashboard: load job', jobError)
        setLoadError(true)
        setLoading(false)
        return
      }
      if (!jobData) {
        navigate('/dashboard/employer')
        return
      }

      if (jobData.employer_id !== empProfile.id) {
        navigate('/dashboard/employer')
        return
      }

      setJobTitle(jobData.title)
      setJobSalaryMin(jobData.salary_min ?? null)
      setJobSalaryMax(jobData.salary_max ?? null)

      // Load all employer jobs for the sidebar listing selector
      const { data: jobsList } = await supabase
        .from('jobs')
        .select('id, title')
        .eq('employer_id', empProfile.id)
        .eq('status', 'active')

      // Load applicants with seeker profiles (user_id used for contact lookup post-shortlist)
      // Note: 'first_name' was previously selected here but the column doesn't exist
      // on seeker_profiles — query rejected silently, applicants list was empty.
      // BFIX-04 (2026-04-29). Type def at line 24 + reference at line ~431 are now
      // dead semantics (always null); cleanup deferred.
      const { data: appData, error: appError } = await supabase
        .from('applications')
        .select(
          `
          id, status, cover_note, created_at, viewed_at, application_notes, interview_accepted_at,
          seeker_profiles(
            id, user_id, region, years_experience, sector_pref, visa_status,
            dairynz_level, couples_seeking, accommodation_needed,
            shed_types_experienced, herd_sizes_worked
          )
        `,
        )
        .eq('job_id', activeJobId)
        .order('created_at', { ascending: false })

      if (appError) {
        reportError('applicant dashboard: load applicants', appError)
        setLoadError(true)
        setLoading(false)
        return
      }

      // Supabase returns seeker_profiles as array for joins — normalise to object
      const apps: Applicant[] = (appData ?? []).map((row: unknown) => {
        const r = row as Record<string, unknown>
        const sp = Array.isArray(r.seeker_profiles) ? r.seeker_profiles[0] : r.seeker_profiles
        return { ...r, seeker_profiles: sp as SeekerProfile } as Applicant
      })

      // Batch load skills for all seekers
      const seekerIds = apps.map((a) => a.seeker_profiles?.id).filter((id): id is string => !!id)

      const skillsMap = new Map<string, Omit<SeekerSkill, 'seeker_id'>[]>()

      if (seekerIds.length > 0) {
        const { data: skillsData } = await supabase
          .from('seeker_skills')
          .select('skill_id, seeker_id, proficiency, skills(name, category)')
          .in('seeker_id', seekerIds)

        if (skillsData) {
          for (const row of skillsData as unknown as SeekerSkill[]) {
            const skillRow = row as SeekerSkill
            // skills may come as array from Supabase join
            const skillsObj = Array.isArray(skillRow.skills) ? skillRow.skills[0] : skillRow.skills
            const existing = skillsMap.get(skillRow.seeker_id) ?? []
            existing.push({
              skill_id: skillRow.skill_id,
              proficiency: skillRow.proficiency,
              skills: skillsObj,
            })
            skillsMap.set(skillRow.seeker_id, existing)
          }
        }
      }

      // Attach skills to applicants
      const appsWithSkills: Applicant[] = apps.map((a) => ({
        ...a,
        seeker_skills: skillsMap.get(a.seeker_profiles?.id ?? '') ?? [],
      }))

      // Fetch batch match scores using seeker IDs for this single job
      const newScoreMap = new Map<string, MatchScore>()

      if (seekerIds.length > 0) {
        // Load all pre-computed scores for this job in one query
        const { data: scoreRows } = await supabase
          .from('match_scores')
          .select('seeker_id, total_score, breakdown, explanation')
          .eq('job_id', activeJobId)
          .in('seeker_id', seekerIds)

        if (scoreRows) {
          for (const row of scoreRows) {
            newScoreMap.set(row.seeker_id, {
              total_score: row.total_score,
              breakdown: row.breakdown,
              explanation: row.explanation,
            })
          }
        }
      }

      setScoreMap(newScoreMap)

      // Phase 4.5: no pre-sort by score. The render pipeline owns ordering
      // (sortBy: newest default / match on request) — the old initial
      // score-sort here was dead (always re-sorted before paint) and
      // contradicted the "matched, not sorted" framing.
      setApplicants(appsWithSkills)

      // Build employer jobs list with applicant counts
      setEmployerJobs(
        (jobsList ?? []).map((j) => ({
          id: j.id,
          title: j.title,
          applicant_count: j.id === activeJobId ? appsWithSkills.length : 0,
        })),
      )

      // Batch-fetch contacts for applicants already shortlisted/offered/hired
      // RLS ensures only acknowledged rows are returned
      const acknowledgedSeekerUserIds = appsWithSkills
        .filter((a) => ['shortlisted', 'offered', 'hired'].includes(a.status))
        .map((a) => a.seeker_profiles?.user_id)
        .filter((id): id is string => !!id)

      if (acknowledgedSeekerUserIds.length > 0) {
        const { data: contactRows } = await supabase
          .from('seeker_contacts')
          .select('user_id, phone, email')
          .in('user_id', acknowledgedSeekerUserIds)

        if (contactRows) {
          const cMap = new Map<string, SeekerContact>()
          for (const c of contactRows) {
            cMap.set(c.user_id, { phone: c.phone, email: c.email })
          }
          setContactsMap(cMap)
        }
      }

      setLoading(false)
    }

    loadData()
  }, [session?.user?.id, activeJobId, reloadNonce])

  function handleJobSelect(newJobId: string) {
    // The route table registers exactly one applicants path (legacyRoutes.tsx:295).
    // The switcher used to point at an applicants/:id path that was never
    // registered, so it landed on the catch-all. ?job= is still read above for
    // older links.
    navigate(`/dashboard/employer/jobs/${newJobId}/applicants`)
  }

  async function handleTransition(
    applicationId: string,
    newStatus: ApplicationStatus,
    _note?: string,
  ) {
    // Shortlist gate — intercept and show placement fee modal
    if (newStatus === 'shortlisted') {
      const applicant = applicants.find((a) => a.id === applicationId)
      if (applicant) {
        setPendingShortlistApp(applicant)
        setShowPlacementFeeModal(true)
        return // Block until modal confirmed
      }
    }

    // Hire gate — intercept and show hire confirmation modal
    if (newStatus === 'hired') {
      const applicant = applicants.find((a) => a.id === applicationId)
      if (applicant) {
        setPendingHireApp(applicant)
        setShowHireConfirmModal(true)
        return // Block until modal confirmed
      }
    }

    // All other transitions — direct update
    const { error } = await supabase
      .from('applications')
      .update({ status: newStatus })
      .eq('id', applicationId)

    if (error) {
      toast.error('Failed to update application status')
      return
    }

    toast.success(`Application moved to ${APPLICATION_STATUS_LABELS[newStatus]}`)
    // Update local state
    setApplicants((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, status: newStatus } : a)),
    )
  }

  async function handlePlacementFeeConfirm() {
    if (!pendingShortlistApp || !session?.user || !empProfileId || !activeJobId) return

    // Display-only calculation — the server derives the real fee from the job row
    // (Phase 2 Task 2.1) and logs a warning if these disagree.
    const feeCalc = calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle)

    // Call Edge Function to write placement_fees row via service role
    const { error: fnError } = await supabase.functions.invoke('acknowledge-placement-fee', {
      body: {
        application_id: pendingShortlistApp.id,
        fee_tier: feeCalc.tier,
        amount_nzd: feeCalc.amount,
      },
    })

    if (fnError) throw fnError

    // Now update application status to shortlisted
    const { error: statusErr } = await supabase
      .from('applications')
      .update({ status: 'shortlisted' })
      .eq('id', pendingShortlistApp.id)

    if (statusErr) throw statusErr

    // Update local state
    const acknowledgedAppId = pendingShortlistApp.id
    setApplicants((prev) =>
      prev.map((a) =>
        a.id === acknowledgedAppId ? { ...a, status: 'shortlisted' as ApplicationStatus } : a,
      ),
    )

    // Fetch newly revealed contacts (RLS now allows access since placement_fees.acknowledged_at is set)
    const seekerUserId = pendingShortlistApp.seeker_profiles.user_id
    if (seekerUserId) {
      const { data: contactRow } = await supabase
        .from('seeker_contacts')
        .select('user_id, phone, email')
        .eq('user_id', seekerUserId)
        .maybeSingle()

      if (contactRow) {
        setContactsMap((prev) =>
          new Map(prev).set(contactRow.user_id, {
            phone: contactRow.phone,
            email: contactRow.email,
          }),
        )
      }
    }

    toast.success('Contact details released')
    setShowPlacementFeeModal(false)
    setPendingShortlistApp(null)
  }

  async function handleHireConfirm(rating: number | null) {
    if (!pendingHireApp || !session?.user || !empProfileId || !activeJobId) return

    // Display-only calculation — the server derives the fee from the acknowledged
    // snapshot (or the job row) and all context (emails, names) from its own tables.
    const feeCalc = calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle)

    // Call Edge Function to create Stripe Invoice + send seeker hire notification email
    const { error } = await supabase.functions.invoke('create-placement-invoice', {
      body: {
        application_id: pendingHireApp.id,
        fee_tier: feeCalc.tier,
        amount_nzd: feeCalc.amount,
        rating,
      },
    })

    if (error) throw error

    // Update application status to hired
    const { error: statusErr } = await supabase
      .from('applications')
      .update({ status: 'hired' })
      .eq('id', pendingHireApp.id)

    if (statusErr) throw statusErr

    // Update local state
    setApplicants((prev) =>
      prev.map((a) =>
        a.id === pendingHireApp.id ? { ...a, status: 'hired' as ApplicationStatus } : a,
      ),
    )

    toast.success('Hire confirmed — invoice sent to your email.')
    setShowHireConfirmModal(false)
    setPendingHireApp(null)
  }

  // Compute fee info for the pending app (only when modal is open)
  const pendingFeeCalc = pendingShortlistApp
    ? calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle)
    : null

  const hireFeeCalc = pendingHireApp
    ? calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle)
    : null

  // Dashboard stats for sidebar. "Applied" = every live applicant (any stage
  // that isn't declined/withdrawn), not literally status==='applied' — otherwise
  // an applicant moved to Under Review vanished from all three counts (UAT
  // 2026-07-23). Shortlisted/Hired remain exact-status subsets.
  const dashboardStats = {
    applied: applicants.filter((a) => a.status !== 'declined' && a.status !== 'withdrawn').length,
    shortlisted: applicants.filter((a) => a.status === 'shortlisted').length,
    hired: applicants.filter((a) => a.status === 'hired').length,
  }

  // Filter and sort applicants
  const filteredApplicants = applicants
    .filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false
      if (searchQuery) {
        const label = buildSeekerLabel(app).toLowerCase()
        if (!label.includes(searchQuery.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'match') {
        const scoreA = scoreMap.get(a.seeker_profiles?.id ?? '')?.total_score ?? 0
        const scoreB = scoreMap.get(b.seeker_profiles?.id ?? '')?.total_score ?? 0
        return scoreB - scoreA
      }
      // newest first (default)
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })

  return (
    <DashboardLayout hideSidebar>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <Link
            to="/dashboard/employer"
            className="font-body text-text-muted hover:text-text mb-3 flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <h1
              className="font-display text-[36px] leading-[44px] font-medium"
              style={{ color: 'var(--color-brand-900)' }}
            >
              {jobTitle ? `Applicants for ${jobTitle}` : 'Applicants'}
            </h1>
            {!loading && applicants.length > 0 && (
              <span
                className="font-body rounded-full px-2.5 py-1 text-[12px] font-semibold"
                style={{ backgroundColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
              >
                {applicants.length}
              </span>
            )}
          </div>
        </div>

        {/* Mobile: listing selector + stats live in a bottom sheet (Phase 4.2,
            same pattern as JobSearch's FilterSidebar drawer) */}
        <div className="mb-4 md:hidden">
          <Dialog.Root open={sidebarSheetOpen} onOpenChange={setSidebarSheetOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="border-border bg-surface font-body text-text-muted hover:border-border-strong flex min-h-11 items-center gap-2 rounded-8 border px-3 py-2 text-[13px] transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Listing &amp; stats
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
              <Dialog.Content
                className="bg-surface fixed right-0 bottom-0 left-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-16 p-4"
                aria-describedby={undefined}
              >
                <Dialog.Title className="sr-only">Listing and stats</Dialog.Title>
                <ApplicantDashboardSidebar
                  className="w-full"
                  farmName={farmName}
                  jobs={employerJobs}
                  selectedJobId={activeJobId}
                  onJobSelect={(jobId) => {
                    setSidebarSheetOpen(false)
                    handleJobSelect(jobId)
                  }}
                  stats={dashboardStats}
                />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>

        {/* Main layout: sidebar + content */}
        <div className="flex gap-6">
          {/* 260px sidebar — desktop only; mobile uses the sheet above */}
          <ApplicantDashboardSidebar
            className="hidden md:block"
            farmName={farmName}
            jobs={employerJobs}
            selectedJobId={activeJobId}
            onJobSelect={handleJobSelect}
            stats={dashboardStats}
          />

          {/* Main content column */}
          <div className="min-w-0 flex-1 space-y-4">
            {/* Filter toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Search input */}
              <input
                type="text"
                aria-label="Search applicants"
                placeholder="Search applicants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-border font-body text-text bg-surface focus:border-brand w-48 rounded-8 border px-3 py-1.5 text-[13px]"
              />

              {/* Status filter chips — use STATUS_LABELS for display text */}
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(STATUS_LABELS).map(([status, label]) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      'font-body rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors',
                      statusFilter === status
                        ? 'bg-brand/10 border-brand text-success-text-on-bg'
                        : 'bg-surface border-border text-text-muted hover:border-border-strong',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Spacer */}
              <div className="flex-1" />

              {/* Sort dropdown */}
              <select
                aria-label="Sort applicants"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'match')}
                className="border-border font-body text-text bg-surface focus:border-brand cursor-pointer rounded-8 border px-2 py-1.5 text-[12px]"
              >
                <option value="newest">Newest first</option>
                <option value="match">Match score</option>
              </select>

              {/* View toggle (list/grid) */}
              <div className="border-border flex overflow-hidden rounded-8 border">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'px-2 py-1.5 text-[12px]',
                    viewMode === 'list'
                      ? 'bg-brand/10 text-success-text-on-bg'
                      : 'bg-surface text-text-muted hover:bg-bg',
                  )}
                  aria-label="List view"
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'border-border border-l px-2 py-1.5 text-[12px]',
                    viewMode === 'grid'
                      ? 'bg-brand/10 text-success-text-on-bg'
                      : 'bg-surface text-text-muted hover:bg-bg',
                  )}
                  aria-label="Grid view"
                >
                  Grid
                </button>
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="space-y-3" role="status" aria-live="polite">
                <span className="sr-only">Loading applicants</span>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </div>
            )}

            {/* Failed — must be checked BEFORE empty. This employer paid to list
                the job; telling them nobody applied when the request failed is
                the worst thing this screen can do. */}
            {!loading && loadError && (
              <ErrorState
                message="We could not load your applicants"
                onRetry={() => setReloadNonce((n) => n + 1)}
                className="bg-surface-2 rounded-12"
              />
            )}

            {/* Empty — verified zero, not unknown */}
            {!loading && !loadError && applicants.length === 0 && (
              <div className="bg-surface-2 rounded-12 p-12 text-center">
                <p className="font-body mb-1 text-base font-semibold">No applicants yet.</p>
                <p className="text-text-muted text-sm">Share your listing to attract candidates.</p>
              </div>
            )}

            {/* No results after filter */}
            {!loading && !loadError && applicants.length > 0 && filteredApplicants.length === 0 && (
              <div
                className="rounded-12 p-8 text-center"
                style={{ backgroundColor: 'var(--color-surface-2)' }}
              >
                <p
                  className="font-body mb-1 text-base font-semibold"
                  style={{ color: 'var(--color-text)' }}
                >
                  No applicants match your filters.
                </p>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Try adjusting the status filter or search query.
                </p>
              </div>
            )}

            {/* Applicant list */}
            {!loading && filteredApplicants.length > 0 && (
              <div className={cn(viewMode === 'grid' ? 'grid grid-cols-2 gap-3' : 'space-y-3')}>
                {filteredApplicants.map((app) => (
                  <ApplicantPanel
                    key={app.id}
                    application={app}
                    matchScore={scoreMap.get(app.seeker_profiles?.id ?? '') ?? null}
                    contacts={contactsMap.get(app.seeker_profiles?.user_id ?? '') ?? null}
                    onTransition={handleTransition}
                    expanded={expandedId === app.id}
                    onToggle={() => {
                      setExpandedId((prev) => (prev === app.id ? null : app.id))
                      // View tracking: set viewed_at on first expand
                      if (!app.viewed_at) {
                        supabase
                          .from('applications')
                          .update({ viewed_at: new Date().toISOString() })
                          .eq('id', app.id)
                          .then(() => {
                            setApplicants((prev) =>
                              prev.map((a) =>
                                a.id === app.id ? { ...a, viewed_at: new Date().toISOString() } : a,
                              ),
                            )
                          })
                      }
                    }}
                    isSelected={selectedIds.has(app.id)}
                    onSelect={(id) =>
                      setSelectedIds((prev) => {
                        const next = new Set(prev)
                        if (next.has(id)) {
                          next.delete(id)
                        } else {
                          next.add(id)
                        }
                        return next
                      })
                    }
                    aiSummary={aiSummaries.get(app.id) ?? null}
                    onAiSummaryLoaded={(appId, summary) =>
                      setAiSummaries((prev) => new Map(prev).set(appId, summary))
                    }
                    jobId={activeJobId}
                  />
                ))}
              </div>
            )}

            {/* Bulk actions bar */}
            <BulkActionsBar
              selectedCount={selectedIds.size}
              onShortlist={async () => {
                for (const id of selectedIds) {
                  await handleTransition(id, 'shortlisted')
                }
                setSelectedIds(new Set())
              }}
              onExport={() => {
                // Simple CSV export of selected applicants
                const selected = applicants.filter((a) => selectedIds.has(a.id))
                const csv = ['Name,Region,Experience,Status']
                  .concat(
                    selected.map((a) =>
                      [
                        buildSeekerLabel(a),
                        a.seeker_profiles?.region ?? '',
                        String(a.seeker_profiles?.years_experience ?? ''),
                        a.status,
                      ].join(','),
                    ),
                  )
                  .join('\n')
                const blob = new Blob([csv], { type: 'text/csv' })
                const url = URL.createObjectURL(blob)
                const anchor = document.createElement('a')
                anchor.href = url
                anchor.download = 'applicants.csv'
                anchor.click()
                URL.revokeObjectURL(url)
                toast.success('Exported selected applicants')
              }}
            />
          </div>
        </div>
      </div>

      {/* Placement fee modal */}
      {showPlacementFeeModal && pendingShortlistApp && pendingFeeCalc && (
        <PlacementFeeModal
          candidateName={buildSeekerLabel(pendingShortlistApp)}
          feeTier={pendingFeeCalc.tier}
          feeAmount={pendingFeeCalc.amount}
          feeDisplayAmount={pendingFeeCalc.displayAmount}
          feeTierLabel={PLACEMENT_FEE_TIERS[pendingFeeCalc.tier].label}
          onConfirm={handlePlacementFeeConfirm}
          onCancel={() => {
            setShowPlacementFeeModal(false)
            setPendingShortlistApp(null)
          }}
        />
      )}

      {/* Hire confirmation modal */}
      {showHireConfirmModal && pendingHireApp && hireFeeCalc && (
        <HireConfirmModal
          candidateName={buildSeekerLabel(pendingHireApp)}
          feeDisplayAmount={hireFeeCalc.displayAmount}
          onConfirm={handleHireConfirm}
          onCancel={() => {
            setShowHireConfirmModal(false)
            setPendingHireApp(null)
          }}
        />
      )}
    </DashboardLayout>
  )
}
