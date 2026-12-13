import { useState } from 'react'
import * as Slider from '@radix-ui/react-slider'
import { Checkbox } from '@/components/ui/Checkbox'
import { Toggle } from '@/components/ui/Toggle'
import { Button } from '@/components/ui/Button'
import { SHED_TYPES, HERD_SIZE_BUCKETS } from '@/types/domain'
import { NZ_REGIONS, roleLabel, ROLE_TYPES, CONTRACT_TYPE_PREFS } from '@/lib/constants'
import { formatPay } from '@/lib/formatPay'
import { SECTOR_OPTIONS, hasActiveFilters as hasFilters } from '@/lib/savedSearch'

interface FilterSidebarProps {
  searchParams: URLSearchParams
  onFilterChange: (key: string, value: string | string[] | null) => void
  onClearAll: () => void
}

// Audit F-22: this file used to hold its own snake_case role list — farm_manager,
// head_stockman, dairy_assistant, trainee, couple — none of which any job has ever carried.
// `jobs.role_type` stores the DISPLAY STRING, written by the wizard from the same canonical
// ROLE_TYPES imported here (JobStep1Basics.tsx:36 does `.map(r => ({ value: r, label: r }))`).
// JobSearch.tsx:356 then does `.eq('role_type', <snake_case>)` with no translation anywhere,
// so every role filter on /jobs returned zero results.
//
// The fork also invented four roles that do not exist (Head Stockman, Dairy Assistant,
// Trainee, Couple Position) and omitted four that do (Assistant Manager, Farm Hand, General,
// Other) — so even a mapping layer would have been wrong. One list, value === label, exactly
// as the employer wizard does it.
const ROLE_TYPE_OPTIONS = ROLE_TYPES.map((r) => ({ value: r, label: roleLabel(r) }))

// Audit F-17. `mentorship`, `vehicle` and `dairynz_pathway` were removed: they rendered here,
// persisted to the URL, produced a pill and counted toward hasActiveFilters — and JobSearch
// never applied any of them to the query. `jobs` has no column for any of the three. A filter
// that visibly narrows nothing is worse than a missing one, because the seeker reads the
// unchanged result list as "these are the only jobs that offer it".
//
// `vehicle_provided` DOES exist on employer_profiles, so that one could come back as a real
// filter through the marketplace view — as a feature, not as a repair.
const EXTRAS_FILTERS = [{ key: 'posted_recent', label: 'Posted in last 7 days' }]

const ACCOMMODATION_OPTIONS = [
  { value: 'house', label: 'House' },
  { value: 'cottage', label: 'Cottage' },
  { value: 'pet_friendly', label: 'Pet-friendly' },
  { value: 'couples', label: 'Couples welcome' },
  { value: 'family', label: 'Family-friendly' },
]

const SALARY_MIN = 30000
const SALARY_MAX = 120000
const SALARY_STEP = 5000

function SectionHeader({ title }: { title: string }) {
  return (
    <span className="font-body text-text text-label font-bold">
      {title}
    </span>
  )
}

