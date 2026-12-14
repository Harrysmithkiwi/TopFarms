import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { SlidersHorizontal, Sprout, X } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { computeTrustLevel } from '@/lib/trust'
import { applyToJob } from '@/lib/seekerApplications'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { usePageMeta } from '@/lib/usePageMeta'
import { useSavedJobs } from '@/hooks/useSavedJobs'
import { useSeekerProfileId } from '@/hooks/useSeekerProfileId'
import { useAppliedStatuses } from '@/hooks/useAppliedStatuses'
import { FilterSidebar } from '@/components/ui/FilterSidebar'
import { SearchJobCard } from '@/components/ui/SearchJobCard'
import { SearchHero } from '@/components/ui/SearchHero'
import { Pagination } from '@/components/ui/Pagination'
import { ActiveFilterPills } from '@/components/ui/ActiveFilterPills'
import { FILTER_KEYS, hasActiveFilters, snapshotFilters, deriveAutoName } from '@/lib/savedSearch'
import { SaveSearchModal } from '@/components/saved-search/SaveSearchModal'
import { ReplaceOldestModal } from '@/components/saved-search/ReplaceOldestModal'
import { SavedSearchesDropdown } from '@/components/saved-search/SavedSearchesDropdown'
import { ErrorState } from '@/components/ui/ErrorState'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Dialog'
import { Pending } from '@/components/ui/Pending'
import { BAND_RANK } from '@/components/ui/MatchBand'
import type {
  JobListing,
  SeekerMatch,
  EmployerVerification,
  TrustLevel,
  ApplicationStatus,
} from '@/types/domain'

// ─── Types ────────────────────────────────────────────────────────────────────

type JobWithEmployer = JobListing & {
  employer_profiles: { farm_name: string; region: string; id: string }
}

