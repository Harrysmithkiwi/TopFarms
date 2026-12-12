import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// Wave 6 ticket C: the admin entity lists (audit/wave-6.md employers, seekers, jobs,
// placements, documents rows).

const { rpcMock, invokeMock } = vi.hoisted(() => ({ rpcMock: vi.fn(), invokeMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
    functions: { invoke: invokeMock },
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
  },
}))

vi.mock('@/components/admin/ProfileDrawer', () => ({ ProfileDrawer: () => null }))

import { EmployerList } from '@/pages/admin/EmployerList'
import { SeekerList } from '@/pages/admin/SeekerList'
import { JobsManagement } from '@/pages/admin/JobsManagement'
import { PlacementPipeline } from '@/pages/admin/PlacementPipeline'
import { AdminDocumentsQueue } from '@/pages/admin/AdminDocumentsQueue'

const list = (rows: Record<string, unknown>[]) => ({
  data: { rows, total: rows.length },
  error: null,
})

beforeEach(() => {
  rpcMock.mockReset()
  invokeMock.mockReset()
  invokeMock.mockResolvedValue({ data: null, error: null })
})
afterEach(() => vi.restoreAllMocks())

describe('employers and seekers', () => {
  it('W6-employers-02: a blank name falls back to the email once, not twice', async () => {
    rpcMock.mockResolvedValue(
      list([
        {
          user_id: 'u1',
          name: '',
          email: 'solo@farm.nz',
          verification_tier: 'email',
          joined: '2026-01-01',
          jobs_count: 0,
          is_active: true,
        },
      ]),
    )
    render(<EmployerList />)
    expect(await screen.findByRole('button', { name: 'solo@farm.nz' })).toBeInTheDocument()
    expect(screen.getAllByText('solo@farm.nz')).toHaveLength(1)
    // W6-employers-04
    expect(screen.getByText('Email verified')).toBeInTheDocument()
  })

  it('W6-seekers-02: step 0 reads "Not started" and an out-of-range step is clamped', async () => {
    const base = { email: 'x@y.nz', region: null, match_scores_computed: false }
    rpcMock.mockResolvedValue(
      list([
        {
          ...base,
          user_id: 'a',
          name: 'A',
          onboarding_complete: false,
          onboarding_step: 0,
          joined: '2026-01-01',
          is_active: true,
        },
        {
          ...base,
          user_id: 'b',
          name: 'B',
          onboarding_complete: false,
          onboarding_step: 12,
          joined: '2026-01-01',
          is_active: true,
        },
      ]),
    )
    render(<SeekerList />)
    expect(await screen.findByText('Not started')).toBeInTheDocument()
    expect(screen.getByText('Step 7 of 7')).toBeInTheDocument()
    expect(screen.queryByText(/Step 12/)).not.toBeInTheDocument()
  })
})

describe('jobs', () => {
  it('W6-jobs-03: the status pill is a label, never a raw slug', async () => {
    rpcMock.mockResolvedValue(
      list([
        {
          id: 'j1',
          title: 'Relief milker',
          status: 'on_hold',
          employer_id: 'e1',
          employer_name: 'Waikato Dairy',
          applicant_count: 0,
          days_live: 1,
          last_applicant_at: null,
          created_at: '2026-01-01',
        },
      ]),
    )
    render(<JobsManagement />)
    expect(await screen.findByText('On hold')).toBeInTheDocument()
    expect(screen.queryByText('on_hold')).not.toBeInTheDocument()
  })
})

