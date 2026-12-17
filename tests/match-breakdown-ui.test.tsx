import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { MatchBreakdown } from '@/components/ui/MatchBreakdown'
import type { MatchScore, SeekerMatch } from '@/types/domain'

// v11-DIRECTIVE §1.4 — "Employers see numeric match scores… It never shows the
// worker a score for themselves."
//
// This file used to be nine `it.todo` stubs, and they described the behaviour
// §1.4 FORBIDS: "renders MatchCircle with total score", "renders all 7 dimension
// rows", "blurred overlay hides content for visitors". They were written before
// the ruling and never implemented, so the single check the M1 UAT calls "the
// most important visual check in this pass" had zero automated coverage, and
// the stubs pointed the wrong way.
//
// It needs no database. MatchBreakdown takes a MatchScore as a prop, so the
// rule is testable here rather than waiting on a scored job in production —
// which is why this could be closed before the merge train rather than after.

const SCORE: MatchScore = {
  total_score: 83,
  // Scoring v3 (migration 093). Every dimension always carries a number; dealbreakers moved
  // out of the points table into `gates`.
  breakdown: {
    role: 18,
    skills: 12,
    location: 15,
    contract: 12,
    accommodation: 8,
    experience: 10,
    salary: 8,
    timing: 6,
    herd_size: 2,
    shed_type: 2,
    gates: { visa: false, terms: false, accommodation: false, sector: false },
    _meta: { raw_total: 93, applicable_max: 100, gate_multiplier: 1 },
  },
} as MatchScore

// The worker's shape since L-10: what get_my_match_bands returns for the same pair. Words only,
// so the worker view has no number to leak even by mistake.
const MATCH: SeekerMatch = {
  job_id: 'job-1',
  band: 'strong',
  dimensions: {
    role: 'strong',
    skills: 'strong',
    location: 'strong',
    contract: 'strong',
    accommodation: 'strong',
    experience: 'strong',
    salary: 'strong',
    timing: 'strong',
    herd_size: 'partly',
    shed_type: 'partly',
  },
  blockers: [],
  has_explanation: true,
}

/** Every digit rendered as visible text, ignoring attributes and styles. */
function visibleDigits(container: HTMLElement): string[] {
  return (container.textContent ?? '').match(/\d+/g) ?? []
}

describe('MatchBreakdown — §1.4 worker/employer split', () => {
  it('shows a worker a WORD and not one digit', () => {
    const { container } = render(<MatchBreakdown match={MATCH} audience="worker" />)

    // Neither the band word nor the number behind it. A worker never sees a band for themselves (STRATEGY.md § Vision).
    expect(container.textContent).not.toMatch(/Strong match|Good match|Possible match/)

    // The whole point: 83, 25/25, 16/20, "88 of 105 applicable points" — none
    // of it may reach a worker's screen.
    expect(visibleDigits(container), 'a worker must see no numerals at all').toEqual([])
  })

  it('defaults to the worker treatment when audience is omitted', () => {
    // The safe default is load-bearing: a new call site that forgets to pass
    // audience must not leak the number. JobDetail relies on exactly this —
    // it renders <MatchBreakdown match={matchScore} /> with no audience prop.
    const { container } = render(<MatchBreakdown match={MATCH} />)
    expect(visibleDigits(container), 'omitted audience must not expose numerals').toEqual([])
  })

  it('shows an employer the number, because §1.4 permits it explicitly', () => {
    const { container } = render(<MatchBreakdown score={SCORE} audience="employer" />)
    const digits = visibleDigits(container)

    expect(digits, 'employer view must render the total').toContain('83')
    // Per-dimension points and the stated denominator — the explainability
    // half of the rule. If these vanish, the employer view has been "unified"
    // with the worker view, which the component doc explicitly forbids.
    expect(digits, 'employer view must render per-dimension points').toContain('18')
    // v3's denominator is always 100, which is the point: a sparse listing and a detailed one
    // are now scored on the same basis, so the two percentages can be compared.
    expect(container.textContent).toMatch(/93 of 100 applicable points/)
  })

  it('never renders a negative band word to a worker', () => {
    // The ladder is positive-only by design (MatchBand): "Weak"/"Poor"
    // reintroduce the ranking sting §1.4 exists to remove.
    const { container } = render(
      <MatchBreakdown
        match={{ ...MATCH, band: 'possible', dimensions: { role: 'differs' } }}
        audience="worker"
      />,
    )
    expect(container.textContent).not.toMatch(/Strong match|Good match|Possible match/)
    expect(container.textContent).not.toMatch(/weak|poor|low match|bad/i)
    expect(visibleDigits(container)).toEqual([])
  })
})
