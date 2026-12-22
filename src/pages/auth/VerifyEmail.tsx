import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { Mail, RefreshCw } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { Input } from '@/components/ui/Input'
import { Pending } from '@/components/ui/Pending'
import { supabase } from '@/lib/supabase'
import { authErrorMessage } from '@/lib/authErrors'
import { reportError } from '@/lib/observability'
import { dashboardPathFor } from '@/lib/routing'
import { consumeReturnTo } from '@/lib/returnTo'
import { usePageMeta } from '@/lib/usePageMeta'
import type { UserRole } from '@/types/domain'

export function VerifyEmail() {
  usePageMeta('Verify your email | TopFarms', 'Confirm your email address to finish signing up.')
  const navigate = useNavigate()
  const location = useLocation()
  const [isProcessing, setIsProcessing] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [roleError, setRoleError] = useState(false)
  const [retryNonce, setRetryNonce] = useState(0)

  // W1-verify-01 and W1-verify-03: the resend read the address out of getSession(), and an
  // email sign-up with confirmation required has NO session — so on the path most people
  // take, the one button on this page could not work. Sign-up hands the address over in
  // router state instead (SignUp.tsx navigates with `{ email }`). A person who reaches this
  // page some other way is asked for it, as ConfirmEmail already asks.
  const knownEmail = (location.state as { email?: string } | null)?.email
  const [typedEmail, setTypedEmail] = useState('')
  const email = typeof knownEmail === 'string' && knownEmail ? knownEmail : ''

  // Audit F-12b: both entry points below can fire for the same confirmation, so the first
  // one to resolve wins and the rest are ignored. Without this the page can navigate twice.
  const routed = useRef(false)

  const routeForUser = useCallback(
    async (userId: string) => {
      if (routed.current) return
      routed.current = true
      setIsProcessing(true)

      // Audit F-12: this used `.single()` and DISCARDED its error, then fell back to
      // `?? 'seeker'`. A newly verified EMPLOYER was therefore sent to the seeker
      // dashboard, where ProtectedRoute correctly refused them — "Access Denied" on the
      // highest-traffic step of signup. A transport failure is not evidence of a role, so
      // it must never be answered with a guess.
      //
      // `.maybeSingle()` so "no row yet" is data===null rather than an error, which
      // separates the two cases cleanly: no role is a real state (OAuth signups reach it),
      // a failed read is not.
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle()

      if (error) {
        reportError('verify email: load role', error)
        routed.current = false
        setIsProcessing(false)
        setRoleError(true)
        return
      }

      const role = data?.role as UserRole | undefined

      // No role assigned yet — let them choose. SelectRole redirects onward by itself if a
      // role does resolve, so this stays correct even if the read raced an insert.
      // Honour a return target parked at signup (src/lib/returnTo.ts); only
      // consume once the role exists — SelectRole consumes it otherwise.
      navigate(role ? (consumeReturnTo() ?? dashboardPathFor(role)) : '/auth/select-role', {
        replace: true,
      })
    },
    [navigate],
  )

  useEffect(() => {
    let cancelled = false

    // Audit F-12b: the ONLY trigger used to be the SIGNED_IN event. But supabase-js
    // consumes the URL hash at module init — before this component mounts — so the event
    // had already fired by the time we subscribed, and the hash was stripped to a bare `#`
    // (which also made the old `hasHashToken` check false). The handler never ran: a
    // confirmed, signed-in employer sat on "Check your inbox" with no way forward.
    // Reproduced twice on live prod, the second time on wiped storage.
    //
    // So read the session that already exists, and ALSO subscribe for one that arrives
    // later. Whichever resolves first routes; `routed` makes the other a no-op.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled && session?.user) void routeForUser(session.user.id)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) void routeForUser(session.user.id)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [routeForUser, retryNonce])

  if (roleError) {
    return (
      <AuthLayout title="We could not finish setting up your account">
        <ErrorState
          message="Your email is verified, but we could not load your account type."
          onRetry={() => {
            setRoleError(false)
            setRetryNonce((n) => n + 1)
          }}
        />
      </AuthLayout>
    )
  }

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    const address = email || typedEmail
    if (!address) return

    setIsResending(true)
    setNotice(null)
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: address })

      if (error) {
        setNotice({ ok: false, text: authErrorMessage(error.message) })
      } else {
        setNotice({ ok: true, text: 'Verification email sent. Check your inbox.' })
      }
    } catch {
      setNotice({ ok: false, text: authErrorMessage() })
    } finally {
      setIsResending(false)
    }
  }

  if (isProcessing) {
    return (
      <AuthLayout title="Verifying your email">
        <div className="flex flex-col items-center gap-4 py-8">
          <Pending label="Verifying your email" className="min-h-0 py-0" />
          <p className="text-text-muted text-center text-sm">
            Please wait while we verify your email address and set up your account.
          </p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Check your inbox"
      // Reached directly (no address handed over by sign-up), nothing may have been sent.
      subtitle={email ? "We've sent you a verification link" : 'Look for the link we sent when you signed up'}
    >
      <div className="space-y-6">
        <div className="flex justify-center">
          <div className="bg-brand-50 flex h-16 w-16 items-center justify-center rounded-full">
            {/* The deep green, not the bright accent. The accent on this tint measures
                2.94:1, under the 3:1 floor for a non-text mark (W1-verify-02). */}
            <Mail size={32} className="text-brand" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2 text-center">
          <p className="text-text-muted text-sm">
            {email ? (
              <>
                We&rsquo;ve sent a verification link to{' '}
                <span className="text-text font-medium break-words">{email}</span>. Open the link
                in that email to activate your account.
              </>
            ) : (
              <>
                If you signed up, we sent a verification link to your email address. Open it to
                activate your account, or enter your address below and we&rsquo;ll send a new one.
              </>
            )}
          </p>
          <p className="text-text-muted text-xs">
            The link expires after 24 hours. Check your spam folder if you don&rsquo;t see it.
          </p>
        </div>

        <form onSubmit={handleResend} className="space-y-4">
          {/* Asked for only when nobody told us. Naming the address is what lets someone
              catch their own typo, and typing it again is what lets them fix it. */}
          {!email && (
            <Input
              id="verify-email"
              label="Email address"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              value={typedEmail}
              onChange={(e) => setTypedEmail(e.target.value)}
            />
          )}

          {/* The status region is mounted before it speaks, so the success line is announced
              (a region that appears already holding its text is not, SignUp.tsx). */}
          <div aria-live="polite">
            {notice?.ok && (
              <p className="bg-success-bg border-success text-success-text-on-bg rounded-8 border p-3 text-sm">
                {notice.text}
              </p>
            )}
          </div>
          {notice && !notice.ok && (
            <p
              role="alert"
              className="bg-danger-bg border-danger text-danger-text-on-bg rounded-8 border p-3 text-sm"
            >
              {notice.text}
            </p>
          )}

          <Button type="submit" variant="outline" pending={isResending} className="w-full gap-2">
            <RefreshCw size={15} aria-hidden="true" />
            Resend verification email
          </Button>
        </form>
      </div>
    </AuthLayout>
  )
}
