import { useState, useEffect, useId } from 'react'
import { Link } from 'react-router'
import { Mail, Building2, FileText, Camera, Check, Clock, X, ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { useVerifications } from '@/hooks/useVerifications'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card } from '@/components/ui/Card'
import { VerificationBadge } from '@/components/ui/VerificationBadge'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { Shimmer } from '@/components/ui/Skeleton'
import { NzbnVerification } from './NzbnVerification'
import type { VerificationMethod, EmployerVerification } from '@/types/domain'
import { cn } from '@/lib/utils'
import { ErrorState } from '@/components/ui/ErrorState'

const PAGE_H1 = 'font-display text-brand-900 text-display-m font-black'

const ACTION =
  'font-body text-brand-hover hover:text-brand-900 -mx-1 inline-flex min-h-11 items-center gap-1 rounded-8 px-1 text-sm font-bold transition-colors duration-150 focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

/** The hub and both upload pages wait in the shape they settle into, announced once. */
export function VerificationSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-6">
      <span role="status" className="sr-only">
        Loading your verification
      </span>
      <div className="space-y-2">
        <Shimmer className="h-8 w-56" />
        <Shimmer className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="border-border bg-surface rounded-12 flex gap-3 border p-5">
            <Shimmer className="h-9 w-9 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Shimmer className="h-5 w-1/2" />
              <Shimmer className="h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * No employer_profiles row (PGRST116). Every verification write derives the employer from
 * that row, so the NZBN form, the dropzones and the sync all have nothing to attach to.
 * W5-verification-08 / -documents-02: the NZBN panel expanded empty and an upload landed in
 * storage with nothing recording it. One next action instead.
 */
export function NoFarmProfile() {
  return (
    <Card className="p-6">
      <h2 className="font-body text-text text-lg font-bold">Set up your farm first</h2>
      <p className="font-body text-text-muted mt-1 text-base">
        Verification is attached to your farm profile, and you have not created one yet.
      </p>
      <Link to="/onboarding/employer" className={buttonClasses({ className: 'mt-4' })}>
        Set up your farm
      </Link>
    </Card>
  )
}

interface VerificationCardProps {
  label: string
  description: string
  icon: React.ReactNode
  verification: EmployerVerification | null
  /** Action label. With `href` it is a link to an upload page; without, it expands inline. */
  action?: string
  href?: string
  isExpanded?: boolean
  onExpand?: () => void
  expandContent?: React.ReactNode
}

/**
 * One verification method card. Documents and Photos used to be hand-rolled copies that only
 * tested `=== 'verified'`, so a pending or rejected upload read "Not started"
 * (W5-verification-02). Every method goes through here now.
 */
