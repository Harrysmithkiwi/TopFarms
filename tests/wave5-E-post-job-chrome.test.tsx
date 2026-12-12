import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { ReactNode } from 'react'

// Wave 5 ticket E: the post-a-job wizard chrome (PostJob.tsx). Steps are stubbed to one button
// each so the test holds the shell: double-submit guard, title, expired session, and the edit
// load that used to fall through to an empty form bound to someone else's job id.

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({ supabase: { from: fromMock, rpc: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => {
  const auth = { session: { user: { id: 'u1' } }, role: 'employer' }
  return { useAuth: () => auth }
})
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/ui/LivePreviewSidebar', () => ({ LivePreviewSidebar: () => null }))

function stub(name: string) {
  return {
    [name]: ({ onComplete }: { onComplete?: (d: object) => void }) => (
      <button
        type="button"
        onClick={() => onComplete?.({ title: 'Herd manager', sector: 'dairy' })}
      >
        {name}
      </button>
    ),
  }
}
vi.mock('@/pages/jobs/steps/JobStep1Basics', () => stub('JobStep1Basics'))
vi.mock('@/pages/jobs/steps/JobStep2FarmDetails', () => stub('JobStep2FarmDetails'))
vi.mock('@/pages/jobs/steps/JobStep3Skills', () => stub('JobStep3Skills'))

import { PostJob } from '@/pages/jobs/PostJob'

const PROFILE = { id: 'ep1', onboarding_complete: true, onboarding_step: 8, region: 'Waikato' }

/** employer_profiles answers with PROFILE; jobs answers with `job` and records writes. */
function mockDb(job: { data: object | null; error: object | null }, insert = vi.fn()) {
  fromMock.mockImplementation((table: string) => {
    if (table === 'employer_profiles') {
      return {
        select: () => ({
          eq: () => ({ single: () => Promise.resolve({ data: PROFILE, error: null }) }),
        }),
      }
    }
    return {
      select: () => ({ eq: () => ({ eq: () => ({ single: () => Promise.resolve(job) }) }) }),
      insert,
    }
  })
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/jobs/new" element={<PostJob />} />
        <Route path="/jobs/:id/edit" element={<PostJob />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => fromMock.mockReset())

describe('post a job: wizard chrome', () => {
  it('titles the page "Post a job" in Display M', async () => {
    mockDb({ data: null, error: null })
    renderAt('/jobs/new')
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Post a job' })
    expect(h1.className).toContain('text-display-m')
    expect(h1.className).toContain('font-black')
  })

  it('creates one draft, not two, when step 1 is clicked twice', async () => {
    let finish!: (v: object) => void
    const insert = vi.fn(() => ({
      select: () => ({ single: () => new Promise((r) => (finish = r)) }),
    }))
    mockDb({ data: null, error: null }, insert)
    renderAt('/jobs/new')

    const cont = await screen.findByRole('button', { name: 'JobStep1Basics' })
    fireEvent.click(cont)
    fireEvent.click(cont)
    expect(insert).toHaveBeenCalledTimes(1)

    finish({ data: { id: 'j1' }, error: null })
    expect(await screen.findByRole('button', { name: 'JobStep2FarmDetails' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'JobStep3Skills' })).toBeNull()
  })

  it('shows "Sign in again" when the draft insert fails on an expired session', async () => {
    const insert = vi.fn(() => ({
      select: () => ({
        single: () =>
          Promise.resolve({ data: null, error: { code: 'PGRST303', message: 'JWT expired' } }),
      }),
    }))
    mockDb({ data: null, error: null }, insert)
    renderAt('/jobs/new')
    fireEvent.click(await screen.findByRole('button', { name: 'JobStep1Basics' }))
    expect(await screen.findByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it("shows a not-found view, not an empty form, for a job that is not this employer's", async () => {
    mockDb({ data: null, error: { code: 'PGRST116' } })
    renderAt('/jobs/someone-elses/edit')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We could not find this listing' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'JobStep1Basics' })).toBeNull()
  })

  it('shows a retry, not an empty form, when the edit load fails', async () => {
    mockDb({ data: null, error: { code: '500', message: 'boom' } })
    renderAt('/jobs/j1/edit')
    const retry = await screen.findByRole('button', { name: /try again|retry/i })
    expect(screen.queryByRole('button', { name: 'JobStep1Basics' })).toBeNull()

    mockDb({ data: { id: 'j1', title: 'Herd manager', sector: 'dairy' }, error: null })
    fireEvent.click(retry)
    // A loaded draft with basics resumes at step 2, titled as an edit.
    expect(await screen.findByRole('button', { name: 'JobStep2FarmDetails' })).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Edit your listing' }),
      ).toBeInTheDocument(),
    )
  })
})
