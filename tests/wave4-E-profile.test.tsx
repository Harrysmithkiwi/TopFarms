import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Wave 4 ticket E (W4-prof-01/07/08): unknowns never render as knowns, and the summary
// reads like a person wrote it.

let profileRow: Record<string, unknown> | null = null
let contactLoaded = false

vi.mock('@/lib/supabase', () => {
  const q: Record<string, unknown> = {}
  q.select = () => q
  q.eq = () => q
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
    loaded: contactLoaded,
    save: vi.fn(),
  }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { SeekerProfile } from '@/pages/dashboard/seeker/SeekerProfile'

const renderPage = () =>
  render(
    <MemoryRouter>
      <SeekerProfile />
    </MemoryRouter>,
  )

function rowValue(label: string) {
  const dt = screen.getByText(label, { selector: 'dt' })
  return within(dt.parentElement as HTMLElement).getByRole('definition').textContent
}

describe('SeekerProfile summary (W4-prof-01/07/08)', () => {
  it('announces a skeleton while loading, then shows a Display M h1', async () => {
    profileRow = { id: 'sp1', years_experience: 1, accommodation_needed: null }
    renderPage()
    expect(screen.getByRole('status')).toHaveTextContent(/loading your profile/i)
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Your profile' })
    expect(h1.className).toMatch(/font-black/)
    expect(h1.className).toMatch(/text-display-m/)
  })

  it('contact not yet loaded reads as unknown, not "Not set"', async () => {
    profileRow = { id: 'sp1' }
    contactLoaded = false
    renderPage()
    await screen.findByRole('heading', { level: 1 })
    expect(rowValue('Name')).toBe('Not loaded yet')
    expect(rowValue('Phone')).toBe('Not loaded yet')
  })

  it('unanswered accommodation is "Not set" and one year is singular', async () => {
    profileRow = { id: 'sp1', years_experience: 1, accommodation_needed: null }
    contactLoaded = true
    renderPage()
    await screen.findByRole('heading', { level: 1 })
    expect(rowValue('Accommodation needed')).toBe('Not set')
    expect(rowValue('Years farming')).toBe('1 year')
    expect(rowValue('Name')).toBe('Not set')
  })

  it('the no-profile CTA is a link, not a button nested in a link', async () => {
    profileRow = null
    renderPage()
    const link = await screen.findByRole('link', { name: /set up your profile/i })
    expect(link.querySelector('button')).toBeNull()
  })
})