type EmployerVerificationMap = {
  verifications: EmployerVerification[]
  trustLevel: TrustLevel
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 12
const SALARY_MIN_BOUND = 30000
const SALARY_MAX_BOUND = 120000

/**
 * Maps FilterSidebar URL param values (lowercase/snake_case from
 * src/components/ui/FilterSidebar.tsx:43-49 ACCOMMODATION_OPTIONS) to the
 * Title Case strings stored in employer_profiles.accommodation_extras
 * (per supabase/migrations/013_phase8_wizard_fields.sql:30-37 and
 * src/types/domain.ts:327-336 ACCOMMODATION_EXTRAS_OPTIONS).
 *
 * `house` and `cottage` are accommodation TYPES (employer_profiles.accommodation_type,
 * singular column) — NOT extras — and intentionally absent from this lookup.
 * They fall through .filter(Boolean) below and become no-ops for the extras filter.
 * Closes HOMEBUG-03 via Layer 2 remap (research §Pattern 3, §Example 3).
 */
const ACCOMMODATION_FILTER_TO_DB: Record<string, string> = {
  couples: 'Couples welcome',
  family: 'Family welcome',
  pet_friendly: 'Pets allowed',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────


// ─── Skeleton Card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-surface border-border animate-pulse rounded-12 border p-4">
      <div className="flex items-start gap-4">
        <div className="flex-1 space-y-2">
          <div className="bg-surface-2 h-4 w-3/5 rounded-8" />
          <div className="bg-surface-2 h-3 w-2/5 rounded-8" />
          <div className="mt-2 flex gap-2">
            <div className="bg-surface-2 h-5 w-16 rounded-full" />
            <div className="bg-surface-2 h-5 w-20 rounded-full" />
          </div>
          <div className="bg-surface-2 mt-2 h-3 w-1/4 rounded-8" />
        </div>
        <div className="bg-surface-2 h-6 w-24 flex-shrink-0 rounded-full" />
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function JobSearch() {
  usePageMeta(
    'Farm jobs — TopFarms',
    'Search agricultural jobs: dairy, sheep & beef, cropping, deer and mixed farming roles.',
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, role, loading: authLoading } = useAuth()

  const [jobs, setJobs] = useState<JobWithEmployer[]>([])
  const [scores, setScores] = useState<Map<string, SeekerMatch>>(new Map())
  const [employerVerifications, setEmployerVerifications] = useState<
    Map<string, EmployerVerificationMap>
  >(new Map())
  const [loading, setLoading] = useState(true)
  // Phase 5.6: a failed query must not render as "No jobs listed right now".
  // That message is indistinguishable from the truth on an empty marketplace,
  // which is exactly the state production is in — so the bug is invisible.
  const [loadError, setLoadError] = useState(false)
  const [totalCount, setTotalCount] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Phase 17 SRCH-13 — save-search state. Modal open flags + pending payload
  // for the 10-cap replace flow. Lives in its own state — does NOT participate
  // in the fetchJobs useEffect deps (Pitfall 1 / JOBS-01 regression guard).
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [replaceModalOpen, setReplaceModalOpen] = useState(false)
  const [pendingSave, setPendingSave] = useState<{ name: string; searchParams: string } | null>(
    null,
  )

  const { isSaved, toggleSave } = useSavedJobs(session?.user?.id ?? null)

  // BFIX-01: real per-(seeker, job) lookup for the Applied badge + Apply-tab gating
  const seekerProfileId = useSeekerProfileId()
  const fetchedStatuses = useAppliedStatuses(
    jobs.map((j) => j.id),
    seekerProfileId,
  )
  // The hook reads once per job list, so a card applied to here kept its "Apply" state until
  // reload. Jobs applied to on this page overlay the fetched map.
  const [justApplied, setJustApplied] = useState<Set<string>>(new Set())
  const appliedStatuses = useMemo(() => {
    if (justApplied.size === 0) return fetchedStatuses
    const merged = new Map(fetchedStatuses)
    for (const id of justApplied) merged.set(id, 'applied')
    return merged
  }, [fetchedStatuses, justApplied])

  // Read page from URL (1-indexed)
  const pageParam = Number(searchParams.get('page') ?? '1')
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // ─── Filter change handler ──────────────────────────────────────────────────
  const handleFilterChange = useCallback(
    (key: string, value: string | string[] | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)

          // Special case: atomic salary update
          if (key === '__salary__' && Array.isArray(value)) {
            const [min, max] = value
            if (Number(min) === SALARY_MIN_BOUND) {
              next.delete('salary_min')
            } else {
              next.set('salary_min', min)
            }
            if (Number(max) === SALARY_MAX_BOUND) {
              next.delete('salary_max')
            } else {
              next.set('salary_max', max)
            }
            next.delete('page')
            return next
          }

          if (value === null || (Array.isArray(value) && value.length === 0)) {
            next.delete(key)
          } else if (Array.isArray(value)) {
            next.delete(key)
            value.forEach((v) => next.append(key, v))
          } else {
            next.set(key, value)
          }
          next.delete('page') // reset to page 1 on filter change
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  // ─── Hero wiring ────────────────────────────────────────────────────────────
  // `<SearchHero />` was mounted with NO props, so its search box, region dropdown and five
  // pills rendered and did nothing — F-17's family, on the most prominent control on the page.
  // A seeker who types a role and presses Search reads the unchanged list as "no jobs match".
  //
  // Every key written here is in FILTER_KEYS, so each produces an ActiveFilterPill and is
  // removed by clear-all. The hero's region select is a second view of the sidebar's `region`
  // filter, not a separate one: it reads the URL and writes it through the same handler, so
  // the two cannot disagree. It offers a single region where the sidebar is multi-select, so
  // the value shown is blank unless exactly one region is active.
  const regionParams = searchParams.getAll('region')
  const heroRegion = regionParams.length === 1 ? regionParams[0] : ''

  // ─── Remove filter handler (for ActiveFilterPills) ─────────────────────────
  function handleRemoveFilter(key: string, value?: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) {
          const vals = next.getAll(key).filter((v) => v !== value)
          next.delete(key)
          vals.forEach((v) => next.append(key, v))
        } else {
          next.delete(key)
        }
        next.delete('page') // reset to page 1 on filter remove
        return next
      },
      { replace: true },
    )
  }

  // ─── Clear-all handler ──────────────────────────────────────────────────────
  // Atomic URL-params wipe in a single setSearchParams update. Sequential
  // setSearchParams calls in a forEach do not chain reliably with react-router's
  // updater the way useState does — they collapse to the last update.
  const handleClearAll = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        // Audit F-17: DERIVED from savedSearch's FILTER_KEYS rather than copied. This list
        // and that one had drifted apart — `q` was in neither, so Clear All left a text
        // search in place while the sidebar reported no active filters, and a saved search
        // silently dropped it. `sort` is deliberately kept by Clear All (it is a view
        // preference, not a filter); `page` is deliberately cleared.
        const filterKeys: string[] = [...FILTER_KEYS.filter((k) => k !== 'sort'), 'page']
        filterKeys.forEach((key) => next.delete(key))
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  // ─── Page change handler ────────────────────────────────────────────────────
  function handlePageChange(newPage: number) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (newPage === 1) next.delete('page')
        else next.set('page', String(newPage))
        return next
      },
      { replace: true },
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ─── Data fetching ──────────────────────────────────────────────────────────
  const fetchJobs = useCallback(
    async () => {
      setLoading(true)
      setLoadError(false)
      try {
        const from = (pageParam - 1) * PAGE_SIZE
        const to = from + PAGE_SIZE - 1

        // RLS-MKT-01 (migration 038): embed goes through the public
        // marketplace_employer_profiles VIEW — the base table has no anon
        // SELECT policy, so embedding it directly made !inner prune every job
        // for visitors. The `employer_profiles:` alias keeps the response key
        // (and the .overlaps filter path below) unchanged.
        let query = supabase
          .from('jobs')
          .select(
            '*, employer_profiles:marketplace_employer_profiles!inner(id, farm_name, region, accommodation_extras, accredited_employer)',
            {
              count: 'exact',
            },
          )
          .eq('status', 'active')
          .range(from, to)

        // Apply filters from URL params
        // v13 stage 2: free-text q from the landing search entry (directive
        // 1.13). Title match only for now; same reasoning as the sector param
        // below -- a search box that submits a param nobody reads claims what
        // the system does not do. Escape PostgREST ilike wildcards.
        const q = searchParams.get('q')
        if (q && q.trim()) {
          const safe = q.trim().replace(/[%_\\]/g, (m) => `\\${m}`)
          query = query.ilike('title', `%${safe}%`)
        }

        const shedTypes = searchParams.getAll('shed_type')
        if (shedTypes.length > 0) {
          query = query.overlaps('shed_type', shedTypes)
        }

        const regions = searchParams.getAll('region')
        if (regions.length === 1) {
          query = query.eq('region', regions[0])
        } else if (regions.length > 1) {
          query = query.in('region', regions)
        }

        const contractTypes = searchParams.getAll('contract_type')
        if (contractTypes.length === 1) {
          query = query.eq('contract_type', contractTypes[0])
        } else if (contractTypes.length > 1) {
          query = query.in('contract_type', contractTypes)
        }

        // Sector (Phase 3 Task 3.3). Added so the landing page's sector cards
        // link somewhere that actually filters — a card that navigates to an
        // unfiltered list is the same "claims what the system does not do"
        // defect this phase exists to close, just moved into the router.
        const sectors = searchParams.getAll('sector')
        if (sectors.length === 1) {
          query = query.eq('sector', sectors[0])
        } else if (sectors.length > 1) {
          query = query.in('sector', sectors)
        }

        const salaryMin = searchParams.get('salary_min')
        if (salaryMin) {
          // Job's salary_max must be >= seeker's minimum
          query = query.gte('salary_max', Number(salaryMin))
        }

        const salaryMax = searchParams.get('salary_max')
        if (salaryMax) {
          // Job's salary_min must be <= seeker's maximum
          query = query.lte('salary_min', Number(salaryMax))
        }

        // The slider is a yearly salary (L-09). An hourly 28 would pass `lte salary_min` for
        // every max, so hourly roles leave the results while either bound is set; the sidebar
        // says so.
        if (salaryMin || salaryMax) query = query.eq('pay_unit', 'year')

        const herdSizes = searchParams.getAll('herd_size')
        if (herdSizes.length > 0) {
          // Audit F-18. This used to build strings like
          // 'herd_size_min.lte.500,herd_size_max.gte.200' and join them with a comma into
          // .or() — but a COMMA IS PostgREST'S OR SEPARATOR, so each two-sided bucket became
          // two independent OR terms. "200-500" asked for min<=500 OR max>=200, which is
          // satisfied by almost every job on the board. The filter rendered, persisted, and
          // filtered nothing.
          //
          // Bounds as data, grouping derived from arity: one term goes in bare, two are
          // wrapped in and(). Overlap is `job.min <= bucket.hi AND job.max >= bucket.lo`,
          // the same test `_herd_bucket_overlaps` performs in migration 093 — the two must
          // agree, or a job the search shows scores as a herd-size miss.
          const BOUNDS: Record<string, { lo?: number; hi?: number }> = {
            '<200': { hi: 199 },
            '200-500': { lo: 200, hi: 500 },
            '500-1000': { lo: 500, hi: 1000 },
            '1000+': { lo: 1000 },
          }
          const groups = herdSizes
            .map((bucket) => {
              const b = BOUNDS[bucket]
              if (!b) return null
              const terms: string[] = []
              if (b.hi !== undefined) terms.push(`herd_size_min.lte.${b.hi}`)
              if (b.lo !== undefined) terms.push(`herd_size_max.gte.${b.lo}`)
              if (terms.length === 0) return null
              return terms.length === 1 ? terms[0] : `and(${terms.join(',')})`
            })
            .filter((g): g is string => g !== null)
          if (groups.length > 0) {
            query = query.or(groups.join(','))
          }
        }

        // Role type filter
        const roleTypes = searchParams.getAll('role_type')
        if (roleTypes.length === 1) query = query.eq('role_type', roleTypes[0])
        else if (roleTypes.length > 1) query = query.in('role_type', roleTypes)

        // Accommodation multi-option filter — operates on employer_profiles.accommodation_extras
        // via PostgREST embed filter. Requires the !inner hint on the employer_profiles select above
        // so the filter prunes the parent jobs result, not just the embedded employer rows.
        // URL params use lowercase/snake_case (FilterSidebar ACCOMMODATION_OPTIONS); DB stores
        // Title Case (per migration 013 + domain.ts ACCOMMODATION_EXTRAS_OPTIONS).
        // Remap via ACCOMMODATION_FILTER_TO_DB lookup before .overlaps(). HOMEBUG-03 fix.
        const accommodationTypes = searchParams.getAll('accommodation_type')
        if (accommodationTypes.length > 0) {
          const dbValues = accommodationTypes
            .map((v) => ACCOMMODATION_FILTER_TO_DB[v])
            .filter(Boolean)
          if (dbValues.length > 0) {
            query = query.overlaps('employer_profiles.accommodation_extras', dbValues)
          }
        }

        // Posted recent filter (last 7 days)
        const postedRecent = searchParams.get('posted_recent')
        if (postedRecent === 'true') {
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          query = query.gte('created_at', sevenDaysAgo)
        }

        const visa = searchParams.get('visa')
        if (visa === 'true') {
          query = query.eq('visa_sponsorship', true)
        }

        // AEWV accreditation, not sponsorship — a different question with a different answer
        // (gap G-13). The flag is DERIVED in marketplace_employer_profiles as
        // `inz_accredited AND inz_accreditation_expires > current_date`, so an accreditation
        // that lapses stops matching on its own, with nobody having to switch it off.
        if (searchParams.get('accredited') === 'true') {
          query = query.eq('employer_profiles.accredited_employer', true)
        }

        // Sort handling
        const sortParam = searchParams.get('sort') ?? 'match'
        // Salaries first, then hourly rates: 'year' sorts after 'hour', so descending puts
        // yearly figures on top and an hourly 32 never outranks a $32,000 salary.
        if (sortParam === 'salary_desc')
          query = query
            .order('pay_unit', { ascending: false })
            .order('salary_max', { ascending: false, nullsFirst: false })
        else if (sortParam === 'location_nearest')
          query = query.order('region', { ascending: true })
        else if (sortParam === 'recent') query = query.order('created_at', { ascending: false })
        else query = query.order('created_at', { ascending: false }) // default: match sort happens client-side after scores

        const { data, count, error } = await query

        if (error) {
          reportError('job search: query', error)
          setLoadError(true)
          setLoading(false)
          return
        }

        setTotalCount(count ?? 0)

        const fetchedJobs = (data ?? []) as JobWithEmployer[]

        // Fetch match scores for logged-in seekers
        if (session?.user && role === 'seeker' && fetchedJobs.length > 0) {
          const { data: profileData } = await supabase
            .from('seeker_profiles')
            .select('id')
            .eq('user_id', session.user.id)
            .single()

          if (profileData?.id) {
            const newJobIds = fetchedJobs.map((j) => j.id)
            // Words only (L-10): get_my_match_bands never puts the number on the wire. It
            // returns rows best first, so a row's position is the order within a band.
            const { data: scoreData } = await supabase.rpc('get_my_match_bands', {
              p_job_ids: newJobIds,
            })
            const rows = (scoreData ?? []) as SeekerMatch[]

            const newScores = new Map(scores)
            const serverOrder = new Map<string, number>()
            rows.forEach((row, i) => {
              newScores.set(row.job_id, row)
              serverOrder.set(row.job_id, i)
            })
            setScores(newScores)

            // Sort by band, then the server's order within the band, then by recency.
            // The recency tie-break IS where freshness belongs, and it is why migration
            // 072 could delete the 1.1x recency multiplier from the score
            // outright rather than replace it: freshness was already counted
            // here, so the multiplier was double-counting it into the fit number.
            const UNSCORED = Number.MAX_SAFE_INTEGER
            fetchedJobs.sort((a, b) => {
              const bandA = serverOrder.has(a.id) ? BAND_RANK[newScores.get(a.id)!.band] : UNSCORED
              const bandB = serverOrder.has(b.id) ? BAND_RANK[newScores.get(b.id)!.band] : UNSCORED
              if (bandA !== bandB) return bandA - bandB
              const posA = serverOrder.get(a.id) ?? UNSCORED
              const posB = serverOrder.get(b.id) ?? UNSCORED
              if (posA !== posB) return posA - posB
              return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            })
          }
        }

        // Fetch employer verifications for all jobs
        const employerIds = [
          ...new Set(fetchedJobs.map((j) => j.employer_profiles?.id).filter(Boolean)),
        ]
        if (employerIds.length > 0) {
          const { data: verificationData } = await supabase
            .from('employer_verifications')
            .select('id, employer_id, method, status, verified_at, created_at')
            .in('employer_id', employerIds)

          const newVerificationMap = new Map(employerVerifications)
          employerIds.forEach((empId) => {
            const empVerifications = (verificationData ?? []).filter(
              (v: EmployerVerification) => v.employer_id === empId,
            )
            newVerificationMap.set(empId, {
              verifications: empVerifications,
              trustLevel: computeTrustLevel(empVerifications),
            })
          })
          setEmployerVerifications(newVerificationMap)
        }

        setJobs(fetchedJobs)
      } finally {
        setLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams, session, role, pageParam],
  )

  // Re-fetch when searchParams change (includes page changes).
  // Gate on authLoading so fetchJobs fires ONCE after auth resolves (anonymous OR signed-in),
  // not three times as session/role hydrate independently — that races the supabase auth lock.
  useEffect(() => {
    if (authLoading) return
    fetchJobs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, authLoading])

  // TF-007 — "Match Score" is meaningless without a seeker profile; anonymous
  // and employer visitors default to Most Recent instead.
  const sortParam = searchParams.get('sort') ?? (session && role === 'seeker' ? 'match' : 'recent')

  // ─── Inline apply handler ───────────────────────────────────────────────────
  async function handleInlineApply(jobId: string, coverNote: string) {
    if (!session?.user) return
    // useSeekerProfileId is null while loading and after a failed lookup, not only when there
    // is no profile, so look it up here before telling anyone to finish their profile.
    let seekerId = seekerProfileId
    if (!seekerId) {
      const { data, error } = await supabase
        .from('seeker_profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle()
      if (error) throw error
      seekerId = data?.id ?? null
    }
    if (!seekerId) {
      toast.error('Complete your profile before applying')
      return
    }
    // Throws on failure; ExpandableCardTabs owns that message.
    const result = await applyToJob(jobId, seekerId, coverNote)
    setJustApplied((prev) => new Set(prev).add(jobId))
    if (result === 'already_applied') {
      toast.error('You have already applied to this job')
      return
    }
    toast.success('Application submitted!')
    setExpandedId(null) // collapse card after successful apply
  }

  // ─── Save-search click handler (Phase 17 SRCH-13) ──────────────────────────
  // Cap-check shape: select id with { count: 'exact', head: true } returns the
  // count without rows. If count >= 10, defer to ReplaceOldestModal; otherwise
  // open SaveSearchModal normally. Race tradeoff documented in 17-RESEARCH §6.
  async function handleSaveClick() {
    if (!session?.user?.id) return
    const { count } = await supabase
      .from('saved_searches')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', session.user.id)

    if ((count ?? 0) >= 10) {
      setPendingSave({
        name: deriveAutoName(searchParams),
        searchParams: snapshotFilters(searchParams),
      })
      setReplaceModalOpen(true)
      return
    }
    setSaveModalOpen(true)
  }

  return (
    <div className="bg-bg">
      <SearchHero
        initialQuery={searchParams.get('q') ?? ''}
        onSearch={(q) => handleFilterChange('q', q || null)}
        region={heroRegion}
        onRegionChange={(r) => handleFilterChange('region', r || null)}
        onPillClick={(pill) => handleFilterChange('role_type', pill)}
      />

      <div className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Mobile: sticky header with filter icon */}
        {/* top-[var(--header-h)]: ShellNav is sticky at top-0, so a second sticky row at
            top-0 sits underneath it and never appears. One variable, two call sites — the
            other is FilterSidebar's desktop rail. */}
        <div className="bg-bg sticky top-[var(--header-h)] z-10 mb-4 flex items-center justify-between py-2 md:hidden">
          {/* h2, not h1: SearchHero above already owns the page h1. */}
          <h2 className="text-text text-lg font-bold">Farm jobs</h2>
          {/* Mobile filter drawer. FilterSidebar runs in its rail layout here: the Sheet
              owns the header, close and the "Show results" footer. */}
          <Sheet
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title="Filters"
            trigger={
              <button type="button" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                Filters
              </button>
            }
            footer={
              <Button
                variant="primary"
                size="md"
                onClick={() => setDrawerOpen(false)}
                className="w-full"
              >
                {/* The total, not the 12-row page (P4 audit S3); no number when nothing loaded. */}
                {loadError ? 'Show results' : `Show ${totalCount} ${totalCount === 1 ? 'result' : 'results'}`}
              </Button>
            }
          >
            <div className="pr-4 pb-4 sm:pr-6">
              <FilterSidebar
                searchParams={searchParams}
                onFilterChange={handleFilterChange}
                onClearAll={handleClearAll}
              />
            </div>
          </Sheet>
        </div>

        {/* Desktop: two-column grid */}
        <div className="hidden grid-cols-[280px_1fr] gap-6 md:grid">
          {/* Sidebar */}
          <aside>
            <FilterSidebar
              searchParams={searchParams}
              onFilterChange={handleFilterChange}
              onClearAll={handleClearAll}
            />
          </aside>

          {/* Results. A div, not <main>: PublicShell already renders the page's
              only <main> landmark, and nesting a second one is invalid. */}
          <div>
            {/* The visible "Find Farm Jobs" heading is md:hidden, so at desktop
                width the page went h1 -> h3 with no h2 between them. Named here
                rather than made visible: the hero above already says it, and a
                second visible copy would be noise. */}
            <h2 className="sr-only">Job results</h2>
            <ResultsArea
              loadError={loadError}
              onRetry={fetchJobs}
              totalCount={totalCount}
              jobs={jobs}
              scores={scores}
              employerVerifications={employerVerifications}
              appliedStatuses={appliedStatuses}
              loading={loading}
              sortParam={sortParam}
              onSortChange={(sort) => handleFilterChange('sort', sort)}
              searchParams={searchParams}
              onRemoveFilter={handleRemoveFilter}
              totalPages={totalPages}
              currentPage={pageParam}
              onPageChange={handlePageChange}
              expandedId={expandedId}
              onToggle={(jobId) => setExpandedId((prev) => (prev === jobId ? null : jobId))}
              isLoggedIn={!!session && role === 'seeker'}
              isSaved={isSaved}
              onSaveToggle={toggleSave}
              onApply={handleInlineApply}
              onSaveClick={handleSaveClick}
            />
          </div>
        </div>

        {/* Mobile: full-width results */}
        <div className="md:hidden">
          <ResultsArea
            loadError={loadError}
            onRetry={fetchJobs}
            totalCount={totalCount}
            jobs={jobs}
            scores={scores}
            employerVerifications={employerVerifications}
            appliedStatuses={appliedStatuses}
            loading={loading}
            sortParam={sortParam}
            onSortChange={(sort) => handleFilterChange('sort', sort)}
            searchParams={searchParams}
            onRemoveFilter={handleRemoveFilter}
            totalPages={totalPages}
            currentPage={pageParam}
            onPageChange={handlePageChange}
            expandedId={expandedId}
            onToggle={(jobId) => setExpandedId((prev) => (prev === jobId ? null : jobId))}
            isLoggedIn={!!session && role === 'seeker'}
            isSaved={isSaved}
            onSaveToggle={toggleSave}
            onApply={handleInlineApply}
            onSaveClick={handleSaveClick}
          />
        </div>
      </div>

      {/* Phase 17 SRCH-13 — save-search modal mounts. Only rendered for
          authenticated seekers; SaveSearchModal + ReplaceOldestModal both
          self-guard via `if (!isOpen) return null`. */}
      {session?.user?.id && (
        <>
          <SaveSearchModal
            isOpen={saveModalOpen}
            onClose={() => setSaveModalOpen(false)}
            onSaved={() => {
              /* parent has nothing to refresh; quick-load dropdown refetches
                 on open in Wave 4 (17-04-quick-load) */
            }}
            searchParams={searchParams}
            userId={session.user.id}
          />
          <ReplaceOldestModal
            isOpen={replaceModalOpen}
            onClose={() => {
              setReplaceModalOpen(false)
              setPendingSave(null)
            }}
            onReplaced={() => {
              /* same as above */
            }}
            userId={session.user.id}
            pending={pendingSave}
          />
        </>
      )}
    </div>
  )
}

