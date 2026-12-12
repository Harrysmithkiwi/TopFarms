/**
 * Phase 4 ticket J — the Home → /jobs handoff (audit M1, M2, M3, Pattern 1).
 *
 * M3: `sector` filtered the board but sat in no registry, so it made no pill, survived Clear
 *     all, was dropped by a saved search and drove the "No jobs listed right now" empty state.
 * M2: Horticulture, Viticulture and Forestry went to /jobs?q=<word>, a title ILIKE that no
 *     "Orchard hand" listing can match. Migration 108 gave each its own jobs.sector value, and
 *     the link filters by it.
 * M1: "Why is the board quiet?" rendered unconditionally and went false the day jobs existed.
 */
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const db = vi.hoisted(() => ({
  result: { data: [] as unknown[], error: null as unknown },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            limit: vi.fn().mockImplementation(() => Promise.resolve(db.result)),
          }),
        }),
      }),
    }),
  },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: null, role: null, signOut: vi.fn(), loading: false }),
}))

import { FILTER_KEYS, hasActiveFilters, snapshotFilters, deriveAutoName } from '@/lib/savedSearch'
import { ActiveFilterPills } from '@/components/ui/ActiveFilterPills'
import { FilterSidebar } from '@/components/ui/FilterSidebar'
import { HomeC } from '@/components/landing/HomeC'

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

beforeAll(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() })),
  )
})

beforeEach(() => {
  db.result = { data: [], error: null }
})

describe('Pattern 1 — every param the board reads is registered', () => {
  it('every searchParams key JobSearch reads is in FILTER_KEYS (page aside)', () => {
    const src = read('src/pages/jobs/JobSearch.tsx')
    const read_ = [...src.matchAll(/searchParams\.(?:get|getAll)\('(\w+)'\)/g)].map((m) => m[1])
    expect(read_).toContain('sector')
    for (const k of new Set(read_)) {
      if (k === 'page') continue
      expect(FILTER_KEYS as readonly string[], `${k} is read but not registered`).toContain(k)
    }
  })

  it('every pill label is for a registered key', () => {
    const src = read('src/components/ui/ActiveFilterPills.tsx')
    const map = /const PILL_LABEL_MAP[^{]*\{([\s\S]*?)\n\}/.exec(src)
    expect(map).not.toBeNull()
    const keys = [...map![1].matchAll(/^\s*(\w+): \(/gm)].map((m) => m[1])
    expect(keys).toContain('sector')
    for (const k of keys) expect(FILTER_KEYS as readonly string[]).toContain(k)
  })
})

describe('M3 — a sector-only board is a filtered board', () => {
  const params = new URLSearchParams('sector=dairy')

  it('counts as an active filter, survives a snapshot and names the saved search', () => {
    expect(hasActiveFilters(params)).toBe(true)
    expect(snapshotFilters(params)).toBe('sector=dairy')
    expect(deriveAutoName(params)).toBe('Dairy')
  })

  it('renders a removable pill', () => {
    const onRemove = vi.fn()
    render(<ActiveFilterPills searchParams={params} onRemove={onRemove} />)
    screen.getByRole('button', { name: 'Remove Sector: Dairy filter' }).click()
    expect(onRemove).toHaveBeenCalledWith('sector', 'dairy')
  })

  it('has a Sector group in the sidebar, and Clear all shows for it', () => {
    render(
      <FilterSidebar searchParams={params} onFilterChange={vi.fn()} onClearAll={vi.fn()} />,
    )
    expect(screen.getByRole('checkbox', { name: 'Dairy' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Arable' })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Clear all filters' })).toBeInTheDocument()
  })
})

function renderHome() {
  return render(
    <MemoryRouter>
      <HomeC />
    </MemoryRouter>,
  )
}

describe('M2 — every Home sector link filters by a real jobs.sector value', () => {
  const CHECK = [
    'dairy',
    'sheep_beef',
    'cropping',
    'deer',
    'mixed',
    'horticulture',
    'viticulture',
    'forestry',
    'other',
  ]

  it('no sector link is a title search for the sector word', () => {
    const { container } = renderHome()
    const hrefs = [...container.querySelectorAll('a[href^="/jobs?"]')].map((a) =>
      a.getAttribute('href')!,
    )
    expect(hrefs.length).toBeGreaterThanOrEqual(12) // six chips and six panels
    for (const h of hrefs) {
      const p = new URLSearchParams(h.split('?')[1])
      expect(p.has('q'), h).toBe(false)
      expect(CHECK, h).toContain(p.get('sector'))
    }
  })

  it('Horticulture, Viticulture and Forestry filter by their own sector', async () => {
    renderHome()
    const nav = screen.getByRole('navigation', { name: /browse the board by sector/i })
    for (const name of ['Horticulture', 'Viticulture', 'Forestry']) {
      expect(within(nav).getByRole('link', { name })).toHaveAttribute(
        'href',
        `/jobs?sector=${name.toLowerCase()}`,
      )
    }
  })
})

describe('M1 — the quiet-board FAQ is true when it shows', () => {
  it('shows on an empty board', async () => {
    renderHome()
    expect(await screen.findByText('Why is the board quiet?')).toBeInTheDocument()
  })

  it('is absent when the board has jobs', async () => {
    db.result = {
      data: [
        {
          id: 'j1',
          title: 'Herd manager',
          region: 'Waikato',
          contract_type: 'permanent',
          accommodation: null,
          employer_profiles: { farm_name: 'A farm' },
        },
      ],
      error: null,
    }
    renderHome()
    expect(await screen.findByRole('heading', { name: 'Herd manager' })).toBeInTheDocument()
    expect(screen.queryByText('Why is the board quiet?')).not.toBeInTheDocument()
  })

  it('is absent when the board failed to load', async () => {
    db.result = { data: null as unknown as unknown[], error: { message: 'x' } }
    renderHome()
    expect(await screen.findByText('Roles could not be loaded')).toBeInTheDocument()
    expect(screen.queryByText('Why is the board quiet?')).not.toBeInTheDocument()
  })
})
