'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { NZ_REGIONS, roleLabel, type RoleType } from '@/lib/constants'

/**
 * Same family as audit F-17, and the same fix: a control that renders and does nothing.
 *
 * This hero was mounted with NO `onSearch` and NO `onPillClick`, so the search box, the region
 * dropdown and all five pills — the most prominent controls on `/jobs` — were inert. A seeker
 * who types a role and presses the button sees an unchanged list and reads it as "no jobs
 * match". Both callbacks are now passed by JobSearch and write registered filter keys, so each
 * produces an ActiveFilterPill and clears with everything else.
 *
 * The region list was a THIRD region vocabulary — nine hand-written slugs (`manawatu`,
 * `hawkes-bay`) matching neither `NZ_REGIONS` nor anything in the database. `jobs.region` is
 * compared by exact string equality, so every one of them would have returned zero jobs even
 * once the callback existed. Migration `100` unified the other four lists after the same
 * defect split one region across two buckets in prod; this is the fifth. Value === label from
 * the canonical list, exactly as FilterSidebar and the employer wizard do it.
 *
 * The pills were likewise mixed vocabulary — `Dairy` and `Sheep & Beef` are sectors, and
 * `sector` is not a registered filter key, so those two could not have produced a pill or been
 * cleared. All five are now `role_type` values taken from the canonical list.
 *
 * Region is CONTROLLED by the caller and applies on change; only the text box waits for the
 * button. Held locally it desynced from the URL the moment the sidebar touched `region`, and
 * pressing Search would then have silently overwritten a sidebar selection the seeker never
 * revisited. There is one region filter, and this dropdown is a second view of it.
 */
const DEFAULT_PILLS: RoleType[] = [
  'Farm Manager',
  'Herd Manager',
  'Farm Hand',
  'Relief Milker',
  'Calf Rearer',
]

const REGION_OPTIONS = [
  { value: 'all', label: 'All regions' },
  ...NZ_REGIONS.map((r) => ({ value: r, label: r })),
]

interface SearchHeroProps {
  pills?: string[]
  onPillClick?: (pill: string) => void
  onSearch?: (query: string) => void
  /** Current region filter, or `''` for no region. Controlled — see the note above. */
  region?: string
  onRegionChange?: (region: string) => void
  /** S7: the board's current `?q`, so arriving with a search shows it in the box. Read
   *  once on mount; the box is the user's from then on. */
  initialQuery?: string
  className?: string
}

export function SearchHero({
  pills = DEFAULT_PILLS,
  onPillClick,
  onSearch,
  region = '',
  onRegionChange,
  initialQuery = '',
  className,
}: SearchHeroProps) {
  const [query, setQuery] = useState(initialQuery)

  const handleSearch = () => {
    onSearch?.(query.trim())
  }

  return (
    <div
      className={cn('px-4 py-12', className)}
      // ponytail: flat, not a gradient. The v13 original ran #123324 -> #0c2419, a
      // luminance delta of 0.012 — below what anyone sees on a hero panel — and those were
      // the last two references to the retired v13 green tokens anywhere in the product.
      // Deriving a second stop to preserve an invisible gradient would have cost a
      // color-mix() and bought nothing. If a real gradient is wanted here, add a
      // --color-brand-950 to the token file first; do not reach for a literal.
      // The radial glow and its two positioning wrappers left with v3.0 (wave-2 spec, pass 4).
      style={{ background: 'var(--color-brand-900)' }}
    >
      <h1 className="mb-8 text-center text-3xl leading-[1.2] font-black tracking-[-0.03em] text-white">
        Find your next farming opportunity
      </h1>

      {/* Search bar */}
      <div className="bg-surface rounded-12 mx-auto flex max-w-[680px] flex-wrap items-center gap-2 p-2 shadow-lg sm:flex-nowrap">
        <input
          type="search"
          aria-label="Search jobs, roles and farms"
          placeholder="Search jobs, roles, farms…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          // Enter submits. The button is not the only way in: typing a query and pressing
          // Return is what a search box teaches people to expect, and a box that swallows it
          // is the same silent no-op this component was fixed for.
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleSearch()
            }
          }}
          // 16px below md (R1): under it, iOS zooms the page on focus and the seeker loses
          // their place.
          className={cn(
            'text-text placeholder:text-text-muted min-w-0 flex-1 basis-full border-0 bg-transparent px-3 py-2 text-base sm:basis-0 md:text-[15px]',
          )}
        />
        <Select
          placeholder="All regions"
          ariaLabel="Filter by region"
          options={REGION_OPTIONS}
          value={region || 'all'}
          onValueChange={(v) => onRegionChange?.(v === 'all' ? '' : v)}
          className="min-w-0 flex-1 sm:w-[160px] sm:flex-none sm:shrink-0"
        />
        <Button type="button" onClick={handleSearch} className="whitespace-nowrap">
          Find work
        </Button>
      </div>

      {/* Quick-filter pills */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {pills.map((pill) => (
          <button
            key={pill}
            type="button"
            onClick={() => onPillClick?.(pill)}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/30 bg-white/15 px-3 text-[13px] text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {roleLabel(pill)}
          </button>
        ))}
      </div>
    </div>
  )
}
