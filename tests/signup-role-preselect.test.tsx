import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { SignUp } from '@/pages/auth/SignUp'

// Stable across renders so a test can assert what the page called, and what it did not call.
// Inline `vi.fn()` inside the hook factory makes a fresh spy on every render, which can only
// ever be asserted as "something was called".
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  signUpWithRole: vi.fn().mockResolvedValue({ error: null }),
}))

// Mock supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
  },
}))

// MemoryRouter stays real — only the navigate call is observed.
vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router')
  return { ...actual, useNavigate: () => mocks.navigate }
})

// Mock useAuth
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: null,
    role: null,
    signUpWithRole: mocks.signUpWithRole,
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
    loading: false,
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('SignUp Role Pre-selection', () => {
  it('pre-selects seeker role when ?role=seeker URL param present', () => {
    render(
      <MemoryRouter initialEntries={['/signup?role=seeker']}>
        <SignUp />
      </MemoryRouter>,
    )
    // When seeker role is pre-selected, the email input is rendered (conditional on selectedRole)
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    // Both role buttons are present
    expect(screen.getByRole('button', { name: /seeker/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /employer/i })).toBeInTheDocument()
  })

  it('pre-selects employer role when ?role=employer URL param present', () => {
    render(
      <MemoryRouter initialEntries={['/signup?role=employer']}>
        <SignUp />
      </MemoryRouter>,
    )
    // When employer role is pre-selected, the email input is rendered (conditional on selectedRole)
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    // Both role buttons are present
    expect(screen.getByRole('button', { name: /employer/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /seeker/i })).toBeInTheDocument()
  })

  it('defaults to null when no role param present', () => {
    render(
      <MemoryRouter initialEntries={['/signup']}>
        <SignUp />
      </MemoryRouter>,
    )
    // No role pre-selected — email input is NOT rendered (conditional on selectedRole)
    expect(screen.queryByLabelText(/email address/i)).not.toBeInTheDocument()
    // Both role buttons are still visible
    expect(screen.getByRole('button', { name: /seeker/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /employer/i })).toBeInTheDocument()
  })

  it('ignores invalid role values in URL param', () => {
    render(
      <MemoryRouter initialEntries={['/signup?role=admin']}>
        <SignUp />
      </MemoryRouter>,
    )
    // Invalid role param — no role pre-selected, email input not rendered
    expect(screen.queryByLabelText(/email address/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /seeker/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /employer/i })).toBeInTheDocument()
  })
})

/**
 * Wave 1 ticket 03 — the two cards become concept C's role doors, and the choice continues
 * the door on the left.
 *
 * Panel assertions are scoped to the complementary landmark: the panel and the doors now
 * carry the same two strings, so a page-level getByText matches twice and throws.
 *
 * Two assertions are not behavioural, for the reason tests/auth-layout.test.tsx gives — jsdom
 * applies no stylesheet, so "the door is straw" and "the copy rose" have no observable render:
 *   - the check marker is the visual half of the selected state (hover and selected share a
 *     fill), and it is deliberately aria-hidden, so aria-pressed is its semantic half.
 *   - motion-rise on the panel's role line is the only way to see that the role reached the
 *     layout on the FIRST render. Set from an effect instead, the door would not rise.
 */
function renderSignUp(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <SignUp />
    </MemoryRouter>,
  )
}

describe('SignUp role doors', () => {
  it('describes each door in plain words and names no action label (D3)', () => {
    renderSignUp('/signup')

    const doors = screen.getByRole('group', { name: /I am joining as/i })
    expect(doors).toHaveTextContent('Employer')
    expect(doors).toHaveTextContent('I’m looking for staff')
    expect(doors).toHaveTextContent('Seeker')
    expect(doors).toHaveTextContent('I’m looking for work')
    expect(doors.textContent).not.toMatch(/Find work|Post a job|Find farm work|Post farm jobs/i)
  })

  it('hides every door icon from the accessibility tree', () => {
    const { container } = renderSignUp('/signup')

    const icons = container.querySelectorAll('svg.lucide')
    expect(icons.length).toBeGreaterThan(0)
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('continues the chosen door on the left when a role is picked', async () => {
    const user = userEvent.setup()
    renderSignUp('/signup')

    expect(screen.getByRole('complementary')).toHaveTextContent('The right people. The right farm.')

    await user.click(screen.getByRole('button', { name: /seeker/i }))

    expect(screen.getByRole('complementary')).toHaveTextContent(
      'Build your profile now and apply the day a farm posts.',
    )
  })

  it('marks the chosen door pressed and gives it a check marker', async () => {
    const user = userEvent.setup()
    const { container } = renderSignUp('/signup')

    expect(container.querySelector('.lucide-check')).toBeNull()

    await user.click(screen.getByRole('button', { name: /employer/i }))

    expect(screen.getByRole('button', { name: /employer/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: /seeker/i })).toHaveAttribute('aria-pressed', 'false')
    const marker = container.querySelector('.lucide-check')
    expect(marker).not.toBeNull()
    expect(marker).toHaveAttribute('aria-hidden', 'true')
  })

  it('hands the preselected role to the layout on the first render, so the door rises', () => {
    renderSignUp('/signup?role=employer')

    const door = screen.getByRole('complementary')
    expect(door).toHaveTextContent(
      'Post the job free and meet people whose experience fits your farm.',
    )
    expect(within(door).getByText('I’m looking for staff')).toHaveClass('motion-rise')
  })

  it('keeps the same h1 whatever the role', () => {
    for (const entry of ['/signup', '/signup?role=seeker', '/signup?role=employer']) {
      const { unmount } = renderSignUp(entry)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Create your account')
      unmount()
    }
  })
})

/**
 * Wave 1 ticket 05 — the form itself: the shared policy, the terms target and the hand-off
 * to the verify page. Driven through the page the way a person fills it in, so these keep
 * passing if the markup moves and fail if the behaviour does.
 */
async function submitSignUp(
  user: ReturnType<typeof userEvent.setup>,
  { email, password, terms = true }: { email: string; password: string; terms?: boolean },
) {
  await user.click(screen.getByRole('button', { name: /^seeker/i }))
  await user.type(screen.getByLabelText('Email address'), email)
  await user.type(screen.getByLabelText('Password'), password)
  if (terms) await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: /^create account$/i }))
}

