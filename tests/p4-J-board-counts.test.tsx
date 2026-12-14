/**
 * Phase 4 ticket J — /jobs counts and targets (audit S2, S3, M3 empty state, P0-4).
 *
 * S3: "N jobs found" and "Show N results" read jobs.length, the 12-row page, not the total.
 * S2: a failed load still claimed "0 jobs found" above the error.
 * M3: a sector-only board with no rows said "No jobs listed right now" (the marketplace is
 *     empty) when it should say "No jobs match your filters".
 *
 * ResultsArea is mounted twice (desktop + mobile) and jsdom honours no media query, so every
 * page assertion is getAllBy*.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const { fromMock, state, auth } = vi.hoisted(() => {
  const state = { result: { data: [] as unknown[], count: 0, error: null as unknown } }
  const builder: Record<string, unknown> = {}
  for (const m of [
    'select', 'eq', 'in', 'range', 'order', 'ilike', 'overlaps', 'gte', 'lte', 'or',
    'single', 'maybeSingle', 'limit',
  ]) {
    builder[m] = () => builder
  }
  builder.then = (resolve: (v: unknown) => unknown) => Promise.resolve(state.result).then(resolve)
  return {
    fromMock: vi.fn(() => builder),
    state,
    auth: { session: null as unknown, role: null as string | null, loading: false },
  }
})

vi.mock('@/lib/supabase', () => ({ supabase: { from: fromMock } }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

import { JobSearch } from '@/pages/jobs/JobSearch'

function rows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `job-${i}`,
    title: `Job ${i}`,
    region: 'Waikato',
    created_at: new Date().toISOString(),
    employer_profiles: { id: `emp-${i}`, farm_name: 'A farm', region: 'Waikato' },
  }))
}

function renderBoard(url = '/jobs') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <JobSearch />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  auth.session = null
  auth.role = null
  state.result = { data: [], count: 0, error: null }
})

describe('S3 — the count is the total, not the page', () => {
  it('says 30 jobs found when page 1 of 30 holds 12 rows', async () => {
    state.result = { data: rows(12), count: 30, error: null }
    renderBoard()
    const counts = await screen.findAllByText(/jobs? found/)
    for (const c of counts) expect(c.closest('p')).toHaveTextContent('30 jobs found')
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
    expect(await screen.findByRole('button', { name: 'Show 30 results' })).toBeInTheDocument()
    // First test in the file: it pays the cold render of the whole board and the filter drawer,
    // which crossed the 5 s default on a loaded machine in 2 of 18 eval runs (2026-12-15).
  }, 15_000)
})

describe('S2 — no count claim when nothing loaded', () => {
  it('hides "jobs found" in the error state', async () => {
    state.result = { data: null as unknown as unknown[], count: 0, error: { message: 'down' } }
    renderBoard()
    expect((await screen.findAllByText('We could not load jobs')).length).toBeGreaterThan(0)
    expect(screen.queryByText(/jobs? found/)).not.toBeInTheDocument()
  })
})

describe('M3 — a sector with no rows is a filtered empty, not an empty board', () => {
  it('says "No jobs match your filters" and shows the pill', async () => {
    renderBoard('/jobs?sector=dairy')
    expect((await screen.findAllByText(/No jobs match your filters/)).length).toBeGreaterThan(0)
    expect(screen.queryByText('No jobs listed right now')).not.toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: 'Remove Sector: Dairy filter' }).length,
    ).toBeGreaterThan(0)
  })
})

describe('P0-4 — small standalone controls get a 44px target', () => {
  it('"Show all regions" carries min-h-11', async () => {
    renderBoard()
    const [more] = await screen.findAllByRole('button', { name: /Show all \d+ regions/ })
    expect(more.className).toMatch(/\bmin-h-11\b/)
  })

  it('"Save search" carries min-h-11', async () => {
    auth.session = { user: { id: 'seeker-1' } }
    auth.role = 'seeker'
    renderBoard('/jobs?region=Waikato')
    const [save] = await screen.findAllByRole('button', { name: 'Save search' })
    expect(save.className).toMatch(/\bmin-h-11\b/)
    const [load] = await screen.findAllByTestId('saved-searches-dropdown-trigger')
    expect(load.className).toMatch(/\bmin-h-11\b/)
  })
})
