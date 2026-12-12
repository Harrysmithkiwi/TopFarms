import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { AudienceProvider } from '@/contexts/AudienceContext'
import { PublicShell } from '@/components/shell/PublicShell'
import { buttonClasses } from '@/components/ui/buttonClasses'

// Wave 2 ticket 01 — the public shell on concept C.
//
// tests/shell.test.tsx holds the v14 contract that must survive the port (link targets,
// role link sets, the avatar menu, the retired audience toggle). This file covers what the
// port ADDS: the cream ground, the skip link, the Menu disclosure, and the P2-1 sweep.
//
// Everything is driven through PublicShell, which is what a page actually renders.

const authState: {
  session: { user: { email: string } } | null
  role: 'employer' | 'seeker' | 'admin' | null
  signOut: ReturnType<typeof vi.fn>
  loading: boolean
} = { session: null, role: null, signOut: vi.fn(), loading: false }

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }))

function renderShell() {
  return render(
    <MemoryRouter>
      <AudienceProvider>
        <PublicShell>
          <h1>Page content</h1>
        </PublicShell>
      </AudienceProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  authState.session = null
  authState.role = null
  authState.signOut = vi.fn()
  sessionStorage.clear()
  // The Menu's open-only effect asks whether the viewport has crossed lg. jsdom has no
  // matchMedia, and a phone-width stub is the state the disclosure exists for.
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as never
})

describe('PublicShell: the ground and the main landmark', () => {
  it('paints the cream ground and keeps the v13 shell hooks', () => {
    const { container } = renderShell()
    const shell = container.querySelector('.v13-shell')
    expect(shell).toHaveClass('bg-bg')
    expect(shell).toHaveAttribute('data-aud', 'employer')
  })

  it('grows <main> so the footer sits at the bottom of a short page', () => {
    renderShell()
    expect(screen.getByRole('main')).toHaveClass('flex-1')
  })

  it('offers a skip link as the first focusable element, targeting #main', async () => {
    renderShell()
    const skip = screen.getByRole('link', { name: 'Skip to content' })
    expect(skip).toHaveAttribute('href', '#main')
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
    await userEvent.tab()
    expect(skip).toHaveFocus()
  })
})

// The nav pills are <Link>s and Button has no asChild, so they take their classes from a
// helper. Button calls the same helper, so asserting the two agree would pass by
// construction; what is worth holding is that the string IS the canon pill.
describe('buttonClasses', () => {
  it('is the canon pill: round, bold, 44px, with a visible focus ring', () => {
    const cls = buttonClasses()
    expect(cls).toContain('rounded-full')
    expect(cls).toContain('font-bold')
    expect(cls).toContain('h-11')
    expect(cls).toContain('focus-visible:outline-brand')
    expect(cls).toContain('motion-safe:active:scale-[0.97]')
    // Never outline-none: Tailwind v4 drops the focus-visible ring if it is present.
    expect(cls).not.toContain('outline-none')
  })

  it('carries the canon secondary, white on the strong border', () => {
    const cls = buttonClasses({ variant: 'outline' })
    expect(cls).toContain('border-border-strong')
    expect(cls).toContain('bg-surface')
  })

  it('lets a call site override the size it is given', () => {
    expect(buttonClasses({ size: 'md', className: 'md:h-11' })).not.toContain('md:h-10')
  })
})

function menuPanel() {
  const id = screen.getByRole('button', { name: /^(Menu|Close)$/ }).getAttribute('aria-controls')!
  return document.getElementById(id)!
}

describe('ShellNav: the Menu disclosure', () => {
  it('starts closed and names the panel it controls', () => {
    renderShell()
    const btn = screen.getByRole('button', { name: 'Menu' })
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    expect(menuPanel()).toHaveAttribute('hidden')
  })

  it('opens to the links and both actions', async () => {
    renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const btn = screen.getByRole('button', { name: 'Close' })
    expect(btn).toHaveAttribute('aria-expanded', 'true')
    const panel = within(menuPanel())
    expect(panel.getByText('Find work')).toHaveAttribute('href', '/jobs')
    expect(panel.getByText('For employers')).toHaveAttribute('href', '/for-employers')
    expect(panel.getByText('Pricing')).toHaveAttribute('href', '/pricing')
    expect(panel.getByText('Create a profile')).toHaveAttribute('href', '/signup?role=seeker')
    expect(panel.getByText('Post a job')).toHaveAttribute('href', '/signup?role=employer')
  })

  it('closes on Escape and returns focus to the button', async () => {
    renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    // Focus has to be INSIDE the panel or "focus returned" is vacuous: clicking the button
    // leaves focus on it already.
    within(menuPanel()).getByText('Pricing').focus()
    await userEvent.keyboard('{Escape}')
    const btn = screen.getByRole('button', { name: 'Menu' })
    expect(btn).toHaveAttribute('aria-expanded', 'false')
    expect(btn).toHaveFocus()
  })

  it('closes when a link in the panel is chosen', async () => {
    renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    await userEvent.click(within(menuPanel()).getByText('Pricing'))
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('ShellNav: signed in', () => {
  it('a seeker keeps the role links, a 44px avatar and Sign out', async () => {
    authState.session = { user: { email: 'shepherd@example.com' } }
    authState.role = 'seeker'
    renderShell()
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getByText('Find work')).toHaveAttribute('href', '/jobs')
    expect(nav.getByText('Applications')).toBeInTheDocument()
    expect(nav.getByText('Saved')).toBeInTheDocument()
    expect(nav.queryByText('Create a profile')).not.toBeInTheDocument()
    const avatar = screen.getByRole('button', { name: 'User menu' })
    expect(avatar).toHaveTextContent('S')
    expect(avatar).toHaveClass('h-11', 'w-11')
    await userEvent.click(avatar)
    await userEvent.click(screen.getByText('Sign out'))
    expect(authState.signOut).toHaveBeenCalledOnce()
  })

  it('an employer keeps the Dashboard link in the nav and the avatar menu', async () => {
    authState.session = { user: { email: 'farm@example.com' } }
    authState.role = 'employer'
    renderShell()
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getByText('Dashboard')).toHaveAttribute('href', '/dashboard/employer')
    await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
    expect(nav.getAllByText('Dashboard')).toHaveLength(2)
  })

  it('offers the role links through the Menu panel on a phone', async () => {
    authState.session = { user: { email: 'farm@example.com' } }
    authState.role = 'employer'
    renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(within(menuPanel()).getByText('Dashboard')).toHaveAttribute(
      'href',
      '/dashboard/employer',
    )
    expect(within(menuPanel()).queryByText('Post a job')).not.toBeInTheDocument()
  })
})

describe('the chrome carries no New Zealand positioning (P2-1)', () => {
  it.each([null, 'seeker', 'employer'] as const)('signed in as %s', async (role) => {
    if (role) authState.session = { user: { email: 'a@example.com' } }
    authState.role = role
    const { container } = renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(container.textContent).not.toMatch(/New Zealand|NZ\b/)
  })
})