function VerificationCard({
  label,
  description,
  icon,
  verification,
  action,
  href,
  isExpanded,
  onExpand,
  expandContent,
}: VerificationCardProps) {
  const panelId = useId()
  const status = verification?.status
  const isVerified = status === 'verified'
  const isPending = status === 'pending'
  const isRejected = status === 'rejected'

  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className={cn(
            'rounded-8 flex h-9 w-9 flex-shrink-0 items-center justify-center',
            isVerified ? 'bg-brand-50 text-brand-hover' : 'bg-surface-2 text-text-muted',
          )}
        >
          <span className="h-4 w-4">{icon}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-body text-text text-base font-bold">{label}</h2>

            {isVerified && (
              <span className="font-body text-success-text-on-bg bg-brand-50 flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
                <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                Verified
              </span>
            )}
            {isPending && (
              <span className="font-body bg-warn-bg text-warn-text-on-bg flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Pending review
              </span>
            )}
            {/* Rejection is the one state that needs the employer to act; before this branch a
                rejected row rendered no badge at all (found on prod 2026-08-17). */}
            {isRejected && (
              <span className="font-body text-danger-text-on-bg bg-danger-bg flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
                <X className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                Action needed
              </span>
            )}
            {!verification && (
              <span className="font-body text-text-muted bg-surface-2 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
                Not started
              </span>
            )}
          </div>

          <p className="font-body text-text-muted mt-1 text-sm">{description}</p>

          {action && !isVerified && !isPending && (
            <div className="mt-2">
              {href ? (
                <Link to={href} className={ACTION}>
                  {action}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onExpand}
                  aria-expanded={!!isExpanded}
                  aria-controls={isExpanded ? panelId : undefined}
                  className={ACTION}
                >
                  {isExpanded ? 'Close' : action}
                  <ChevronRight
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 transition-transform duration-200 motion-reduce:transition-none',
                      isExpanded && 'rotate-90',
                    )}
                  />
                </button>
              )}
            </div>
          )}
          {isExpanded && expandContent && (
            <div id={panelId} className="bg-surface-2 rounded-8 mt-3 p-4">
              {expandContent}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

const TIERS = [
  { level: 'Basic verified', requirement: 'Your email is confirmed.' },
  { level: 'Verified', requirement: 'Email, plus your NZBN or business documents approved.' },
  { level: 'Fully verified', requirement: 'All of that, plus farm photos.' },
]

/**
 * Employer Verification Hub. Email is mirrored from auth on mount; NZBN expands inline;
 * documents and farm photos link to their upload pages.
 */
export function EmployerVerification() {
  const { session } = useAuth()
  const userId = session?.user?.id
  const [employerId, setEmployerId] = useState<string | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  // Phase 5.6: a failed profile fetch left employerId null, which rendered the form but
  // silently blocked every submit. A dead UI, not an error.
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [expandedMethod, setExpandedMethod] = useState<VerificationMethod | null>(null)
  const [syncFailed, setSyncFailed] = useState(false)
  const [syncNonce, setSyncNonce] = useState(0)

  const {
    verifications,
    loading: loadingVerifications,
    trustLevel,
    refresh,
  } = useVerifications(employerId)

  useEffect(() => {
    if (!userId) return

    supabase
      .from('employer_profiles')
      .select('id')
      .eq('user_id', userId)
      .single()
      .then(({ data, error }) => {
        if (error && error.code !== 'PGRST116') {
          reportError('employer verification: load employer profile', error)
          setProfileError(true)
        } else {
          setEmployerId(data?.id ?? null)
        }
        setLoadingProfile(false)
      })
  }, [userId, reloadNonce])

  // Mirror the email/phone confirmations GoTrue already holds into employer_verifications.
  //
  // Audit F-11: this used to upsert `status: 'verified'` directly, which migration 073 had
  // revoked from `authenticated`, so it returned 42501 on EVERY mount and no employer ever
  // reached `basic`. The truth lives in auth.users.{email,phone}_confirmed_at;
  // employer_sync_self_verifications copies it across under SECURITY DEFINER, scoped to
  // auth.uid(). It is idempotent.
  useEffect(() => {
    if (!employerId || loadingVerifications || syncFailed) return

    // Only when the email rung is missing or unverified, so a settled hub fires nothing.
    const emailVerification = verifications.find((v) => v.method === 'email')
    if (emailVerification?.status === 'verified') return

    supabase.rpc('employer_sync_self_verifications').then(({ error }) => {
      if (error) {
        // A failed WRITE: swallowed, the badge silently never appears. Shown inline with a
        // retry, where the email card is, not as a toast that vanishes.
        reportError('employer verification: sync self verifications', error)
        setSyncFailed(true)
        return
      }
      refresh()
    })
  }, [employerId, verifications, loadingVerifications, refresh, syncFailed, syncNonce])

  const verificationMap = new Map(verifications.map((v) => [v.method, v]))

  function toggleExpand(method: VerificationMethod) {
    setExpandedMethod((prev) => (prev === method ? null : method))
  }

  // No session means no fetch will ever run; without this guard the skeleton never ends.
  const waitingForProfile = !!userId && loadingProfile

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState
          message="We could not load your farm profile"
          onRetry={() => {
            setProfileError(false)
            setLoadingProfile(true)
            setReloadNonce((n) => n + 1)
          }}
        />
      </DashboardLayout>
    )
  }

  if (waitingForProfile || (loadingVerifications && verifications.length === 0)) {
    return (
      <DashboardLayout>
        <VerificationSkeleton />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className={PAGE_H1}>Verification</h1>
            <p className="font-body text-text-muted mt-2 text-base">
              Workers see your trust badge on every job you post. Complete the steps below to move
              it up.
            </p>
          </div>
          {employerId && (
            <VerificationBadge verifications={verifications} trustLevel={trustLevel} />
          )}
        </div>

        {!employerId ? (
          <NoFarmProfile />
        ) : (
          <>
            {syncFailed && (
              <ErrorState
                compact
                message="We could not confirm your email. Try again."
                onRetry={() => {
                  setSyncFailed(false)
                  setSyncNonce((n) => n + 1)
                }}
              />
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <VerificationCard
                label="Email address"
                description="Confirmed when you created your account."
                icon={<Mail className="h-full w-full" />}
                verification={verificationMap.get('email') ?? null}
              />

              {/* Phone was here. Removed 2026-08-17 with its rung on the trust ladder: phone
                  auth is disabled project-wide, so PhoneVerification's first call returns 500
                  "Unable to get SMS provider". PhoneVerification and the sync RPC's phone branch
                  are kept; restoring the card is a revert once Twilio is configured. */}

              <VerificationCard
                label="Business (NZBN)"
                description="Your New Zealand Business Number. Our team reviews it."
                icon={<Building2 className="h-full w-full" />}
                verification={verificationMap.get('nzbn') ?? null}
                action="Submit your NZBN"
                isExpanded={expandedMethod === 'nzbn'}
                onExpand={() => toggleExpand('nzbn')}
                expandContent={
                  <NzbnVerification
                    existingVerification={verificationMap.get('nzbn') ?? null}
                    onSuccess={() => {
                      setExpandedMethod(null)
                      refresh()
                    }}
                  />
                }
              />

              <VerificationCard
                label="Business documents"
                description="A business registration, lease or ownership document. Our team reviews it."
                icon={<FileText className="h-full w-full" />}
                verification={verificationMap.get('document') ?? null}
                action="Upload documents"
                href="/dashboard/employer/verification/documents"
              />

              <VerificationCard
                label="Farm photos"
                description="Show workers where they would be living and working."
                icon={<Camera className="h-full w-full" />}
                verification={verificationMap.get('farm_photo') ?? null}
                action="Upload photos"
                href="/dashboard/employer/verification/photos"
              />
            </div>
          </>
        )}

        <Card className="p-5">
          <h2 className="font-body text-text text-base font-bold">How trust levels work</h2>
          <dl className="mt-3 space-y-3 sm:space-y-2">
            {TIERS.map(({ level, requirement }) => (
              <div key={level} className="sm:grid sm:grid-cols-[9rem_1fr] sm:gap-3">
                <dt className="font-body text-text text-sm font-bold">{level}</dt>
                <dd className="font-body text-text-muted text-sm">{requirement}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </DashboardLayout>
  )
}
