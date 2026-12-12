import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ResetPassword } from '@/pages/auth/ResetPassword'

// Test intent — W1-reset-01 and W1-reset-02, the two behaviour bugs under the paint.
//
// W1-reset-01: the reset form carried its own `min(8)` with no letter or number rule while
// sign-up enforced 10 with both, so a reset could set a weaker password than sign-up allows.
// One module (src/lib/passwordPolicy.ts) now holds the rules and both forms take it.
//
// W1-reset-02: the 5s "Link expired" timer started at MOUNT, independent of the session read
// it was supposed to be waiting for. On a slow connection a valid link showed the error
// first and corrected itself when the event arrived. The timer now starts only once the read
// resolves with no session, so the grace window measures the wait it was meant to measure.
//
// Driven as a user drives it: type into the labelled fields, submit, and assert what the
// page calls or shows. No class assertions — the gates own those.

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  updatePassword: vi.fn(),
  navigate: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ updatePassword: mocks.updatePassword }),
}))

vi.mock('sonner', () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}))

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router')
  return { ...actual, useNavigate: () => mocks.navigate }
})

const SESSION = { data: { session: { user: { id: 'user-1' } } } }
const NO_SESSION = { data: { session: null } }

function renderPage() {
  return render(
    <MemoryRouter>
      <ResetPassword />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  })
  mocks.updatePassword.mockResolvedValue({ error: null })
})

describe('ResetPassword — W1-reset-01: a reset cannot weaken what sign-up protected', () => {
  beforeEach(() => {
    // A recovery token already exchanged is a valid authorisation, so the form renders.
    mocks.getSession.mockResolvedValue(SESSION)
  })

  it('rejects a 9-character password that otherwise satisfies the policy', async () => {
    const user = userEvent.setup()
    renderPage()

    // `abcdefgh1` has a letter and a number, so length is the only rule it breaks.
    await screen.findByLabelText('New password')
    await user.type(screen.getByLabelText('New password'), 'abcdefgh1')
    await user.type(screen.getByLabelText('Confirm new password'), 'abcdefgh1')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument())
    expect(mocks.updatePassword).not.toHaveBeenCalled()
  })

  it('rejects a 10-character password with no number', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findByLabelText('New password')
    await user.type(screen.getByLabelText('New password'), 'abcdefghij')
    await user.type(screen.getByLabelText('Confirm new password'), 'abcdefghij')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(screen.getByText(/one number/i)).toBeInTheDocument())
    expect(mocks.updatePassword).not.toHaveBeenCalled()
  })

  it('accepts a password that meets the policy and sends the user to log in', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findByLabelText('New password')
    await user.type(screen.getByLabelText('New password'), 'abcdefghi1')
    await user.type(screen.getByLabelText('Confirm new password'), 'abcdefghi1')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(mocks.updatePassword).toHaveBeenCalledWith('abcdefghi1'))
    expect(mocks.navigate).toHaveBeenCalledWith('/login')
  })

  it('shows a plain sentence when the server refuses the new password', async () => {
    const user = userEvent.setup()
    mocks.updatePassword.mockResolvedValue({
      error: { message: 'New password should be different from the old password.' },
    })
    renderPage()

    await screen.findByLabelText('New password')
    await user.type(screen.getByLabelText('New password'), 'abcdefghi1')
    await user.type(screen.getByLabelText('Confirm new password'), 'abcdefghi1')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    // Phase 4 ticket L: inline beside the form, as on Login, not a toast.
    // The raw GoTrue string never reaches the screen, and the message still says what to do.
    const shown = (await screen.findByRole('alert')).textContent ?? ''
    expect(mocks.toastError).not.toHaveBeenCalled()
    expect(shown).not.toMatch(/should be different from the old password/i)
    expect(shown).toMatch(/different/i)
  })
})

describe('ResetPassword — W1-reset-02: the grace window waits for the session read', () => {
  // Fake timers only inside this block, and with shouldAdvanceTime so RTL's waitFor and
  // user-event still make progress against a patched clock.
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not show "Link expired" while the session read is still pending', async () => {
    // The slow rural connection: the read has not come back yet. Nothing is yet known about
    // the link, so the page must not claim the link is dead.
    mocks.getSession.mockReturnValue(new Promise(() => {}))

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })

    expect(screen.queryByText(/Link expired/i)).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('still shows "Link expired" once the read resolves empty and the grace window passes', async () => {
    // The guard above must not become "never time out".
    mocks.getSession.mockResolvedValue(NO_SESSION)

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000)
    })

    expect(screen.getByText(/Link expired/i)).toBeInTheDocument()
  })

  it('does not show "Link expired" in the first moments after an empty read', async () => {
    mocks.getSession.mockResolvedValue(NO_SESSION)

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })

    expect(screen.queryByText(/Link expired/i)).not.toBeInTheDocument()
  })

  it('shows the form, not the error, when PASSWORD_RECOVERY arrives during the grace window', async () => {
    mocks.getSession.mockResolvedValue(NO_SESSION)
    let fire: ((event: string) => void) | undefined
    mocks.onAuthStateChange.mockImplementation((cb: (event: string) => void) => {
      fire = cb
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    })

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000)
    })
    act(() => fire!('PASSWORD_RECOVERY'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })

    expect(screen.queryByText(/Link expired/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toBeInTheDocument()
  })

  it('times out rather than spinning forever when the session read rejects', async () => {
    // A rejected read used to leave the page waiting on a promise that would never resolve.
    mocks.getSession.mockRejectedValue(new Error('offline'))

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000)
    })

    expect(screen.getByText(/Link expired/i)).toBeInTheDocument()
  })
})

describe('ResetPassword — the four states a person can land in', () => {
  it('announces the wait while the link is being checked', async () => {
    mocks.getSession.mockReturnValue(new Promise(() => {}))

    renderPage()

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent(/verifying/i)
    // Three dots are not an ellipsis.
    expect(status.textContent).not.toMatch(/\.\.\./)
  })

  it('offers a way back to login from the expired state', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mocks.getSession.mockResolvedValue(NO_SESSION)

    renderPage()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000)
    })
    vi.useRealTimers()

    expect(screen.getByText(/Link expired/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /request a new reset link/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/login')
  })

  it('links each field error to its field', async () => {
    const user = userEvent.setup()
    mocks.getSession.mockResolvedValue(SESSION)
    renderPage()

    await screen.findByLabelText('New password')
    await user.type(screen.getByLabelText('New password'), 'short1')
    await user.type(screen.getByLabelText('Confirm new password'), 'different1')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    const field = await screen.findByLabelText('New password')
    await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
    const describedBy = field.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy!)).toHaveTextContent(/at least 10 characters/i)
  })

  it('sets its own document title', async () => {
    mocks.getSession.mockResolvedValue(SESSION)
    renderPage()

    await waitFor(() => expect(document.title).toMatch(/password/i))
  })
})
