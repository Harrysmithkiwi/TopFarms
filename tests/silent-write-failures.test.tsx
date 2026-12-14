/**
 * Writes that used to report success when they failed (site-trust audit, 2026-12-14).
 * supabase-js resolves with { error } instead of throwing, so each of these has to read it.
 *
 * - useSavedJobs: a refused save/unsave reverts the heart and says so.
 * - useSeekerContact: a failed ensure-row upsert is returned, not followed by an update
 *   that matches nothing and "succeeds".
 * - EmployerDashboard duplicate: a failed job_skills copy is told to the employer.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, renderHook, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

type Result = { data: unknown; error: unknown }

const h = vi.hoisted(() => ({
  // Keyed `table.op`; each call takes the next queued result (the last one repeats).
  results: {} as Record<string, Result[]>,
  calls: [] as string[],
}))

function next(key: string): Promise<Result> {
  h.calls.push(key)
  const q = h.results[key] ?? [{ data: [], error: null }]
  return Promise.resolve(q.length > 1 ? q.shift()! : q[0])
}

vi.mock('@/lib/supabase', () => {
  function chain(table: string) {
    let op = 'select'
    const c: Record<string, unknown> = {}
    for (const m of ['eq', 'in', 'order', 'limit']) c[m] = () => c
    for (const m of ['select', 'insert', 'update', 'upsert', 'delete'])
      c[m] = () => {
        // A trailing .select() after a write keeps the write's key.
        if (m !== 'select' || op === 'select') op = m
        return c
      }
    c.single = () => next(`${table}.${op}`)
    c.maybeSingle = () => next(`${table}.${op}`)
    c.then = (res: (r: Result) => unknown, rej: (e: unknown) => unknown) =>
      next(`${table}.${op}`).then(res, rej)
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
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }))
vi.mock('sonner', () => ({ toast }))
const navigate = vi.hoisted(() => vi.fn())
vi.mock('react-router', async (orig) => ({
  ...(await orig<typeof import('react-router')>()),
  useNavigate: () => navigate,
}))
vi.mock('@/hooks/useAuth', () => {
  const auth = {
    session: { user: { id: 'u-1', email: 'a@example.com' } },
    role: 'employer',
    loading: false,
  }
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

import { useSavedJobs } from '@/hooks/useSavedJobs'
import { useSeekerContact } from '@/hooks/useSeekerContact'
import { EmployerDashboard } from '@/pages/dashboard/EmployerDashboard'

const DENIED = { data: null, error: { code: '42501', message: 'permission denied' } }

beforeEach(() => {
  h.results = {}
  h.calls = []
  vi.clearAllMocks()
})

describe('useSavedJobs', () => {
  it('reverts the optimistic save and says so when the insert is refused', async () => {
    h.results['saved_jobs.select'] = [{ data: [], error: null }]
    h.results['saved_jobs.insert'] = [DENIED]
    const { result } = renderHook(() => useSavedJobs('u-1'))
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(() => result.current.toggleSave('job-1'))

    expect(result.current.isSaved('job-1')).toBe(false)
    expect(toast.error).toHaveBeenCalledOnce()
  })

  it('restores the saved state when the delete is refused', async () => {
    h.results['saved_jobs.select'] = [{ data: [{ job_id: 'job-1' }], error: null }]
    h.results['saved_jobs.delete'] = [DENIED]
    const { result } = renderHook(() => useSavedJobs('u-1'))
    await waitFor(() => expect(result.current.isSaved('job-1')).toBe(true))

    await act(() => result.current.toggleSave('job-1'))

    expect(result.current.isSaved('job-1')).toBe(true)
    expect(toast.error).toHaveBeenCalledOnce()
  })
})

describe('useSeekerContact', () => {
  it('returns the upsert error and never runs an update that would match nothing', async () => {
    h.results['seeker_contacts.select'] = [{ data: null, error: null }]
    h.results['seeker_contacts.upsert'] = [DENIED]
    const { result } = renderHook(() => useSeekerContact())
    await waitFor(() => expect(result.current.loaded).toBe(true))
    act(() => result.current.setFirstName('Aroha'))

    let out: Awaited<ReturnType<typeof result.current.save>> = null
    await act(async () => {
      out = await result.current.save()
    })

    expect(out).toEqual({ error: DENIED.error })
    expect(h.calls).not.toContain('seeker_contacts.update')
  })
})

describe('EmployerDashboard duplicate', () => {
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
    views_count: 3,
  }

  it('tells the employer the skills did not copy instead of a plain success', async () => {
    h.results['employer_profiles.select'] = [PROFILE]
    h.results['jobs.select'] = [{ data: [JOB], error: null }, { data: JOB, error: null }]
    h.results['jobs.insert'] = [{ data: { id: 'job-2' }, error: null }]
    h.results['applications.select'] = [{ data: [], error: null }]
    h.results['job_skills.select'] = [
      { data: [{ skill_id: 's-1', requirement_level: 'required' }], error: null },
    ]
    h.results['job_skills.insert'] = [DENIED]

    render(
      <MemoryRouter>
        <EmployerDashboard />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: /duplicate/i }))

    await waitFor(() => expect(toast.warning).toHaveBeenCalledOnce())
    expect(toast.warning.mock.calls[0][0]).toMatch(/skills did not copy/)
    expect(toast.success).not.toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('/jobs/job-2/edit')
  })
})
