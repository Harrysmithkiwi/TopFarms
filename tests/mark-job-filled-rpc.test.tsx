// Mark as filled goes through the one hire path (fix/mark-filled-one-hire-path).
//
// The bug, confirmed on prod: the popup listed every applicant and called
// mark_job_filled(job, applicant). 097's guard only lets an employer move offered -> hired,
// so any other pick rolled back the whole fill; and even an offered pick raised no placement
// invoice, because only the applicants board called create-placement-invoice.
//
// Now the popup lists only Offered (and already-Hired) applicants, and an Offered pick runs
// src/lib/hire.ts: invoice, then hired, then mark_job_filled. Earlier history kept below:
// Phase 18.1 #4 (atomic RPC, no direct table updates from the modal) and Phase 18.2 SC-10
// (display_name rows, no UUID-only labels).

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const { rpcMock, fromMock, invokeMock, calls } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
  invokeMock: vi.fn(),
  calls: [] as string[],
}))

vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: rpcMock, from: fromMock, functions: { invoke: invokeMock } },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { MarkFilledModal } from '@/pages/jobs/MarkFilledModal'

type Row = { id: string; seeker_id: string; status: string; display_name: string; match_score: number | null }
const row = (id: string, status: string, display_name: string, match_score: number | null = null): Row => ({
  id,
  seeker_id: `s-${id}`,
  status,
  display_name,
  match_score,
})

const MIXED: Row[] = [
  row('a-applied', 'applied', 'Ann Applied', 40),
  row('a-short', 'shortlisted', 'Sam Shortlisted', 70),
  row('a-offer', 'offered', 'Olive Offered', 88),
  row('a-declined', 'declined', 'Dan Declined'),
]

let updateEq: ReturnType<typeof vi.fn>

function setup(applicants: Row[] | { error: { code?: string; message: string } }) {
  calls.length = 0
  rpcMock.mockImplementation((name: string, args: unknown) => {
    calls.push(`rpc:${name}`)
    if (name === 'get_applicants_for_job') {
      return Promise.resolve(
        Array.isArray(applicants) ? { data: applicants, error: null } : { data: null, ...applicants },
      )
    }
    void args
    return Promise.resolve({ data: null, error: null })
  })
  invokeMock.mockImplementation((name: string) => {
    calls.push(`invoke:${name}`)
    return Promise.resolve({ data: { success: true }, error: null })
  })
  updateEq = vi.fn(() => {
    calls.push('update:applications')
    return Promise.resolve({ error: null })
  })
  fromMock.mockImplementation(() => ({ update: vi.fn(() => ({ eq: updateEq })) }))
}

const renderModal = () =>
  render(
    <MemoryRouter>
      <MarkFilledModal jobId="job-1" isOpen onClose={vi.fn()} onFilled={vi.fn()} />
    </MemoryRouter>,
  )

beforeEach(() => {
  rpcMock.mockReset()
  fromMock.mockReset()
  invokeMock.mockReset()
})

