import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'

// Wave 3 ticket 01: the wizard chrome. The steps are stubbed to one button each so the test
// holds the shell (guard, title, session), not the forms other tickets are rewriting.

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({ supabase: { from: fromMock, rpc: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'u1' } }, role: 'employer' }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

function stub(name: string) {
  return {
    [name]: ({ onComplete }: { onComplete?: (d: object) => void }) => (
      <button type="button" onClick={() => onComplete?.({})}>
        {name}
      </button>
    ),
  }
}
vi.mock('@/pages/onboarding/steps/Step1FarmType', () => stub('Step1FarmType'))
vi.mock('@/pages/onboarding/steps/Step2FarmDetails', () => stub('Step2FarmDetails'))
vi.mock('@/pages/onboarding/steps/Step3Culture', () => stub('Step3Culture'))
vi.mock('@/pages/onboarding/steps/Step7Preview', () => stub('Step7Preview'))
// Step 8 finalises on mount; a stub that does not keeps the done-title test to one read.
vi.mock('@/pages/onboarding/steps/Step8Complete', () => ({ Step8Complete: () => null }))

import { EmployerOnboarding } from '@/pages/onboarding/EmployerOnboarding'
import { isSessionExpiredError } from '@/hooks/useWizard'

function mockLoad(row: object | null) {
  const single = vi
    .fn()
    .mockResolvedValue(
      row ? { data: row, error: null } : { data: null, error: { code: 'PGRST116' } },
    )
  return { select: () => ({ eq: () => ({ single }) }) }
}

function renderWizard() {
  return render(
    <MemoryRouter>
      <EmployerOnboarding />
    </MemoryRouter>,
  )
}

beforeEach(() => fromMock.mockReset())

describe('wizard chrome', () => {
  it('ignores a second Continue while the first save is in flight', async () => {
    let finish!: (v: { error: null }) => void
    const upsert = vi.fn(() => new Promise((r) => (finish = r)))
    fromMock.mockReturnValue({ ...mockLoad(null), upsert })

    renderWizard()
    const cont = await screen.findByRole('button', { name: 'Step1FarmType' })
    fireEvent.click(cont)
    fireEvent.click(cont)
    expect(upsert).toHaveBeenCalledTimes(1)

    finish({ error: null })
    // One step forward, not two.
    expect(await screen.findByRole('button', { name: 'Step2FarmDetails' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Step3Culture' })).toBeNull()
  })

  it('says the profile is done on the last step, in the h1 and the document title', async () => {
    fromMock.mockReturnValue(mockLoad({ onboarding_step: 7, onboarding_complete: false }))
    renderWizard()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your farm profile is ready' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Your farm profile is ready | TopFarms'))
  })

  it('reopens a finished profile on the preview to edit, not on the completion screen', async () => {
    fromMock.mockReturnValue(mockLoad({ onboarding_step: 8, onboarding_complete: true }))
    renderWizard()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Edit your farm profile' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Step7Preview' })).toBeInTheDocument()
  })

  it('shows "Sign in again" when a save fails on an expired session', async () => {
    const upsert = vi
      .fn()
      .mockResolvedValue({ error: { code: 'PGRST303', message: 'JWT expired' } })
    fromMock.mockReturnValue({ ...mockLoad(null), upsert })
    renderWizard()
    fireEvent.click(await screen.findByRole('button', { name: 'Step1FarmType' }))
    expect(await screen.findByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(isSessionExpiredError({ code: '23505', message: 'duplicate key' })).toBe(false)
  })
})
