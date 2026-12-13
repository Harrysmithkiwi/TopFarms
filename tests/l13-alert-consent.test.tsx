import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// L-13 · job-alert consent (Q29, Q47). Unticked by default, ticking writes true, and a
// profile with no consent field (every seeker before migration 111) reads false.

let profileRow: Record<string, unknown> | null = null
const updates: Record<string, unknown>[] = []

vi.mock('@/lib/supabase', () => {
  const q: Record<string, unknown> = {}
  q.select = () => q
  q.eq = () => q
  q.update = (payload: Record<string, unknown>) => {
    updates.push(payload)
    return q
  }
  q.single = () =>
    Promise.resolve(
      profileRow ? { data: profileRow, error: null } : { data: null, error: { code: 'PGRST116' } },
    )
  return { supabase: { from: () => q } }
})
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } } }) }))
vi.mock('@/hooks/useSeekerContact', () => ({
  useSeekerContact: () => ({
    firstName: '',
    lastName: '',
    phone: '',
    setFirstName: vi.fn(),
    setLastName: vi.fn(),
    setPhone: vi.fn(),
    loaded: true,
    save: vi.fn(),
  }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { SeekerStep6Visa } from '@/pages/onboarding/steps/SeekerStep6Visa'
import { SeekerProfile } from '@/pages/dashboard/seeker/SeekerProfile'

const LABEL = 'Email me when a new job matches me'

beforeEach(() => {
  updates.length = 0
})

describe('onboarding step 6 consent box', () => {
  it('renders unticked', () => {
    render(<SeekerStep6Visa onComplete={vi.fn()} showAlertConsent />)
    expect(screen.getByRole('checkbox', { name: LABEL })).not.toBeChecked()
  })

  it('ticking it writes true', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep6Visa onComplete={onComplete} showAlertConsent />)
    await userEvent.click(screen.getByRole('checkbox', { name: LABEL }))
    await userEvent.click(screen.getByRole('button', { name: 'Complete profile' }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    expect(onComplete.mock.calls[0][0]).toMatchObject({ job_alert_consent: true })
  })

  it('left unticked it writes false', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep6Visa onComplete={onComplete} showAlertConsent />)
    await userEvent.click(screen.getByRole('button', { name: 'Complete profile' }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    expect(onComplete.mock.calls[0][0]).toMatchObject({ job_alert_consent: false })
  })

  it('the profile editor visa form has no box and never sends consent', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep6Visa onComplete={onComplete} submitLabel="Save changes" />)
    expect(screen.queryByRole('checkbox', { name: LABEL })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    expect(onComplete.mock.calls[0][0]).not.toHaveProperty('job_alert_consent')
  })
})

describe('profile settings toggle', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <SeekerProfile />
      </MemoryRouter>,
    )

  it('an existing profile without the field reads false', async () => {
    profileRow = { id: 'sp1', region: 'Canterbury' } // no job_alert_consent key at all
    renderPage()
    expect(await screen.findByRole('switch', { name: LABEL })).not.toBeChecked()
  })

  it('turning it on writes true to seeker_profiles', async () => {
    profileRow = { id: 'sp1', job_alert_consent: false }
    renderPage()
    const sw = await screen.findByRole('switch', { name: LABEL })
    profileRow = { job_alert_consent: true } // what the update's .select().single() returns
    await userEvent.click(sw)
    await waitFor(() => expect(updates).toEqual([{ job_alert_consent: true }]))
    expect(sw).toBeChecked()
  })
})