describe('MarkFilledModal — only Offered applicants, one hire path', () => {
  it('lists Offered applicants and nobody at any other live stage', async () => {
    setup(MIXED)
    renderModal()
    await screen.findByLabelText(/Olive Offered/)
    expect(screen.queryByText(/Ann Applied/)).toBeNull()
    expect(screen.queryByText(/Sam Shortlisted/)).toBeNull()
    expect(screen.queryByText(/Dan Declined/)).toBeNull()
    // Two choices: the offered applicant and "outside TopFarms".
    expect(screen.getAllByRole('radio')).toHaveLength(2)
  })

  it('an Offered pick raises the invoice, then hires, then fills, in that order', async () => {
    setup(MIXED)
    renderModal()
    fireEvent.click(await screen.findByLabelText(/Olive Offered/))
    expect(screen.getByText(/placement fee invoice/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /confirm hire and fill/i }))

    await waitFor(() => expect(calls).toContain('rpc:mark_job_filled'))
    expect(calls.filter((c) => c !== 'rpc:get_applicants_for_job')).toEqual([
      'invoke:create-placement-invoice',
      'update:applications',
      'rpc:mark_job_filled',
    ])
    expect(invokeMock).toHaveBeenCalledTimes(1)
    expect(invokeMock).toHaveBeenCalledWith('create-placement-invoice', {
      body: expect.objectContaining({ application_id: 'a-offer' }),
    })
    expect(updateEq).toHaveBeenCalledWith('id', 'a-offer')
    expect(rpcMock).toHaveBeenCalledWith('mark_job_filled', {
      p_job_id: 'job-1',
      p_applicant_id: 'a-offer',
    })
  })

  it('a failed invoice fills nothing', async () => {
    setup(MIXED)
    invokeMock.mockResolvedValue({ data: null, error: { message: 'stripe down' } })
    renderModal()
    fireEvent.click(await screen.findByLabelText(/Olive Offered/))
    fireEvent.click(screen.getByRole('button', { name: /confirm hire and fill/i }))
    await waitFor(() => expect(invokeMock).toHaveBeenCalled())
    expect(fromMock).not.toHaveBeenCalled()
    expect(rpcMock).not.toHaveBeenCalledWith('mark_job_filled', expect.anything())
  })

  it('hired but not filled: says so, and a retry fills without a second invoice', async () => {
    setup(MIXED)
    const { toast } = await import('sonner')
    let fills = 0
    const base = rpcMock.getMockImplementation()!
    rpcMock.mockImplementation((name: string, args: unknown) => {
      if (name === 'mark_job_filled' && fills++ === 0) {
        return Promise.resolve({ data: null, error: { message: 'timeout' } })
      }
      return base(name, args)
    })
    renderModal()
    fireEvent.click(await screen.findByLabelText(/Olive Offered/))
    fireEvent.click(screen.getByRole('button', { name: /confirm hire and fill/i }))
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/hire is confirmed/i)),
    )
    // The pick is now held as Hired, so Confirm only fills.
    fireEvent.click(screen.getByRole('button', { name: /^confirm filled$/i }))
    await waitFor(() => expect(fills).toBe(2))
    expect(invokeMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenLastCalledWith('mark_job_filled', {
      p_job_id: 'job-1',
      p_applicant_id: 'a-offer',
    })
  })

  it('an already-Hired applicant only fills the listing: no second invoice', async () => {
    setup([row('a-hired', 'hired', 'Harry Hired')])
    renderModal()
    fireEvent.click(await screen.findByLabelText(/Harry Hired/))
    fireEvent.click(screen.getByRole('button', { name: /confirm filled/i }))
    await waitFor(() =>
      expect(rpcMock).toHaveBeenCalledWith('mark_job_filled', {
        p_job_id: 'job-1',
        p_applicant_id: 'a-hired',
      }),
    )
    expect(invokeMock).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('nobody at Offered: says so, links to the applicants board, and still offers outside TopFarms', async () => {
    setup([row('a-short', 'shortlisted', 'Sam Shortlisted')])
    renderModal()
    await screen.findByText('Nobody is at Offered yet')
    expect(screen.getByRole('link', { name: /applicants board/i })).toHaveAttribute(
      'href',
      '/dashboard/employer/jobs/job-1/applicants',
    )
    const confirm = screen.getByRole('button', { name: /confirm filled/i })
    // No default: an unmade choice never records an outside hire.
    expect(confirm).toBeDisabled()
    fireEvent.click(screen.getByLabelText(/outside TopFarms/i))
    fireEvent.click(confirm)
    await waitFor(() =>
      expect(rpcMock).toHaveBeenCalledWith('mark_job_filled', {
        p_job_id: 'job-1',
        p_applicant_id: null,
      }),
    )
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('not your listing: the unauthorised message, no retry, Confirm stays off', async () => {
    setup({ error: { code: '42501', message: 'Not authorised' } })
    renderModal()
    await screen.findByText(/isn't one of your listings/)
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull()
    expect(screen.getByRole('button', { name: /confirm filled/i })).toBeDisabled()
  })

  it('renders "Name • Offered • 88% match", never points or a UUID prefix', async () => {
    setup(MIXED)
    renderModal()
    await screen.findByText(/Olive Offered • Offered • 88% match/)
    expect(document.body.textContent).not.toMatch(/pts|Applicant #/)
  })
})

describe('one hire path, in source', () => {
  const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

  it('the invoice and mark_job_filled are each called from src/lib/hire.ts only', () => {
    const hire = src('src/lib/hire.ts')
    expect(hire.match(/invoke\(\s*['"]create-placement-invoice['"]/g)).toHaveLength(1)
    expect(hire.match(/\.rpc\(\s*['"]mark_job_filled['"]/g)).toHaveLength(1)
    for (const p of ['src/pages/jobs/MarkFilledModal.tsx', 'src/pages/dashboard/employer/ApplicantDashboard.tsx']) {
      const s = src(p)
      expect(s, p).not.toMatch(/create-placement-invoice['"]/)
      expect(s, p).not.toMatch(/\.rpc\(\s*['"]mark_job_filled['"]/)
      expect(s, p).not.toMatch(/update\(\{\s*status:\s*'hired'/)
    }
  })
})
