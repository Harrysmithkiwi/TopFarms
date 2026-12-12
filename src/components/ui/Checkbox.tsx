import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import * as Label from '@radix-ui/react-label'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CheckboxProps {
  label?: string
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  className?: string
  id?: string
  /** Accessible name when there's no visible `label` (e.g. a select-all in a header). */
  'aria-label'?: string
}

export function Checkbox({
  label,
  checked,
  onCheckedChange,
  disabled,
  className,
  id,
  'aria-label': ariaLabel,
}: CheckboxProps) {
  const checkboxId =
    id || (label ? `checkbox-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined)

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <CheckboxPrimitive.Root
        id={checkboxId}
        checked={checked}
        onCheckedChange={(val) => onCheckedChange?.(val === true)}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(
          // 22px rounded square. At 15px the 8px corner made it a circle, a radio's shape.
          // The pseudo-element grows the hit area to 44px; the box keeps its size.
          'relative flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-8 border-[1.5px]',
          'before:absolute before:-inset-[11px] before:content-[""]',
          'cursor-pointer transition-colors duration-150 ease-out',
          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'data-[state=unchecked]:border-text-subtle data-[state=unchecked]:bg-surface',
          'data-[state=checked]:border-brand data-[state=checked]:bg-brand',
        )}
      >
        <CheckboxPrimitive.Indicator>
          <Check className="text-text-on-brand h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label && (
        <Label.Root
          htmlFor={checkboxId}
          className="font-body text-text cursor-pointer text-[13px] select-none"
        >
          {label}
        </Label.Root>
      )}
    </div>
  )
}
