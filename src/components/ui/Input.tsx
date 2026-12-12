import { InputHTMLAttributes, ReactNode, forwardRef, useId } from 'react'
import * as Label from '@radix-ui/react-label'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  /** Absolutely-positioned trailing control (e.g. password show/hide toggle). Renders inside a relative wrapper. */
  endAdornment?: ReactNode
  /** Leading unit or symbol (e.g. `$`), drawn inside the field and decorative to screen readers. */
  startAdornment?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className, id, endAdornment, startAdornment, required, ...props }, ref) => {
    const reactId = useId()
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : reactId)
    const errorId = `${inputId}-error`
    const helperId = `${inputId}-helper`
    // Error wins: when both are present only the error is rendered, so only it can be described.
    const describedBy = error ? errorId : helperText ? helperId : undefined

    const inputEl = (
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          // 16px below md (R1): under it, iOS zooms the page when the field takes focus.
          'font-body text-text placeholder:text-text-subtle bg-surface min-h-11.5 w-full rounded-8 border px-3 py-2 text-base md:text-[15px]',
          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
          'transition-colors duration-150',
          error ? 'border-danger focus:border-danger' : 'border-border focus:border-brand',
          endAdornment && 'pr-12',
          startAdornment && 'pl-8',
          className,
        )}
        {...props}
      />
    )

    return (
      <div className="w-full">
        {label && (
          <Label.Root
            htmlFor={inputId}
            className="font-body text-text mb-1 block text-sm font-medium"
          >
            {label}
            {/* aria-hidden: `required` on the input already announces the field as required.
                Rendering the marker here is what keeps the glyph and the attribute from drifting —
                before this, seven fields were labelled "… *" and none of them set required. */}
            {required && (
              <span className="text-danger-text-on-bg ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </Label.Root>
        )}
        {endAdornment || startAdornment ? (
          <div className="relative">
            {startAdornment && (
              <span
                aria-hidden="true"
                className="text-text-muted font-body pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base md:text-[15px]"
              >
                {startAdornment}
              </span>
            )}
            {inputEl}
            {endAdornment}
          </div>
        ) : (
          inputEl
        )}
        {error && (
          <p id={errorId} className="text-danger-text-on-bg font-body mt-1 text-[12px]">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={helperId} className="text-text-subtle font-body mt-1 text-[12px]">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

Input.displayName = 'Input'
