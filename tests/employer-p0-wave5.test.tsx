/**
 * Employer-side P0 rows from the v3.0 uplift audit:
 *   W5-dashboard-01  label vocabulary ("Post a job" is the only action label)
 *   W5-dashboard-02  archive confirm had no dialog semantics / focus trap / Escape
 *   W5-applicants-01 job switcher navigated to an unregistered route
 *   W5-applicants-02 search input + sort select had no accessible name
 *   W5-applicants-03 bulk checkbox nested inside the row toggle (nested-interactive)
 *   W5-applicants-04 status chips could not wrap out of the 342px mobile column
 *   W5-applicants-05 loading was three mute skeletons — nothing announced
 *   W3-emp-step5-01  three "Start now" buttons were `onStart={() => {}}`
 *
 * Behavioural where jsdom can see it; static-source guards for the two
 * contracts that are a string or a route-table pairing (pattern:
 * tests/onboard-emp-cta-01-guard.test.ts, tests/a11y-focus-motion.test.tsx).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ApplicationStatus } from '@/types/domain'

const { fromMock, navigateMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  navigateMock: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'u-1' } } } }) },
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) },
  },
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))

vi.mock('@/hooks/useAuth', () => {
  const auth = { session: { user: { id: 'u-1' } }, role: 'employer', loading: false }
  return { useAuth: () => auth }
})

vi.mock('@/hooks/useVerifications', () => ({
  useVerifications: () => ({
    verifications: [],
    loading: false,
    trustLevel: 'fully_verified',
    refresh: vi.fn(),
  }),
}))

vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  useNavigate: () => navigateMock,
}))

import { EmployerDashboard } from '@/pages/dashboard/EmployerDashboard'
import { ApplicantDashboard } from '@/pages/dashboard/employer/ApplicantDashboard'
import { ApplicantPanel } from '@/components/ui/ApplicantPanel'
import { Step5Verification } from '@/pages/onboarding/steps/Step5Verification'

type Result = { data: unknown; error: unknown }

// Supabase query builder stand-in: every filter returns the same object, the
// object itself is thenable (list reads `await` the chain) and `single()`
// resolves the row read.
function chain(single: Result, list: Result) {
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
    then: (onFulfilled: (r: Result) => unknown) => Promise.resolve(list).then(onFulfilled),
  })
  return obj
}

const JOB = {
  id: 'job-1',
  title: 'Herd Manager',
  region: 'Waikato',
  status: 'active',
  employer_id: 'emp-1',
  salary_min: 60000,
  salary_max: 70000,
  views_count: 3,
}

beforeEach(() => {
  navigateMock.mockClear()
  fromMock.mockReset()
  fromMock.mockImplementation((table: string) => {
    if (table === 'employer_profiles') {
      return chain(
        {
          data: {
            id: 'emp-1',
            farm_name: 'Test Farm',
            onboarding_step: 8,
            onboarding_complete: true,
          },
          error: null,
        },
        { data: [], error: null },
      )
    }
    if (table === 'jobs') {
      return chain({ data: JOB, error: null }, { data: [JOB], error: null })
    }
    return chain({ data: null, error: null }, { data: [], error: null })
  })
})

const DASHBOARD_SRC = readFileSync('src/pages/dashboard/EmployerDashboard.tsx', 'utf8')
const APPLICANTS_SRC = readFileSync('src/pages/dashboard/employer/ApplicantDashboard.tsx', 'utf8')
const LEGACY_ROUTES_SRC = readFileSync('src/legacyRoutes.tsx', 'utf8')

describe('W5-dashboard-01 — one action label sitewide', () => {
  it('EmployerDashboard says "Post a job" and nothing else', () => {
    expect(DASHBOARD_SRC).not.toMatch(/Post a Job/)
    expect(DASHBOARD_SRC).not.toMatch(/Post (Your|your) First Job/)
    // Header CTA + empty state.
    expect(DASHBOARD_SRC.match(/Post a job/g) ?? []).toHaveLength(2)
  })
})

describe('W5-dashboard-02 — the archive confirm is a real dialog', () => {
  it('has alertdialog semantics, takes focus, and closes on Escape', async () => {
    render(
      <MemoryRouter>
        <EmployerDashboard />
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /^Archive$/ }))

    // Irreversible, so ui/Dialog tone="destructive": role alertdialog, no outside-click dismiss.
    const dialog = screen.getByRole('alertdialog', { name: /Archive this listing/i })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog.contains(document.activeElement)).toBe(true)

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})

describe('W5-applicants-01 — the job switcher lands on a registered route', () => {
  it('navigates to /dashboard/employer/jobs/:id/applicants, which the table owns', () => {
    expect(APPLICANTS_SRC).not.toMatch(/\/dashboard\/employer\/applicants\//)
    expect(APPLICANTS_SRC).toMatch(/\/dashboard\/employer\/jobs\/\$\{[^}]+\}\/applicants/)
    expect(LEGACY_ROUTES_SRC).toMatch(/'\/dashboard\/employer\/jobs\/:id\/applicants'/)
  })
})

describe('ApplicantDashboard toolbar and loading state', () => {
  function renderDashboard() {
    return render(
      <MemoryRouter initialEntries={['/dashboard/employer/jobs/job-1/applicants?job=job-1']}>
        <ApplicantDashboard />
      </MemoryRouter>,
    )
  }

  it('W5-applicants-05: announces loading politely, with the skeletons hidden', () => {
    renderDashboard()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent(/loading applicants/i)
    expect(document.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBe(3)
  })

  it('W5-applicants-02: the search input and the sort select have accessible names', async () => {
    renderDashboard()
    expect(await screen.findByRole('textbox', { name: /search applicants/i })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: /sort/i })).toBeTruthy()
  })

  it('W5-applicants-04: the status chips wrap instead of overflowing the column', async () => {
    renderDashboard()
    const allChip = await screen.findByRole('button', { name: 'All' })
    expect(allChip.parentElement?.className).toMatch(/flex-wrap/)
  })
})

describe('W5-applicants-03 — no interactive control inside the row toggle', () => {
  const application = {
    id: 'app-1',
    status: 'applied' as ApplicationStatus,
    created_at: '2026-12-01T00:00:00Z',
    seeker_profiles: { id: 'sp-1', user_id: 'su-1', region: 'Waikato', years_experience: 5 },
  }

  function renderPanel() {
    return render(
      <MemoryRouter>
        <ApplicantPanel
          application={application}
          matchScore={null}
          contacts={null}
          onTransition={vi.fn()}
          expanded={false}
          onToggle={vi.fn()}
          isSelected={false}
          onSelect={vi.fn()}
          jobId="job-1"
        />
      </MemoryRouter>,
    )
  }

  it('keeps the bulk checkbox out of the toggle button', () => {
    renderPanel()
    const toggle = screen.getByRole('button', { name: /Seeker from Waikato/i })
    expect(toggle.querySelectorAll('input, button, a, select, [tabindex]')).toHaveLength(0)
  })

  it('names the checkbox after the applicant and marks the toggle expandable', () => {
    renderPanel()
    expect(screen.getByRole('checkbox', { name: /Seeker from Waikato/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Seeker from Waikato/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})

describe('W3-emp-step5-01 — the "Start now" buttons go somewhere', () => {
  it('sends NZBN, Documents and Farm Photos to their verification routes', () => {
    render(
      <MemoryRouter>
        <Step5Verification onComplete={vi.fn()} onBack={vi.fn()} />
      </MemoryRouter>,
    )

    // Phone left the wizard in Wave 3 (no column, SMS auth off); the three cards navigate.
    const starts = screen.getAllByRole('button', { name: 'Start now' })
    expect(starts).toHaveLength(3)

    fireEvent.click(starts[0])
    expect(navigateMock).toHaveBeenLastCalledWith('/dashboard/employer/verification')

    fireEvent.click(starts[1])
    expect(navigateMock).toHaveBeenLastCalledWith('/dashboard/employer/verification/documents')

    fireEvent.click(starts[2])
    expect(navigateMock).toHaveBeenLastCalledWith('/dashboard/employer/verification/photos')
  })
})
