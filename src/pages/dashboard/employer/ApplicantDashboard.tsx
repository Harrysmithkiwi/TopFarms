import { useEffect, useState } from 'react'
import { ErrorState } from '@/components/ui/ErrorState'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import { Sheet } from '@/components/ui/Dialog'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ApplicantPanel } from '@/components/ui/ApplicantPanel'
import { ApplicantDashboardSidebar } from '@/components/ui/ApplicantDashboardSidebar'
import { BulkActionsBar } from '@/components/ui/BulkActionsBar'
import { PlacementFeeModal } from '@/pages/dashboard/employer/PlacementFeeModal'
import { HireConfirmModal } from '@/pages/dashboard/employer/HireConfirmModal'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { markApplicationViewed } from '@/lib/newApplicants'
import type { PayUnit } from '@/lib/formatPay'
import type { ApplicationStatus, MatchScore, SeekerContact } from '@/types/domain'
import {
  APPLICATION_STATUS_LABELS,
  PLACEMENT_FEE_TIERS,
  VALID_TRANSITIONS,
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

// W5-applicants-10: every field quoted, quotes doubled, and a leading = + - @ (or
// tab/CR) defused with an apostrophe so a spreadsheet reads text, not a formula.
function csvField(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'match', label: 'Match score' },
]

// Toolbar toggles (status chips, list/grid): 44px targets, the selected state is the
// brand-50 tint with a brand edge, and aria-pressed says which one is on.
const TOGGLE =
  'font-body min-h-11 border text-label font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
const TOGGLE_ON = 'bg-brand-50 border-brand text-brand-900'
const TOGGLE_OFF = 'bg-surface border-border text-text-muted hover:border-border-strong'

