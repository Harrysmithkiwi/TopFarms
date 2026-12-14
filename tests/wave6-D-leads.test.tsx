import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// Wave 6 ticket D: the admin leads screens. Each test names the audit row it holds.

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
  },
}))
vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), message: vi.fn(), warning: vi.fn() },
}))

import { AdminLeadsStaging } from '@/pages/admin/AdminLeadsStaging'
import { AdminLeads } from '@/pages/admin/AdminLeads'
import { AdminLeadsOutreach } from '@/pages/admin/AdminLeadsOutreach'
import { LeadsFunnel } from '@/components/admin/LeadsFunnel'
import { LeadsWorklist } from '@/components/admin/LeadsWorklist'
import { ContactGlyphs } from '@/components/admin/LeadContact'
import { finishDraft } from '../supabase/functions/lead-draft-email/footer.ts'

const WORKLIST = { to_review: 3, to_send: 0, awaiting_reply: 0, followups_due: 0, followups: [] }

const STAGING_ROW = {
  id: 'stg-1',
  created_at: '2026-12-10T00:00:00Z',
  source: 'trademe',
  source_ref: null,
  raw_excerpt: null,
  structured: { type: 'employer', display_name: 'Okuora Farms', region: 'Canterbury' },
  confidence: 0.9,
  missing_fields: [],
  dedupe_status: 'unique',
  dedupe_match_id: null,
}

const LEAD_ROW = {
  id: 'lead-1',
  created_at: '2026-12-01T00:00:00Z',
  type: 'employer',
  display_name: 'Ferniehurst Station',
  region: 'Canterbury',
  role_or_category: null,
  source: 'fb_manual_capture',
  source_ref: null,
  contact: { email: 'boss@ferniehurst.nz' },
  notes: null,
  status: 'new',
  status_changed_at: '2026-12-01T00:00:00Z',
  converted_user_id: null,
  category: 'domestic',
  follow_up_date: null,
  salary_text: null,
  summary: null,
  advertiser_name: null,
  is_recruiter: false,
  drafted_email: { subject: 'Hello', body: 'A long body. '.repeat(200) },
  draft_model: null,
  contacted_at: null,
}

const FUNNEL = {
  total: 2,
  by_status: { new: 2, contacted: 0, onboarded: 0, dead: 0 },
  converted: 0,
  pending_review: 394,
}

function serve(map: Record<string, unknown>) {
  rpcMock.mockImplementation((name: string) =>
    Promise.resolve(
      name in map ? { data: map[name], error: null } : { data: null, error: null },
    ),
  )
}

/** Tab forward until `el` holds focus. Fails loudly if it never does. */
async function tabTo(el: HTMLElement) {
  for (let i = 0; i < 40; i++) {
    if (document.activeElement === el) return
    await userEvent.tab()
  }
  expect.fail('the control never took focus by tabbing')
}

const called = (name: string) => rpcMock.mock.calls.filter(([n]) => n === name).length

beforeEach(() => {
  rpcMock.mockReset()
  localStorage.clear()
})

function renderStaging() {
  serve({
    admin_leads_worklist: WORKLIST,
    admin_leads_staging_list: { rows: [STAGING_ROW], total: 1 },
  })
  return render(
    <MemoryRouter>
      <AdminLeadsStaging />
    </MemoryRouter>,
  )
}