// ─── Results Area Sub-component ───────────────────────────────────────────────

interface ResultsAreaProps {
  /** Phase 5.6 — failed is distinct from empty. */
  loadError: boolean
  onRetry: () => void
  /** The query's exact count across every page. `jobs` is only the current page. */
  totalCount: number
  jobs: JobWithEmployer[]
  scores: Map<string, SeekerMatch>
  employerVerifications: Map<string, EmployerVerificationMap>
  appliedStatuses: Map<string, ApplicationStatus>
  loading: boolean
  sortParam: string
  onSortChange: (sort: string) => void
  searchParams: URLSearchParams
  onRemoveFilter: (key: string, value?: string) => void
  totalPages: number
  currentPage: number
  onPageChange: (page: number) => void
  expandedId: string | null
  onToggle: (jobId: string) => void
  isLoggedIn: boolean
  isSaved: (jobId: string) => boolean
  onSaveToggle: (jobId: string) => void
  onApply: (jobId: string, coverNote: string) => Promise<void>
  /** Phase 17 SRCH-13 — opens Save (or Replace) modal. Button visibility is
      gated on isLoggedIn + hasActiveFilters(searchParams) inside ResultsArea. */
  onSaveClick: () => void
}

function ResultsArea({
  jobs,
  scores,
  loadError,
  onRetry,
  totalCount,
  employerVerifications,
  appliedStatuses,
  loading,
  sortParam,
  onSortChange,
  searchParams,
  onRemoveFilter,
  totalPages,
  currentPage,
  onPageChange,
  expandedId,
  onToggle,
  isLoggedIn,
  isSaved,
  onSaveToggle,
  onApply,
  onSaveClick,
}: ResultsAreaProps) {
  // Phase 17 SRCH-13 — Save button visibility predicate (locked decisions in
  // 17-CONTEXT.md): hidden when no filters applied OR not signed in.
  const canSave = isLoggedIn && hasActiveFilters(searchParams)

  return (
    <div>
      {/* Active filter pills */}
      <ActiveFilterPills searchParams={searchParams} onRemove={onRemoveFilter} />

      {/* Header: count + sort */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* P4 audit S2/S3: the count is the query total, not the 12-row page, and a failed
              load claims no count at all ("0 jobs found" above the error was false). */}
          {!loadError && (
            <p className="text-text-muted text-sm">
              {loading && jobs.length === 0 ? (
                <span className="bg-surface-2 inline-block h-4 w-20 animate-pulse rounded-8" />
              ) : (
                <span>
                  <strong className="text-text">{totalCount}</strong> job
                  {totalCount !== 1 ? 's' : ''} found
                </span>
              )}
            </p>
          )}

          {/* Phase 17 SRCH-13 — inline Save button (hidden when no filters /
              not signed in). Clicking opens SaveSearchModal (or
              ReplaceOldestModal if at 10-cap). */}
          {canSave && (
            <>
              <span className="text-text-muted" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSaveClick}
                className="text-brand-hover inline-flex min-h-11 cursor-pointer items-center text-label hover:underline"
              >
                Save search
              </button>
            </>
          )}

          {/* Phase 17 SRCH-14 — quick-load dropdown (Wave 4). Visible whenever
              signed in (no hasActiveFilters gate — seekers should be able to
              load a saved search from the unfiltered state). Component
              self-guards on session?.user?.id; ResultsArea-level isLoggedIn
              gate is defence-in-depth + skips rendering the trigger entirely
              for anonymous visitors. */}
          {isLoggedIn && <SavedSearchesDropdown />}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-2">
          <span className="text-text-muted text-xs">Sort:</span>
          <select
            value={sortParam}
            aria-label="Sort results"
            onChange={(e) => onSortChange(e.target.value)}
            // 16px below md (R1), and a 44px target. The value stays `match`; only the
            // label changes — a seeker is never shown a number for themselves (§1.4).
            className="text-text border-border bg-surface focus:border-brand min-h-11 cursor-pointer rounded-8 border px-2 py-1 text-base"
          >
            {isLoggedIn && <option value="match">Best match</option>}
            <option value="recent">Most recent</option>
            <option value="salary_desc">Salary: high to low</option>
            <option value="location_nearest">Location: nearest</option>
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && jobs.length === 0 && (
        <div className="flex flex-col gap-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {/* Failed — checked before either empty state. Phase 5.6. */}
      {!loading && loadError && (
        <ErrorState message="We could not load jobs" onRetry={onRetry} />
      )}

      {/* Empty state — TF-007: only blame filters when filters are actually set.
          With no filters and no jobs the marketplace is simply empty; say so. */}
      {!loading &&
        !loadError &&
        jobs.length === 0 &&
        (hasActiveFilters(searchParams) ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="bg-surface-2 mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full">
              <X className="text-text-muted h-8 w-8" />
            </div>
            <h3 className="text-text mb-2 text-lg font-bold">
              No jobs match your filters.
            </h3>
            <p className="text-text-muted max-w-[280px] text-sm">
              Try broadening your search or removing a filter.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Sprout className="text-brand mb-4 h-9 w-9" aria-hidden="true" />
            <h3 className="text-text mb-2 text-lg font-bold">
              No jobs listed right now
            </h3>
            {/* SEEKER-FIRST. This empty state used to offer exactly one action —
                "post the first job free" — so a job seeker who followed "Find work"
                onto an empty board was handed an EMPLOYER call to action and had
                nowhere to go. That is the state production sits in until employers
                arrive, and it is the state the first seeker cohort lands in, so the
                seeker's next step leads and the employer line follows it.
                The copy also promised a match "the moment they land", and that alert is
                MANUAL by design — a promise the product cannot keep. */}
            <p className="text-text-muted max-w-[340px] text-sm">
              New farm roles are posted as employers join. Create a profile and turn on job
              alerts, and we'll email you when one matches you.
            </p>
            <Link to="/signup?role=seeker" className={buttonClasses({ className: 'mt-4' })}>
              Create a profile
            </Link>
            <p className="text-text-subtle mt-4 text-label">
              Hiring instead?{' '}
              <Link to="/signup?role=employer" className="text-brand-hover underline">
                Post a job
              </Link>
              .
            </p>
          </div>
        ))}

      {/* Job cards. Not under a failed refetch: stale cards beneath "We could not load jobs"
          would contradict it (P4 audit S2). */}
      {!loadError && jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const empData = employerVerifications.get(job.employer_profiles?.id)
            return (
              <SearchJobCard
                key={job.id}
                job={job}
                match={scores.get(job.id) ?? null}
                verifications={empData?.verifications ?? []}
                trustLevel={empData?.trustLevel ?? 'unverified'}
                isExpanded={expandedId === job.id}
                onToggle={() => onToggle(job.id)}
                isLoggedIn={isLoggedIn}
                appliedStatus={appliedStatuses.get(job.id) ?? null}
                onApply={(coverNote) => onApply(job.id, coverNote)}
                isSaved={isSaved(job.id)}
                onSaveToggle={() => onSaveToggle(job.id)}
              />
            )
          })}
        </div>
      )}

      {/* Numbered pagination */}
      {!loadError && totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}

      {/* Loading more indicator. Always mounted: Pending owns the live region and the
          show-delay / minimum-visible timing. */}
      <Pending
        active={loading && jobs.length > 0}
        label="Loading more jobs"
        className="mt-6 min-h-0 py-0"
      />
    </div>
  )
}
