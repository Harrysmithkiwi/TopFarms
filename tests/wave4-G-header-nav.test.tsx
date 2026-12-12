import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Wave 4 capture review: on desktop the header repeated the Sidebar's links, and its
// NavLink prefix match lit "Home" on every seeker page (two current items at once).

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 's1', email: 'a@b.c' } }, role: 'seeker', signOut: vi.fn() }),
}))

import { Nav } from '@/components/layout/Nav'

const at = (path: string, ui: React.ReactNode) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>)

describe('header nav', () => {
  it('drops its link row when the Sidebar is the nav', () => {
    at('/dashboard/seeker/documents', <Nav links={false} />)
    expect(screen.queryByRole('link', { name: 'Documents' })).toBeNull()
  })

  it('marks exactly one current link, never Home on a sub-page', () => {
    at('/dashboard/seeker/documents', <Nav />)
    const current = screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page')
    expect(current.map((l) => l.textContent)).toEqual(['Documents'])
  })
})
