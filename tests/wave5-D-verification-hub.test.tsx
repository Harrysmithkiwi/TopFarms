import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { EmployerVerification } from '@/pages/verification/EmployerVerification'
import { VerificationBadge } from '@/components/ui/VerificationBadge'
import type { EmployerVerification as Row } from '@/types/domain'

// Wave 5 ticket D. Documents and Photos were hand-rolled copies of VerificationCard that only
// tested `=== 'verified'`, so an employer who had uploaded was told "Not started"
// (W5-verification-02). And the badge, rendered with expandable={false}, was still a button
// that did nothing (W5-dashboard-20).

const mocks = vi.hoisted(() => ({
  verifications: [] as Row[],
  profileId: 'emp-1' as string | null,
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'u1' } }, role: 'employer', loading: false }),
}))

vi.mock('@/hooks/useVerifications', async (orig) => {
  const actual = await orig<typeof import('@/hooks/useVerifications')>()
  return {
    ...actual,
    useVerifications: () => ({
      verifications: mocks.verifications,
      loading: false,
      trustLevel: actual.computeTrustLevel(mocks.verifications),
      refresh: vi.fn().mockResolvedValue(undefined),
    }),
  }
})

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () =>
            Promise.resolve(
              mocks.profileId
                ? { data: { id: mocks.profileId }, error: null }
                : { data: null, error: { code: 'PGRST116' } },
            ),
        }),
      }),
    }),
    rpc: vi.fn().mockResolvedValue({ error: null }),
  },
}))

const row = (method: string, status: string): Row => ({ method, status }) as Row

function renderHub() {
  return render(
    <MemoryRouter>
      <EmployerVerification />
    </MemoryRouter>,
  )
}

function card(title: RegExp) {
  return screen.getByRole('heading', { level: 2, name: title }).closest('div.flex-1') as HTMLElement
}

beforeEach(() => {
  mocks.verifications = []
  mocks.profileId = 'emp-1'
})

describe('verification hub cards', () => {
  it('shows pending documents and rejected photos as what they are', async () => {
    mocks.verifications = [
      row('email', 'verified'),
      row('document', 'pending'),
      row('farm_photo', 'rejected'),
    ]
    renderHub()
    await waitFor(() => screen.getByRole('heading', { level: 1, name: 'Verification' }))

    const docs = card(/business documents/i)
    expect(within(docs).getByText(/pending review/i)).toBeInTheDocument()
    expect(within(docs).queryByText(/not started/i)).not.toBeInTheDocument()
    expect(within(docs).queryByRole('link', { name: /upload documents/i })).not.toBeInTheDocument()

    const photos = card(/farm photos/i)
    expect(within(photos).getByText(/action needed/i)).toBeInTheDocument()
    expect(within(photos).getByRole('link', { name: /upload photos/i })).toBeInTheDocument()
  })

  it('the NZBN expander says whether it is open', async () => {
    const user = userEvent.setup()
    mocks.verifications = [row('email', 'verified')]
    renderHub()
    const toggle = await screen.findByRole('button', { name: /submit your nzbn/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    const open = screen.getByRole('button', { name: /close/i })
    expect(open).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(open.getAttribute('aria-controls')!)).toContainElement(
      screen.getByLabelText(/new zealand business number/i),
    )
  })

  it('with no farm profile, offers one next action instead of dead forms', async () => {
    mocks.profileId = null
    renderHub()
    expect(await screen.findByRole('link', { name: /set up your farm/i })).toHaveAttribute(
      'href',
      '/onboarding/employer',
    )
    expect(screen.queryByRole('button', { name: /submit your nzbn/i })).not.toBeInTheDocument()
  })
})

describe('VerificationBadge', () => {
  it('is plain text, not a dead button, when not expandable', () => {
    render(<VerificationBadge verifications={[]} trustLevel="verified" expandable={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Verified')).toBeInTheDocument()
  })

  it('lists no phone rung and closes on Escape', async () => {
    const user = userEvent.setup()
    render(<VerificationBadge verifications={[row('email', 'verified')]} trustLevel="basic" />)
    const button = screen.getByRole('button', { name: /basic verified/i })
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByText(/phone/i)).not.toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })
})
