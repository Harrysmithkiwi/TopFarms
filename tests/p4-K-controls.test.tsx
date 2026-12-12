import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// Phase 4 SH5 (avatar menu keyboard), E1 (AI summary contrast + copy), P0-4 (Resend code
// is a 44px target), E2 (MatchCircle label on the 11px floor).

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: { user: { email: 'farm@example.com' } },
    role: 'employer',
    signOut: vi.fn(),
  }),
}))
const invoke = vi.fn()
const updateUser = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    auth: { updateUser: (...a: unknown[]) => updateUser(...a) },
  },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

import { ShellNav } from '@/components/shell/ShellNav'
import { AICandidateSummary } from '@/components/ui/AICandidateSummary'
import { PhoneVerification } from '@/pages/verification/PhoneVerification'
import { MatchCircle } from '@/components/ui/MatchCircle'

describe('ShellNav avatar menu (SH5)', () => {
  function renderNav() {
    render(
      <MemoryRouter>
        <ShellNav />
        <a href="#after">After the nav</a>
      </MemoryRouter>,
    )
    return screen.getByRole('button', { name: 'User menu' })
  }

  it('Escape closes the menu and returns focus to the avatar', async () => {
    const user = userEvent.setup()
    const avatar = renderNav()
    await user.click(avatar)
    expect(avatar).toHaveAttribute('aria-expanded', 'true')
    await user.tab()
    expect(document.activeElement?.closest('#shell-user-menu')).not.toBeNull()
    await user.keyboard('{Escape}')
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(avatar).toHaveFocus()
  })

  it('tabbing past Sign out closes the menu', async () => {
    const user = userEvent.setup()
    const avatar = renderNav()
    await user.click(avatar)
    await user.tab() // Dashboard, inside the menu
    await user.tab() // Sign out
    expect(screen.getByRole('button', { name: 'Sign out' })).toHaveFocus()
    await user.tab() // out of the wrapper
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('AICandidateSummary (E1)', () => {
  it('uses the AA text-on-bg token and sentence-case, NZ copy', async () => {
    invoke.mockReturnValue(new Promise(() => {}))
    const { container } = render(
      <AICandidateSummary
        applicationId="a"
        jobId="j"
        seekerId="s"
        cachedSummary={null}
        onSummaryLoaded={vi.fn()}
        isExpanded
      />,
    )
    const label = screen.getByText('AI summary')
    expect(label.className).toMatch(/text-ai-text-on-bg/)
    expect(await screen.findByText('Analysing candidate fit…')).toHaveClass('text-ai-text-on-bg')
    expect(container.innerHTML).not.toMatch(/rgba\(/)
  })
})

describe('PhoneVerification Resend code (P0-4)', () => {
  it('is a 44px target with a sentence-case label', async () => {
    const user = userEvent.setup()
    updateUser.mockResolvedValue({ error: null })
    render(<PhoneVerification onSuccess={vi.fn()} />)
    await user.type(screen.getByLabelText('Enter your NZ phone number'), '+64211234567')
    await user.click(screen.getByRole('button', { name: 'Send code' }))
    const resend = await screen.findByRole('button', { name: /resend/i })
    expect(resend.className).toMatch(/\bmin-h-11\b/)
    expect(resend.className).toMatch(/\binline-flex\b/)
  })
})

describe('MatchCircle label (E2)', () => {
  it('sits on the 11px floor, not text-[9px]', () => {
    render(<MatchCircle score={82} size="lg" />)
    const label = screen.getByText('Match')
    expect(label.className).toMatch(/text-micro/)
    expect(label.className).not.toMatch(/text-\[9px\]/)
  })
})
