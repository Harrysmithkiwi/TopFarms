import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router'

// Mock supabase first so transitive imports inside SUT chain don't try to hit network.
// Mirrors tests/admin-protected-route.test.tsx mock pattern.
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signInWithPassword: vi.fn(),
    },
    from: vi.fn(),
    rpc: vi.fn(),
  },
}))

vi.mock('@/hooks/useAuth', () => ({ useAuth: vi.fn() }))

import { useAuth } from '@/hooks/useAuth'
import { AdminGate } from '@/pages/admin/AdminLoginPage'

type MockOpts = {
  session: any
  role: 'employer' | 'seeker' | 'admin' | null
  loading: boolean
}

// Module-level so submit tests can assert the args signIn was called with.
const signInMock = vi.fn()

function mockAuth(opts: MockOpts) {
  signInMock.mockResolvedValue({ data: {}, error: null })
  vi.mocked(useAuth).mockReturnValue({
    session: opts.session,
    role: opts.role,
    loading: opts.loading,
    signUpWithRole: vi.fn(),
    signIn: signInMock,
    signOut: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    refreshRole: vi.fn(),
  } as any)
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AdminGate hybrid route', () => {
  it('shows spinner when loading', () => {
    mockAuth({ session: null, role: null, loading: true })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )
    // Phase 5.5: the bare spinner became RouteSkeleton. Same contract -- a
    // loading state exposed to assistive tech -- but announced via role=status
    // + aria-live rather than an aria-label on a decorative div, so query the
    // role. This asserts the behaviour, not the old markup.
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
  })

  it('renders AdminLoginPage form when unauthenticated', () => {
    mockAuth({ session: null, role: null, loading: false })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    // selector: 'input' — the show/hide toggle button carries an aria-label containing
    // "password", so scope this query to the field itself.
    expect(screen.getByLabelText(/password/i, { selector: 'input' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    // No OAuth buttons (CONTEXT GA-1 explicit lock)
    expect(screen.queryByRole('button', { name: /google/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /facebook/i })).not.toBeInTheDocument()
  })

  it('password show/hide toggle reveals and re-hides the password (P-9)', async () => {
    const user = userEvent.setup()
    mockAuth({ session: null, role: null, loading: false })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )

    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' })
    // Default: masked
    expect(passwordInput).toHaveAttribute('type', 'password')

    const toggle = screen.getByRole('button', { name: /show password/i })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(passwordInput).toHaveAttribute('type', 'text')
    const hideToggle = screen.getByRole('button', { name: /hide password/i })
    expect(hideToggle).toHaveAttribute('aria-pressed', 'true')

    await user.click(hideToggle)
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('still submits with the correct password value — masked AND after reveal (P-9 binding regression)', async () => {
    const user = userEvent.setup()
    mockAuth({ session: null, role: null, loading: false })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/email/i), 'admin@topfarms.co.nz')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'TopFarms2026!')

    // Submit while masked (default type=password)
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(signInMock).toHaveBeenCalledWith('admin@topfarms.co.nz', 'TopFarms2026!')

    // Reveal (type flips to text) then submit again — register('password') binding
    // must survive the type switch and still carry the full value.
    signInMock.mockClear()
    await user.click(screen.getByRole('button', { name: /show password/i }))
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(signInMock).toHaveBeenCalledWith('admin@topfarms.co.nz', 'TopFarms2026!')
  })

  it('renders Access denied for non-admin authenticated user (employer)', () => {
    mockAuth({ session: { user: { id: 'e1' } }, role: 'employer', loading: false })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )
    expect(screen.getByText(/access denied/i)).toBeInTheDocument()
  })

  it('renders AdminLayout for admin user', () => {
    mockAuth({ session: { user: { id: 'a1' } }, role: 'admin', loading: false })
    render(
      <MemoryRouter>
        <AdminGate />
      </MemoryRouter>,
    )
    // AdminLayout renders <main> — see src/components/layout/AdminLayout.tsx:16
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})

/**
 * Wave 1 ticket 07 — the admin sign-in on v3.0 canon. Rows W1-admin-01, 02, 05, 06, 07, 09.
 *
 * Driven as a person drives the page: landmarks, accessible names, hrefs, what the next
 * route receives, and the sentence shown when sign-in fails. The one structural assertion
 * is that the error box carries no inline style attribute, which is the ticket's acceptance
 * criterion for W1-admin-01 and has no other observable form in jsdom.
 */
function StateProbe() {
  const location = useLocation()
  return <p>probe-state:{JSON.stringify(location.state)}</p>
}

function renderAdminLogin() {
  mockAuth({ session: null, role: null, loading: false })
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<AdminGate />} />
        <Route path="/forgot-password" element={<StateProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('admin sign-in: landmark, mark and title', () => {
  it('sits in a main landmark', () => {
    renderAdminLogin()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('carries the wordmark, and it links home', () => {
    renderAdminLogin()
    const home = screen.getByRole('link', { name: 'TopFarms home' })
    expect(home).toHaveAttribute('href', '/')
    expect(screen.getAllByRole('link', { name: 'TopFarms home' })).toHaveLength(1)
  })

  it('names the page in a level-1 heading', () => {
    renderAdminLogin()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Sign in to TopFarms admin',
    )
  })
})

describe('admin sign-in: a failure a person can act on', () => {
  it('shows the plain sentence, never GoTrue’s own string', async () => {
    const user = userEvent.setup()
    renderAdminLogin()
    signInMock.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } })

    await user.type(screen.getByLabelText(/email/i), 'admin@topfarms.co.nz')
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'That email and password don’t match an account. Check them, or reset your password.',
    )
    expect(alert.textContent).not.toMatch(/Invalid login credentials/)
    // W1-admin-01: the AA pair comes from token classes. An inline colour is the defect.
    expect(alert).not.toHaveAttribute('style')
  })
})

describe('admin sign-in: the way out', () => {
  it('sends the forgot-password link back to /admin, not /login', async () => {
    const user = userEvent.setup()
    renderAdminLogin()

    await user.click(screen.getByRole('link', { name: /forgot password/i }))

    expect(screen.getByText(/probe-state:/)).toHaveTextContent('{"back":"/admin"}')
  })

  it('offers a way back to the main site', () => {
    renderAdminLogin()
    expect(screen.getByRole('link', { name: /back to main site/i })).toHaveAttribute('href', '/')
  })
})
