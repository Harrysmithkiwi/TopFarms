// New-applicant badges (Harry's ruling 2026-12-14: dashboard only, no email).
// "New" = viewed_at IS NULL on the employer's own jobs, withdrawn excluded. One module
// (src/lib/newApplicants.ts) and one RPC (get_my_new_application_counts, migration 119).

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const { rpcMock, auth } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  auth: {
    session: { user: { id: 'e1', email: 'farm@example.com' } },
    role: 'employer',
    signOut: () => {},
  },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
    // ApplicantPanel's verified-documents head count.
    from: () => ({
      select: () => ({
        eq: () => ({ eq: () => ({ limit: () => Promise.resolve({ count: 0 }) }) }),
      }),
    }),
  },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth }))

import { isNewApplication, tallyNewApplications } from '@/lib/newApplicants'
import { NewApplicationsBadge } from '@/components/ui/NewApplicationsBadge'
import { ApplicantPanel } from '@/components/ui/ApplicantPanel'
import { Sidebar } from '@/components/layout/Sidebar'
import { Nav } from '@/components/layout/Nav'

beforeEach(() => {
  rpcMock.mockReset()
  auth.role = 'employer'
})

describe('the "new" rule', () => {
  it('is unopened and not withdrawn', () => {
    expect(isNewApplication({ viewed_at: null, status: 'applied' })).toBe(true)
    expect(isNewApplication({ status: 'review' })).toBe(true)
    expect(isNewApplication({ viewed_at: '2026-12-14T00:00:00Z', status: 'applied' })).toBe(false)
    expect(isNewApplication({ viewed_at: null, status: 'withdrawn' })).toBe(false)
  })

  it('tallies the RPC rows per job and in total, dropping zeros', () => {
    const { byJob, total } = tallyNewApplications([
      { job_id: 'j1', new_count: 3 },
      { job_id: 'j2', new_count: 0 },
      { job_id: 'j3', new_count: 1 },
    ])
    expect(total).toBe(4)
    expect([...byJob]).toEqual([
      ['j1', 3],
      ['j3', 1],
    ])
    expect(tallyNewApplications(null)).toEqual({ byJob: new Map(), total: 0 })
  })
})

describe('NewApplicationsBadge', () => {
  it('says the count in words, with the noun for screen readers', () => {
    render(<NewApplicationsBadge count={3} />)
    expect(screen.getByText('3 new').textContent).toBe('3 new applications')
  })

  it('renders nothing for zero', () => {
    const { container } = render(<NewApplicationsBadge count={0} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('New pill on the applicant board', () => {
  const app = (over: Record<string, unknown>) =>
    ({
      id: 'a1',
      status: 'applied',
      created_at: '2026-12-14T00:00:00Z',
      seeker_profiles: { id: 's1', region: 'Canterbury' },
      ...over,
    }) as Parameters<typeof ApplicantPanel>[0]['application']

  const panel = (over: Record<string, unknown>) =>
    render(
      <ApplicantPanel
        application={app(over)}
        onTransition={() => {}}
        expanded={false}
        onToggle={() => {}}
        jobId="j1"
      />,
    )

  it('shows on an unopened application, named for screen readers', () => {
    panel({ viewed_at: null })
    expect(
      screen.getByRole('button', { name: /New application, not opened yet/ }),
    ).toBeInTheDocument()
  })

  it('is gone once opened, and never on a withdrawn one', () => {
    const { unmount } = panel({ viewed_at: '2026-12-14T01:00:00Z' })
    expect(screen.queryByText('New')).toBeNull()
    unmount()
    panel({ viewed_at: null, status: 'withdrawn' })
    expect(screen.queryByText('New')).toBeNull()
  })
})

describe('Dashboard nav badge', () => {
  const shell = () =>
    render(
      <MemoryRouter initialEntries={['/dashboard/employer/verification']}>
        <Nav links />
        <Sidebar />
      </MemoryRouter>,
    )

  it('totals every job, from ONE call shared by both navs', async () => {
    rpcMock.mockResolvedValue({
      data: [
        { job_id: 'j1', new_count: 2 },
        { job_id: 'j2', new_count: 1 },
      ],
      error: null,
    })
    shell()
    const links = await screen.findAllByRole('link', { name: 'Dashboard 3 new applications' })
    expect(links).toHaveLength(2)
    expect(rpcMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenCalledWith('get_my_new_application_counts')
  })

  it('shows no badge, and no "0", when the call fails', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom' } })
    shell()
    await waitFor(() => expect(rpcMock).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.getAllByRole('link', { name: 'Dashboard' })).toHaveLength(2)
    expect(screen.queryByText(/new/)).toBeNull()
  })

  it('never asks for a seeker', () => {
    auth.role = 'seeker'
    shell()
    expect(rpcMock).not.toHaveBeenCalled()
  })
})

describe('migration 119', () => {
  const sql = readFileSync(
    resolve(__dirname, '..', 'supabase/migrations/119_new_application_counts.sql'),
    'utf8',
  )
  it('is a definer function scoped to the caller, for authenticated only', () => {
    expect(sql).toMatch(/SECURITY DEFINER\s+SET search_path = ''/)
    expect(sql).toMatch(/ep\.user_id = v_uid/)
    expect(sql).toMatch(/v_uid uuid := auth\.uid\(\)/)
    expect(sql).toMatch(/a\.viewed_at IS NULL/)
    expect(sql).toMatch(
      /REVOKE ALL ON FUNCTION public\.get_my_new_application_counts\(\) FROM PUBLIC, anon/,
    )
    expect(sql).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.get_my_new_application_counts\(\) TO authenticated;/,
    )
  })
})
