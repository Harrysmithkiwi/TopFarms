/**
 * Wave 5 ticket B: the applicants screen (ApplicantDashboard + ApplicantPanel).
 *
 * Behavioural where tests/employer-p0-wave5.test.tsx was static: the job switcher is
 * driven and the path it navigates to is matched against the real route table. Plus
 * the rows this ticket closed: the bulk shortlist queue (06), in-place unauthorised
 * (07), CSV escaping (10), and the retry that re-enters loading instead of flashing
 * the empty state.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, matchRoutes } from 'react-router'
import type { ApplicationStatus } from '@/types/domain'

const { fromMock, navigateMock, toastMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  navigateMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'u-1' } } } }) },
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) },
  },
}))
vi.mock('sonner', () => ({ toast: toastMock }))
vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => {
  const auth = {
    session: { user: { id: 'u-1' } },
    role: 'employer',
    loading: false,
    signOut: vi.fn(),
  }
  return { useAuth: () => auth }
})
vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  useNavigate: () => navigateMock,
}))
// The fee modal is ticket C's; here only the queue that opens it is under test.
vi.mock('@/pages/dashboard/employer/PlacementFeeModal', () => ({
  PlacementFeeModal: (p: {
    candidateName: string
    onConfirm: () => Promise<void>
    onCancel: () => void
  }) => (
    <div role="dialog" aria-label={`Fee for ${p.candidateName}`}>
      <button onClick={() => void p.onConfirm()}>Confirm fee</button>
      <button onClick={p.onCancel}>Cancel fee</button>
    </div>
  ),
}))
// AI summary + documents fetch on expand/mount; not this ticket.
vi.mock('@/components/ui/AICandidateSummary', () => ({ AICandidateSummary: () => null }))
vi.mock('@/components/ui/ApplicantDocuments', () => ({ ApplicantDocuments: () => null }))

import { ApplicantDashboard } from '@/pages/dashboard/employer/ApplicantDashboard'
import { ApplicantPanel } from '@/components/ui/ApplicantPanel'

type Result = { data: unknown; error: unknown }

function chain(single: Result, list: Result | (() => Result)) {
  const obj: Record<string, unknown> = {}
  const self = () => obj
  Object.assign(obj, {
    select: self,
    eq: self,
    in: self,
    order: self,
    limit: self,
    update: self,
    single: () => Promise.resolve(single),
    maybeSingle: () => Promise.resolve(single),
    then: (ok: (r: Result) => unknown, bad?: (e: unknown) => unknown) =>
      Promise.resolve(typeof list === 'function' ? list() : list).then(ok, bad),
  })
  return obj
}

const JOB = {
  id: 'job-1',
  title: 'Herd Manager',
  employer_id: 'emp-1',
  salary_min: 60000,
  salary_max: 70000,
}
const OTHER_JOB = { id: 'job-2', title: 'Relief Milker' }

function app(id: string, region: string, status: ApplicationStatus) {
  return {
    id,
    status,
    created_at: '2026-12-01T00:00:00Z',
    seeker_profiles: { id: `sp-${id}`, user_id: `su-${id}`, region, years_experience: 4 },
  }
}

let applications: () => Result
let job: Result

beforeEach(() => {
  navigateMock.mockClear()
  Object.values(toastMock).forEach((f) => f.mockClear())
  applications = () => ({ data: [], error: null })
  job = { data: JOB, error: null }
  fromMock.mockReset()
  fromMock.mockImplementation((table: string) => {
    if (table === 'employer_profiles')
      return chain(
        { data: { id: 'emp-1', farm_name: 'Test Farm' }, error: null },
        { data: [], error: null },
      )
    if (table === 'jobs') return chain(job, { data: [JOB, OTHER_JOB], error: null })
    if (table === 'applications') return chain({ data: null, error: null }, () => applications())
    return chain({ data: null, error: null }, { data: [], error: null })
  })
})

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard/employer/jobs/job-1/applicants']}>
      <Routes>
        <Route path="/dashboard/employer/jobs/:id/applicants" element={<ApplicantDashboard />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('W5-applicants-01: the job switcher lands on a registered route', () => {
  it('navigates to a path the legacy route table matches, not the catch-all', async () => {
    renderDashboard()
    const listing = await screen.findByLabelText('Listing')
    await screen.findByRole('option', { name: /Relief Milker/ })
    fireEvent.change(listing, { target: { value: 'job-2' } })

    expect(navigateMock).toHaveBeenCalledTimes(1)
    const target = navigateMock.mock.calls[0][0] as string

    const paths = [
      ...readFileSync('src/legacyRoutes.tsx', 'utf8').matchAll(/path: '([^']+)'/g),
    ].map((m) => ({ path: m[1] }))
    const match = matchRoutes(paths, target)
    expect(match?.[0].route.path).toBe('/dashboard/employer/jobs/:id/applicants')
    expect(match?.[0].params.id).toBe('job-2')
  })
})

describe('W5-applicants-02/12: every toolbar control has a name and a state', () => {
  it('names the search and sort, and marks the pressed chip and layout', async () => {
    renderDashboard()
    expect(await screen.findByRole('textbox', { name: 'Search applicants' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Sort applicants' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'New' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }))
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('W5-applicants-03: no control nested in the row toggle', () => {
  it('keeps the named checkbox outside the aria-expanded toggle', () => {
    render(
      <MemoryRouter>
        <ApplicantPanel
          application={app('a1', 'Waikato', 'applied')}
          onTransition={vi.fn()}
          expanded={false}
          onToggle={vi.fn()}
          isSelected={false}
          onSelect={vi.fn()}
          jobId="job-1"
        />
      </MemoryRouter>,
    )
    const checkbox = screen.getByRole('checkbox', { name: /Select Seeker from Waikato/ })
    const toggle = screen.getByRole('button', { name: /Seeker from Waikato/, expanded: false })
    expect(toggle.contains(checkbox)).toBe(false)
    expect(checkbox.closest('[aria-expanded]')).toBeNull()
    expect(toggle.querySelectorAll('input, button, a, select, [role="checkbox"]')).toHaveLength(0)
  })
})

describe('W5-applicants-05: loading is announced, and retry goes back to it', () => {
  it('pairs hidden skeletons with one polite status', () => {
    renderDashboard()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Loading applicants')
    const shapes = status.querySelectorAll('.animate-pulse')
    expect(shapes).toHaveLength(3)
    shapes.forEach((s) => expect(s).toHaveAttribute('aria-hidden', 'true'))
  })

  it('a retry re-enters loading instead of flashing "No applicants yet"', async () => {
    applications = () => ({ data: null, error: { code: '500', message: 'down' } })
    renderDashboard()
    const retry = await screen.findByRole('button', { name: /try again|retry/i })

    let resolve!: (r: Result) => void
    const pending = new Promise<Result>((r) => (resolve = r))
    fromMock.mockImplementation((table: string) => {
      if (table === 'employer_profiles')
        return chain(
          { data: { id: 'emp-1', farm_name: 'Test Farm' }, error: null },
          { data: [], error: null },
        )
      if (table === 'jobs') return chain(job, { data: [JOB], error: null })
      if (table === 'applications') {
        const c = chain({ data: null, error: null }, { data: [], error: null })
        c.then = (ok: (r: Result) => unknown) => pending.then(ok)
        return c
      }
      return chain({ data: null, error: null }, { data: [], error: null })
    })

    fireEvent.click(retry)
    expect(screen.getByRole('status')).toHaveTextContent('Loading applicants')
    expect(screen.queryByText('No applicants yet')).toBeNull()
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.queryByText('No applicants yet')).toBeNull()

    await act(async () => resolve({ data: [], error: null }))
    expect(await screen.findByText('No applicants yet')).toBeTruthy()
  })
})

describe('W5-applicants-07: unauthorised renders in place', () => {
  it('shows the denied state for someone else’s listing and does not redirect', async () => {
    job = { data: { ...JOB, employer_id: 'emp-OTHER' }, error: null }
    renderDashboard()
    expect(
      await screen.findByRole('heading', { name: "We could not open this listing" }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to your dashboard' })).toHaveAttribute(
      'href',
      '/dashboard/employer',
    )
    expect(navigateMock).not.toHaveBeenCalled()
  })
})

describe('W5-applicants-06: bulk shortlist confirms each fee in turn', () => {
  it('queues the eligible, skips the rest, and cancel stops the batch', async () => {
    applications = () => ({
      data: [
        app('a1', 'Waikato', 'review'),
        app('a2', 'Taranaki', 'interview'),
        app('a3', 'Otago', 'declined'),
        app('a4', 'Southland', 'review'),
      ],
      error: null,
    })
    renderDashboard()
    for (const r of ['Waikato', 'Taranaki', 'Otago', 'Southland'])
      fireEvent.click(await screen.findByRole('checkbox', { name: new RegExp(r) }))
    fireEvent.click(screen.getByRole('button', { name: /shortlist selected/i }))

    // Declined cannot reach shortlisted: skipped and said so.
    expect(toastMock.info).toHaveBeenCalledWith(
      expect.stringMatching(/1 selected applicant is past shortlisting/),
    )
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: /Waikato/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Confirm fee' }))
    expect(await screen.findByRole('dialog', { name: /Taranaki/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel fee' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    // Southland was still queued: the stop is said out loud, not silent.
    expect(toastMock.info).toHaveBeenLastCalledWith(
      expect.stringMatching(/Stopped\. 1 more selected applicant was not shortlisted/),
    )
  })
})

describe('W5-applicants-10: CSV export is quoted and formula-safe', () => {
  it('quotes every field, doubles quotes, and defuses a leading =', async () => {
    applications = () => ({ data: [app('a1', '=HYPERLINK("x"), Waikato', 'applied')], error: null })
    let blob: Blob | undefined
    const createObjectURL = vi.fn((b: Blob) => {
      blob = b
      return 'blob:x'
    })
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    renderDashboard()
    fireEvent.click(await screen.findByRole('checkbox', { name: /HYPERLINK/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Export' }))

    await waitFor(() => expect(blob).toBeDefined())
    const text = await blob!.text()
    const [header, row] = text.split('\r\n')
    expect(header).toBe('"Name","Region","Experience","Status"')
    expect(row).toContain(`"'=HYPERLINK(""x""), Waikato"`)
    expect(row.endsWith('"Applied"')).toBe(true)
    click.mockRestore()
  })
})
