import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ForgotPassword } from '@/pages/auth/ForgotPassword'

// W1-forgot-04 and W1-admin-07. The admin sign-in sends people here with router state
// `{ back: '/admin' }`, and this page used to hard-code "Back to login" → `/login`, so an
// admin who clicked "forgot password" could not get back to the admin door. W1-forgot-05:
// the "sent" view swapped in silently, with nothing for a screen reader to announce.

const mockResetPassword = vi.fn()

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ resetPassword: mockResetPassword }),
}))

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

function renderAt(state?: { back?: string }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/forgot-password', state }]}>
      <ForgotPassword />
    </MemoryRouter>,
  )
}

async function sendTo(address: string) {
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: address } })
  fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))
  return screen.findByRole('status')
}

describe('ForgotPassword', () => {
  beforeEach(() => {
    mockResetPassword.mockReset().mockResolvedValue({ error: null })
  })

  it('goes back to /login when it was reached directly', () => {
    renderAt()
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/login')
  })

  it('goes back to /admin when the admin sign-in sent the person here', () => {
    renderAt({ back: '/admin' })
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/admin')
  })

  it('refuses an off-site back target', () => {
    renderAt({ back: 'https://evil.example/admin' })
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/login')
  })

  it('announces the sent confirmation and names the address it went to', async () => {
    renderAt()
    const status = await sendTo('someone@example.com')
    expect(status).toHaveTextContent('someone@example.com')
    expect(mockResetPassword).toHaveBeenCalledWith('someone@example.com')
  })

  it('still honours the admin back target from the sent view', async () => {
    renderAt({ back: '/admin' })
    await sendTo('admin@example.com')
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/admin')
  })

  it('does not announce anything before the email is sent', () => {
    renderAt()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('sets its own document title', () => {
    renderAt()
    expect(document.title).toMatch(/forgot password/i)
  })
})
