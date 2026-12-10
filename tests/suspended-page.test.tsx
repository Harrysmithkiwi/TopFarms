import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router'
import { Suspended } from '@/pages/auth/Suspended'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}))

const signOutMock = vi.fn().mockResolvedValue(undefined)

// W1-suspended-02 needs the session to vary, so the hook's return is assembled per test
// instead of frozen in the factory. The default is what the original mock pinned: a
// signed-in, suspended seeker with the session already loaded.
const auth = {
  session: null as { user: { id: string } } | null,
  loading: false,
}

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: auth.session,
    role: 'seeker',
    isActive: false,
    loading: auth.loading,
    signUpWithRole: vi.fn(),
    signIn: vi.fn(),
    signOut: signOutMock,
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    refreshRole: vi.fn(),
  }),
}))

beforeEach(() => {
  auth.session = { user: { id: 's1' } }
  auth.loading = false
})

/** Routed, so a redirect out of the page is observable rather than inferred. */
function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/suspended']}>
      <Routes>
        <Route path="/suspended" element={<Suspended />} />
        <Route path="/login" element={<p>Log in page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SuspendedPage (Phase 21 Wave 3)', () => {
  it('renders "Your account has been suspended" message verbatim', () => {
    renderPage()
    expect(screen.getByText(/Your account has been suspended/)).toBeInTheDocument()
  })

  it('renders hello@topfarms.co.nz as a mailto link', () => {
    renderPage()
    const link = screen.getByRole('link', { name: /hello@topfarms.co.nz/i })
    expect(link).toHaveAttribute('href', 'mailto:hello@topfarms.co.nz')
  })

  it('renders Sign out button that calls signOut and navigates to /login', async () => {
    const user = userEvent.setup()
    renderPage()
    const button = screen.getByRole('button', { name: /sign out/i })
    expect(button).toBeInTheDocument()
    await user.click(button)
    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1))
  })

  it('does NOT render any links into authenticated app surfaces', () => {
    renderPage()
    // No anchor to /dashboard/*, /admin, /jobs/new, /onboarding/*
    const links = screen.queryAllByRole('link')
    for (const link of links) {
      const href = link.getAttribute('href') ?? ''
      expect(href).not.toMatch(/^\/(dashboard|admin|jobs|onboarding)/)
    }
  })
})

// W1-suspended-02 — the page told anyone it found that their account was suspended.
//
// /suspended is registered outside ProtectedRoute, so it has no guard above it. A
// signed-out visitor who typed the URL, or who followed a stale link, was shown "Account
// suspended" and a Sign out button for a session that did not exist. The page now reads the
// session it depends on: it waits while that read is in flight, and sends a visitor with no
// session to log in.
describe('Suspended — the unauthorised and loading states', () => {
  it('sends a signed-out visitor to log in', async () => {
    auth.session = null

    renderPage()

    await waitFor(() => expect(screen.getByText('Log in page')).toBeInTheDocument())
    expect(screen.queryByText(/Your account has been suspended/)).not.toBeInTheDocument()
  })

  it('waits for the session read rather than redirecting on a hard refresh', () => {
    // The order matters: on a reload the session is null until the read resolves, so
    // redirecting on a falsy session alone would bounce a genuinely suspended user to login.
    auth.session = null
    auth.loading = true

    renderPage()

    expect(screen.queryByText('Log in page')).not.toBeInTheDocument()
    expect(screen.queryByText(/Your account has been suspended/)).not.toBeInTheDocument()
    // The heading is the message too, so it must not run ahead of the read either.
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toMatch(/suspended/i)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('does not put "suspended" in the tab title before the session is known', async () => {
    auth.session = null
    auth.loading = true

    renderPage()

    await waitFor(() => expect(document.title).toMatch(/checking/i))
    expect(document.title).not.toMatch(/suspended/i)
  })

  it('sets its own document title', async () => {
    renderPage()
    await waitFor(() => expect(document.title).toMatch(/suspended/i))
  })
})
