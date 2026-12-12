import { useEffect, useId, useState } from 'react'
import { Shield, ShieldCheck, Check, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EmployerVerification, TrustLevel, VerificationMethod } from '@/types/domain'

interface VerificationBadgeProps {
  verifications: EmployerVerification[]
  trustLevel: TrustLevel
  /** When true (default), the badge is a button that discloses the method list */
  expandable?: boolean
  className?: string
}

// Status pills: a semantic tint and its AA-safe text partner (canon §Badges).
//
// Wave 5 (W5-verification-01): the top tier wore the warn pair, so "Fully Verified" read as
// brown caution on the hub and on every job a worker opened. The highest trust is the success
// pair, the same as "Verified"; the two are told apart by the filled shield and the word, not
// by spending a caution colour on good news.
const TRUST_CONFIG: Record<TrustLevel, { label: string; icon: typeof Shield; badgeClass: string }> =
  {
    unverified: {
      label: 'Unverified',
      icon: Shield,
      badgeClass: 'bg-surface-2 text-text-muted border-border',
    },
    basic: {
      label: 'Basic verified',
      icon: Shield,
      badgeClass: 'bg-info-bg text-info-text-on-bg border-info/30',
    },
    verified: {
      label: 'Verified',
      icon: Shield,
      badgeClass: 'bg-brand-50 text-success-text-on-bg border-brand/30',
    },
    fully_verified: {
      label: 'Fully verified',
      icon: ShieldCheck,
      badgeClass: 'bg-brand-50 text-success-text-on-bg border-brand',
    },
  }

const METHOD_LABELS: Record<VerificationMethod, string> = {
  email: 'Email',
  phone: 'Phone',
  nzbn: 'Business (NZBN)',
  document: 'Business documents',
  farm_photo: 'Farm photos',
}

// Phone left the ladder on 2026-08-17 (useVerifications). Listing it offered a rung nobody
// can complete (W5-verification-03); the Record key stays so a stored phone row still types.
const LISTED_METHODS: VerificationMethod[] = ['email', 'nzbn', 'document', 'farm_photo']

const PILL =
  'font-body inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium'

/**
 * Aggregate trust-level badge. Expandable, it is a disclosure button listing each method's
 * status; otherwise it is plain text (W5-dashboard-20: a button that does nothing is a dead
 * tab stop).
 *
 * The list is read by workers on JobDetail, so a rejected method reads "Not verified": the
 * employer sees the rejection on their own hub, a worker has no use for it.
 */
export function VerificationBadge({
  verifications,
  trustLevel,
  expandable = true,
  className,
}: VerificationBadgeProps) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  const config = TRUST_CONFIG[trustLevel]
  const Icon = config.icon

  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [expanded])

  const content = (
    <>
      <Icon className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
      {config.label}
    </>
  )

  if (!expandable) {
    return <span className={cn(PILL, config.badgeClass, className)}>{content}</span>
  }

  const methodMap = new Map(verifications.map((v) => [v.method, v]))

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className={cn(
          PILL,
          'hover:border-brand relative cursor-pointer transition-colors duration-150',
          // 44px hit area without growing the pill (the pill sits inline in a line of text).
          'after:absolute after:-inset-x-1 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-[""]',
          'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
          config.badgeClass,
        )}
        aria-expanded={expanded}
        aria-controls={listId}
      >
        {content}
      </button>

      {expanded && (
        <>
          {/* Outside click closes */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setExpanded(false)}
            aria-hidden="true"
          />

          <div
            id={listId}
            className="bg-surface border-border rounded-12 absolute top-full left-0 z-20 mt-1.5 min-w-[240px] border py-2 shadow-md"
          >
            <p className="font-body text-text-muted px-3 py-1 text-[12px] font-medium">
              Verification status
            </p>
            <ul>
              {LISTED_METHODS.map((method) => {
                const status = methodMap.get(method)?.status
                const isVerified = status === 'verified'
                const isPending = status === 'pending'

                return (
                  <li key={method} className="flex items-center gap-2.5 px-3 py-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full',
                        isVerified ? 'bg-brand' : isPending ? 'bg-warn-bg' : 'bg-surface-2',
                      )}
                    >
                      {isVerified && (
                        <Check className="text-text-on-brand h-2.5 w-2.5 stroke-[3]" />
                      )}
                      {isPending && <Clock className="text-warn-text-on-bg h-2.5 w-2.5" />}
                    </span>

                    <span className="font-body text-text text-[13px]">{METHOD_LABELS[method]}</span>

                    <span
                      className={cn(
                        'font-body ml-auto text-[12px]',
                        isVerified
                          ? 'text-success-text-on-bg'
                          : isPending
                            ? 'text-warn-text-on-bg'
                            : 'text-text-muted',
                      )}
                    >
                      {isVerified ? 'Verified' : isPending ? 'Pending' : 'Not verified'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
