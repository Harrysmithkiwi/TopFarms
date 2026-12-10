import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams, Link } from 'react-router'
import { toast } from 'sonner'
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react'
import type { EmailOtpType } from '@supabase/supabase-js'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase'
import { authErrorMessage } from '@/lib/authErrors'
import { reportError } from '@/lib/observability'
import { dashboardPathFor } from '@/lib/routing'
import { consumeReturnTo } from '@/lib/returnTo'
import { usePageMeta } from '@/lib/usePageMeta'
import type { UserRole } from '@/types/domain'

// Path-based email verification — the fix for the corrupted-link blocker.
//
// The default Supabase links carry the token in a query string: `?token=46b4…` is
// quoted-printable encoded as `token=3D46b4…` in transit, and a double decode somewhere in
// the mail path reads `=46` as byte 0x46 = 'F', delivering `tokenF…`. Deterministic: a hex
// token always begins with two hex digits, so `=` + 2 hex is always a valid QP escape. The
// provider-independent fix is a link with NO `=` anywhere near the token — hence a path
// segment. The email templates link here with `{{ .TokenHash }}` and this page exchanges it
// via verifyOtp.
//
// The token is CONSUMED by a successful verifyOtp — the role-load retry below must never
// re-run the exchange, only the role read.

const VALID_TYPES: readonly EmailOtpType[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]

function isEmailOtpType(t: string | undefined): t is EmailOtpType {
  return !!t && (VALID_TYPES as readonly string[]).includes(t)
}

/**
 * W1-confirm-02: the failure state used to call `resend({ type: 'signup' })` whatever link
 * had expired, so an expired email-change link asked GoTrue to re-send a signup confirmation
 * for an address that already has an account — and invite and magic-link offered a button
 * that cannot work at all, because `ResendParams` accepts only 'signup' and 'email_change'
 * (node_modules/@supabase/auth-js/dist/module/lib/types.d.ts:685). What a link can offer is
 * a property of the link, so it is read from one table rather than assumed.
 *
 * A type absent from this table, including an unrecognised one, falls to NO_RESEND: the way
 * back to login and no promise of an email nobody can send.
 */
const LINK_ERROR: Partial<
  Record<EmailOtpType, { resend: 'signup' | 'email_change'; line: string; submit: string }>
> = {
  signup: {
    resend: 'signup',
    line: 'This verification link has expired or has already been used. Enter your email and we will send a fresh one.',
    submit: 'Send a new verification email',
  },
  email: {
    resend: 'signup',
    line: 'This verification link has expired or has already been used. Enter your email and we will send a fresh one.',
    submit: 'Send a new verification email',
  },
  email_change: {
    resend: 'email_change',
    line: 'This email change link has expired or has already been used. Enter the address and we will send a fresh link.',
    submit: 'Send a new email change link',
  },
}

const RECOVERY_LINE =
  'This password reset link has expired or has already been used. Request a new one below.'
const NO_RESEND_LINE = 'This link has expired or has already been used. Log in to continue.'

type Status = 'verifying' | 'linkError' | 'roleError'

