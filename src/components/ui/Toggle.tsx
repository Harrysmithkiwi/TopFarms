import * as Switch from '@radix-ui/react-switch'
import * as Label from '@radix-ui/react-label'
import { cn } from '@/lib/utils'

interface ToggleBase {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  className?: string
  id?: string
  /** Helper line under the label, linked to the switch with aria-describedby. */
  description?: string
}

/**
 * A switch must have a name. Callers give it either a visible `label` or, when
 * the surrounding row already reads as the label, an `ariaLabel` — the union
 * makes a nameless toggle a type error rather than a silent axe violation.
 *
 * It was silent for a long time: five of these shipped unnamed on the employer
 * wizard (axe `button-name`, critical) and nothing caught it, because the a11y
 * sweep never visited /onboarding/employer.
 */
type ToggleProps = ToggleBase &
  ({ label: string; ariaLabel?: never } | { label?: never; ariaLabel: string })

export function Toggle({
  label,
  ariaLabel,
  checked,
  onCheckedChange,
  disabled,
  className,
  id,
  description,
}: ToggleProps) {
  const switchId = id || (label ? `toggle-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined)
  const descId = description && switchId ? `${switchId}-desc` : undefined

  return (
    <div className={cn('flex gap-3', description ? 'items-start' : 'items-center', className)}>
      <Switch.Root
        id={switchId}
        aria-label={ariaLabel}
        aria-describedby={descId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          // 44x24 track; the pseudo-element grows the hit area to 44px tall (canon: 44px
          // touch targets) without changing the look. The off state is an outlined track with
          // a dark thumb, so it reads against white and cream (WCAG 1.4.11); the old 1.2:1
          // grey track was effectively invisible.
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-[1.5px] transition-colors duration-150 ease-out',
          'before:absolute before:-inset-y-[11px] before:-inset-x-0.5 before:content-[""]',
          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
          'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          'data-[state=unchecked]:border-text-subtle data-[state=unchecked]:bg-surface',
          'data-[state=checked]:border-brand data-[state=checked]:bg-brand',
        )}
      >
        <Switch.Thumb
          className={cn(
            'block rounded-full transition-[translate,width,height,background-color] duration-150 ease-out',
            'bg-text-subtle h-3.5 w-3.5 translate-x-[3px]',
            'data-[state=checked]:bg-surface data-[state=checked]:h-[18px] data-[state=checked]:w-[18px] data-[state=checked]:translate-x-[21px]',
          )}
        />
      </Switch.Root>
      {(label || description) && (
        <div className="min-w-0">
          {label && (
            <Label.Root
              htmlFor={switchId}
              className="font-body text-text cursor-pointer text-sm select-none"
            >
              {label}
            </Label.Root>
          )}
          {description && (
            <p id={descId} className="text-text-muted font-body mt-0.5 text-[13px]">
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