export function FilterSidebar({
  searchParams,
  onFilterChange,
  onClearAll,
}: FilterSidebarProps) {
  const [showAllRegions, setShowAllRegions] = useState(false)

  // Read current filter values from URL params
  const selectedSectors = searchParams.getAll('sector')
  const selectedRoleTypes = searchParams.getAll('role_type')
  const selectedShedTypes = searchParams.getAll('shed_type')
  const selectedRegions = searchParams.getAll('region')
  const selectedContractTypes = searchParams.getAll('contract_type')
  const selectedHerdSizes = searchParams.getAll('herd_size')
  const selectedAccommodationTypes = searchParams.getAll('accommodation_type')
  const salaryMin = searchParams.get('salary_min')
  const salaryMax = searchParams.get('salary_max')
  const visa = searchParams.get('visa')
  const accredited = searchParams.get('accredited')

  const currentSalaryMin = salaryMin ? Number(salaryMin) : SALARY_MIN
  const currentSalaryMax = salaryMax ? Number(salaryMax) : SALARY_MAX

  function toggleMultiValue(key: string, current: string[], value: string) {
    if (current.includes(value)) {
      const next = current.filter((v) => v !== value)
      onFilterChange(key, next.length ? next : null)
    } else {
      onFilterChange(key, [...current, value])
    }
  }

  function handleSalaryChange(values: number[]) {
    const [min, max] = values
    // Use a special '__salary__' key to signal atomic update of both salary params
    onFilterChange('__salary__', [String(min), String(max)])
  }

  function handleClearAll() {
    onClearAll()
  }

  // The shared predicate, not a hand-kept list: this one had already missed `sector` (M3).
  const hasActiveFilters = hasFilters(searchParams)

  const visibleRegions = showAllRegions ? NZ_REGIONS : NZ_REGIONS.slice(0, 6)

  return (
    // One layout everywhere: the desktop rail and, on phones, inside ui/Sheet, which owns
    // the drawer's header, close and "Show results" footer. The left inset matches the
    // Sheet header (16px, 24px from sm), so the filter labels line up under "Filters";
    // at md+ it is the rail's 24px, as before.
    // Sticky at md+ only: inside the Sheet's scroller a sticky offset just nudged the
    // list down. The rail clears the sticky ShellNav, then keeps the 1rem gap it always had.
    // --header-h is the one source; JobSearch's mobile Filters row reads the same.
    <div className="bg-surface flex flex-col pl-4 sm:pl-6 md:sticky md:top-[calc(var(--header-h)+1rem)] md:h-fit">
      {/* Scrollable filter sections */}
      <div className="flex-1 overflow-y-auto">
        {/* 0. Sector. Home's sector links land here (audit M3), so the filter they set is one
            the seeker can see and undo. */}
        <details open className="border-border border-t py-4 first:border-t-0">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Sector" />
          </summary>
          <div className="flex flex-col gap-2">
            {SECTOR_OPTIONS.map((s) => (
              <Checkbox
                key={s.value}
                label={s.label}
                checked={selectedSectors.includes(s.value)}
                onCheckedChange={() => toggleMultiValue('sector', selectedSectors, s.value)}
              />
            ))}
          </div>
        </details>

        {/* 1. Role Type */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Role type" />
          </summary>
          <div className="flex flex-col gap-2">
            {ROLE_TYPE_OPTIONS.map((type) => (
              <Checkbox
                key={type.value}
                label={type.label}
                checked={selectedRoleTypes.includes(type.value)}
                onCheckedChange={() => toggleMultiValue('role_type', selectedRoleTypes, type.value)}
              />
            ))}
          </div>
        </details>

        {/* 2. Extras */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Extras" />
          </summary>
          <div className="flex flex-col gap-3">
            {EXTRAS_FILTERS.map((filter) => (
              <Toggle
                key={filter.key}
                label={filter.label}
                checked={searchParams.get(filter.key) === 'true'}
                onCheckedChange={(val) => onFilterChange(filter.key, val ? 'true' : null)}
              />
            ))}
          </div>
        </details>

        {/* 3. Shed Type */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Shed type" />
          </summary>
          <div className="flex flex-col gap-2">
            {SHED_TYPES.map((type) => (
              <Checkbox
                key={type.value}
                label={type.label}
                checked={selectedShedTypes.includes(type.value)}
                onCheckedChange={() => toggleMultiValue('shed_type', selectedShedTypes, type.value)}
              />
            ))}
          </div>
        </details>

        {/* 4. Region */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Region" />
          </summary>
          <div className="flex flex-col gap-2">
            {visibleRegions.map((region) => (
              <Checkbox
                key={region}
                label={region}
                checked={selectedRegions.includes(region)}
                onCheckedChange={() => toggleMultiValue('region', selectedRegions, region)}
              />
            ))}
          </div>
          {NZ_REGIONS.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllRegions((prev) => !prev)}
              // 44px target (P0-4); mt-0.5 rather than mt-2 so the taller box barely moves
              // the next group down.
              className="font-body text-brand-hover mt-0.5 -mb-2 inline-flex min-h-11 items-center text-label hover:underline"
            >
              {showAllRegions ? 'Show fewer' : `Show all ${NZ_REGIONS.length} regions`}
            </button>
          )}
        </details>

        {/* 5. Contract Type */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Contract type" />
          </summary>
          <div className="flex flex-col gap-2">
            {CONTRACT_TYPE_PREFS.map((type) => (
              <Checkbox
                key={type.value}
                label={type.label}
                checked={selectedContractTypes.includes(type.value)}
                onCheckedChange={() =>
                  toggleMultiValue('contract_type', selectedContractTypes, type.value)
                }
              />
            ))}
          </div>
        </details>

        {/* 6. Salary Range */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Yearly salary" />
          </summary>
          <div className="px-1">
            <div className="font-body text-text-muted mb-3 text-label">
              {formatPay(currentSalaryMin, currentSalaryMax)}
            </div>
            {/* An hourly rate cannot be compared with a salary, so JobSearch drops hourly roles
                while this filter is set. Say so rather than hide them quietly. */}
            {(salaryMin || salaryMax) && (
              <p className="font-body text-text-muted mb-3 text-label">
                Hourly roles are hidden while this is set.
              </p>
            )}
            <Slider.Root
              className="relative flex h-5 w-full touch-none items-center select-none"
              min={SALARY_MIN}
              max={SALARY_MAX}
              step={SALARY_STEP}
              value={[currentSalaryMin, currentSalaryMax]}
              onValueChange={handleSalaryChange}
              minStepsBetweenThumbs={1}
            >
              <Slider.Track className="bg-border relative h-[4px] grow rounded-full">
                <Slider.Range className="bg-brand absolute h-full rounded-full" />
              </Slider.Track>
              <Slider.Thumb
                className="bg-surface border-brand hover:bg-surface-2 focus-visible:outline-brand block h-[16px] w-[16px] cursor-pointer rounded-full border-[2px] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                aria-label="Salary minimum"
              />
              <Slider.Thumb
                className="bg-surface border-brand hover:bg-surface-2 focus-visible:outline-brand block h-[16px] w-[16px] cursor-pointer rounded-full border-[2px] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                aria-label="Salary maximum"
              />
            </Slider.Root>
          </div>
        </details>

        {/* 7. Herd Size */}
        {/* herd_size: multi-select with OR semantics. See KNOWN_QUIRKS.md QUIRK-01. */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Herd size" />
          </summary>
          <div className="flex flex-col gap-2">
            {HERD_SIZE_BUCKETS.map((bucket) => (
              <Checkbox
                key={bucket.value}
                label={bucket.label}
                checked={selectedHerdSizes.includes(bucket.value)}
                onCheckedChange={() =>
                  toggleMultiValue('herd_size', selectedHerdSizes, bucket.value)
                }
              />
            ))}
          </div>
        </details>

        {/* 8. Accommodation */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Accommodation" />
          </summary>
          <div className="flex flex-col gap-2">
            {ACCOMMODATION_OPTIONS.map((option) => (
              <Checkbox
                key={option.value}
                label={option.label}
                checked={selectedAccommodationTypes.includes(option.value)}
                onCheckedChange={() =>
                  toggleMultiValue('accommodation_type', selectedAccommodationTypes, option.value)
                }
              />
            ))}
          </div>
        </details>

        {/* 9. Visa Sponsorship */}
        <details open className="border-border border-t py-4">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between">
            <SectionHeader title="Visa sponsorship" />
          </summary>
          <Toggle
            label="Visa sponsorship offered"
            checked={visa === 'true'}
            onCheckedChange={(val) => onFilterChange('visa', val ? 'true' : null)}
          />
          {/* Distinct from sponsorship, and the distinction is the whole point (gap G-13).
              "Will you sponsor" is an offer this farm makes. AEWV accreditation is a status
              INZ grants, and without it a migrant cannot apply AT ALL — so a farm can honestly
              offer to sponsor and still be unable to hire them. Across the 23-post corpus
              three or more seekers are hunting specifically for accredited employers. */}
          <div className="mt-3">
            <Toggle
              label="Accredited employer (AEWV)"
              checked={accredited === 'true'}
              onCheckedChange={(val) => onFilterChange('accredited', val ? 'true' : null)}
            />
            {/* D4 Stage 1 changed what this sentence may claim, and not by much. An admin now
                checks each claimed accreditation against the INZ register while reviewing that
                employer's NZBN (migration 101) — by hand, because INZ's terms forbid scripted
                access. But nothing on this list shows a seeker WHICH claims were confirmed, so
                saying "verified" here would be the overclaim the old sentence existed to avoid.
                This copy changes again, once, in the commit that ships the badge. */}
            <p className="font-body text-text-subtle mt-1 text-xs">
              Employer-declared. We check these against the INZ register by hand — the results
              are not shown here yet.
            </p>
          </div>
        </details>

        {/* Audit F-17: the DairyNZ Level select lived here. It said "Show jobs you qualify
            for" and JobSearch never applied it — `jobs` carries no DairyNZ column, so the
            result list was identical at every level. A seeker filtering to Level 1 read the
            unchanged list as "these are the jobs open to me". Removed rather than repaired:
            matching on DairyNZ level is a scoring question, and compute_match_score does not
            read it either. */}

        {/* Clear All */}
        {hasActiveFilters && (
          <div className="border-border border-t py-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="text-text-muted hover:text-text w-full"
            >
              Clear all filters
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