describe('placements summary', () => {
  it('W6-placements-01/02: loading is announced, and Retry really refetches', async () => {
    let summaryCalls = 0
    rpcMock.mockImplementation((fn: string) => {
      if (fn === 'admin_get_placements_summary') {
        summaryCalls++
        return Promise.resolve(
          summaryCalls === 1
            ? { data: null, error: { code: 'XX000', message: 'boom' } }
            : { data: { count: 2, overdue: 1, value_nzd: 40000 }, error: null },
        )
      }
      return Promise.resolve(list([]))
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<PlacementPipeline />)
    expect(screen.getByText('Loading the placements summary')).toBeInTheDocument()

    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('$400')).toBeInTheDocument()
    expect(summaryCalls).toBe(2)
  })

  it('names a refused summary as access, not a fault', async () => {
    rpcMock.mockImplementation((fn: string) =>
      Promise.resolve(
        fn === 'admin_get_placements_summary'
          ? { data: null, error: { code: 'P0001', message: 'Forbidden: admin role required' } }
          : list([]),
      ),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<PlacementPipeline />)
    expect(
      await screen.findByText(/no longer has admin access to this summary/),
    ).toBeInTheDocument()
  })
})

describe('documents queue', () => {
  const doc = {
    document_id: 'doc-1',
    seeker_user_id: 'u1',
    seeker_name: 'Jane',
    document_type: 'cv',
    filename: 'cv.pdf',
    uploaded_at: '2026-05-15T10:00:00Z',
    status: 'pending',
    rejection_reason: null,
  }

  function renderQueue() {
    rpcMock.mockImplementation((fn: string) =>
      Promise.resolve(
        fn === 'admin_list_document_queue' || fn === 'admin_list_verification_queue'
          ? list(fn === 'admin_list_document_queue' ? [doc] : [])
          : { data: null, error: null },
      ),
    )
    render(
      <MemoryRouter>
        <AdminDocumentsQueue />
      </MemoryRouter>,
    )
  }

  it('W6-documents-01: View opens the tab inside the click, then points it at the signed URL', async () => {
    const tab = { opener: {} as unknown, location: { href: '' }, close: vi.fn() }
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    let resolveInvoke: (v: unknown) => void = () => {}
    invokeMock.mockReturnValue(new Promise((r) => (resolveInvoke = r)))
    renderQueue()
    fireEvent.click(await screen.findByRole('button', { name: 'View document' }))
    // Opened synchronously, before the Edge Function has answered.
    expect(openSpy).toHaveBeenCalledTimes(1)
    expect(tab.opener).toBeNull()
    resolveInvoke({ data: { url: 'https://signed.example/doc' }, error: null })
    await waitFor(() => expect(tab.location.href).toBe('https://signed.example/doc'))
    expect(invokeMock).toHaveBeenCalledWith('get-applicant-document-url', {
      body: { document_id: 'doc-1' },
    })
  })

  it('W6-documents-01: a failed mint closes the blank tab', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    invokeMock.mockResolvedValue({ data: null, error: { message: 'nope' } })
    renderQueue()
    fireEvent.click(await screen.findByRole('button', { name: 'View document' }))
    await waitFor(() => expect(tab.close).toHaveBeenCalled())
  })

  it('W6-documents-02: tabs are linked to their panel and move with the arrow keys', async () => {
    renderQueue()
    const seeker = await screen.findByRole('tab', { name: 'Seeker documents' })
    const employer = screen.getByRole('tab', { name: 'Employer verification' })
    const panel = screen.getByRole('tabpanel')
    expect(seeker).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveAttribute('aria-labelledby', seeker.id)
    expect(employer).toHaveAttribute('tabindex', '-1')

    seeker.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(employer).toHaveFocus()
    expect(employer).toHaveAttribute('aria-selected', 'true')
    expect(panel).toHaveAttribute('aria-labelledby', employer.id)
  })

  it('W6-documents-03/04: reject asks in a destructive dialog and ties the empty-reason error to the field', async () => {
    renderQueue()
    fireEvent.click(await screen.findByRole('button', { name: 'Reject document' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Reject this document?' })
    expect(dialog).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Confirm reject' }))
    const field = screen.getByLabelText(/Reason/)
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Enter a reason before rejecting.')
    expect(rpcMock.mock.calls.find((c) => c[0] === 'admin_reject_document')).toBeUndefined()

    fireEvent.change(field, { target: { value: 'illegible' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm reject' }))
    await waitFor(() =>
      expect(rpcMock).toHaveBeenCalledWith('admin_reject_document', {
        p_document_id: 'doc-1',
        p_reason: 'illegible',
      }),
    )
  })
})