function SkeletonRow() {
  return (
    <div
      className="bg-surface border-border rounded-12 animate-pulse border-[1.5px] p-4"
      aria-hidden="true"
    >
      <div className="flex items-center gap-4">
        <div className="bg-surface-2 rounded-8 h-4 flex-1" />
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
  const [jobPayUnit, setJobPayUnit] = useState<PayUnit>('year')
  const [empProfileId, setEmpProfileId] = useState<string | null>(null)
  const [farmName, setFarmName] = useState<string>('')
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [scoreMap, setScoreMap] = useState<Map<string, MatchScore>>(new Map())
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Phase 5.6: failed is not empty. Without this the render below cannot tell
  // "nobody applied" from "we could not find out", and shows the former.
  const [loadError, setLoadError] = useState(false)
  // W5-applicants-11: the list loaded but scores, skills or contacts did not. Not an
  // empty state and not a page failure: a compact notice with a retry.
  const [detailsFailed, setDetailsFailed] = useState(false)
  // W5-applicants-07: no profile, no such job, or not this employer's job. Rendered in
  // place (DESIGN §5 Unauthorised), never a redirect.
  const [denied, setDenied] = useState(false)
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

  // Placement fee modal state. A queue, not a single slot (W5-applicants-06): bulk
  // Shortlist used to open the modal once per id in a loop, so only the last one
  // stayed pending and the rest were silently dropped. Each candidate is its own fee,
  // so each gets its own confirm; the head of the queue is the one on screen.
  const [shortlistQueue, setShortlistQueue] = useState<Applicant[]>([])
  const pendingShortlistApp = shortlistQueue[0] ?? null
  const [contactsMap, setContactsMap] = useState<Map<string, SeekerContact>>(new Map())

  // Hire confirmation modal state
  const [pendingHireApp, setPendingHireApp] = useState<Applicant | null>(null)
  const [showHireConfirmModal, setShowHireConfirmModal] = useState(false)

  useEffect(() => {
    async function loadData() {
      // Back to loading on every run (retry, listing switch), so a retry never
      // flashes the empty state and a switch never shows the last listing's people.
      setLoading(true)
      setLoadError(false)
      setDetailsFailed(false)
      setDenied(false)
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
        setDenied(true)
        setLoading(false)
        return
      }

      setEmpProfileId(empProfile.id)
      setFarmName(empProfile.farm_name ?? '')

      // Load job details and verify ownership
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('title, employer_id, salary_min, salary_max, pay_unit')
        .eq('id', activeJobId)
        .single()

      if (jobError && jobError.code !== 'PGRST116') {
        reportError('applicant dashboard: load job', jobError)
        setLoadError(true)
        setLoading(false)
        return
      }
      if (!jobData || jobData.employer_id !== empProfile.id) {
        setDenied(true)
        setLoading(false)
        return
      }

      setJobTitle(jobData.title)
      setJobSalaryMin(jobData.salary_min ?? null)
      setJobSalaryMax(jobData.salary_max ?? null)
      setJobPayUnit(jobData.pay_unit ?? 'year')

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
        const { data: skillsData, error: skillsError } = await supabase
          .from('seeker_skills')
          .select('skill_id, seeker_id, proficiency, skills(name, category)')
          .in('seeker_id', seekerIds)

        if (skillsError) {
          reportError('applicant dashboard: load skills', skillsError)
          setDetailsFailed(true)
        }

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
        const { data: scoreRows, error: scoreError } = await supabase
          .from('match_scores')
          .select('seeker_id, total_score, breakdown, explanation')
          .eq('job_id', activeJobId)
          .in('seeker_id', seekerIds)

        if (scoreError) {
          reportError('applicant dashboard: load match scores', scoreError)
          setDetailsFailed(true)
        }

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

      // Build employer jobs list with applicant counts. Every other listing used to
      // read "(0)" whatever its real count; one query over job_id gives the truth.
      const otherJobIds = (jobsList ?? []).map((j) => j.id).filter((id) => id !== activeJobId)
      const counts = new Map<string, number>()
      if (otherJobIds.length > 0) {
        const { data: countRows, error: countError } = await supabase
          .from('applications')
          .select('job_id')
          .in('job_id', otherJobIds)
        if (countError) {
          reportError('applicant dashboard: count other listings', countError)
        } else {
          for (const r of countRows ?? []) counts.set(r.job_id, (counts.get(r.job_id) ?? 0) + 1)
        }
      }
      setEmployerJobs(
        (jobsList ?? []).map((j) => ({
          id: j.id,
          title: j.title,
          applicant_count: j.id === activeJobId ? appsWithSkills.length : (counts.get(j.id) ?? 0),
        })),
      )

      // Batch-fetch contacts for applicants already shortlisted/offered/hired
      // RLS ensures only acknowledged rows are returned
      const acknowledgedSeekerUserIds = appsWithSkills
        .filter((a) => ['shortlisted', 'offered', 'hired'].includes(a.status))
        .map((a) => a.seeker_profiles?.user_id)
        .filter((id): id is string => !!id)

      if (acknowledgedSeekerUserIds.length > 0) {
        const { data: contactRows, error: contactsError } = await supabase
          .from('seeker_contacts')
          .select('user_id, phone, email')
          .in('user_id', acknowledgedSeekerUserIds)

        // A failure here showed a paid-for shortlist as "unlock when you shortlist".
        if (contactsError) {
          reportError('applicant dashboard: load contacts', contactsError)
          setDetailsFailed(true)
        }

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
        setShortlistQueue([applicant])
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
    const feeCalc = calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle, jobPayUnit)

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
    // Bulk shortlist works from the checkboxes, so the row may never have been expanded.
    // Shortlisting it is opening it: stop counting it as new.
    if (!pendingShortlistApp.viewed_at) {
      void markApplicationViewed(acknowledgedAppId).then((viewedAt) => {
        if (!viewedAt) return
        setApplicants((prev) =>
          prev.map((a) => (a.id === acknowledgedAppId ? { ...a, viewed_at: viewedAt } : a)),
        )
      })
    }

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
    // Next candidate in a bulk shortlist, if any; the modal remounts on its key.
    setShortlistQueue((q) => q.slice(1))
  }

  function handleBulkShortlist() {
    // Only people the state machine lets reach shortlisted. Without this, bulk
    // re-opened the fee for someone already shortlisted, declined or hired.
    const eligible = applicants.filter(
      (a) => selectedIds.has(a.id) && VALID_TRANSITIONS[a.status].includes('shortlisted'),
    )
    const skipped = selectedIds.size - eligible.length
    if (eligible.length === 0) {
      toast.info('None of the selected applicants can be shortlisted from their current stage')
      return
    }
    if (skipped > 0) {
      toast.info(
        `${skipped} selected ${skipped === 1 ? 'applicant is' : 'applicants are'} past shortlisting and ${skipped === 1 ? 'was' : 'were'} skipped`,
      )
    }
    setShortlistQueue(eligible)
    setSelectedIds(new Set())
  }

  function handleExport() {
    const selected = applicants.filter((a) => selectedIds.has(a.id))
    const csv = [['Name', 'Region', 'Experience', 'Status']]
      .concat(
        selected.map((a) => [
          buildSeekerLabel(a),
          a.seeker_profiles?.region ?? '',
          String(a.seeker_profiles?.years_experience ?? ''),
          APPLICATION_STATUS_LABELS[a.status],
        ]),
      )
      .map((row) => row.map(csvField).join(','))
      .join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'applicants.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    toast.success('Exported selected applicants')
  }

  async function handleHireConfirm(rating: number | null) {
    if (!pendingHireApp || !session?.user || !empProfileId || !activeJobId) return

    // Display-only calculation — the server derives the fee from the acknowledged
    // snapshot (or the job row) and all context (emails, names) from its own tables.
    const feeCalc = calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle, jobPayUnit)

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
    ? calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle, jobPayUnit)
    : null

  const hireFeeCalc = pendingHireApp
    ? calculatePlacementFee(jobSalaryMin, jobSalaryMax, jobTitle, jobPayUnit)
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

  // W5-applicants-07: in place, inside the portal shell, one way out. Same words for
  // "no such listing" and "not yours": the second must not confirm the first exists.
  if (denied) {
    return (
      <DashboardLayout>
        <div className="flex max-w-md flex-col gap-4">
          <div role="alert" className="border-danger bg-danger-bg rounded-12 border-[1.5px] p-4">
            <h1 className="font-body text-danger-text-on-bg text-[17px] font-bold">
              We could not open this listing
            </h1>
            <p className="font-body text-text-muted mt-1 text-base">
              It isn't one of your listings, or it no longer exists.
            </p>
          </div>
          <Link
            to="/dashboard/employer"
            className={buttonClasses({ variant: 'primary', size: 'md', className: 'self-start' })}
          >
            Back to your dashboard
          </Link>
        </div>
      </DashboardLayout>
    )
  }

  return (
    // The portal sidebar shows here like every other employer page. The listing rail
    // moves to lg (1024+) so it never squeezes the list: at md the portal rail (240) +
    // this rail (260) left ~196px for applicants. Below lg it lives in the sheet.
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <Link
            to="/dashboard/employer"
            className="font-body text-text-muted hover:text-text focus-visible:outline-brand rounded-8 mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to dashboard
          </Link>
          {/* W5-applicants-09: the display recipe, and it wraps — a 100-character
              listing title used to push the count off the line at 390. */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="font-display text-display-m text-brand-900 min-w-0 font-black break-words">
              {jobTitle ? `Applicants for ${jobTitle}` : 'Applicants'}
            </h1>
            {!loading && applicants.length > 0 && (
              <span className="font-body bg-surface-2 text-text-muted text-label rounded-full px-2.5 py-1 font-medium">
                {applicants.length}
                <span className="sr-only">
                  {' '}
                  {applicants.length === 1 ? 'applicant' : 'applicants'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Below lg: listing selector + stats live in a side sheet (Phase 4.2,
            same pattern as JobSearch's FilterSidebar drawer) */}
        <div className="lg:hidden">
          <Sheet
            open={sidebarSheetOpen}
            onOpenChange={setSidebarSheetOpen}
            title="Listing and stats"
            trigger={
              <button
                type="button"
                className="border-border bg-surface font-body text-text-muted hover:border-border-strong focus-visible:outline-brand rounded-8 text-label flex min-h-11 items-center gap-2 border px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Listing &amp; stats
              </button>
            }
          >
            <div className="p-4">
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
            </div>
          </Sheet>
        </div>

        {/* Main layout: rail + content */}
        <div className="flex gap-6">
          {/* 260px rail, lg and up; below lg it is the sheet above */}
          <ApplicantDashboardSidebar
            className="hidden lg:block"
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
              <div className="w-full sm:w-60">
                <Input
                  type="text"
                  aria-label="Search applicants"
                  placeholder="Search applicants…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Status filter chips. flex-wrap: five chips do not fit 342px at 390. */}
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(STATUS_LABELS).map(([status, label]) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={statusFilter === status}
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      TOGGLE,
                      'rounded-full px-4',
                      statusFilter === status ? TOGGLE_ON : TOGGLE_OFF,
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Spacer */}
              <div className="flex-1" />

              <Select
                ariaLabel="Sort applicants"
                options={SORT_OPTIONS}
                value={sortBy}
                onValueChange={(v) => setSortBy(v as 'newest' | 'match')}
                className="w-auto min-w-40"
              />

              {/* View toggle (list/grid) */}
              <div className="flex" role="group" aria-label="Layout">
                {(['list', 'grid'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={viewMode === mode}
                    onClick={() => setViewMode(mode)}
                    className={cn(
                      TOGGLE,
                      'px-3',
                      mode === 'list' ? 'rounded-l-8' : 'rounded-r-8 -ml-px',
                      viewMode === mode ? cn(TOGGLE_ON, 'relative') : TOGGLE_OFF,
                    )}
                  >
                    {mode === 'list' ? 'List' : 'Grid'}
                  </button>
                ))}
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

            {/* The list loaded, some of its detail did not (W5-applicants-11) */}
            {!loading && !loadError && detailsFailed && (
              <ErrorState
                compact
                message="Match scores and some applicant details didn't load"
                onRetry={() => setReloadNonce((n) => n + 1)}
              />
            )}

            {/* Empty — verified zero, not unknown. One next action (W5-applicants-14). */}
            {!loading && !loadError && applicants.length === 0 && (
              <div className="bg-surface-2 rounded-12 flex flex-col items-center gap-3 p-12 text-center">
                <div>
                  <p className="font-body text-text text-base font-bold">No applicants yet</p>
                  <p className="font-body text-text-muted mt-1 text-sm">
                    When someone applies, they appear here with their match score.
                  </p>
                </div>
                {activeJobId && (
                  <Link
                    to={`/jobs/${activeJobId}`}
                    className={buttonClasses({ variant: 'outline', size: 'md' })}
                  >
                    View your listing
                  </Link>
                )}
              </div>
            )}

            {/* No results after filter */}
            {!loading && !loadError && applicants.length > 0 && filteredApplicants.length === 0 && (
              <div className="bg-surface border-border rounded-12 border p-8 text-center">
                <p className="font-body text-text text-base font-bold">
                  No applicants match your filters
                </p>
                <p className="font-body text-text-muted mt-1 text-sm">
                  Try another status or a different search.
                </p>
              </div>
            )}

            {/* Applicant list. Grid is intrinsic, not a breakpoint (W5-applicants-08):
                a second column only appears once each can be 20rem, so 390 and the
                1024 portal layout stay single-column. */}
            {!loading && !loadError && filteredApplicants.length > 0 && (
              <div
                className={cn(
                  viewMode === 'grid'
                    ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] items-start gap-3'
                    : 'space-y-3',
                )}
              >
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
                      // First expand marks it opened: clears the New pill here and the
                      // counts on the next page load. Local state follows the server only.
                      if (!app.viewed_at) {
                        void markApplicationViewed(app.id).then((viewedAt) => {
                          if (!viewedAt) return
                          setApplicants((prev) =>
                            prev.map((a) => (a.id === app.id ? { ...a, viewed_at: viewedAt } : a)),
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
              onShortlist={handleBulkShortlist}
              onExport={handleExport}
            />
          </div>
        </div>
      </div>

      {/* Placement fee modal — keyed so each queued candidate gets a fresh dialog */}
      {pendingShortlistApp && pendingFeeCalc && (
        <PlacementFeeModal
          key={pendingShortlistApp.id}
          candidateName={buildSeekerLabel(pendingShortlistApp)}
          feeTier={pendingFeeCalc.tier}
          feeAmount={pendingFeeCalc.amount}
          feeDisplayAmount={pendingFeeCalc.displayAmount}
          feeTierLabel={PLACEMENT_FEE_TIERS[pendingFeeCalc.tier].label}
          onConfirm={handlePlacementFeeConfirm}
          // Cancel stops the whole batch: each fee is a separate commitment, and
          // walking away from one is not consent to the next.
          onCancel={() => {
            const left = shortlistQueue.length - 1
            if (left > 0)
              toast.info(
                `Stopped. ${left} more selected ${left === 1 ? 'applicant was' : 'applicants were'} not shortlisted`,
              )
            setShortlistQueue([])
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
