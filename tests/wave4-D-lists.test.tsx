/**
 * Wave 4 ticket D: the three seeker list pages (MyApplications, SavedJobs,
 * SavedSearches) share one retry contract. A failed load shows ErrorState;
 * Retry re-enters LOADING (announced skeleton) and never flashes the empty
 * state between the error and the data (audit W4-apps-01, W4-saved-01,
 * W4-search-01, the cross-screen "retry flashes empty" theme).
 *
 * The supabase mock is a chainable thenable: every builder method returns the
 * builder, and awaiting it pulls the next queued response for that table.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type React from 'react'

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'user-123' } }, role: 'seeker', loading: false }),
}))
vi.mock('@/hooks/useSavedJobs', () => ({
  useSavedJobs: () => ({ isSaved: () => false, toggleSave: vi.fn() }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('sonner', () => {
  const fn: any = vi.fn()
  fn.success = vi.fn()
  fn.error = vi.fn()
  return { toast: fn }
})

type Resp = { data: unknown; error: unknown }
const queues = vi.hoisted(() => new Map<string, Array<Resp | Promise<Resp>>>())
const fallback: Resp = { data: null, error: null }
const updateSpy = vi.hoisted(() => vi.fn())

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      const builder: Record<string, unknown> = {}
      for (const m of ['select', 'eq', 'in', 'order', 'single', 'delete', 'update', 'insert']) {
        builder[m] = () => builder
      }
      builder.update = (values: unknown) => {
        updateSpy(table, values)
        return builder
      }
      builder.then = (resolve: (r: Resp) => unknown, reject: (e: unknown) => unknown) =>
        Promise.resolve(queues.get(table)?.shift() ?? fallback).then(resolve, reject)
      return builder
    },
    rpc: () => Promise.resolve(fallback),
  },
}))

import { MyApplications } from '@/pages/dashboard/seeker/MyApplications'
import { SavedJobs } from '@/pages/dashboard/seeker/SavedJobs'
import { SavedSearches } from '@/pages/dashboard/seeker/SavedSearches'

function queue(table: string, ...responses: Array<Resp | Promise<Resp>>) {
  queues.set(table, [...(queues.get(table) ?? []), ...responses])
}
function deferred() {
  let release: (r: Resp) => void = () => {}
  const promise = new Promise<Resp>((r) => (release = r))
  return { promise, release }
}
const FAIL: Resp = { data: null, error: { message: 'network' } }

beforeEach(() => {
  queues.clear()
  updateSpy.mockClear()
})

function renderAt(node: React.ReactNode) {
  return render(<MemoryRouter>{node}</MemoryRouter>)
}

/** The shared assertion: during the retry window we are loading, not failed, not empty. */
function expectLoadingNotEmpty(emptyCopy: RegExp) {
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.queryByText(emptyCopy)).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
}

describe('Wave 4 D: retry re-enters loading on every list page', () => {
  it('SavedSearches: error with retry, then loading, then data (never the empty copy)', async () => {
    queue('saved_searches', FAIL)
    renderAt(<SavedSearches />)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.queryByText(/haven't saved any searches/i)).not.toBeInTheDocument()

    const next = deferred()
    queue('saved_searches', next.promise)
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expectLoadingNotEmpty(/haven't saved any searches/i)

    next.release({
      data: [
        {
          id: 'r1',
          user_id: 'user-123',
          name: 'Dairy in Waikato',
          search_params: 'q=calf+rearer&region=Waikato',
          created_at: '2026-05-04T00:00:00Z',
          updated_at: '2026-05-04T00:00:00Z',
        },
      ],
      error: null,
    })
    await waitFor(() => expect(screen.getByText('Dairy in Waikato')).toBeInTheDocument())
    // W4-search-04: a keyword is part of the summary, not "No filters".
    expect(screen.getByText(/calf rearer/)).toBeInTheDocument()
  })

  it('SavedJobs: retry shows loading, never the empty copy, before data', async () => {
    queue('saved_jobs', FAIL)
    renderAt(<SavedJobs />)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    const next = deferred()
    queue('saved_jobs', next.promise)
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expectLoadingNotEmpty(/haven't saved any jobs/i)

    next.release({ data: [], error: null })
    await waitFor(() => expect(screen.getByText(/haven't saved any jobs/i)).toBeInTheDocument())
  })

  it('MyApplications: retry shows loading, never the empty copy, before data', async () => {
    queue('seeker_profiles', { data: { id: 'p1' }, error: null })
    queue('applications', FAIL)
    renderAt(<MyApplications />)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    const next = deferred()
    queue('seeker_profiles', next.promise)
    queue('applications', { data: [], error: null })
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expectLoadingNotEmpty(/haven't applied to any jobs/i)

    next.release({ data: { id: 'p1' }, error: null })
    await waitFor(() =>
      expect(screen.getByText(/haven't applied to any jobs/i)).toBeInTheDocument(),
    )
    // The empty state's one next action is "Find work" (W4-apps-02).
    expect(screen.getByRole('link', { name: 'Find work' })).toHaveAttribute('href', '/jobs')
  })
})

describe('Wave 4 D: declining an interview asks in the shared Dialog, not window.confirm', () => {
  const INTERVIEW_APP = {
    id: 'a1',
    job_id: 'j1',
    seeker_id: 'p1',
    status: 'interview',
    created_at: '2026-12-01T00:00:00Z',
    interview_accepted_at: null,
    jobs: {
      id: 'j1',
      title: 'Farm hand',
      region: 'Northland',
      employer_profiles: { farm_name: 'Kauri Downs', region: 'Northland' },
    },
  }

  async function openDecline() {
    queue('seeker_profiles', { data: { id: 'p1' }, error: null })
    queue('applications', { data: [INTERVIEW_APP], error: null })
    const confirmSpy = vi.spyOn(window, 'confirm')
    renderAt(<MyApplications />)
    await waitFor(() => expect(screen.getAllByText('Farm hand').length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(confirmSpy).not.toHaveBeenCalled()
    confirmSpy.mockRestore()
    return screen.findByRole('dialog', { name: /decline this interview/i })
  }

  it('"Keep it" closes without writing', async () => {
    const dialog = await openDecline()
    expect(dialog).toHaveTextContent(/withdraws your application for Farm hand/)
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('confirming withdraws the application and closes', async () => {
    await openDecline()
    fireEvent.click(screen.getByRole('button', { name: 'Decline interview' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(updateSpy).toHaveBeenCalledWith('applications', { status: 'withdrawn' })
  })
})
