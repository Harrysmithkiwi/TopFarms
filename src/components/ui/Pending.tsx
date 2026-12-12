import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Pending: the one way to show that something is in progress (DECISIONS P4-1, canon §Craft).
 *
 * A spinner that flashes for 80ms reads as a glitch, and one that blinks off the instant the
 * work ends makes a fast save look like it failed. So a spinner waits SHOW_DELAY before it
 * appears and, once it has appeared, stays at least MIN_VISIBLE. Fast work shows nothing.
 *
 * `animate-spin` is banned outside this file (tests/shared-primitives-ratchet.test.ts): the
 * global reduced-motion rule froze every one of the 31 spinners it replaced into a static
 * ring. `.tf-spin` (index.css) rotates normally and becomes a slow opacity pulse under
 * reduced motion, so the user still sees that work is happening.
 */
export const SHOW_DELAY = 200
export const MIN_VISIBLE = 400

/** True once `active` has lasted `delay` ms; then stays true for at least `min` ms. */
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: the primitive and its helpers ship together; HMR full-reload is fine
export function usePendingVisible(active: boolean, delay = SHOW_DELAY, min = MIN_VISIBLE) {
  const [visible, setVisible] = useState(false)
  const shownAt = useRef<number | null>(null)

  useEffect(() => {
    if (active) {
      if (visible) return
      const t = setTimeout(() => {
        shownAt.current = Date.now()
        setVisible(true)
      }, delay)
      return () => clearTimeout(t)
    }
    if (!visible) return
    const left = min - (Date.now() - (shownAt.current ?? 0))
    if (left <= 0) {
      setVisible(false)
      return
    }
    const t = setTimeout(() => setVisible(false), left)
    return () => clearTimeout(t)
  }, [active, visible, delay, min])

  return visible
}

type SpinnerSize = 'sm' | 'md' | 'lg'
const SPIN: Record<SpinnerSize, string> = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' }

/** The ring itself. Decorative: pair it with text or use <Pending>, which names it. */
export function Spinner({ size = 'md', className }: { size?: SpinnerSize; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('tf-spin shrink-0', SPIN[size], className)}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

interface PendingProps {
  /** Whether the work is in progress. */
  active?: boolean
  /** What is happening, in words: "Loading your applications". Read to screen readers. */
  label: string
  /** `block` centres a spinner in a region; `inline` sits in a line of text. */
  variant?: 'block' | 'inline'
  size?: SpinnerSize
  /** Show the label beside the spinner (inline) or under it (block). */
  showLabel?: boolean
  className?: string
}

/**
 * A polite live region that always exists (so the announcement is not lost) and a spinner
 * that appears only after the show delay. Prefer a skeleton for a page's first load
 * (docs/DESIGN.md §5); use this for work inside a settled layout.
 */
export function Pending({
  active = true,
  label,
  variant = 'block',
  size,
  showLabel,
  className,
}: PendingProps) {
  const visible = usePendingVisible(active)
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        variant === 'block'
          ? 'text-brand flex min-h-24 flex-col items-center justify-center gap-3 py-8'
          : 'text-brand inline-flex items-center gap-2',
        className,
      )}
    >
      {visible && <Spinner size={size ?? (variant === 'block' ? 'lg' : 'sm')} />}
      <span className={cn(showLabel && visible ? 'text-text-muted text-sm' : 'sr-only')}>
        {active ? label : ''}
      </span>
    </div>
  )
}