describe('SignUp form', () => {
  // W1-verify-03. Email sign-up creates no session, so /auth/verify had no way to read the
  // address back and said "your email address" to someone who had just typed it.
  it('hands the email to the verify page in router state', async () => {
    const user = userEvent.setup()
    renderSignUp('/signup')

    await submitSignUp(user, { email: 'kea@example.com', password: 'harvest123' })

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/auth/verify', {
        state: { email: 'kea@example.com' },
      }),
    )
  })

  // L-14 / Q56: one `?ref=`, two readings, both reach signUpWithRole.
  it.each([
    ['/signup?role=seeker&ref=fb', null, 'fb'],
    ['/signup?role=seeker&ref=junk', null, 'other'],
    ['/signup?role=seeker', null, null],
    // A lead id still attributes the lead, and sets no channel.
    ['/signup?role=seeker&ref=3f2a9c1b', '3f2a9c1b', null],
  ])('passes %s through as lead ref %s, channel %s', async (path, leadRef, channel) => {
    const user = userEvent.setup()
    renderSignUp(path)

    await submitSignUp(user, { email: 'kea@example.com', password: 'harvest123' })

    await waitFor(() =>
      expect(mocks.signUpWithRole).toHaveBeenCalledWith(
        'kea@example.com',
        'harvest123',
        'seeker',
        leadRef,
        channel,
      ),
    )
  })

  // W1-signup-08. Supabase hashes with bcrypt, which takes 72 bytes, so this used to reach
  // the server and come back as an error with no hint. 38 characters, 74 bytes: a character
  // count would let it through.
  it('refuses a passphrase over 72 bytes before the server sees it', async () => {
    const user = userEvent.setup()
    renderSignUp('/signup')

    await submitSignUp(user, { email: 'kea@example.com', password: `a1${'é'.repeat(36)}` })

    expect(await screen.findByText(/72 bytes/i)).toBeInTheDocument()
    expect(mocks.signUpWithRole).not.toHaveBeenCalled()
  })

  // W1-signup-07. The error sat in a sibling paragraph with nothing tying it to the box, so
  // a screen reader announced an invalid field with no reason given.
  it('announces the terms error with the checkbox', async () => {
    const user = userEvent.setup()
    renderSignUp('/signup')

    await submitSignUp(user, {
      email: 'kea@example.com',
      password: 'harvest123',
      terms: false,
    })

    const box = screen.getByRole('checkbox')
    await waitFor(() => expect(box).toHaveAccessibleDescription(/accept the terms/i))
    expect(box).toBeInvalid()
    expect(mocks.signUpWithRole).not.toHaveBeenCalled()
  })

  it('warns a screen reader that the terms links open a new tab', () => {
    renderSignUp('/signup?role=seeker')

    for (const name of [/terms of service/i, /privacy policy/i]) {
      expect(screen.getByRole('link', { name })).toHaveAccessibleName(/opens in a new tab/i)
    }
  })

  // W1-signup-09. The meter scored an uppercase and a lowercase letter, neither of which the
  // policy asks for, and its label was never announced.
  it('scores the password against the real policy and announces the label', async () => {
    const user = userEvent.setup()
    renderSignUp('/signup?role=seeker')

    const password = screen.getByLabelText('Password')
    const meter = screen.getByRole('status')

    // Nine characters. The old meter gave a point each for the uppercase and the lowercase
    // letter and called this "Good"; it fails the policy's own length rule.
    await user.type(password, 'Password1')
    expect(meter).toHaveTextContent('Fair')

    await user.clear(password)
    await user.type(password, 'harvest barley1')
    expect(meter).toHaveTextContent('Strong')
  })

  // DECISIONS P2-1.
  it('carries no New Zealand positioning in the copy or the meta description', () => {
    const meta = document.createElement('meta')
    meta.name = 'description'
    document.head.append(meta)

    const { container } = renderSignUp('/signup')

    expect(container.textContent).not.toMatch(/New Zealand|\bNZ\b/)
    expect(meta.content).toMatch(/TopFarms account/)
    expect(meta.content).not.toMatch(/New Zealand|\bNZ\b/)
    meta.remove()
  })
})
