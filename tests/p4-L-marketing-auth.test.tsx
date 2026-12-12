import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { AudienceProvider } from '@/contexts/AudienceContext'
import { ForEmployers } from '@/pages/ForEmployers'
import { ForgotPassword } from '@/pages/auth/ForgotPassword'

// Phase 4 ticket L: Waves 1 and 2 (marketing and auth) re-passed against the bar Waves 3-6 set.

const mockResetPassword = vi.fn()
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: null,
    role: null,
    loading: false,
    signOut: vi.fn(),
    resetPassword: mockResetPassword,
  }),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (vi
      .fn()
      .mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never)
})

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8')
const AUTH = [
  'Login',
  'SignUp',
  'ForgotPassword',
  'ResetPassword',
  'VerifyEmail',
  'ConfirmEmail',
].map((n) => [n, src(`src/pages/auth/${n}.tsx`)] as const)

describe('A1: one label for signing in', () => {
  it.each(AUTH)('%s never says "log in"', (_n, code) => {
    // Comments may mention the old label; rendered strings may not.
    const strings = code.replace(/\/\/.*$|\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}/gm, '')
    expect(strings).not.toMatch(/\blog(?:ging|ged)? in\b|back to login/i)
  })
})

describe('SH6: no mouse-only verbs', () => {
  it.each(AUTH)('%s does not tell a phone user to click', (_n, code) => {
    expect(code).not.toMatch(/Click the link/)
  })
})

describe('Submit buttons say they are working through Button pending', () => {
  it.each(AUTH)('%s does not hand-place a Spinner or swap the submit label', (_n, code) => {
    expect(code).not.toMatch(/<Spinner/)
    expect(code).not.toMatch(/isSubmitting \?/)
  })
})

describe('M8: the employer page says matched, not scored', () => {
  it('ForEmployers and the seeker side of Pricing never say scored', () => {
    expect(src('src/pages/ForEmployers.tsx')).not.toMatch(/scored/i)
    expect(src('src/pages/Pricing.tsx')).not.toMatch(/scored/i)
  })
})

describe('M7: the For employers close offers Post a job', () => {
  it('has a Post a job link to the employer sign-up inside the close panel', () => {
    render(
      <MemoryRouter>
        <AudienceProvider>
          <ForEmployers />
        </AudienceProvider>
      </MemoryRouter>,
    )
    const close = screen.getByRole('heading', { level: 2, name: /Every listing free/ }).parentElement!
    const post = within(close).getByRole('link', { name: /Post a job/ })
    expect(post).toHaveAttribute('href', '/signup?role=employer')
  })
})

describe('M9: Terms links read like every other link', () => {
  it('has no inline style and links the contact email', () => {
    const terms = src('src/pages/legal/Terms.tsx')
    expect(terms).not.toMatch(/style=\{\{/)
    expect(terms.match(/href="mailto:hello@topfarms\.co\.nz"/g)?.length).toBe(2)
  })
})

describe('Forgot password fails inline, like Login', () => {
  it('shows the error in an alert beside the form, not a toast', async () => {
    mockResetPassword.mockResolvedValueOnce({ error: { message: 'Email rate limit exceeded' } })
    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <ForgotPassword />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'a@b.co' } })
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i)
  })
})

describe('Marketing heroes carry the one authored rise', () => {
  it.each(['src/pages/ForEmployers.tsx', 'src/pages/Pricing.tsx'])('%s', (p) => {
    expect(src(p)).toMatch(/motion-rise/)
  })
})

describe('V12Kit has one pill builder', () => {
  it('Btn is built on buttonClasses, and the unused TextLink is gone', () => {
    const kit = src('src/components/landing/v12/V12Kit.tsx')
    expect(kit).toMatch(/buttonClasses\(/)
    expect(kit).not.toMatch(/export function TextLink/)
  })
})
