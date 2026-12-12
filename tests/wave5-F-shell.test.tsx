import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { useState } from 'react'

// Wave 5 ticket F: the employer shell (W5-shell-01..08) and SegmentedControl (W5-dashboard-18).

const auth = { session: { user: { id: 'e1', email: 'farm@example.com' } }, role: 'employer', signOut: vi.fn() }
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))

import { Nav } from '@/components/layout/Nav'
import { Sidebar } from '@/components/layout/Sidebar'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Select } from '@/components/ui/Select'

const at = (path: string, ui: React.ReactNode) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>)

const linksOf = (root: HTMLElement) =>
  within(root)
    .getAllByRole('link')
    .map((l) => [l.textContent, l.getAttribute('href')])

beforeEach(() => {
  auth.role = 'employer'
  auth.signOut.mockClear()
})

describe('employer nav', () => {
  it('sidebar lists Dashboard, Post a job and Verification, and lights Verification on its sub-pages', () => {
    at('/dashboard/employer/verification/documents', <Sidebar />)
    const nav = screen.getByRole('navigation', { name: 'Dashboard sections' })
    expect(linksOf(nav)).toEqual([
      ['Dashboard', '/dashboard/employer'],
      ['Post a job', '/jobs/new'],
      ['Verification', '/dashboard/employer/verification'],
    ])
    const current = within(nav)
      .getAllByRole('link')
      .filter((l) => l.getAttribute('aria-current') === 'page')
    expect(current.map((l) => l.textContent)).toEqual(['Verification'])
  })

  it('Dashboard is current only on the dashboard itself', () => {
    at('/dashboard/employer', <Sidebar />)
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Post a job' })).not.toHaveAttribute('aria-current')
  })

  it('Post a job is current on /jobs/new', () => {
    at('/jobs/new', <Sidebar />)
    expect(screen.getByRole('link', { name: 'Post a job' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
  })

  it('the mobile menu carries the same items as the sidebar (W5-shell-05)', async () => {
    const { unmount } = at('/dashboard/employer', <Sidebar />)
    const sidebar = linksOf(screen.getByRole('navigation', { name: 'Dashboard sections' }))
    unmount()
    at('/dashboard/employer', <Nav links={false} />)
    const toggle = screen.getByRole('button', { name: 'Open menu' })
    expect(toggle.className).toMatch(/\bh-11\b/)
    await userEvent.click(toggle)
    const menu = screen
      .getAllByRole('link')
      .filter((l) => sidebar.some(([label]) => label === l.textContent))
      .map((l) => [l.textContent, l.getAttribute('href')])
    expect(menu).toEqual(sidebar)
  })
})

describe('header', () => {
  it('avatar is a 44px disclosure: aria-expanded, Escape closes and returns focus', async () => {
    at('/dashboard/employer', <Nav links={false} />)
    const button = screen.getByRole('button', { name: 'User menu' })
    expect(button.className).toMatch(/\bh-11\b/)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  it('says "Sign out", not in danger red, in the avatar menu and the mobile menu (W5-shell-04)', async () => {
    at('/dashboard/employer', <Nav links={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const signOuts = screen.getAllByRole('button', { name: 'Sign out' })
    expect(signOuts).toHaveLength(2)
    expect(screen.queryByText('Sign Out')).toBeNull()
    for (const b of signOuts) expect(b.getAttribute('style') ?? '').not.toMatch(/danger/)
    await userEvent.click(signOuts[0])
    expect(auth.signOut).toHaveBeenCalledOnce()
  })

  it('no transition-all or font-semibold in the bar (W5-shell-06/07)', async () => {
    const { container } = at('/dashboard/employer', <Nav />)
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(container.innerHTML).not.toMatch(/transition-all|font-semibold|rgba\(/)
  })
})

function Segmented() {
  const [v, setV] = useState<'a' | 'b' | 'c'>('a')
  return (
    <SegmentedControl
      aria-label="Pick"
      value={v}
      onChange={setV}
      options={[
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Beta' },
        { value: 'c', label: 'Gamma' },
      ]}
    />
  )
}

describe('SegmentedControl (W5-dashboard-18)', () => {
  it('is one tab stop and arrow keys move and select, wrapping', async () => {
    render(<Segmented />)
    const [a, b, c] = screen.getAllByRole('radio')
    expect([a, b, c].map((r) => r.tabIndex)).toEqual([0, -1, -1])
    await userEvent.tab()
    expect(a).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(b).toHaveFocus()
    expect(b).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(c).toHaveFocus()
    expect(c).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{Home}')
    expect(a).toHaveAttribute('aria-checked', 'true')
  })

  it('segments are 44px pills', () => {
    render(<Segmented />)
    for (const r of screen.getAllByRole('radio')) expect(r.className).toMatch(/min-h-11.*rounded-full|rounded-full.*min-h-11/)
  })
})

describe('Select error text (W5-post-job-07)', () => {
  it('uses the AA-safe danger text token, not the fill', () => {
    render(<Select label="Region" options={[]} error="Pick a region" required />)
    expect(screen.getByText('Pick a region').className).toMatch(/text-danger-text-on-bg/)
  })
})

describe('employer Dashboard owns the per-job applicant pages', () => {
  it('lights Dashboard on /dashboard/employer/jobs/:id/applicants, not on verification', async () => {
    const { isNavItemActive } = await import('@/lib/seekerNav')
    const dash = { to: '/dashboard/employer', also: ['/dashboard/employer/jobs'] }
    expect(isNavItemActive(dash, '/dashboard/employer/jobs/abc/applicants')).toBe(true)
    expect(isNavItemActive(dash, '/dashboard/employer')).toBe(true)
    expect(isNavItemActive(dash, '/dashboard/employer/verification')).toBe(false)
  })
})
