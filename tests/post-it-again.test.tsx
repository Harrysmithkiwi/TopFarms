/**
 * "Post it again": an expired or filled listing is copied into a NEW draft, and the employer
 * lands in the posting wizard on it. Expired -> active stays refused (migration 124), so this
 * is the only way back, and the Pricing and For employers copy promise exactly this.
 *
 * - The insert names only columns 117 grants the client (122's filled_at has no grant, and a
 *   column-level grant is checked for every column named, null or not).
 * - The copy keeps the title, pay, roster, accommodation, description and skills; it is a draft.
 * - The click lands on /jobs/<new id>/edit, the wizard's resume route.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useParams } from 'react-router'

type Result = { data: unknown; error: unknown }

const h = vi.hoisted(() => ({
  results: {} as Record<string, Array<() => Result>>,
  inserts: [] as Array<{ table: string; payload: unknown }>,
}))

function next(table: string): Promise<Result> {
  const q = h.results[table] ?? [() => ({ data: [], error: null })]
  const fn = q.length > 1 ? q.shift()! : q[0]
  return Promise.resolve(fn())
}

vi.mock('@/lib/supabase', () => {
  function chain(table: string) {
    const c: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'in', 'order', 'limit', 'update']) c[m] = () => c
    c.insert = (payload: unknown) => {
      h.inserts.push({ table, payload })
      return c
    }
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
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }))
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

import { toast } from 'sonner'
import { EmployerDashboard } from '@/pages/dashboard/EmployerDashboard'
import { COPY_COLUMNS } from '@/pages/dashboard/employer/copyJob'
import { JobCard } from '@/components/ui/JobCard'
import type { JobListing } from '@/types/domain'

/** The columns 117 grants `authenticated` for INSERT on jobs, read from the migration. */
function jobsInsertGrant(): string[] {
  const sql = readFileSync(resolve(__dirname, '../supabase/migrations/117_column_scoped_updates.sql'), 'utf8')
  const section = sql.slice(sql.indexOf('REVOKE INSERT, UPDATE ON public.jobs'))
  const cols = /GRANT INSERT \(([^)]*)\)/.exec(section)![1]
  return cols.split(',').map((c) => c.trim()).filter(Boolean)
}

const EXPIRED = {
  id: 'job-old',
  employer_id: 'emp-1',
  source: 'direct',
  status: 'expired',
  title: 'Herd manager',
  sector: 'dairy',
  role_type: 'herd_manager',
  contract_type: 'permanent',
  start_date: '2026-09-01',
  region: 'Waikato',
  shed_type: ['rotary'],
  accommodation: { available: true, type: 'house', pets: true },
  salary_min: 65000,
  salary_max: 75000,
  pay_unit: 'year',
  benefits: ['meat'],
  description_overview: 'Our 600-cow farm',
  description_daytoday: 'Milking and rearing',
  hours_min: 50,
  hours_max: 55,
  weekend_roster: '8/2',
  views_count: 40,
  // Server-managed, never copied:
  created_at: '2026-08-01T00:00:00Z',
  expires_at: '2026-09-01T00:00:00Z',
  listing_tier: 1,
  confidence_score: 0.9,
  filled_at: null,
  some_future_column: 'x',
}

beforeEach(() => {
  h.inserts = []
  h.results = {
    employer_profiles: [
      () => ({ data: { id: 'emp-1', farm_name: 'Test Farm', onboarding_step: 8, onboarding_complete: true }, error: null }),
    ],
    jobs: [
      () => ({ data: [EXPIRED], error: null }), // dashboard list
      () => ({ data: EXPIRED, error: null }), // source row, as select('*') would return it
      () => ({ data: { id: 'job-new' }, error: null }), // insert ... select('id')
    ],
    applications: [() => ({ data: [], error: null })],
    job_skills: [
      () => ({ data: [{ skill_id: 's-1', requirement_level: 'required' }], error: null }),
      () => ({ data: null, error: null }),
    ],
  }
})

function Wizard() {
  return <p>Posting wizard for {useParams().id}</p>
}

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard/employer']}>
      <Routes>
        <Route path="/dashboard/employer" element={<EmployerDashboard />} />
        <Route path="/jobs/:id/edit" element={<Wizard />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Post it again', () => {
  it('copies an expired listing into a new draft and lands in the wizard on it', async () => {
    renderDashboard()
    fireEvent.click(await screen.findByRole('button', { name: 'Post it again' }))
    await screen.findByText('Posting wizard for job-new')

    const job = h.inserts.find((i) => i.table === 'jobs')!.payload as Record<string, unknown>
    const grant = jobsInsertGrant()
    expect(Object.keys(job).filter((k) => !grant.includes(k))).toEqual([])
    // The old start date is stale; the employer sets a new one.
    expect(job.start_date ?? null).toBeNull()
    expect(job).toMatchObject({
      status: 'draft',
      employer_id: 'emp-1',
      title: 'Herd manager', // a repost keeps its title: no " (copy)"
      salary_min: 65000,
      salary_max: 75000,
      pay_unit: 'year',
      weekend_roster: '8/2',
      hours_min: 50,
      accommodation: { available: true, type: 'house', pets: true },
      description_overview: 'Our 600-cow farm',
      shed_type: ['rotary'],
    })

    const skills = h.inserts.find((i) => i.table === 'job_skills')!.payload
    expect(skills).toEqual([{ job_id: 'job-new', skill_id: 's-1', requirement_level: 'required' }])
  })

  it('copies every column the wizard can insert, less status and start date', () => {
    const expected = jobsInsertGrant().filter((c) => c !== 'status' && c !== 'start_date')
    expect([...COPY_COLUMNS].sort()).toEqual(expected.sort())
  })

  it('an expired session says to sign in, and copies and navigates nothing', async () => {
    h.results.jobs = [
      () => ({ data: [EXPIRED], error: null }),
      () => ({ data: null, error: { code: 'PGRST301', message: 'JWT expired' } }),
    ]
    renderDashboard()
    fireEvent.click(await screen.findByRole('button', { name: 'Post it again' }))
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/session has expired.*sign in again/i)),
    )
    expect(h.inserts).toEqual([])
    expect(screen.queryByText(/Posting wizard/)).not.toBeInTheDocument()
  })
})

describe('JobCard labels', () => {
  const base = { id: 'j', title: 'T', region: 'Waikato', views_count: 0 } as unknown as JobListing
  it.each(['expired', 'filled'] as const)('a %s listing offers "Post it again", not Duplicate', (status) => {
    render(<JobCard job={{ ...base, status }} onDuplicate={() => {}} />)
    expect(screen.getByRole('button', { name: 'Post it again' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Duplicate' })).not.toBeInTheDocument()
  })
  it.each(['active', 'paused'] as const)('a %s listing still offers Duplicate', (status) => {
    render(<JobCard job={{ ...base, status }} onDuplicate={() => {}} />)
    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Post it again' })).not.toBeInTheDocument()
  })
})

describe('the marketing copy promises what ships', () => {
  // Expired -> active is refused by 124, so nothing "renews".
  it.each(['src/pages/Pricing.tsx', 'src/pages/ForEmployers.tsx'])('%s says "Post it again", not renew', (f) => {
    const src = readFileSync(resolve(__dirname, '..', f), 'utf8')
    expect(src).not.toMatch(/renew/i)
    expect(src).toMatch(/Post it again/)
  })
})
