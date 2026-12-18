/**
 * W3-seeker-step7-03/-04/-07/-10 and v11-DIRECTIVE §1.4 ("It never shows the worker a score
 * for themselves"). The fixture scores 83 so a leaked number would be visible as "83".
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const limitMock = vi.hoisted(() => vi.fn())
// L-10: Step 7 reads matches through get_my_match_bands (fetchMyTopMatches), words only.
vi.mock('@/lib/seekerMatches', () => ({ fetchMyTopMatches: limitMock }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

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
    salary_min: 55500,
    salary_max: 75000,
    employer_profiles: { farm_name: 'Rakau Farm' },
  },
}

function renderStep(props: Partial<Parameters<typeof SeekerStep7Complete>[0]> = {}) {
  return render(
    <MemoryRouter>
      <SeekerStep7Complete
        seekerProfileId="sp-1"
        profileData={{ region: 'Waikato', sector_pref: ['sheep_beef'] }}
        {...props}
      />
    </MemoryRouter>,
  )
}

beforeEach(() => limitMock.mockReset())

describe('SeekerStep7Complete', () => {
  it('shows the match with neither a band word nor a numeric score', async () => {
    limitMock.mockResolvedValue({ data: [MATCH], error: null })
    const { container } = renderStep()
    await screen.findByRole('link', { name: /Herd Manager/ })
    // A worker never sees a band for themselves (STRATEGY.md § Vision).
    expect(container.textContent).not.toMatch(/Strong match|Good match|Possible match/)
    expect(container.textContent).not.toMatch(/\d+\s*%/)
    expect(container.textContent).not.toMatch(/\b83\b/)
  })

  it('formats pay through formatPay and labels sectors', async () => {
    limitMock.mockResolvedValue({ data: [MATCH], error: null })
    const { container } = renderStep()
    await screen.findByRole('link', { name: /Herd Manager/ })
    expect(container.textContent).toContain('$55.5k–75k/yr')
    expect(container.textContent).toContain('Sheep & Beef')
    expect(container.textContent).not.toContain('sheep_beef')
  })

  it('shows an error with a retry, not an empty state, when the read fails', async () => {
    limitMock.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    limitMock.mockResolvedValue({ data: [MATCH], error: null })
    renderStep()
    expect(await screen.findByText(/could not load your matches/i)).toBeInTheDocument()
    expect(screen.queryByText(/check back soon/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }))
    expect(await screen.findByRole('link', { name: /Herd Manager/ })).toBeInTheDocument()
  })

  it('does not spin forever without a profile id', () => {
    renderStep({ seekerProfileId: undefined })
    expect(screen.getByText(/check back soon/i)).toBeInTheDocument()
    expect(limitMock).not.toHaveBeenCalled()
  })

  it('greets by first name, and uses no stand-in name without one', async () => {
    limitMock.mockResolvedValue({ data: [], error: null })
    const { container, unmount } = renderStep()
    expect(container.textContent).not.toMatch(/Seeker Profile|Seeker,/)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^What happens next$/)
    unmount()

    renderStep({ firstName: 'Aroha' })
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Thanks, Aroha')
  })

  it('puts the success tile on straw, not amber', () => {
    limitMock.mockResolvedValue({ data: [], error: null })
    const { container } = renderStep()
    expect(container.querySelector('.bg-straw')).not.toBeNull()
    expect(container.querySelector('.bg-warn-bg')).toBeNull()
  })
})
