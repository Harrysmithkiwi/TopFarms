import { cn } from '@/lib/utils'
import { MatchCircle } from '@/components/ui/MatchCircle'
import { ProgressBar } from '@/components/ui/ProgressBar'
import type { DimensionWord, MatchScore, SeekerMatch } from '@/types/domain'

// ─── Constants ────────────────────────────────────────────────────────────────

// Scoring v3 (migration 093), ordered by weight. The two biggest changes from v2 are visible
// here: `role` and `contract` exist at all — v2 read neither, so the job's actual role never
// influenced the match — and `shed_type` fell from 25 (the largest block in v2) to 3, because
// it is one sector's equipment detail and it was outranking the work itself.
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: ExpandableCardTabs reads the same v3 table; one source beats a drifting copy, HMR full-reload is fine
export const DIMENSIONS = [
  { key: 'role', label: 'Role', max: 18 },
  { key: 'skills', label: 'Skills', max: 15 },
  { key: 'location', label: 'Location', max: 15 },
  { key: 'contract', label: 'Terms', max: 12 },
  { key: 'accommodation', label: 'Accommodation', max: 10 },
  { key: 'experience', label: 'Experience', max: 10 },
  { key: 'salary', label: 'Salary', max: 8 },
  { key: 'timing', label: 'Timing', max: 6 },
  { key: 'herd_size', label: 'Herd Size', max: 3 },
  { key: 'shed_type', label: 'Shed Type', max: 3 },
] as const

type DimensionKey = (typeof DIMENSIONS)[number]['key']

/**
 * The worker's per-dimension word (§1.4: a word, never `n/max`). The ladder itself (>= 70% of
 * the weight is strong, above zero is partly, zero differs) runs in SQL (`get_my_match_bands`,
 * migration 109, L-10); the worker's browser only ever receives the word. No negative rung,
 * same reason as MatchBand's ladder; "differs" says what differs, it does not grade the person.
 *
 * The worker's bar fill comes from the word, in three steps, so the bar cannot carry back the
 * number the word replaced.
 */
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: ExpandableCardTabs reads the same words; one source beats a drifting copy, HMR full-reload is fine
export const DIMENSION_WORDS: Record<DimensionWord, { label: string; fill: number; rank: number }> = {
  strong: { label: 'Strong', fill: 100, rank: 0 },
  partly: { label: 'Partly', fill: 50, rank: 1 },
  differs: { label: 'Differs', fill: 0, rank: 2 },
}

function getLowScoreContext(key: DimensionKey): string {
  switch (key) {
    case 'role':
      return 'A different kind of role than they are after'
    case 'skills':
      return 'Skills gap on required qualifications'
    case 'location':
      return 'Different region'
    case 'contract':
      return 'Not the kind of engagement they are looking for'
    case 'accommodation':
      return 'Accommodation does not cover what they need'
    case 'experience':
      return 'Experience does not line up with the role'
    case 'salary':
      return 'Salary expectations differ'
    case 'timing':
      return 'Cannot start when the role begins'
    case 'herd_size':
      return 'Has not worked a herd this size'
    case 'shed_type':
      return 'Different shed type experience'
  }
}

/**
 * Dealbreakers. v3 applies these multiplicatively rather than as points, because the failure
 * is categorical — someone who cannot legally work the job is not "80% as good". Reading
 * "this farm will not sponsor a visa" is more use than reading "-40 points", so they render
 * as their own band above the bars.
 */
const GATE_LABELS: Record<'worker' | 'employer', Record<string, string>> = {
  employer: {
    visa: 'This role does not offer visa sponsorship',
    terms: 'The job is not the kind of engagement they asked for',
    accommodation: 'They need housing and this role does not include it',
    sector: 'A different farming sector than they are looking for',
  },
  // The worker reads about themselves, so second person (final audit F-06).
  worker: {
    visa: 'This role does not offer visa sponsorship',
    terms: 'The job is not the kind of engagement you asked for',
    accommodation: 'You need housing and this role does not include it',
    sector: 'A different farming sector than you are looking for',
  },
}

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Who is reading this. v11-DIRECTIVE §1.4 permits the number for employers and forbids it for
 * workers, so the same breakdown renders two ways, from two different shapes.
 *
 * The worker shape (`SeekerMatch`, from `get_my_match_bands`) holds no number at all (L-10), so
 * the worker view cannot show one even by mistake. `audience` defaults to 'worker'; the number
 * has to be asked for, and needs a `MatchScore` only an employer can read.
 */
type MatchBreakdownProps = { className?: string } & (
  | { audience: 'employer'; score: MatchScore }
  | { audience?: 'worker'; match: SeekerMatch }
)

// ─── Component ────────────────────────────────────────────────────────────────

