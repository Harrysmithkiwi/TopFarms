/**
 * Wave 1 ticket 02 — AuthLayout is concept C's door, continued.
 *
 * Driven through the layout's own interface, which is what every auth page uses: title,
 * subtitle, role, children. The rows this covers are W1-login-01..09, 19, 20.
 *
 * Two assertions are deliberately NOT behavioural, and both exist because jsdom applies no
 * stylesheet, so "the door is straw" and "the copy rises once" have no observable render:
 *   - `data-role` on the root is the contract the ticket names for the ground swap.
 *   - the rise class is the only way to see that a role change does not start a second
 *     authored moment. The nodes are still found by their copy, not by a test hook.
 * Everything else asserts text, roles and links.
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AuthLayout } from '@/components/layout/AuthLayout'

function renderLayout(props: Partial<Parameters<typeof AuthLayout>[0]> = {}) {
  return render(
    <MemoryRouter>
      <AuthLayout title="Welcome back" {...props}>
        <form aria-label="Log in">
          <input aria-label="Email" />
        </form>
      </AuthLayout>
    </MemoryRouter>,
  )
}

describe('AuthLayout: the door', () => {
  it('is a labelled complementary landmark', () => {
    renderLayout()
    expect(screen.getByRole('complementary')).toHaveAccessibleName()
  })

  it('shows the no-role promise when no role is known', () => {
    renderLayout()
    expect(screen.getByRole('complementary')).toHaveTextContent(
      'The right people. The right farm.',
    )
  })

  it('carries the seeker promise and the real onboarding steps', () => {
    renderLayout({ role: 'seeker' })
    const door = screen.getByRole('complementary')
    expect(door).toHaveTextContent('I’m looking for work')
    expect(door).toHaveTextContent('Build your profile now and apply the day a farm posts.')
    expect(door).toHaveTextContent('What you’ll add next')
    expect(door).toHaveTextContent('Visa')
    expect(door).toHaveTextContent('Then farms that post a job that fits can see you.')
  })

  it('carries the employer promise and keeps onboarding’s Preview step', () => {
    renderLayout({ role: 'employer' })
    const door = screen.getByRole('complementary')
    expect(door).toHaveTextContent('I’m looking for staff')
    expect(door).toHaveTextContent(
      'Post the job free and meet people whose experience fits your farm.',
    )
    expect(door).toHaveTextContent('Preview')
    expect(door).toHaveTextContent('Then post your first job. Listing is free.')
  })

  it('marks the role on the root so the ground can swap', () => {
    const { container, rerender } = renderLayout({ role: null })
    expect(container.firstElementChild).toHaveAttribute('data-role', 'none')
    rerender(
      <MemoryRouter>
        <AuthLayout title="Welcome back" role="employer">
          <form aria-label="Log in" />
        </AuthLayout>
      </MemoryRouter>,
    )
    expect(container.firstElementChild).toHaveAttribute('data-role', 'employer')
  })
})

describe('AuthLayout: copy that is not allowed on the surface', () => {
  for (const role of [null, 'seeker', 'employer'] as const) {
    it(`says nothing about New Zealand for role ${role ?? 'none'} (P2-1)`, () => {
      const { container } = renderLayout({ role })
      expect(container.textContent).not.toMatch(/New Zealand|NZ /)
    })

    it(`quotes no statistic for role ${role ?? 'none'}`, () => {
      renderLayout({ role })
      const door = screen.getByRole('complementary')
      // The retired stat row was "16 NZ regions covered" / "5 Farm sectors" / "Free".
      expect(door.textContent).not.toMatch(/\d/)
      expect(door).not.toHaveTextContent(/regions|sectors/i)
    })
  }
})

describe('AuthLayout: wordmark and heading order', () => {
  it('has exactly one wordmark and it links home', () => {
    renderLayout()
    const home = screen.getByRole('link', { name: 'TopFarms home' })
    expect(home).toHaveAttribute('href', '/')
    expect(screen.getAllByRole('link', { name: 'TopFarms home' })).toHaveLength(1)
  })

  it('puts the page h1 first, so the door promise is not a heading', () => {
    renderLayout({ role: 'employer', title: 'Create your account' })
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
    expect(headings[0]?.tagName).toBe('H1')
    expect(headings[0]).toHaveTextContent('Create your account')
  })

  it('renders the title inside the form column, not the door', () => {
    renderLayout({ title: 'Set new password' })
    const door = screen.getByRole('complementary')
    expect(door).not.toHaveTextContent('Set new password')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Set new password')
  })
})

describe('AuthLayout: the authored moment runs once', () => {
  it('does not re-run the rise when the role changes', () => {
    const { rerender } = renderLayout({ role: null })
    const promiseBefore = screen.getByText('The right people. The right farm.')
    expect(promiseBefore).toHaveClass('motion-rise')

    rerender(
      <MemoryRouter>
        <AuthLayout title="Create your account" role="seeker">
          <form aria-label="Sign up" />
        </AuthLayout>
      </MemoryRouter>,
    )

    // The promise is the same node carrying new copy, so the browser never restarts tf-rise.
    expect(screen.getByText('Build your profile now and apply the day a farm posts.')).toBe(
      promiseBefore,
    )
    // The copy that only appears once a role is known must not rise on arrival.
    expect(screen.getByText('I’m looking for work')).not.toHaveClass('motion-rise')
  })

  it('rises the role copy when the page loads with a role already set', () => {
    renderLayout({ role: 'seeker' })
    expect(screen.getByText('I’m looking for work')).toHaveClass('motion-rise')
  })
})

describe('UAT 14 Dec: no door yet', () => {
  it('names both doors so a typed /signup panel is not empty', () => {
    renderLayout()
    expect(screen.getByText('I’m looking for work')).toBeInTheDocument()
    expect(screen.getByText('I’m looking for staff')).toBeInTheDocument()
  })
  it('drops the two-door list once a door is known', () => {
    renderLayout({ role: 'seeker' })
    expect(screen.queryByText('I’m looking for staff')).toBeNull()
  })
})
