/**
 * Wave 5 ticket A: the employer dashboard, JobCard and TrainingDemandCard.
 *
 * - The archive confirm is ui/Dialog tone="destructive": an alertdialog (a dialog role for
 *   irreversible actions), named by its title, closed by Escape.
 * - "Post a job" is the only label for that action, exactly.
 * - Retry re-enters loading. It never flashes the onboarding branch or an empty state.
 * - The Drafts filter with no drafts says so and offers a way back (W5-dashboard-08).
 * - JobCard: a listing past expires_at never claims "Expired today" (W5-dashboard-17).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

type Result = { data: unknown; error: unknown }

const h = vi.hoisted(() => ({
  results: {} as Record<string, Array<() => Promise<Result> | Result>>,
}))

// Each from(table) takes the next queued result for that table (the last one repeats).
function next(table: string): Promise<Result> {
  const q = h.results[table] ?? [() => ({ data: [], error: null })]
  const fn = q.length > 1 ? q.shift()! : q[0]
  return Promise.resolve(fn())
}

vi.mock('@/lib/supabase', () => {
  function chain(table: string) {
    const c: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'in', 'order', 'limit', 'update']) c[m] = () => c
    c.single = () => next(table)
    c.maybeSingle = () => next(table)
    c.then = (res: (r: Result) => unknown, rej: (e: unknown) => unknown) =>
      next(table).then(res, rej)
    return c
  }
  return {
    supabase: {
      from: (t: string) => chain(t),
      auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
      rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    },
  }
})
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/hooks/useAuth', () => {
  const auth = { session: { user: { id: 'u-1' } }, role: 'employer', loading: false }
  return { useAuth: () => auth }
})
vi.mock('@/hooks/useVerifications', () => ({
  useVerifications: () => ({ verifications: [], trustLevel: 'fully_verified', refresh: vi.fn() }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('@/components/ui/TrainingDemandCard', () => ({
  TrainingDemandCard: () => <div data-testid="training" />,
}))

import { EmployerDashboard } from '@/pages/dashboard/EmployerDashboard'
import { JobCard } from '@/components/ui/JobCard'
import type { JobListing } from '@/types/domain'

const PROFILE = {
  data: { id: 'emp-1', farm_name: 'Test Farm', onboarding_step: 8, onboarding_complete: true },
  error: null,
}
const JOB = {
  id: 'job-1',
  title: 'Herd manager',
  region: 'Waikato',
  status: 'active',
  contract_type: 'permanent',
  employer_id: 'emp-1',
  views_count: 1284,
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <EmployerDashboard />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  h.results = {
    employer_profiles: [() => PROFILE],
    jobs: [() => ({ data: [JOB], error: null })],
    applications: [() => ({ data: [], error: null })],
  }
})

describe('archive confirm', () => {
  it('is a labelled modal dialog that Escape closes', async () => {
    renderDashboard()
    fireEvent.click(await screen.findByRole('button', { name: /^Archive$/ }))

    const dialog = screen.getByRole('alertdialog', { name: 'Archive this listing?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription(/hidden from job seekers/)
    expect(dialog.contains(document.activeElement)).toBe(true)

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})

describe('"Post a job" is the one label', () => {
  it('reads exactly "Post a job" in the header and the empty state', async () => {
    h.results.jobs = [() => ({ data: [], error: null })]
    renderDashboard()
    await screen.findByText('No job listings yet')
    const links = screen.getAllByRole('link', { name: /post/i })
    expect(links).toHaveLength(2)
    for (const l of links) {
      expect(l).toHaveAccessibleName('Post a job')
      expect(l).toHaveAttribute('href', '/jobs/new')
    }
  })

  it('shows no KPI zeros or filter on an account with no listings', async () => {
    h.results.jobs = [() => ({ data: [], error: null })]
    renderDashboard()
    await screen.findByText('No job listings yet')
    expect(screen.queryByRole('group', { name: 'Filter listings' })).not.toBeInTheDocument()
    expect(screen.queryByText('Active listings')).not.toBeInTheDocument()
  })
})

describe('retry re-enters loading', () => {
  it('profile retry shows the announced skeleton, never the onboarding branch', async () => {
    let release!: (r: Result) => void
    h.results.employer_profiles = [
      () => ({ data: null, error: { code: '500', message: 'boom' } }),
      () => new Promise<Result>((r) => (release = r)),
    ]
    renderDashboard()
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))

    expect(screen.getByRole('status')).toHaveTextContent('Loading your dashboard')
    expect(screen.queryByText('Welcome to TopFarms')).not.toBeInTheDocument()

    release(PROFILE)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Welcome back, Test Farm',
    )
  })

  it('listings retry shows the listings skeleton, never the empty state', async () => {
    let release!: (r: Result) => void
    h.results.jobs = [
      () => ({ data: null, error: { message: 'boom' } }),
      () => new Promise<Result>((r) => (release = r)),
    ]
    renderDashboard()
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))

    expect(await screen.findByRole('status')).toHaveTextContent('Loading listings')
    expect(screen.queryByText('No job listings yet')).not.toBeInTheDocument()

    release({ data: [JOB], error: null })
    expect(await screen.findByText('Herd manager')).toBeInTheDocument()
  })
})

describe('filters', () => {
  it('are pressed-state toggles at 44px, and an empty Drafts filter names a way back', async () => {
    renderDashboard()
    const drafts = await screen.findByRole('button', { name: 'Drafts' })
    expect(drafts).toHaveAttribute('aria-pressed', 'false')
    expect(drafts.className).toMatch(/min-h-11/)

    fireEvent.click(drafts)
    await waitFor(() => expect(drafts).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.getByText('No drafts')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show all listings' }))
    expect(await screen.findByText('Herd manager')).toBeInTheDocument()
  })

  it('formats counts for reading', async () => {
    renderDashboard()
    expect(await screen.findByText('1,284 views')).toBeInTheDocument()
  })
})

describe('JobCard', () => {
  const base = JOB as unknown as JobListing

  it('says a listing past its expiry is past its end date, not "Expired today"', () => {
    const past = new Date(Date.now() - 7 * 86_400_000).toISOString()
    render(<JobCard job={{ ...base, expires_at: past }} />)
    expect(screen.getByText('Past its end date')).toBeInTheDocument()
    expect(screen.queryByText(/expired today/i)).not.toBeInTheDocument()
  })

  it('labels the contract type and uses sentence case for actions', () => {
    render(<JobCard job={base} onMarkFilled={vi.fn()} />)
    expect(screen.getByText('Permanent')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark as filled' })).toBeInTheDocument()
  })

  it('disables every action while one is in flight', () => {
    render(<JobCard job={base} busy onEdit={vi.fn()} onPause={vi.fn()} onArchive={vi.fn()} />)
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled()
  })
})