export function ConfirmEmail() {
  usePageMeta('Confirming your email | TopFarms', 'Finish confirming your TopFarms email address.')
  const navigate = useNavigate()
  const { type, tokenHash } = useParams()
  // A malformed URL is known at render time — start in the error state rather than
  // setting it from the effect.
  const validLink = isEmailOtpType(type) && !!tokenHash
  const [status, setStatus] = useState<Status>(validLink ? 'verifying' : 'linkError')
  const [resendEmail, setResendEmail] = useState('')
  const [isResending, setIsResending] = useState(false)

  const offer = isEmailOtpType(type) ? LINK_ERROR[type] : undefined

  // Same double-fire guard as VerifyEmail (audit F-12b): effect can re-run under
  // StrictMode; only the first exchange counts.
  const exchanged = useRef(false)

  // Same routing as VerifyEmail's success path (audit F-12: `.maybeSingle()`, never guess a
  // role from a failed read). Recovery goes to the password form instead — that is what the
  // token authorises.
  const routeForUser = useCallback(
    async (userId: string) => {
      if (type === 'recovery') {
        navigate('/auth/reset', { replace: true })
        return
      }
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle()

      if (error) {
        reportError('confirm email: load role', error)
        setStatus('roleError')
        return
      }

      const role = data?.role as UserRole | undefined
      // A signup that started on a job page parked its target in localStorage
      // (src/lib/returnTo.ts). Only consume once the role exists — a role-less
      // user still has to pass through SelectRole, which consumes it instead.
      navigate(role ? (consumeReturnTo() ?? dashboardPathFor(role)) : '/auth/select-role', {
        replace: true,
      })
    },
    [navigate, type],
  )

  useEffect(() => {
    if (exchanged.current) return
    exchanged.current = true

    if (!isEmailOtpType(type) || !tokenHash) return

    supabase.auth
      .verifyOtp({ type, token_hash: tokenHash })
      .then(({ data, error }) => {
        if (error || !data.user) {
          if (error) reportError('confirm email: verifyOtp', error)
          setStatus('linkError')
          return
        }
        void routeForUser(data.user.id)
      })
      .catch((err: unknown) => {
        reportError('confirm email: verifyOtp', err)
        setStatus('linkError')
      })
  }, [type, tokenHash, routeForUser])

  const retryRoleLoad = async () => {
    setStatus('verifying')
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (session?.user) {
      void routeForUser(session.user.id)
    } else {
      setStatus('linkError')
    }
  }

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resendEmail || !offer) return
    setIsResending(true)
    try {
      const { error } = await supabase.auth.resend({ type: offer.resend, email: resendEmail })
      if (error) {
        toast.error(authErrorMessage(error.message))
      } else {
        toast.success('Verification email sent! Check your inbox.')
      }
    } catch {
      toast.error(authErrorMessage())
    } finally {
      setIsResending(false)
    }
  }

  if (status === 'roleError') {
    return (
      <AuthLayout title="We could not finish setting up your account">
        <ErrorState
          message="Your email is verified, but we could not load your account type."
          onRetry={() => void retryRoleLoad()}
        />
      </AuthLayout>
    )
  }

  if (status === 'linkError') {
    return (
      <AuthLayout title="This link didn't work">
        <div className="space-y-6">
          <div className="flex justify-center">
            <div className="bg-danger-bg flex h-16 w-16 items-center justify-center rounded-full">
              <AlertCircle size={32} className="text-danger-text-on-bg" aria-hidden="true" />
            </div>
          </div>

          <p className="text-text-muted text-center text-sm">
            {type === 'recovery' ? RECOVERY_LINE : (offer?.line ?? NO_RESEND_LINE)}
          </p>

          {type === 'recovery' ? (
            <Link
              to="/forgot-password"
              className="bg-brand-hover hover:bg-brand-900 inline-flex min-h-11 w-full items-center justify-center rounded-full px-4 py-2.5 text-sm font-bold text-white transition-[background-color,border-color,scale] duration-150 ease-out motion-safe:active:scale-[0.97]"
            >
              Request a new reset link
            </Link>
          ) : offer ? (
            <form onSubmit={handleResend} className="space-y-4">
              <Input
                id="resend-email"
                label="Email address"
                type="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
              />
              <Button type="submit" disabled={isResending} className="w-full gap-2">
                <RefreshCw
                  size={15}
                  aria-hidden="true"
                  className={isResending ? 'animate-spin' : ''}
                />
                {isResending ? 'Sending…' : offer.submit}
              </Button>
            </form>
          ) : null}

          <div className="flex justify-center">
            <Link
              to="/login"
              className="text-brand inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium underline"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to login
            </Link>
          </div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Verifying your email">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 py-8">
        <Loader2 size={40} className="text-brand animate-spin" aria-hidden="true" />
        <p className="text-text-muted text-center text-sm">
          Please wait while we verify your email address and set up your account.
        </p>
      </div>
    </AuthLayout>
  )
}
