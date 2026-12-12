import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Phase 4 S5: the Skills row shows the seeker's saved skills (what employers match on),
// not a hard-coded "Edit to review your selected skills". An unloaded list is unknown.

let skillsResult: { data: unknown; error: unknown } = { data: [], error: null }

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      const q: Record<string, unknown> = {}
      q.select = () => q
      q.eq = () => (table === 'seeker_skills' ? Promise.resolve(skillsResult) : q)
      q.single = () => Promise.resolve({ data: { id: 'sp1' }, error: null })
      return q
    },
  },
}))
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

import { SeekerProfile } from '@/pages/dashboard/seeker/SeekerProfile'

async function skillsValue() {
  render(
    <MemoryRouter>
      <SeekerProfile />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1, name: 'Your profile' })
  const dt = screen.getByText('Skills', { selector: 'dt' })
  return within(dt.parentElement as HTMLElement).getByRole('definition')
}

describe('SeekerProfile skills row (phase 4 S5)', () => {
  it('lists the saved skill names, sorted, from either join shape', async () => {
    skillsResult = {
      data: [{ skills: { name: 'Rotary milking' } }, { skills: [{ name: 'Calf rearing' }] }],
      error: null,
    }
    const dd = await skillsValue()
    await vi.waitFor(() => expect(dd.textContent).toBe('Calf rearing, Rotary milking'))
  })

  it('none saved reads "Not set"', async () => {
    skillsResult = { data: [], error: null }
    const dd = await skillsValue()
    await vi.waitFor(() => expect(dd.textContent).toBe('Not set'))
  })

  it('a failed load reads as unknown, never as "Not set"', async () => {
    skillsResult = { data: null, error: { message: 'boom' } }
    const dd = await skillsValue()
    await new Promise((r) => setTimeout(r, 0))
    expect(dd.textContent).toBe('Not loaded yet')
  })

  it('shares the seeker portal page-width rule (S14): left-aligned, no mx-auto', async () => {
    await skillsValue()
    const h1 = screen.getByRole('heading', { level: 1 })
    const page = h1.parentElement!.parentElement!
    expect(page.className).toMatch(/max-w-3xl/)
    expect(page.className).not.toMatch(/mx-auto/)
  })
})
