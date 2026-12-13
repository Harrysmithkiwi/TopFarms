/**
 * Wave 2 ticket 05 — job detail on concept C.
 *
 * Three things the page could only be wrong about at runtime:
 *
 *   a) Labels. One label per intent sitewide (CLAUDE.md (Design), spec §Labels): "Find work",
 *      "Sign in", "Create a profile". The page shipped "Log In" and "Sign Up Free", and
 *      "Apply Now" where the in-flow action is "Apply".
 *   b) Share. `navigator.clipboard.writeText` returns a promise and the page ignored it,
 *      so "Link copied to clipboard" appeared whether or not the copy happened — a
 *      permission-denied clipboard told the user their link was on it.
 *   c) Salary. `toLocaleString()` with no locale reads the ambient one, so the server and
 *      the browser can group a number differently and the figure flickers on hydration.
 *
 * Rendered through the page, not scanned: (b) and (c) are both invisible in the source.
 * The salary test pins the LOCALE by making the ambient one disagree — under Node both
 * `toLocaleString()` and `toLocaleString('en-NZ')` print "65,000", so a bare text
 * assertion would have been green before the fix.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const { fromMock, toastMock, authState } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  // Referentially STABLE: JobDetail's load effect lists `session` in its deps, so a fresh
  // literal per render re-fires the fetch forever. Tests mutate the fields.
  authState: {
    session: null as null | { user: { id: string } },
    role: null as string | null,
    loading: false,
  },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
    rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
    functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) },
  },
}))
vi.mock('sonner', () => ({ toast: toastMock }))
vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }))
vi.mock('@/hooks/useSavedJobs', () => ({
  useSavedJobs: () => ({ isSaved: () => false, toggleSave: vi.fn() }),
}))

import { JobDetail } from '@/pages/jobs/JobDetail'

const JOB_ID = '11111111-2222-4333-8444-555555555555'

const jobRow = {
  id: JOB_ID,
  title: 'Herd Manager',
  status: 'active',
  region: 'Waikato',
  contract_type: 'permanent',
  salary_min: 65000,
  salary_max: 85000,
  expires_at: null,
  start_date: null,
  created_at: '2026-08-01T00:00:00Z',
  employer_profiles: { id: 'e1', farm_name: 'UAT Station', region: 'Waikato', herd_size: null },
}

const TABLES: Record<string, { row?: unknown; list?: unknown; count?: number }> = {
  jobs: { row: jobRow, list: [] },
  job_skills: { list: [] },
  employer_verifications: { list: [] },
  applications: { row: null, list: [], count: 0 },
  seeker_profiles: { row: { id: 'sp-1' } },
  match_scores: { row: null },
}

function builderFor(table: string) {
  const cfg = TABLES[table] ?? {}
  const result = { data: cfg.list ?? [], error: null, count: cfg.count ?? 0 }
  const builder: Record<string, unknown> = {
    single: () => Promise.resolve({ data: cfg.row ?? null, error: null }),
    maybeSingle: () => Promise.resolve({ data: cfg.row ?? null, error: null }),
    then: (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve),
  }
  for (const m of ['select', 'eq', 'neq', 'limit', 'order', 'in', 'gte', 'lte', 'upsert']) {
    builder[m] = () => builder
  }
  return builder
}

// useParams reads from a matched route, so JobDetail needs a real <Route> — mounted bare it
// leaves jobId undefined and renders its 404.
const renderJobDetail = () =>
  render(
    <MemoryRouter initialEntries={[`/jobs/${JOB_ID}`]}>
      <Routes>
        <Route path="/jobs/:id" element={<JobDetail />} />
      </Routes>
    </MemoryRouter>,
  )

/** jsdom ships no clipboard. `resolves: false` is the permission-denied case. */
function stubClipboard({ resolves }: { resolves: boolean }) {
  const writeText = resolves
    ? vi.fn(() => Promise.resolve())
    : vi.fn(() => Promise.reject(new Error('NotAllowedError')))
  Object.defineProperty(window.navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
    writable: true,
  })
  return writeText
}

beforeEach(() => {
  fromMock.mockReset()
  fromMock.mockImplementation((table: string) => builderFor(table))
  toastMock.success.mockClear()
  toastMock.error.mockClear()
  authState.session = null
  authState.role = null
})

