// Wave 5 ticket C — employer modals on ui/Dialog, "+ GST" on every fee, AA tier badge,
// MarkFilled retry that refetches and no default "Hired externally".
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render as rtlRender, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactElement } from 'react'

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: rpcMock, from: vi.fn() } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { PlacementFeeModal } from '@/pages/dashboard/employer/PlacementFeeModal'
import { HireConfirmModal } from '@/pages/dashboard/employer/HireConfirmModal'
import { MarkFilledModal } from '@/pages/jobs/MarkFilledModal'

// MarkFilledModal links to the applicants board, so it needs a router.
const render = (ui: ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

beforeEach(() => {
  rpcMock.mockReset()
})

describe('MarkFilledModal waits for the list', () => {
  it('Confirm is disabled while applicants load, and until a choice is made', async () => {
    let release: (v: unknown) => void = () => {}
    rpcMock.mockImplementation(() => new Promise((r) => (release = r)))
    render(<MarkFilledModal jobId="j" isOpen onClose={() => {}} onFilled={() => {}} />)
    const confirm = screen.getByRole('button', { name: /confirm filled/i })
    expect(confirm).toBeDisabled()
    release({ data: [], error: null })
    fireEvent.click(await screen.findByLabelText(/outside TopFarms/i))
    expect(confirm).toBeEnabled()
  })
})

describe('PlacementFeeModal', () => {
  const renderIt = () =>
    render(
      <PlacementFeeModal
        candidateName="Sam Field"
        feeTier="entry"
        feeAmount={20000}
        feeDisplayAmount="$200"
        feeTierLabel="Entry Level"
        onConfirm={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    )

  it('is a labelled dialog and the fee says + GST', () => {
    renderIt()
    const dialog = screen.getByRole('dialog', { name: 'Shortlist candidate' })
    expect(within(dialog).getByText(/\$200 NZD \+ GST/)).toBeInTheDocument()
  })

  it('tier badge uses the AA status pair, never --color-warn as text', () => {
    renderIt()
    const badge = screen.getByText('Entry Level')
    expect(badge.className).toMatch(/text-warn-text-on-bg/)
    expect(badge.className).not.toMatch(/\btext-warn\b(?!-)/)
    expect(src('src/pages/dashboard/employer/PlacementFeeModal.tsx')).not.toMatch(
      /var\(--color-warn\)|\btext-warn\b(?!-)/,
    )
  })

  it('shows no fabricated contact data', () => {
    renderIt()
    expect(document.body.textContent).not.toMatch(/gmail|@[a-z]/i)
  })
})

describe('HireConfirmModal', () => {
  it('is a labelled dialog and the fee says + GST', () => {
    render(
      <HireConfirmModal
        candidateName="Sam Field"
        feeDisplayAmount="$400"
        onConfirm={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    )
    const dialog = screen.getByRole('dialog', { name: 'Confirm hire' })
    expect(within(dialog).getByText(/\$400 NZD \+ GST/)).toBeInTheDocument()
    expect(src('src/pages/dashboard/employer/HireConfirmModal.tsx')).not.toMatch(
      /\btext-warn\b(?!-)|text-border-strong/,
    )
  })
})

describe('MarkFilledModal', () => {
  const applicants = [
    {
      id: 'a1',
      seeker_id: 's1',
      status: 'offered',
      display_name: 'Jane Doe',
      match_score: null,
    },
  ]

  it('is a labelled dialog with no hire-date field', async () => {
    rpcMock.mockResolvedValue({ data: [], error: null })
    render(<MarkFilledModal jobId="j1" isOpen onClose={vi.fn()} onFilled={vi.fn()} />)
    screen.getByRole('dialog', { name: 'Mark as filled' })
    await waitFor(() => expect(screen.getByText('Nobody is at Offered yet')).toBeInTheDocument())
    expect(screen.queryByLabelText(/hire date/i)).toBeNull()
  })

  it('never renders "null% match" and needs a choice before confirm', async () => {
    rpcMock.mockResolvedValue({ data: applicants, error: null })
    render(<MarkFilledModal jobId="j1" isOpen onClose={vi.fn()} onFilled={vi.fn()} />)
    await waitFor(() => expect(screen.getByText(/Jane Doe/)).toBeInTheDocument())
    expect(document.body.textContent).not.toMatch(/null/)
    const confirm = screen.getByRole('button', { name: /confirm filled/i })
    expect(confirm).toBeDisabled()
    fireEvent.click(screen.getByLabelText(/Jane Doe/))
    expect(confirm).toBeEnabled()
  })

  it('Retry refetches instead of falling to the empty state', async () => {
    rpcMock
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      .mockResolvedValueOnce({ data: applicants, error: null })
    render(<MarkFilledModal jobId="j1" isOpen onClose={vi.fn()} onFilled={vi.fn()} />)
    const retry = await screen.findByRole('button', { name: /try again|retry/i })
    fireEvent.click(retry)
    await waitFor(() => expect(screen.getByText(/Jane Doe/)).toBeInTheDocument())
    expect(rpcMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('Nobody is at Offered yet')).toBeNull()
  })
})
