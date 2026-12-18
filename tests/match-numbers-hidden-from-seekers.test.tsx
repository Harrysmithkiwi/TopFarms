/**
 * W4-match-01 — v11-DIRECTIVE §1.4: "Employers see numeric match scores… It
 * never shows the worker a score for themselves."
 *
 * tests/match-breakdown-ui.test.tsx proves the rule for MatchBreakdown, which
 * gates every number behind `audience='employer'`. ExpandableCardTabs is the
 * sibling render of the same payload on the seeker's job-search card, and it
 * had no gate: the "My Match" tab printed raw per-dimension points.
 *
 * L-10: the card now takes a `SeekerMatch` (get_my_match_bands): words only, and it has no
 * employer variant, so there is no number in its props to print.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import type { JobListing, SeekerMatch } from '@/types/domain'

// Key order as jsonb returns it (shortest first), with a pre-v3 null, as get_my_match_bands
// emits it.
const MATCH: SeekerMatch = {
  job_id: 'job-1',
  band: 'strong',
  dimensions: {
    role: 'strong',
    salary: 'strong',
    skills: 'partly',
    timing: 'strong',
    contract: 'strong',
    location: 'strong',
    herd_size: null,
    shed_type: 'partly',
    experience: 'strong',
    accommodation: 'partly',
  },
  blockers: [],
  has_explanation: false,
}

const JOB = {
  id: 'job-1',
  title: 'Herd Manager',
  description_overview: 'A 600-cow rotary in the Waikato.',
} as JobListing

function renderTabs() {
  return render(
    <MemoryRouter>
      <ExpandableCardTabs
        job={JOB}
        match={MATCH}
        isLoggedIn
        appliedStatus={null}
        onApply={async () => {}}
      />
    </MemoryRouter>,
  )
}

/** Any "n/max" points pair rendered as visible text. */
function pointsPairs(container: HTMLElement): string[] {
  return (container.textContent ?? '').match(/\d+\s*\/\s*\d+/g) ?? []
}

describe('ExpandableCardTabs — §1.4 worker/employer split', () => {
  it('shows the worker no band word and no per-dimension points', () => {
    const { container } = renderTabs()
    fireEvent.click(screen.getByRole('tab', { name: 'My match' }))

    // A worker never sees a band for themselves (STRATEGY.md § Vision).
    expect(container.textContent).not.toMatch(/Strong match|Good match|Possible match/)
    expect(pointsPairs(container)).toEqual([])
  })

  it('renders only real dimensions, never a null word or an object', () => {
    const { container } = renderTabs()
    fireEvent.click(screen.getByRole('tab', { name: 'My match' }))

    expect(container.textContent).not.toMatch(/gates|_meta|\[object Object\]|NaN|null/)
    expect(container.textContent).not.toMatch(/\d/)
  })
})
