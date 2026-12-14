/**
 * Applying from a Find work card (architecture review, 14 Dec 2026).
 *
 * 1. The card kept showing "Apply" after a successful apply until the page reloaded, because
 *    useAppliedStatuses reads once per job list.
 * 2. useSeekerProfileId is null while it loads and after a failed lookup, not only when there is
 *    no profile. Refusing on null told a worker with a profile to "Complete your profile".
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const { fromMock, auth, applyToJob, toastError } = vi.hoisted(() => {
  const job = {
    id: 'job-1', title: 'Herd Manager', region: 'Waikato', status: 'active',
    created_at: new Date().toISOString(),
    employer_profiles: { id: 'emp-1', farm_name: 'A farm', region: 'Waikato' },
  }
  const resultFor = (table: string) =>
    table === 'seeker_profiles'
      ? { data: { id: 'seeker-1' }, error: null }
      : table === 'jobs'
        ? { data: [job], count: 1, error: null }
        : { data: [], count: 0, error: null }
  const builderFor = (table: string) => {
    const b: Record<string, unknown> = {}
    for (const m of [
      'select', 'eq', 'in', 'range', 'order', 'ilike', 'overlaps', 'gte', 'lte', 'or',
      'single', 'maybeSingle', 'limit', 'not', 'is',
    ]) b[m] = () => b
    b.then = (resolve: (v: unknown) => unknown) => Promise.resolve(resultFor(table)).then(resolve)
    return b
  }
  return {
    fromMock: vi.fn((table: string) => builderFor(table)),
    auth: { session: { user: { id: 'user-1' } }, role: 'seeker', loading: false },
    applyToJob: vi.fn(async () => 'applied'),
    toastError: vi.fn(),
  }
})

vi.mock('@/lib/supabase', () => ({
  supabase: { from: fromMock, rpc: vi.fn(async () => ({ data: [], error: null })) },
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
// The hook has not resolved yet: the case that used to refuse a worker who has a profile.
vi.mock('@/hooks/useSeekerProfileId', () => ({ useSeekerProfileId: () => null }))
vi.mock('@/hooks/useAppliedStatuses', () => ({ useAppliedStatuses: () => new Map() }))
vi.mock('@/lib/seekerApplications', () => ({ applyToJob }))
vi.mock('sonner', async (orig) => ({
  ...(await orig<typeof import('sonner')>()),
  toast: Object.assign(vi.fn(), { error: toastError, success: vi.fn(), info: vi.fn() }),
}))

import { JobSearch } from '@/pages/jobs/JobSearch'

beforeEach(() => vi.clearAllMocks())

describe('applying from a Find work card', () => {
  it('looks the profile up when the hook has not, applies, and shows Applied at once', async () => {
    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <JobSearch />
      </MemoryRouter>,
    )
    const [title] = await screen.findAllByRole('button', { name: 'Herd Manager' })
    fireEvent.click(title)
    const [tab] = await screen.findAllByRole('tab', { name: 'Apply' })
    fireEvent.click(tab)
    const [submit] = await screen.findAllByRole('button', { name: 'Apply' })
    fireEvent.click(submit)

    await waitFor(() => expect(applyToJob).toHaveBeenCalledWith('job-1', 'seeker-1', ''))
    expect(toastError).not.toHaveBeenCalledWith('Complete your profile before applying')
    expect((await screen.findAllByText('Applied')).length).toBeGreaterThan(0)
  })
})
