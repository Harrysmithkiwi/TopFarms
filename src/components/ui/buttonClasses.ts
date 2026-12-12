import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

// Phase 4.1: primary fills with --color-brand-hover (white-on-#16a34a was 3.30:1,
// failing AA on every CTA); hover darkens to brand-900. --color-brand itself is
// fill/border-only now. The unused `warn` variant (white on amber, 2.15:1) was
// deleted rather than fixed.
const variantClasses = {
  primary: 'bg-brand-hover text-text-on-brand hover:bg-brand-900',
  outline: 'bg-surface border border-border-strong text-text hover:bg-surface-hover',
  ghost: 'bg-transparent text-text hover:bg-surface-2',
}

// Canon (Brand_and_Design.md §Buttons): lg 54 · md 44 · sm 36. sm keeps 44 below md, where
// the pointer is a thumb (R2: a 36px button keeps its look and grows its hit area on touch).
const sizeClasses = {
  sm: 'h-11 md:h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13.5 px-7 text-base',
}

/** The class string Button renders. Button has no `asChild`, so a <Link> styled as a
 *  button takes it from here rather than hand-rolling the pill. */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    'font-body cursor-pointer rounded-full font-bold',
    'transition-[color,background-color,border-color,scale] duration-150 ease-out motion-safe:active:scale-[0.97]',
    'inline-flex items-center justify-center',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
    variantClasses[variant],
    sizeClasses[size],
    className,
  )
}

