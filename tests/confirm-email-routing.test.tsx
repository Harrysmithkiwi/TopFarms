import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router'
import { ConfirmEmail } from '@/pages/auth/ConfirmEmail'

// Test intent — the signup-blocker fix (audit 2026-08-20 §1).
//
// The default Supabase links carry `?token=…`; quoted-printable encodes that as
// `token=3D46b4…` and a double decode in the mail path delivers `tokenF…` — 100% of
// verification links broken. The fix routes tokens through a PATH segment
// (`/auth/confirm/:type/:tokenHash`) so no `=` precedes the token, and this page exchanges
// it with verifyOtp. These tests pin the exchange call shape, the per-role routing (same
// F-12 rules as VerifyEmail: maybeSingle, never guess a role from a failed read), the
// recovery hand-off to /auth/reset, and the failure state's resend affordance.

const mocks = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  resend: vi.fn(),
  getSession: vi.fn(),
  maybeSingle: vi.fn(),
  navigate: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      verifyOtp: mocks.verifyOtp,
      resend: mocks.resend,
      getSession: mocks.getSession,
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mocks.maybeSingle }),
      }),
    }),
  },
}))

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router')
  return { ...actual, useNavigate: () => mocks.navigate }
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/auth/confirm/:type/:tokenHash" element={<ConfirmEmail />} />
      </Routes>
    </MemoryRouter>,
  )
}

const VERIFIED = { data: { user: { id: 'user-1' }, session: {} }, error: null }
const EXPIRED = {
  data: { user: null, session: null },
  error: { message: 'Token has expired or is invalid' },
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ConfirmEmail — token exchange', () => {
  it('exchanges the path token via verifyOtp and routes an employer to their dashboard', async () => {
    mocks.verifyOtp.mockResolvedValue(VERIFIED)
    mocks.maybeSingle.mockResolvedValue({ data: { role: 'employer' }, error: null })

    renderAt('/auth/confirm/signup/abc123')

    await waitFor(() =>
      expect(mocks.verifyOtp).toHaveBeenCalledWith({ type: 'signup', token_hash: 'abc123' }),
    )
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/dashboard/employer', { replace: true }),
    )
  })

  it('routes a verified user with no role to select-role, never guessing seeker', async () => {
    mocks.verifyOtp.mockResolvedValue(VERIFIED)
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null })

    renderAt('/auth/confirm/signup/abc123')

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/auth/select-role', { replace: true }),
    )
  })

  it('a failed role read shows the role error, not a guessed dashboard (F-12)', async () => {
    mocks.verifyOtp.mockResolvedValue(VERIFIED)
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: 'network' } })

    renderAt('/auth/confirm/signup/abc123')

    await waitFor(() =>
      expect(screen.getByText(/could not load your account type/i)).toBeInTheDocument(),
    )
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('recovery routes to the password form, not the dashboard', async () => {
    mocks.verifyOtp.mockResolvedValue(VERIFIED)

    renderAt('/auth/confirm/recovery/abc123')

    await waitFor(() =>
      expect(mocks.verifyOtp).toHaveBeenCalledWith({ type: 'recovery', token_hash: 'abc123' }),
    )
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/auth/reset', { replace: true }),
    )
    // The token authorises a password change — the role table is not consulted.
    expect(mocks.maybeSingle).not.toHaveBeenCalled()
  })
})

describe('ConfirmEmail — failure states', () => {
  it('an expired signup token shows the error with a resend affordance', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/signup/stale')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /send a new verification email/i }),
    ).toBeInTheDocument()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })

  it('an expired recovery token points at forgot-password instead of resend', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/recovery/stale')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /request a new reset link/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
  })

  it('an unknown type never calls verifyOtp and shows the error state', async () => {
    renderAt('/auth/confirm/bogus/abc123')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(mocks.verifyOtp).not.toHaveBeenCalled()
  })
})

// W1-confirm-02 — the resend sent the wrong kind of email.
//
// The link-error state always called `resend({ type: 'signup' })`, whatever link had expired.
// An expired email-change link therefore offered "Send a new verification email" and asked
// GoTrue to re-send a SIGNUP confirmation for an address that already has an account. And
// `resend` has no type for an invite or a magic link at all (ResendParams accepts only
// 'signup' and 'email_change'), so those two were offering a button that could not work.
// The resend type now comes from the link type, and a link with no resend path says so and
// offers the way back instead.
describe('ConfirmEmail — W1-confirm-02: the resend matches the link', () => {
  it('an expired email_change link resends an email_change, not a signup', async () => {
    const user = userEvent.setup()
    mocks.verifyOtp.mockResolvedValue(EXPIRED)
    mocks.resend.mockResolvedValue({ error: null })

    renderAt('/auth/confirm/email_change/stale')

    const field = await screen.findByLabelText(/email address/i)
    await user.type(field, 'new@example.com')
    await user.click(screen.getByRole('button', { name: /send a new/i }))

    await waitFor(() =>
      expect(mocks.resend).toHaveBeenCalledWith({
        type: 'email_change',
        email: 'new@example.com',
      }),
    )
  })

  it('an expired signup link still resends a signup', async () => {
    const user = userEvent.setup()
    mocks.verifyOtp.mockResolvedValue(EXPIRED)
    mocks.resend.mockResolvedValue({ error: null })

    renderAt('/auth/confirm/signup/stale')

    await user.type(await screen.findByLabelText(/email address/i), 'me@example.com')
    await user.click(screen.getByRole('button', { name: /send a new verification email/i }))

    await waitFor(() =>
      expect(mocks.resend).toHaveBeenCalledWith({ type: 'signup', email: 'me@example.com' }),
    )
  })

  it('an expired invite offers no resend, only the way back to login', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/invite/stale')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(screen.queryByLabelText(/email address/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /send a new/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/login')
    // It must not promise an email it cannot send.
    expect(screen.queryByText(/we will send a fresh one/i)).not.toBeInTheDocument()
  })

  it('an expired magic link offers no resend either', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/magiclink/stale')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /send a new/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to sign in/i })).toBeInTheDocument()
  })

  it('an unknown type offers no resend', async () => {
    renderAt('/auth/confirm/bogus/abc123')

    await waitFor(() => expect(screen.getByText(/didn't work/i)).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /send a new/i })).not.toBeInTheDocument()
  })
})

// W1-confirm-03 and W1-confirm-04.
describe('ConfirmEmail — the states a person can land in', () => {
  it('announces the wait while the token is being exchanged', async () => {
    mocks.verifyOtp.mockReturnValue(new Promise(() => {}))

    renderAt('/auth/confirm/signup/abc123')

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent(/verify/i)
    // Three dots are not an ellipsis, in the region or in the page's own title.
    expect(status.textContent).not.toMatch(/\.\.\./)
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toMatch(/\.\.\./)
  })

  it('does not ask the browser to spellcheck an email address', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/signup/stale')

    const field = await screen.findByLabelText(/email address/i)
    expect(field).toHaveAttribute('spellcheck', 'false')
  })

  it('sets its own document title', async () => {
    mocks.verifyOtp.mockResolvedValue(EXPIRED)

    renderAt('/auth/confirm/signup/stale')

    await waitFor(() => expect(document.title).toMatch(/confirm|email/i))
  })
})
