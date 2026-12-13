/**
 * W3-seeker-step7-01 — the matched-jobs list was `<li onClick>` with no role,
 * tabIndex or key handler, so keyboard and switch users could not open their
 * own matches. tests/wizard-steps-a11y.test.tsx never caught it because its
 * supabase mock returns no matches, so the list never renders there.
 *
 * W3-seeker-step7-02 — "Find work" is the only permitted label for that intent
 * (CLAUDE.md (Design), v11-DIRECTIVE). This screen said "Browse Jobs" twice and
 * "Browse all jobs" once.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const limitMock = vi.hoisted(() => vi.fn())
// L-10: Step 7 reads matches through get_my_match_bands (fetchMyTopMatches), words only.
vi.mock('@/lib/seekerMatches', () => ({ fetchMyTopMatches: limitMock }))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

import { SeekerStep7Complete } from '@/pages/onboarding/steps/SeekerStep7Complete'

const MATCH = {
  job_id: 'job-1',
  band: 'strong',
  dimensions: {},
  blockers: [],
  has_explanation: false,
  jobs: {
    id: 'job-1',
    title: 'Herd Manager',
    region: 'Waikato',
    salary_min: 65000,
    salary_max: 75000,
    employer_profiles: { farm_name: 'Rakau Farm' },
  },
}

function renderStep() {
  return render(
    <MemoryRouter>
      <SeekerStep7Complete seekerProfileId="sp-1" profileData={{ region: 'Waikato' }} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  limitMock.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SeekerStep7Complete — matched jobs', () => {
  it('gives each matched job a keyboard-reachable link to the job', async () => {
    limitMock.mockResolvedValue({ data: [MATCH] })
    renderStep()

    const link = await screen.findByRole('link', { name: /Herd Manager/ })
    expect(link).toHaveAttribute('href', '/jobs/job-1')

    // The action belongs to the link, not the row.
    const row = link.closest('li')
    expect(row).not.toBeNull()
    expect(row).not.toHaveAttribute('role')
    expect(row).not.toHaveAttribute('tabindex')
  })

  it('labels every browse action "Find work"', async () => {
    limitMock.mockResolvedValue({ data: [MATCH] })
    const { container } = renderStep()

    expect(container.textContent).not.toMatch(/Browse Jobs|Browse all jobs/)
    await screen.findByRole('link', { name: /Herd Manager/ })
    expect(container.textContent).not.toMatch(/Browse Jobs|Browse all jobs/)
    expect(screen.getAllByText(/^Find work$/).length).toBeGreaterThanOrEqual(2)
  })

  it('labels the timed-out browse action "Find work" too', async () => {
    vi.useFakeTimers()
    limitMock.mockResolvedValue({ data: [] })
    const { container } = renderStep()

    // 10 polls × 3s, then the timeout branch. Timers go back to real before
    // waitFor, whose own polling would otherwise sit on the faked clock.
    await vi.advanceTimersByTimeAsync(31000)
    vi.useRealTimers()
    await waitFor(() => expect(screen.getByText(/check back soon/i)).toBeInTheDocument())
    expect(container.textContent).not.toMatch(/Browse Jobs|Browse all jobs/)
  })
})
