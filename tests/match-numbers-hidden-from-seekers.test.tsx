/**
 * W4-match-01 — v11-DIRECTIVE §1.4: "Employers see numeric match scores… It
 * never shows the worker a score for themselves."
 *
 * tests/match-breakdown-ui.test.tsx proves the rule for MatchBreakdown, which
 * gates every number behind `audience='employer'`. ExpandableCardTabs is the
 * sibling render of the same payload on the seeker's job-search card, and it
 * had no gate: the "My Match" tab printed raw per-dimension points.
 *
 * The fixture is a real scoring-v3 breakdown (migration 093), `gates` and
 * `_meta` included, because that is what JobSearch hands the component.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import type { JobListing, MatchScore } from '@/types/domain'

// Key order is the one PostgREST actually returns. `breakdown` is jsonb
// (001_initial_schema.sql:179), and jsonb stores keys shortest-first then
// bytewise, so `_meta` and `gates` arrive third and second — not last, as a
// hand-written fixture would put them. The component sorts the raw entries,
// and `b - a` on an object is NaN, which SortCompare reads as "equal".
const BREAKDOWN: MatchScore['breakdown'] = {
  role: 18,
  _meta: { raw_total: 93, applicable_max: 100, gate_multiplier: 1 },
  gates: { visa: false, terms: false, accommodation: false, sector: false },
  salary: 8,
  skills: 12,
  timing: 6,
  contract: 12,
  location: 15,
  herd_size: 2,
  shed_type: 2,
  experience: 10,
  accommodation: 8,
}

const JOB = {
  id: 'job-1',
  title: 'Herd Manager',
  description_overview: 'A 600-cow rotary in the Waikato.',
} as JobListing

function renderTabs(audience?: 'worker' | 'employer') {
  return render(
    <MemoryRouter>
      <ExpandableCardTabs
        job={JOB}
        matchBreakdown={BREAKDOWN}
        totalScore={83}
        isLoggedIn
        appliedStatus={null}
        onApply={async () => {}}
        audience={audience}
      />
    </MemoryRouter>,
  )
}

/** Any "n/max" points pair rendered as visible text. */
function pointsPairs(container: HTMLElement): string[] {
  return (container.textContent ?? '').match(/\d+\s*\/\s*\d+/g) ?? []
}

describe('ExpandableCardTabs — §1.4 worker/employer split', () => {
  it('shows the worker a band word and no per-dimension points', () => {
    const { container } = renderTabs()
    fireEvent.click(screen.getByRole('button', { name: 'My Match' }))

    expect(screen.getByText(/Strong match/i)).toBeInTheDocument()
    expect(pointsPairs(container)).toEqual([])
  })

  it('renders only real scored dimensions, never the gates or _meta objects', () => {
    const { container } = renderTabs()
    fireEvent.click(screen.getByRole('button', { name: 'My Match' }))

    expect(container.textContent).not.toMatch(/gates|_meta|\[object Object\]|NaN/)
  })

  it('still shows points to an employer audience', () => {
    const { container } = renderTabs('employer')
    fireEvent.click(screen.getByRole('button', { name: 'My Match' }))

    expect(pointsPairs(container).length).toBeGreaterThan(0)
  })
})
