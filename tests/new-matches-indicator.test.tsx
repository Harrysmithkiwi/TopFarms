/**
 * The "new matches" indicator on the seeker dashboard (migration 121). Harness copied from
 * wave4-C-seeker-dashboard.test.tsx.
 *
 * - The h1 greets the seeker by first name, never by region (carry-in P0: "Welcome back —
 *   Northland" read as if Northland were the worker's name).
 * - No number grades the worker: no "%" on the page (W4-dash-06, v11-DIRECTIVE §1.4).
 * - Retry re-enters loading. It never flashes "Welcome to TopFarms" or an empty state while the
 *   refetch is in flight (W4-dash-01/-02).
 * - The job strip is a real tablist (roles, aria-selected, arrow keys).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

type Result = { data?: unknown; error?: unknown; count?: number | null }
type Handler = (table: string, calls: string[]) => Result | Promise<Result>

const h = vi.hoisted(() => ({
  handler: null as unknown as Handler,
  matchArgs: [] as unknown[],
  updates: [] as string[][],
}))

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
    c.then = (res: (r: Result) => unknown, rej: (e: unknown) => unknown) => {
      if (calls.some((x) => x.startsWith('update'))) h.updates.push([table, ...calls])
      return Promise.resolve(h.handler(table, calls)).then(res, rej)
    }
    return c
  }
  return { supabase: { from: (t: string) => chain(t) } }
})
// L-10: "For you" reads get_my_match_bands through fetchMyTopMatches (words only). Routed
// through the same handler under the key 'my_match_bands'.
vi.mock('@/lib/seekerMatches', () => ({
  fetchMyTopMatches: (...args: unknown[]) => {
    h.matchArgs = args
    return Promise.resolve(h.handler('my_match_bands', []))
  },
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
  matches_seen_at: '2026-12-10T00:00:00.000Z',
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

beforeEach(() => {
  h.handler = defaults()
  h.updates = []
})

describe('new matches indicator', () => {
  it('names how many matches are new on the For you tab and marks the new rows', async () => {
    const base = defaults()
    h.handler = (t, c) =>
      t === 'my_match_bands' ? { data: [{ ...MATCH, isNew: true }], newCount: 3, error: null } as Result : base(t, c)
    renderPage()
    expect(await screen.findByRole('tab', { name: 'For you (3 new)' })).toBeInTheDocument()
    const row = screen.getByRole('link', { name: 'Herd Manager' }).closest('li')!
    expect(within(row).getByText('New')).toBeInTheDocument()
    expect(row.textContent).not.toMatch(/Strong match|Good match|Possible match/) // A worker never sees a band for themselves (STRATEGY.md § Vision).
    // counted since the LAST visit: the stored value, not now
    expect(h.matchArgs[2]).toBe('2026-12-10T00:00:00.000Z')
  })

  it('stamps matches_seen_at once loaded, and shows no indicator or number when nothing is new', async () => {
    renderPage()
    await screen.findByRole('link', { name: 'Herd Manager' })
    expect(screen.getByRole('tab', { name: 'For you' })).toBeInTheDocument()
    expect(screen.queryByText('New')).toBeNull()
    expect(document.body.textContent).not.toMatch(/%/)
    await waitFor(() => expect(h.updates.length).toBeGreaterThan(0))
    const [table, ...calls] = h.updates[0]
    expect(table).toBe('seeker_profiles')
    expect(calls.join(' ')).toMatch(/update:\[\{"matches_seen_at":"\d{4}-/)
    expect(calls.join(' ')).toMatch(/eq:\["id","sp-1"\]/)
  })
})
