/**
 * Wave 4 ticket A: the worker sees words, never n/max, never a red or amber bar
 * (W4-match-01, -02), and never the AI explanation, whose prompt feeds it scores (W4-match-06).
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import { MatchBreakdown } from '@/components/ui/MatchBreakdown'
import type { JobListing, MatchScore } from '@/types/domain'

const BREAKDOWN: MatchScore['breakdown'] = {
  role: 18,
  _meta: { raw_total: 60, applicable_max: 100, gate_multiplier: 1 },
  gates: { visa: false, terms: false, accommodation: false, sector: false },
  salary: 0,
  skills: 4,
  timing: 1,
  contract: 3,
  location: 2,
  herd_size: 1,
  shed_type: 1,
  experience: 2,
  accommodation: 1,
}

const JOB = { id: 'job-1', title: 'Herd manager', description_overview: 'A rotary.' } as JobListing

function openMatchTab(audience?: 'worker' | 'employer') {
  const r = render(
    <MemoryRouter>
      <ExpandableCardTabs
        job={JOB}
        matchBreakdown={BREAKDOWN}
        totalScore={40}
        isLoggedIn
        appliedStatus={null}
        onApply={async () => {}}
        audience={audience}
      />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'My Match' }))
  return r
}

const RED_OR_AMBER = /\b(bg|text)-(danger|warn|red|amber)/

describe('ExpandableCardTabs worker view', () => {
  it('shows words, no n/max pair', () => {
    const { container } = openMatchTab()
    expect(container.textContent).not.toMatch(/\d+\s*\/\s*\d+/)
    expect(screen.getByText('Strong')).toBeInTheDocument()
  })

  it('paints no red or amber bar, even for weak dimensions', () => {
    const { container } = openMatchTab()
    expect(container.innerHTML).not.toMatch(RED_OR_AMBER)
    expect(container.innerHTML).not.toMatch(/--color-(danger|warn)/)
  })

  it('employer still sees points', () => {
    const { container } = openMatchTab('employer')
    expect(container.textContent).toMatch(/18\/18/)
  })
})

describe('MatchBreakdown explanation', () => {
  const score = {
    total_score: 40,
    breakdown: BREAKDOWN,
    explanation: 'You score 18/25 on shed type.',
  } as MatchScore

  it('is hidden from the worker', () => {
    const { container } = render(<MatchBreakdown score={score} />)
    expect(container.textContent).not.toMatch(/Why this match|18\/25/)
  })

  it('is shown to the employer', () => {
    render(<MatchBreakdown score={score} audience="employer" />)
    expect(screen.getByText(/You score 18\/25/)).toBeInTheDocument()
  })
})
