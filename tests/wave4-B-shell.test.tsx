import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Wave 4 ticket B (shell): nested-route active state, AccessDenied's CTA, skip link.

const authState = { session: { user: { id: 's1' } }, role: 'seeker', signOut: vi.fn() }
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }))
// Nav pulls in auth-adjacent context we don't need here; DashboardLayout's own markup is the subject.
vi.mock('@/components/layout/Nav', () => ({ Nav: () => null }))

import { Sidebar } from '@/components/layout/Sidebar'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { AccessDenied } from '@/components/layout/AccessDenied'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { isNavItemActive } from '@/lib/seekerNav'

function at(path: string, ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>)
}

describe('seeker nav active state (W4-shell-01, W4-saved-05)', () => {
  it('Saved is the current page on /dashboard/seeker/saved-searches, in the sidebar', () => {
    at('/dashboard/seeker/saved-searches', <Sidebar />)
    const nav = screen.getByRole('navigation', { name: 'Dashboard sections' })
    expect(within(nav).getByRole('link', { name: 'Saved' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('Saved is the current page on /dashboard/seeker/saved-searches, in the bottom bar', () => {
    at('/dashboard/seeker/saved-searches', <MobileBottomNav />)
    const nav = screen.getByRole('navigation', { name: 'Quick links' })
    expect(within(nav).getByRole('link', { name: 'Saved' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getAllByRole('link').filter((l) => l.getAttribute('aria-current'))).toHaveLength(1)
  })

  it('matches whole segments: Home only on the root, prefixes never leak', () => {
    const saved = { to: '/dashboard/seeker/saved' }
    const home = { to: '/dashboard/seeker' }
    expect(isNavItemActive(home, '/dashboard/seeker')).toBe(true)
    expect(isNavItemActive(home, '/dashboard/seeker/profile')).toBe(false)
    expect(isNavItemActive(saved, '/dashboard/seeker/saved-searches')).toBe(false) // no `also`
    expect(isNavItemActive({ to: '/jobs' }, '/jobs/abc')).toBe(true)
    expect(isNavItemActive({ to: '/dashboard/employer' }, '/dashboard/employer/verification')).toBe(false)
  })

  it('bottom-bar labels are at least 12px and the active one is bold', () => {
    at('/dashboard/seeker/applications', <MobileBottomNav />)
    const active = screen.getByRole('link', { name: 'Applications' })
    expect(active.className).toContain('text-[12px]')
    expect(active.className).toContain('font-bold')
    expect(active.className).not.toMatch(/text-micro|font-semibold/)
  })
})

describe('AccessDenied (W4-shell-06)', () => {
  it('the CTA is the shared pill and goes to the right dashboard', () => {
    at('/dashboard/employer', <AccessDenied requiredRole="employer" role="seeker" />)
    const cta = screen.getByRole('link', { name: 'Back to your dashboard' })
    expect(cta).toHaveAttribute('href', '/dashboard/seeker')
    expect(cta.className).toContain('rounded-full')
    expect(cta.className).toContain('font-bold')
    expect(cta.className).not.toContain('rounded-8')
    expect(cta).not.toHaveAttribute('style')
    expect(screen.getByRole('heading', { level: 1, name: 'Access denied' })).toBeInTheDocument()
  })
})

describe('DashboardLayout skip link', () => {
  it('targets the main landmark', () => {
    at('/dashboard/seeker', <DashboardLayout>content</DashboardLayout>)
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })
})
