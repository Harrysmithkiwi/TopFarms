import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StepIndicatorProps {
  /** 0-indexed current step */
  currentStep: number
  totalSteps: number
  /** Step names. The current one is always shown in words, on every width. */
  labels?: string[]
  className?: string
}

/**
 * Wizard progress (onboarding, posting a job). An ordered list, so a screen reader hears
 * "list, 8 items" and `aria-current="step"` on where the user is.
 *
 * - Done: green fill with a tick. Current: white with a 2px green ring and its number.
 *   Future: white with a strong border, which reads on cream (the old grey fill was 1.05:1).
 * - Under sm the circles shrink and the names hide, so a "Step 3 of 8 · Accommodation"
 *   line carries the place in words. From sm up the names sit under the circles at 11px.
 */
export function StepIndicator({ currentStep, totalSteps, labels, className }: StepIndicatorProps) {
  const current = labels?.[currentStep]
  return (
    <nav aria-label="Progress" className={cn('w-full', className)}>
      <p className="text-text-muted mb-3 text-[13px] font-medium sm:hidden">
        Step {Math.min(currentStep + 1, totalSteps)} of {totalSteps}
        {current && <span className="text-text"> · {current}</span>}
      </p>
      <ol className="flex items-start">
        {Array.from({ length: totalSteps }).map((_, i) => {
          const done = i < currentStep
          const now = i === currentStep
          return (
            <li
              key={i}
              aria-current={now ? 'step' : undefined}
              className={cn('flex items-start', i < totalSteps - 1 && 'flex-1')}
            >
              <div className="flex shrink-0 flex-col items-center">
                <span
                  className={cn(
                    'font-body flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors duration-200 ease-out sm:h-8 sm:w-8 sm:text-[13px]',
                    done && 'bg-brand text-text-on-brand',
                    now && 'bg-surface text-brand ring-brand ring-2 ring-inset',
                    !done && !now && 'bg-surface text-text-subtle border-border-strong border',
                  )}
                >
                  {done ? (
                    <Check className="h-3 w-3 stroke-[3] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  ) : (
                    i + 1
                  )}
                  <span className="sr-only">
                    {labels?.[i] ? `: ${labels[i]}` : ''}
                    {done ? ' (done)' : ''}
                  </span>
                </span>
                {labels?.[i] && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'font-body mt-1.5 hidden max-w-[72px] text-center text-[11px] leading-tight sm:block',
                      done && 'text-text-muted',
                      now && 'text-text font-bold',
                      !done && !now && 'text-text-subtle',
                    )}
                  >
                    {labels[i]}
                  </span>
                )}
              </div>
              {i < totalSteps - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-3 h-0.5 flex-1 rounded-full transition-colors duration-200 ease-out sm:mt-4',
                    done ? 'bg-brand' : 'bg-border-strong',
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
