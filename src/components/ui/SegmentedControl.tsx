import { useRef, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

/**
 * SegmentedControl — single-select pill group (e.g. Mine / Harvested / All).
 * Minimal: `Toggle` is a 2-state switch and doesn't fit a 3-way choice. Tokens
 * only; the active segment carries the surface + text, the rest stay muted.
 *
 * A radio group by the ARIA pattern: one tab stop (the checked segment, or the
 * first when none is), arrow keys and Home/End move and select. 44px segments.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  'aria-label'?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const checked = options.findIndex((o) => o.value === value)
  const tabStop = checked === -1 ? 0 : checked

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const n = options.length
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (i + 1) % n
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (i - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : -1
    if (next === -1) return
    e.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="border-border bg-surface-2 inline-flex rounded-full border p-0.5"
    >
      {options.map((o, i) => {
        const active = i === checked
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'min-h-11 rounded-full px-4 text-sm font-medium transition-colors duration-150',
              'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
              active ? 'bg-surface text-text shadow-sm' : 'text-text-muted hover:text-text',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
