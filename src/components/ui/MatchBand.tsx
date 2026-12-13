import { Tag } from '@/components/ui/Tag'
import type { MatchBandWord } from '@/types/domain'

/**
 * The worker-facing match indicator. A word, never a number.
 *
 * `docs/design/v11-DIRECTIVE.md` §1.4: "Employers see numeric match scores. The
 * worker-facing profile panel shows a word, **Strong**, against a named job. It
 * never shows the worker a score for themselves." The stated reason is that a
 * number attached to a person invites them to read it as a rating of their
 * worth, and the worker side includes migrant workers who are structurally
 * vulnerable and fee sensitive.
 *
 * `MatchCircle` is the employer-side counterpart and still renders the number —
 * §1.4 permits that explicitly. Do not "unify" the two; the difference is the
 * point.
 *
 * The ladder is positive-only by design. A negative word ("Weak", "Poor")
 * reintroduces exactly the ranking sting §1.4 removes — arguably worse than the
 * number, because a number is at least specific.
 *
 * L-10: the band is computed on the server (`public.match_band`, migration 109) and
 * arrives as a word. This component never sees a score, so the 80/60 cut-offs live
 * only in that SQL function.
 */

const BANDS: Record<MatchBandWord, { word: string; variant: 'green' | 'grey' }> = {
  strong: { word: 'Strong', variant: 'green' },
  // Green, not `warn`: amber is the caution colour, and "Good" is a positive signal
  // (W3-seeker-step7-06). Both positive words share the green pill; the word carries the step.
  good: { word: 'Good', variant: 'green' },
  possible: { word: 'Possible', variant: 'grey' },
}

/** Display order, best first. For sorting seeker lists by band. */
// eslint-disable-next-line react-refresh/only-export-components -- a constant beside its component, like DIMENSIONS
export const BAND_RANK: Record<MatchBandWord, number> = { strong: 0, good: 1, possible: 2 }

export function MatchBand({ band, className }: { band: MatchBandWord; className?: string }) {
  const b = BANDS[band] ?? BANDS.possible
  return (
    <Tag variant={b.variant} className={className}>
      {b.word} match
    </Tag>
  )
}
