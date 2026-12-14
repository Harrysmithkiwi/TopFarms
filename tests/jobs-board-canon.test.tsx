/**
 * Wave 2 ticket 04 — /jobs on canon, honest when empty.
 *
 * Two seams, both public component interfaces:
 *   1. `SearchHero` — what a seeker sees above the board.
 *   2. `JobSearch` — the page, driven to its true-empty state (no filters, no jobs),
 *      which is the state production sits in. `ResultsArea` is private to the page, so
 *      the empty state is reached through the page, not around it.
 *
 * The page mounts ResultsArea twice (a desktop column and a mobile one) and jsdom
 * honours no media query, so both render. Every page assertion is therefore `getAllBy*`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

// A self-returning thenable: every PostgREST builder method returns the builder, and
// awaiting it yields an empty page. This is the true-empty board.
const { fromMock, auth } = vi.hoisted(() => {
  const builder: Record<string, unknown> = {}
  const result = { data: [], count: 0, error: null }
  for (const m of [
    'select', 'eq', 'in', 'range', 'order', 'ilike', 'overlaps', 'gte', 'lte', 'or',
    'single', 'maybeSingle', 'limit',
  ]) {
    builder[m] = () => builder
  }
  builder.then = (resolve: (v: typeof result) => unknown) => Promise.resolve(result).then(resolve)
  return {
    fromMock: vi.fn(() => builder),
    // Mutable so one test can sign a seeker in; the sort control is role-dependent.
    auth: { session: null as unknown, role: null as string | null, loading: false },
  }
})

vi.mock('@/lib/supabase', () => ({ supabase: { from: fromMock } }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))

function signInSeeker() {
  auth.session = { user: { id: 'seeker-1' } }
  auth.role = 'seeker'
}

import { SearchHero } from '@/components/ui/SearchHero'
import { JobSearch } from '@/pages/jobs/JobSearch'

beforeEach(() => {
  fromMock.mockClear()
  auth.session = null
  auth.role = null
})

function renderBoard() {
  return render(
    <MemoryRouter initialEntries={['/jobs']}>
      <JobSearch />
    </MemoryRouter>,
  )
}

describe('SearchHero on canon', () => {
  it('submits with the one seeker label, as a pill', () => {
    render(<SearchHero />)
    const submit = screen.getByRole('button', { name: 'Find work' })
    expect(submit.className).toContain('rounded-full')
    expect(screen.queryByRole('button', { name: 'Search Jobs' })).not.toBeInTheDocument()
  })

  it('sets the headline in the display voice, at or above the 28px floor', () => {
    render(<SearchHero />)
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1.className).toContain('font-black')
    expect(h1.className).toContain('tracking-[-0.03em]')
    // text-3xl is 30px. A size token below the floor, or none, fails here.
    expect(h1.className).toMatch(/\btext-(3xl|4xl|5xl|\[(2[89]|[3-9]\d)px\])\b/)
  })

  it('spells the placeholder with an ellipsis, not three periods', () => {
    render(<SearchHero />)
    expect(screen.getByPlaceholderText('Search jobs, roles, farms…')).toBeInTheDocument()
  })

  it('renders the search field at 16px below md, so a phone does not zoom (R1)', () => {
    render(<SearchHero />)
    const input = screen.getByPlaceholderText('Search jobs, roles, farms…')
    expect(input.className).toContain('text-base')
    expect(input.className).not.toMatch(/md:text-/)
  })

  it('gives every quick-filter pill a 44px touch target', () => {
    render(<SearchHero pills={['Farm Hand', 'Calf Rearer']} />)
    for (const label of ['Farm hand', 'Calf rearer']) {
      expect(screen.getByRole('button', { name: label }).className).toContain('min-h-11')
    }
  })

  it('carries no radial glow overlay', () => {
    const { container } = render(<SearchHero />)
    expect(container.innerHTML).not.toContain('radial-gradient')
  })
})

describe('the empty board is honest', () => {
  it('promises nothing automatic', async () => {
    renderBoard()
    const bodies = await screen.findAllByText(
      "New farm roles are posted as employers join. Create a profile and turn on job alerts, and we'll email you when one matches you.",
    )
    expect(bodies.length).toBeGreaterThan(0)
    // The old copy promised a match "the moment they land" — an alert that is manual by design.
    expect(screen.queryByText(/the moment they land/)).not.toBeInTheDocument()
    expect(screen.queryByText(/keep checking back/)).not.toBeInTheDocument()
  })

  it('leads with the seeker action as a canon pill', async () => {
    renderBoard()
    const [primary] = await screen.findAllByRole('link', { name: 'Create a profile' })
    expect(primary).toHaveAttribute('href', '/signup?role=seeker')
    expect(primary.className).toContain('rounded-full')
    expect(primary.className).toContain('font-bold')
  })

  it('offers the employer one label, "Post a job"', async () => {
    renderBoard()
    const [employer] = await screen.findAllByRole('link', { name: 'Post a job' })
    expect(employer).toHaveAttribute('href', '/signup?role=employer')
    expect(screen.queryByText(/Post the first job free/)).not.toBeInTheDocument()
  })

  it('keeps its own heading, distinct from the filtered-empty branch', async () => {
    renderBoard()
    const headings = await screen.findAllByRole('heading', { name: 'No jobs listed right now' })
    expect(headings.length).toBeGreaterThan(0)
    // True-empty and filtered-empty are different claims about the world. Confusing them
    // is TF-007; this asserts the branch did not collapse into the other one.
    expect(screen.queryByText(/No jobs match your filters/)).not.toBeInTheDocument()
  })
})

describe('the empty board on a phone', () => {
  it('puts the empty state above the count and sort row, not under it', async () => {
    // At 375px it sat ~780px down, under the hero and a sort control with nothing to sort.
    renderBoard()
    const headings = await screen.findAllByRole('heading', { name: 'No jobs listed right now' })
    const sorts = screen.getAllByLabelText('Sort results')
    // One ResultsArea per layout (desktop column, mobile column); jsdom renders both.
    expect(headings).toHaveLength(sorts.length)
    headings.forEach((heading, i) => {
      expect(heading.compareDocumentPosition(sorts[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
  })
})

describe('the board chrome', () => {
  it('names the page "Farm jobs" on a phone', async () => {
    renderBoard()
    expect(await screen.findByRole('heading', { name: 'Farm jobs' })).toBeInTheDocument()
    expect(screen.queryByText('Find Farm Jobs')).not.toBeInTheDocument()
  })

  it('offers a signed-in seeker a word, never a score', async () => {
    // Signed out the match option is not rendered at all, so asserting its absence here
    // would pass whatever the label said. Sign in, then read the option.
    signInSeeker()
    renderBoard()
    const [sort] = await screen.findAllByLabelText('Sort results')
    const best = within(sort).getByRole('option', { name: 'Best match' })
    expect(best).toHaveValue('match')
    expect(within(sort).queryByRole('option', { name: 'Match Score' })).not.toBeInTheDocument()
  })

  it('renders the sort control at 16px below md, with a 44px target', async () => {
    renderBoard()
    const [sort] = await screen.findAllByLabelText('Sort results')
    expect(sort.className).toContain('text-base')
    expect(sort.className).not.toMatch(/md:text-/)
    expect(sort.className).toContain('min-h-11')
  })

  it('clears the sticky header with both sticky elements, from one source', () => {
    // jsdom computes no sticky offset, so this holds the property of the source:
    // one header-height variable, no literal repeated per call site.
    expect(/--header-h:\s*61px/.test(read('src/index.css')), 'src/index.css').toBe(true)
    expect(read('src/pages/jobs/JobSearch.tsx')).toContain('top-[var(--header-h)]')
    expect(read('src/components/ui/FilterSidebar.tsx')).toContain('var(--header-h)')
  })
})