afterEach(() => vi.restoreAllMocks())

describe('job detail labels', () => {
  it('offers a visitor "Sign in" and "Create a profile", not "Log In" and "Sign Up Free"', async () => {
    const { container } = renderJobDetail()
    await screen.findByRole('heading', { name: 'Herd Manager' })

    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Create a profile' }).length).toBeGreaterThan(0)
    expect(container.textContent).not.toMatch(/Log In|Sign Up Free|Sign up free/)
  })

  it('names the seeker action "Apply", not "Apply Now"', async () => {
    authState.session = { user: { id: 'u-seeker' } }
    authState.role = 'seeker'
    renderJobDetail()

    expect(await screen.findByRole('button', { name: 'Apply' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /apply now/i })).not.toBeInTheDocument()
  })

  it('sends a visitor off a dead listing with "Find work"', async () => {
    // A malformed id short-circuits to the not-found branch without a fetch (TF-008), which
    // is the only way to reach that heading and its one action.
    render(
      <MemoryRouter initialEntries={['/jobs/not-a-uuid']}>
        <Routes>
          <Route path="/jobs/:id" element={<JobDetail />} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Listing not available' })
    expect(screen.getByRole('link', { name: 'Find work' })).toHaveAttribute('href', '/jobs')
  })
})

describe('job detail share', () => {
  it('says "Link copied" only once the clipboard resolved', async () => {
    const writeText = stubClipboard({ resolves: true })
    renderJobDetail()
    await screen.findByRole('heading', { name: 'Herd Manager' })

    fireEvent.click(screen.getByRole('button', { name: 'Share job listing' }))

    await waitFor(() => expect(toastMock.success).toHaveBeenCalled())
    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(toastMock.error).not.toHaveBeenCalled()
  })

  it('shows an error and no "Link copied" when the clipboard rejects', async () => {
    stubClipboard({ resolves: false })
    renderJobDetail()
    await screen.findByRole('heading', { name: 'Herd Manager' })

    fireEvent.click(screen.getByRole('button', { name: 'Share job listing' }))

    await waitFor(() => expect(toastMock.error).toHaveBeenCalled())
    expect(toastMock.success).not.toHaveBeenCalled()
  })

  it('is honest from the sidebar share too', async () => {
    stubClipboard({ resolves: false })
    renderJobDetail()
    await screen.findByRole('heading', { name: 'Herd Manager' })

    // `hidden lg:block` is CSS only, so the sidebar renders here.
    fireEvent.click(screen.getByRole('button', { name: 'Share this job' }))

    await waitFor(() => expect(toastMock.error).toHaveBeenCalled())
    expect(toastMock.success).not.toHaveBeenCalled()
  })
})

describe('job detail sticky offsets', () => {
  // jsdom computes no sticky offset, so this holds the property of the source. Both bars
  // read the one header-height variable: at top-0 the breadcrumb pinned BEHIND the header,
  // and at top-20 the sidebar card tucked under the breadcrumb.
  it('offsets both sticky elements from the header-height variable', () => {
    const src = readFileSync(resolve(__dirname, '..', 'src/pages/jobs/JobDetail.tsx'), 'utf-8')
    expect(src).toContain('sticky top-[var(--header-h)]')
    expect(src).toContain('sticky top-[calc(var(--header-h)+60px)]')
    expect(src).not.toMatch(/sticky top-(0|20)\b/)
  })
})

describe('job detail salary', () => {
  it('groups the figure en-NZ whatever the ambient locale does', async () => {
    // The ambient locale now groups with a dot. Only an explicit 'en-NZ' prints a comma, so
    // this fails against `toLocaleString()` and passes against `toLocaleString('en-NZ')`.
    const real = Number.prototype.toLocaleString
    vi.spyOn(Number.prototype, 'toLocaleString').mockImplementation(function (
      this: number,
      locales?: Intl.LocalesArgument,
      options?: Intl.NumberFormatOptions,
    ) {
      return real.call(this, locales ?? 'de-DE', options)
    })

    const { container } = renderJobDetail()
    await screen.findByRole('heading', { name: 'Herd Manager' })

    expect(container.textContent).toContain('$65,000 to $85,000 per year')
    expect(container.textContent).not.toContain('65.000')
  })
})
