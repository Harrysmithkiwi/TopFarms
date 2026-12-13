import { Link } from 'react-router'
import type { HTMLAttributes, ReactNode } from 'react'
import { IconArrowRight } from '@/components/landing/LandingIcons'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { cn } from '@/lib/utils'

// Shared primitives for the v12 landing world (docs/design/v12-DIRECTIVE.md).
//
// These exist so the world is one decision rather than nine: the pill radius, the fern-700
// fill, the arrow that trails every forward action, and the container measure are declared
// once here and never re-typed in a section. A section that needs a different button has
// found a gap in the system, not an exception to it.

export function Container({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`mx-auto w-[92%] max-w-[1280px] ${className}`}>{children}</div>
}

/**
 * Display heading. Satoshi 900 at −0.03em, never under 28px (v3.0, DECISIONS D2).
 *
 * `text-balance` matters more than usual here: the comp's headlines break at deliberate
 * points ("The right people. / The right farm.") and a heavy face at this size with a
 * ragged two-word last line looks broken rather than editorial.
 *
 * The tracking is set HERE and must not be overridden at a call site: className is
 * concatenated, not merged, so two tracking classes leave stylesheet order to decide.
 */
export function Display({
  as: Tag = 'h2',
  children,
  className = '',
  ...rest
}: {
  as?: 'h1' | 'h2' | 'h3'
  children: ReactNode
  className?: string
} & Omit<HTMLAttributes<HTMLHeadingElement>, 'className' | 'children'>) {
  return (
    <Tag
      className={cn('font-display text-brand-900 font-black tracking-[-0.03em] text-balance', className)}
      {...rest}
    >
      {children}
    </Tag>
  )
}

type BtnProps = {
  to: string
  children: ReactNode
  variant?: 'primary' | 'outline'
  size?: 'md' | 'lg'
  className?: string
}

/**
 * The marketing pill: a <Link> on the app's one button builder (`buttonClasses`), plus the
 * trailing arrow every forward action carries in the comp. One pill builder, so the press,
 * the focus ring and the sizes cannot drift from `Button` again (Wave 2 carried item).
 */
export function Btn({ to, children, variant = 'primary', size = 'md', className }: BtnProps) {
  return (
    <Link
      to={to}
      className={buttonClasses({ variant, size, className: cn('group gap-2 whitespace-nowrap', className) })}
    >
      {children}
      <IconArrowRight className="h-[1.05em] w-[1.05em] transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" />
    </Link>
  )
}

/** The circular pale-green plate every icon sits on in the comp. */
export function IconPlate({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-success-text-on-bg ${className}`}
    >
      {children}
    </span>
  )
}
