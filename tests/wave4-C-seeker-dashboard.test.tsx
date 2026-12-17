/**
 * Wave 4 ticket C: the seeker dashboard.
 *
 * - The h1 greets the seeker by first name, never by region (carry-in P0: "Welcome back —
 *   Northland" read as if Northland were the worker's name).
 * - No number grades the worker: no "%" on the page (W4-dash-06, v11-DIRECTIVE §1.4).
 * - Retry re-enters loading. It never flashes "Welcome to TopFarms" or an empty state while the
 *   refetch is in flight (W4-dash-01/-02).
 * - The job strip is a real tablist (roles, aria-selected, arrow keys).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

type Result = { data?: unknown; error?: unknown; count?: number | null }
type Handler = (table: string, calls: string[]) => Result | Promise<Result>

const h = vi.hoisted(() => ({ handler: null as unknown as Handler }))

vi.mock('@/lib/supabase', () => {
  function chain(table: string) {
    const calls: string[] = []
    const c: Record<string, unknown> = {}
    for (const m of [
      'select',
      'eq',
      'order',
      'limit',
      'single',
      'maybeSingle',
      'upsert',
      'update',
    ]) {
      c[m] = (...args: unknown[]) => {
        calls.push(`${m}:${JSON.stringify(args)}`)
        return c
      }
    }
    c.then = (res: (r: Result) => unknown, rej: (e: unknown) => unknown) =>
      Promise.resolve(h.handler(table, calls)).then(res, rej)
    return c
  }
  return { supabase: { from: (t: string) => chain(t) } }
})
// L-10: "For you" reads get_my_match_bands through fetchMyTopMatches (words only). Routed
// through the same handler under the key 'my_match_bands'.
vi.mock('@/lib/seekerMatches', () => ({
  fetchMyTopMatches: () => Promise.resolve(h.handler('my_match_bands', [])),
}))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'u-1', email: 'a@b.nz' } } }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('@/components/ui/TrainingDemandCard', () => ({
  TrainingDemandCard: () => <div data-testid="training" />,
}))

import { SeekerDashboard } from '@/pages/dashboard/SeekerDashboard'

const PROFILE = {
  id: 'sp-1',
  user_id: 'u-1',
  onboarding_complete: true,
  onboarding_step: 7,
  region: 'Northland',
  sector_pref: ['dairy'],
  // Partly filled on purpose: the old page rendered "25%" for exactly this shape.
}

const MATCH = {
  job_id: 'j-1',
  band: 'strong',
  dimensions: {},
  blockers: [],
  has_explanation: false,
  jobs: {
    id: 'j-1',
    title: 'Herd Manager',
    region: 'Northland',
    status: 'active',
    contract_type: 'permanent',
    employer_profiles: { farm_name: 'Rakau Farm' },
  },
}

function defaults(opts: { firstName?: string | null; profile?: object; liveJobs?: number } = {}) {
  return (table: string, calls: string[]): Result => {
    const isHead = calls.some((c) => c.includes('"head":true'))
    switch (table) {
      case 'jobs':
        return { count: opts.liveJobs ?? 4, error: null }
      case 'seeker_profiles':
        return { data: opts.profile ?? PROFILE, error: null }
      case 'seeker_contacts':
        return {
          data:
            opts.firstName === null
              ? null
              : { first_name: opts.firstName ?? 'Aroha', last_name: 'T', phone: '' },
          error: null,
        }
      case 'my_match_bands':
        return { data: [MATCH], error: null }
      case 'saved_jobs':
        return isHead ? { count: 0, error: null } : { data: [], error: null }
      case 'applications':
        return { data: [], error: null }
      default:
        return { data: null, error: null }
    }
  }
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard/seeker']}>
      <SeekerDashboard />
    </MemoryRouter>,
  )
}

function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

beforeEach(() => {
  h.handler = defaults()
})

describe('SeekerDashboard greeting', () => {
  it('greets by first name and never puts the region in the h1', async () => {
    renderPage()
    const h1 = await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(h1).toHaveTextContent('Welcome back, Aroha'))
    expect(h1.textContent).not.toMatch(/Northland/)
    // The region still shows, in the subline.
    expect(screen.getAllByText(/Northland/).length).toBeGreaterThan(0)
  })

  it('falls back to plain "Welcome back" with no name, still no region', async () => {
    h.handler = defaults({ firstName: null })
    renderPage()
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent?.trim()).toBe('Welcome back')
  })
})

describe('SeekerDashboard never grades the worker with a number', () => {
  it('shows no percentage and no numeric match score', async () => {
    const { container } = renderPage()
    await screen.findByRole('link', { name: /Herd Manager/ })
    expect(container.textContent).not.toMatch(/\d+\s*%/)
    expect(container.textContent).not.toMatch(/\b83\b/)
    expect(container.textContent).not.toMatch(/Strong match|Good match|Possible match/) // A worker never sees a band for themselves (STRATEGY.md § Vision).
    // Profile strength is a next step, not a figure.
    expect(screen.getByText(/Add your experience to be matched to more farms/)).toBeInTheDocument()
  })
})

describe('SeekerDashboard retry re-enters loading', () => {
  it('profile retry shows the skeleton, not the onboarding prompt, while refetching', async () => {
    let fail = true
    const pending = deferred<Result>()
    const base = defaults()
    h.handler = (table, calls) => {
      if (table === 'seeker_profiles') {
        if (fail) {
          fail = false
          return { data: null, error: { code: '500', message: 'boom' } }
        }
        return pending.promise
      }
      return base(table, calls)
    }
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(screen.queryByText(/Welcome to TopFarms/)).toBeNull()
    expect(screen.queryByText(/could not load your profile/i)).toBeNull()

    pending.resolve({ data: PROFILE, error: null })
    expect(await screen.findByRole('link', { name: /Herd Manager/ })).toBeInTheDocument()
  })

  it('job-strip retry shows loading, not an empty state, while refetching', async () => {
    let fail = true
    const pending = deferred<Result>()
    const base = defaults()
    h.handler = (table, calls) => {
      if (table === 'my_match_bands') {
        if (fail) {
          fail = false
          return { data: null, error: { message: 'boom' } }
        }
        return pending.promise
      }
      return base(table, calls)
    }
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(screen.queryByText(/No matches yet/i)).toBeNull()
    expect(screen.queryByText(/couldn.t load your jobs/i)).toBeNull()

    pending.resolve({ data: [MATCH], error: null })
    expect(await screen.findByRole('link', { name: /Herd Manager/ })).toBeInTheDocument()
  })
})

describe('SeekerDashboard job tabs', () => {
  it('is a tablist with arrow-key roving focus', async () => {
    renderPage()
    const list = await screen.findByRole('tablist')
    const tabs = within(list).getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['For you', 'Saved', 'Applied'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs[0].id)

    tabs[0].focus()
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tabs[1])
    fireEvent.keyDown(tabs[1], { key: 'End' })
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tabs[2], { key: 'ArrowRight' })
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
  })
})

describe('SeekerDashboard waitlist and onboarding states', () => {
  it('waitlisted: straw panel, no search and no Find work into an empty board', async () => {
    h.handler = defaults({ liveJobs: 0 })
    const base = h.handler
    h.handler = (t, c) => (t === 'my_match_bands' ? { data: [], error: null } : base(t, c))
    renderPage()
    const panel = await screen.findByRole('heading', { name: /on the list/i })
    expect(panel.closest('section')).toHaveClass('bg-straw')
    expect(await screen.findByRole('tabpanel')).toBeInTheDocument()
    await screen.findByText(/No matches yet/)
    expect(screen.queryByRole('search')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Find work' })).toBeNull()
  })

  it('not onboarded: no percentage and no step count', async () => {
    h.handler = defaults({
      profile: { ...PROFILE, onboarding_complete: false, onboarding_step: 3 },
    })
    const { container } = renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Welcome to TopFarms' })
    expect(container.textContent).not.toMatch(/\d+\s*%/)
    expect(container.textContent).not.toMatch(/\d+\s*of\s*\d+/)
    expect(screen.getByRole('link', { name: 'Finish your profile' })).toBeInTheDocument()
  })

  it('does not ask a non-dairy worker for dairy-only fields', async () => {
    h.handler = defaults({
      profile: {
        ...PROFILE,
        sector_pref: ['sheep_beef'],
        years_experience: 4,
        visa_status: 'citizen',
      },
    })
    const { container } = renderPage()
    await screen.findByText(/Next steps/)
    expect(container.textContent).not.toMatch(/DairyNZ qualification|dairy sheds|herd sizes/)
    expect(container.textContent).toContain('Add the pay you are after')
  })
})