describe('Employer staging', () => {
  it('W6-shell-01: a row opens its drawer by Tab + Enter', async () => {
    renderStaging()
    await tabTo(await screen.findByRole('button', { name: 'Okuora Farms' }))
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })

  it('W6-leads-staging-01: a, r and s in an open lead do nothing', async () => {
    renderStaging()
    fireEvent.click(await screen.findByRole('button', { name: 'Okuora Farms' }))
    await screen.findByRole('button', { name: 'Approve' })
    for (const key of ['a', 'r', 's']) fireEvent.keyDown(document.body, { key })
    expect(called('admin_lead_approve')).toBe(0)
    expect(called('admin_lead_reject')).toBe(0)
  })

  it('W6-leads-staging-03: arrow keys keep scrolling the page', async () => {
    renderStaging()
    await screen.findByText('Okuora Farms')
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown' })).toBe(true)
    // j still moves the cursor, and the shortcuts can be switched off.
    expect(fireEvent.keyDown(document.body, { key: 'j' })).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Turn off' }))
    expect(fireEvent.keyDown(document.body, { key: 'j' })).toBe(true)
    expect(localStorage.getItem('tf-admin-staging-shortcuts')).toBe('off')
  })

  it('W6-leads-staging-02: a bulk approve waits for a confirm', async () => {
    renderStaging()
    await screen.findByText('Okuora Farms')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Approve 1' }))
    expect(called('admin_lead_bulk_approve')).toBe(0)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Approve 1 into the pipeline?')
    fireEvent.click(screen.getAllByRole('button', { name: 'Approve 1' }).at(-1)!)
    await waitFor(() => expect(called('admin_lead_bulk_approve')).toBe(1))
  })

  it('W6-leads-staging-05/09: sentence-case title and a real Checkbox for Hide expired', async () => {
    renderStaging()
    expect(await screen.findByRole('heading', { name: 'Employer staging' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Hide expired' })).toBeInTheDocument()
    expect(document.querySelector('input[type="checkbox"]')).toBeNull()
  })
})

describe('Leads pipeline', () => {
  function renderLeads() {
    serve({ admin_analytics_leads: FUNNEL, admin_leads_list: { rows: [LEAD_ROW], total: 1 } })
    return render(<AdminLeads />)
  }

  it('W6-leads-01: status, type and source read as words', async () => {
    renderLeads()
    await screen.findByText('Ferniehurst Station')
    const row = within(screen.getByText('Ferniehurst Station').closest('tr')!)
    expect(row.getByText('New')).toBeInTheDocument()
    expect(row.getByText('Employer')).toBeInTheDocument()
    expect(row.getByText('FB (manual capture)')).toBeInTheDocument()
    expect(screen.queryByText('fb_manual_capture')).toBeNull()
  })

  it('W6-shell-01 + W6-leads-02: keyboard opens the drawer; the body is copied, not put in the mailto', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const hrefs: string[] = []
    const loc = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...loc,
        set href(v: string) {
          hrefs.push(v)
        },
      },
    })
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)

    renderLeads()
    await tabTo(await screen.findByRole('button', { name: 'Ferniehurst Station' }))
    await userEvent.keyboard('{Enter}')
    fireEvent.click(await screen.findByRole('button', { name: /Copy & open email/ }))

    await waitFor(() => expect(hrefs).toHaveLength(1))
    // The copied body carries the signup link and STOP footer (rulings G1/G2).
    expect(writeText).toHaveBeenCalledWith(finishDraft(LEAD_ROW.drafted_email.body))
    expect(hrefs[0]).toBe('mailto:boss@ferniehurst.nz?subject=Hello')
    expect(open).not.toHaveBeenCalled()

    Object.defineProperty(window, 'location', { configurable: true, value: loc })
    open.mockRestore()
  })
})

describe('Outreach', () => {
  it('W6-shell-01: a row opens its drawer by Tab + Enter, and nothing sends from it', async () => {
    serve({
      admin_outreach_list: {
        rows: [
          {
            id: 'o-1',
            created_at: '2026-12-01T00:00:00Z',
            source: 'fb_manual_capture',
            source_ref: null,
            raw_excerpt: null,
            structured: { display_name: 'Halter Farm', region: 'Waikato' },
            drafted_reply: 'Hi there',
            draft_model: null,
            outreach_status: 'drafted',
            sent_at: null,
            responded_at: null,
          },
        ],
        total: 1,
      },
    })
    render(<AdminLeadsOutreach />)
    await tabTo(await screen.findByRole('button', { name: 'Halter Farm' }))
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByLabelText('Reply draft')).toHaveValue('Hi there')
    expect(screen.queryByRole('button', { name: /^send/i })).toBeNull()
  })
})

describe('LeadsFunnel', () => {
  it('Retry re-fetches instead of leaving a blank (was a no-op)', async () => {
    rpcMock
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      .mockResolvedValueOnce({ data: FUNNEL, error: null })
    render(<LeadsFunnel />)
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText(/394 awaiting review in staging/)).toBeInTheDocument()
    expect(rpcMock).toHaveBeenCalledTimes(2)
  })

  it('announces its loading state', () => {
    rpcMock.mockReturnValue(new Promise(() => {}))
    render(<LeadsFunnel />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading the leads funnel')
  })
})

describe('LeadsWorklist', () => {
  it('W6-leads-staging-10: says when it cannot load, and Retry re-fetches', async () => {
    rpcMock
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      .mockResolvedValueOnce({ data: WORKLIST, error: null })
    render(
      <MemoryRouter>
        <LeadsWorklist />
      </MemoryRouter>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading the worklist')
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    const tile = await screen.findByRole('button', { name: /Drafts to send/ })
    // W6-leads-staging-04: a zero tile is not dimmed with opacity.
    expect(tile.getAttribute('style') ?? '').not.toMatch(/opacity/)
  })
})

describe('ContactGlyphs', () => {
  it('W6-leads-03: the links carry the name, the icons are hidden', () => {
    render(<ContactGlyphs contact={{ email: 'a@b.nz', phone: '021 123' }} />)
    expect(screen.getByRole('link', { name: 'Email a@b.nz' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Call 021 123' })).toBeInTheDocument()
  })
})
