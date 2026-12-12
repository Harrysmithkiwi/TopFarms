import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Wave 6 P0s: W6-shell-01, W6-employers-01, W6-seekers-01, W6-jobs-01,
// W6-leads-seekers-03.
//
// Every admin list row opened its drawer from the row's own onClick alone. The
// drawer is the only place to suspend an account or read a captured post, so
// that drill-down was mouse-only on four screens.
//
// These tests tab to the row's control and press Enter. Tabbing rather than
// calling .focus() is the whole point: a control that exists but sits outside
// the tab order fails in exactly the way the bare row did.

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
  },
}))

// Stubbed so each assertion reads the id the page handed the drawer, rather than
// whatever the drawer's own fetch would have returned.
vi.mock('@/components/admin/ProfileDrawer', () => ({
  ProfileDrawer: ({ userId }: { userId: string | null }) =>
    userId ? <div data-testid="profile-drawer">{userId}</div> : null,
}))

import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { EmployerList } from '@/pages/admin/EmployerList'
import { SeekerList } from '@/pages/admin/SeekerList'
import { JobsManagement } from '@/pages/admin/JobsManagement'
import { AdminSeekerStaging } from '@/pages/admin/AdminSeekerStaging'

/** Tab forward until `el` holds focus. Fails loudly if it never does. */
async function tabTo(el: HTMLElement) {
  for (let i = 0; i < 30; i++) {
    if (document.activeElement === el) return
    await userEvent.tab()
  }
  expect.fail('the row control never took focus by tabbing')
}

function serve(rows: Record<string, unknown>[]) {
  rpcMock.mockResolvedValue({ data: { rows, total: rows.length }, error: null })
}

beforeEach(() => {
  rpcMock.mockReset()
})

describe('admin list rows open by keyboard', () => {
  it('W6-shell-01: the shared row control is in the tab order and opens the row once', async () => {
    const row = { id: 'r1', name: 'Waikato Dairy' }
    serve([row])
    const onRowClick = vi.fn()

    render(
      <AdminTable<Record<string, unknown>>
        rpc="admin_list_employers"
        columns={[{ key: 'name', label: 'Name' }]}
        renderRow={(r, onClick) => (
          <td>
            <RowOpenButton onClick={onClick}>{String(r.name)}</RowOpenButton>
          </td>
        )}
        onRowClick={onRowClick}
        emptyHeading="No employers yet"
        emptyBody="Employers appear here once they sign up."
        errorCopy="Couldn’t load employers."
      />,
    )

    const control = await screen.findByRole('button', { name: 'Waikato Dairy' })
    await tabTo(control)
    await userEvent.keyboard('{Enter}')

    // Once, not three times: Enter fires a click that would otherwise bubble
    // through the cell and the row handlers as well.
    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick).toHaveBeenCalledWith(row)
  })

  it('W6-employers-01: Employers opens the profile drawer from the keyboard', async () => {
    serve([
      {
        user_id: 'usr-emp-1',
        name: 'Waikato Dairy',
        email: 'ops@waikato.nz',
        verification_tier: 'nzbn',
        joined: '2026-03-01T00:00:00Z',
        jobs_count: 2,
        is_active: true,
      },
    ])

    render(<EmployerList />)
    expect(await screen.findByText('ops@waikato.nz')).toBeInTheDocument()

    await tabTo(screen.getByRole('button', { name: 'Waikato Dairy' }))
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByTestId('profile-drawer')).toHaveTextContent('usr-emp-1')
  })

  it('W6-seekers-01: Seekers opens the profile drawer from the keyboard', async () => {
    serve([
      {
        user_id: 'usr-seek-1',
        name: 'Ana Silva',
        email: 'ana@example.nz',
        region: 'Waikato',
        onboarding_complete: true,
        onboarding_step: 7,
        match_scores_computed: true,
        joined: '2026-03-02T00:00:00Z',
        is_active: true,
      },
    ])

    render(<SeekerList />)
    expect(await screen.findByText('ana@example.nz')).toBeInTheDocument()

    await tabTo(screen.getByRole('button', { name: 'Ana Silva' }))
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByTestId('profile-drawer')).toHaveTextContent('usr-seek-1')
  })

  it('W6-jobs-01: Jobs opens the employer behind the job from the keyboard', async () => {
    serve([
      {
        id: 'job-1',
        title: 'Relief Milker',
        status: 'active',
        employer_id: 'usr-emp-9',
        employer_name: 'Waikato Dairy',
        applicant_count: 3,
        days_live: 5,
        last_applicant_at: null,
        created_at: '2026-03-03T00:00:00Z',
      },
    ])

    render(<JobsManagement />)
    expect(await screen.findByText('Relief Milker')).toBeInTheDocument()

    // Named for the employer it opens. A label of "Open employer for Relief Milker"
    // would replace the cell's text, so the admin would never hear the name they
    // are about to open and voice control could not target what it can see.
    await tabTo(screen.getByRole('button', { name: 'Waikato Dairy' }))
    await userEvent.keyboard('{Enter}')

    // The employer, not the job — this screen's drill-down target is not its subject.
    expect(await screen.findByTestId('profile-drawer')).toHaveTextContent('usr-emp-9')
  })

  it('W6-jobs-01: the Jobs helper copy names the control, not a mouse gesture', async () => {
    serve([])
    render(<JobsManagement />)
    await screen.findByText('No jobs posted')
    expect(screen.queryByText(/click a row/i)).not.toBeInTheDocument()
  })

  it('W6-leads-seekers-03: Seeker staging opens the lead drawer from the keyboard', async () => {
    serve([
      {
        id: 'lead-00001111',
        created_at: '2026-11-01T00:00:00Z',
        source: 'facebook',
        source_ref: null,
        raw_excerpt: 'Looking for relief milking work around Te Awamutu.',
        confidence: 0.9,
        dedupe_status: 'unique',
        outreach_status: null,
        sent_at: null,
        responded_at: null,
        signed_up: false,
        structured: {
          display_name: 'Ana Silva',
          region: 'Waikato',
          locality: 'Te Awamutu',
          seeker: { roles_sought: ['Relief Milker'], skills: [], training_wanted: [] },
        },
      },
    ])

    render(<AdminSeekerStaging />)
    expect(await screen.findByText('Relief Milker')).toBeInTheDocument()

    // The row already carries a Copy link button, so the open action cannot be put
    // on the row itself — it is a second control in the name cell.
    await tabTo(screen.getByRole('button', { name: /open ana silva/i }))
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByRole('dialog', { name: 'Ana Silva' })).toBeInTheDocument()
    // The row's Copy link stays rendered; the modal drawer (ui/Dialog Sheet) hides the page
    // behind it from assistive tech, as a modal should, so query the hidden tree.
    expect(screen.getByRole('button', { name: /copy link/i, hidden: true })).toBeInTheDocument()
  })
})