export function MatchBreakdown(props: MatchBreakdownProps) {
  const { className } = props
  const score = props.audience === 'employer' ? props.score : null
  const match = props.audience === 'employer' ? null : props.match
  const audience = score ? 'employer' : 'worker'
  const blockers: string[] = score
    ? Object.entries(score.breakdown.gates ?? {})
        .filter(([, blocked]) => blocked)
        .map(([name]) => name)
    : match!.blockers
  const content = (
    <div className="bg-surface border-border space-y-4 rounded-12 border p-6">
      {/* Total score circle */}
      {/* Employers see the overall score. A worker never sees a band for themselves (STRATEGY.md § Vision). */}
      {score ? (
        <div className="mb-2 flex flex-col items-center">
          <MatchCircle score={score.total_score} size="lg" />
          <p className="font-body text-text-muted mt-2 text-xs font-medium">Overall match</p>
        </div>
      ) : (
        <p className="font-body text-text text-sm font-bold">How this job fits you</p>
      )}

      {/* Blockers first: a gate changes whether the role is possible at all, so it belongs
          above the gradient, not buried among the bars. */}
      {blockers.length > 0 && (
        <div className="border-warn-border bg-warn-bg space-y-1 rounded-12 border p-3">
          <p className="font-body text-warn-text-on-bg text-[11px] font-medium tracking-wide uppercase">
            {blockers.length === 1 ? 'Blocker' : 'Blockers'}
          </p>
          <ul className="space-y-0.5">
            {blockers.map((g) => (
              <li key={g} className="font-body text-[13px] text-warn-text-on-bg">
                {GATE_LABELS[audience][g] ?? g}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Category rows */}
      <div className="space-y-3">
        {DIMENSIONS.map((dim) => {
          // Employer reads points; the worker reads only the word the server sent (L-10).
          const dimScore = score?.breakdown[dim.key]
          const word = match?.dimensions[dim.key] ?? null
          // v2 emitted null for "does not apply" and excluded the dimension from the total,
          // which is what made two jobs' percentages incomparable. v3 always emits a number
          // — an unstated field pays 40% of its weight (60% before migration 123) — so a
          // missing value here means an old v2 row, not an inapplicable dimension. The server
          // keeps that as a null word.
          const notApplicable = score ? dimScore == null : word == null
          const differs = score ? dimScore === 0 : word === 'differs'
          const lowContext = differs ? getLowScoreContext(dim.key) : ''
          const progress = score
            ? ((dimScore ?? 0) / dim.max) * 100
            : word
              ? DIMENSION_WORDS[word].fill
              : 0

          return (
            <div key={dim.key}>
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'font-body w-28 flex-shrink-0 text-[13px] font-medium',
                    notApplicable ? 'text-text-subtle' : 'text-text',
                  )}
                >
                  {dim.label}
                </span>
                <div className="flex-1">
                  {notApplicable ? (
                    <div
                      className="border-border h-1.5 w-full rounded-full border border-dashed"
                      aria-hidden="true"
                    />
                  ) : (
                    <ProgressBar progress={progress} />
                  )}
                </div>
                {score ? (
                  <span className="font-body text-text-subtle w-10 flex-shrink-0 text-right text-xs tabular-nums">
                    {notApplicable ? '—' : `${dimScore}/${dim.max}`}
                  </span>
                ) : (
                  <span className="font-body text-text-muted w-14 flex-shrink-0 text-right text-xs">
                    {word ? DIMENSION_WORDS[word].label : ''}
                  </span>
                )}
              </div>
              {notApplicable && (
                <p className="text-text-subtle mt-0.5 ml-28 pl-1 text-[11px]">
                  Not counted: this match predates the current model
                </p>
              )}
              {!notApplicable && differs && lowContext && (
                <p className="text-text-subtle mt-0.5 ml-28 pl-1 text-[11px]">
                  {lowContext}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {/* How the total is reached — the bars are raw points against raw maxima,
          the headline is the normalised percentage. Stating the denominator is
          what makes the number explainable rather than merely displayed. */}
      {score?.breakdown._meta && (
        <p className="font-body text-text-subtle text-[11px]">
          {score.breakdown._meta.raw_total} of {score.breakdown._meta.applicable_max} applicable
          points = {score.total_score}% match
        </p>
      )}

      {/* AI explanation. Employer only: the prompt that writes it
          (generate-match-explanation buildPrompt) feeds the model "Match score: n/100" and every
          dimension as n/max, so the text can quote a number back (W4-match-06). It returns to
          the worker once that prompt forbids numbers. */}
      {score?.explanation && (
        <div className="border-border mt-4 border-t pt-4">
          <p className="font-body text-text-subtle mb-1.5 text-[11px] font-medium tracking-wide uppercase">
            Why this match
          </p>
          <p className="font-body text-text-muted text-[14px] leading-relaxed">
            {score.explanation}
          </p>
        </div>
      )}
    </div>
  )

  return <div className={className}>{content}</div>
}
