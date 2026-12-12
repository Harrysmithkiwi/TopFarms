import { forwardRef, useId, type TextareaHTMLAttributes } from 'react'
import * as Label from '@radix-ui/react-label'
import { cn } from '@/lib/utils'

/**
 * The one multi-line field (DECISIONS P4-1). Matches Input: label above, error or helper
 * below and linked by aria-describedby, the required marker drawn from `required`. Adds a
 * counter when `maxLength` is set, linked too, so a screen reader hears "120 of 500".
 * Raw `<textarea>` outside this file fails tests/shared-primitives-ratchet.test.ts.
 *
 * 16px below md (R1): iOS zooms the page into any field under 16px.
 */
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  helperText?: string
  /** Show "n / max" under the field. Needs maxLength and a controlled or watched value. */
  showCount?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, helperText, showCount, className, id, required, rows = 4, maxLength, value, ...props },
    ref,
  ) => {
    const reactId = useId()
    const fieldId = id || reactId
    const errorId = `${fieldId}-error`
    const helperId = `${fieldId}-helper`
    const countId = `${fieldId}-count`
    const count = typeof value === 'string' ? value.length : undefined
    const withCount = showCount && maxLength != null && count != null
    const describedBy =
      [error ? errorId : helperText ? helperId : null, withCount ? countId : null, props['aria-describedby']]
        .filter(Boolean)
        .join(' ') || undefined

    return (
      <div className="w-full">
        {label && (
          <Label.Root htmlFor={fieldId} className="font-body text-text mb-1 block text-sm font-medium">
            {label}
            {required && (
              <span className="text-danger-text-on-bg ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </Label.Root>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          maxLength={maxLength}
          value={value}
          aria-invalid={error ? true : undefined}
          {...props}
          aria-describedby={describedBy}
          className={cn(
            'font-body text-text placeholder:text-text-subtle bg-surface block w-full resize-y rounded-8 border px-3 py-2.5 text-base leading-6 md:text-[15px]',
            'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
            'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
            error ? 'border-danger focus:border-danger' : 'border-border focus:border-brand',
            className,
          )}
        />
        {(error || helperText || withCount) && (
          <div className="mt-1 flex items-start justify-between gap-3">
            {error ? (
              <p id={errorId} className="text-danger-text-on-bg font-body text-[12px]">
                {error}
              </p>
            ) : helperText ? (
              <p id={helperId} className="text-text-subtle font-body text-[12px]">
                {helperText}
              </p>
            ) : (
              <span />
            )}
            {withCount && (
              <p
                id={countId}
                className={cn(
                  'font-body shrink-0 text-[12px] tabular-nums',
                  count! > maxLength! * 0.9 ? 'text-warn-text-on-bg' : 'text-text-subtle',
                )}
              >
                <span aria-hidden="true">
                  {count} / {maxLength}
                </span>
                <span className="sr-only">
                  {count} of {maxLength} characters
                </span>
              </p>
            )}
          </div>
        )}
      </div>
    )
  },
)

Textarea.displayName = 'Textarea'
