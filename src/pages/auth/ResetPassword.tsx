import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, Link } from 'react-router'
import { toast } from 'sonner'
import { Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Pending } from '@/components/ui/Pending'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { authErrorMessage } from '@/lib/authErrors'
import { passwordPolicy } from '@/lib/passwordPolicy'
import { usePageMeta } from '@/lib/usePageMeta'

const schema = z
  .object({
    // W1-reset-01: this used to be a local `min(8)` with no letter or number rule, so a
    // reset could set a password sign-up would have refused. The rules live in one module
    // now and this form declares none of its own.
    password: passwordPolicy,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

/** The grace window for the token exchange, measured from the moment the read comes back. */
const GRACE_MS = 5000

export function ResetPassword() {
  usePageMeta('Set a new password | TopFarms', 'Choose a new password for your TopFarms account.')
  const navigate = useNavigate()
  const { updatePassword } = useAuth()
  const [recoveryReady, setRecoveryReady] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Inline, as on Login: a toast leaves while the form it describes is still on screen.
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    // Two ways to arrive here, and before Phase 5.0e only the first worked.
    //
    // 1. Land directly on /auth/reset — supabase-js parses the token out of the
    //    URL and fires PASSWORD_RECOVERY while this component is mounted.
    //
    // 2. Land on ANY other route first (a recovery link that used the project
    //    Site URL rather than redirectTo, e.g. every mail sent from the Supabase
    //    dashboard). detectSessionInUrl: true consumes the token THERE, the
    //    event fires with nothing listening, and the user is silently signed in
    //    with no way to set a password. Navigating here afterwards then showed
    //    "Link expired", because the event had already passed.
    //
    // So also accept an existing session: a recovery token that has already been
    // exchanged is still a valid authorisation to set a new password, and
    // updateUser() accepts it. This doubles as the account-level "change my
    // password" surface, which the product otherwise has nowhere.
    let cancelled = false
    let timeout: ReturnType<typeof setTimeout> | undefined

    // Subscribed BEFORE the read, so an event that lands while the read is in flight is not
    // missed in the gap between the two calls.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryReady(true)
    })

    // W1-reset-02: the grace window used to start at MOUNT, so it was not waiting for
    // anything in particular — on a slow connection it expired while the exchange this page
    // depends on was still in flight, and a valid link showed "Link expired" before
    // correcting itself. It now starts only once the read has come back with no session,
    // which is the first moment the link's silence means anything.
    const startGrace = () => {
      if (cancelled) return
      timeout = setTimeout(() => setTimedOut(true), GRACE_MS)
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return
        if (data.session) setRecoveryReady(true)
        else startGrace()
      })
      // A read that rejects is as uninformative as one that returns nothing, and leaving it
      // uncaught would hold the page on the spinner for good.
      .catch(startGrace)

    return () => {
      cancelled = true
      subscription.unsubscribe()
      if (timeout) clearTimeout(timeout)
    }
  }, [])

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await updatePassword(data.password)
      if (result.error) {
        setError(authErrorMessage(result.error.message))
      } else {
        // A toast here is right: it outlives the navigation it announces.
        toast.success('Password updated. Sign in with your new password.')
        navigate('/login')
      }
    } catch {
      setError(authErrorMessage())
    } finally {
      setIsSubmitting(false)
    }
  }

  const backToLogin = (
    <Link
      to="/login"
      className="text-brand inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium underline"
    >
      <ArrowLeft size={14} aria-hidden="true" />
      Back to sign in
    </Link>
  )

  // The grace window closed with no session and no event — an invalid or expired link.
  if (timedOut && !recoveryReady) {
    return (
      <AuthLayout title="Link expired" subtitle="This reset link is no longer valid">
        <div className="space-y-6">
          <div className="flex justify-center">
            <div className="bg-danger-bg flex h-16 w-16 items-center justify-center rounded-full">
              <AlertCircle className="text-danger-text-on-bg" size={32} aria-hidden="true" />
            </div>
          </div>

          <p className="text-text-muted text-center text-sm">
            This password reset link is invalid or has expired. Reset links are valid for 1 hour.
          </p>

          <Link
            to="/forgot-password"
            className={buttonClasses({ className: 'w-full' })}
          >
            Request a new reset link
          </Link>

          {/* W1-reset-04: the only way on used to be a fresh reset. Someone who clicked an
              old link out of a mail archive wants the door they already know. */}
          <div className="flex justify-center">{backToLogin}</div>
        </div>
      </AuthLayout>
    )
  }

  // The read or the event has not resolved yet.
  if (!recoveryReady) {
    return (
      <AuthLayout title="Verifying your reset link">
        {/* role and aria-live together, as src/components/ui/Skeleton.tsx does: the role is
            what a test and a screen reader can both find, the attribute is what the canon
            asks for by name. The spinner itself is decoration. */}
        <div className="flex flex-col items-center gap-4 py-8">
          <Pending label="Verifying your reset link" className="min-h-0 py-0" />
          <p className="text-text-muted text-center text-sm" aria-hidden="true">
            Verifying your reset link&hellip;
          </p>
        </div>
      </AuthLayout>
    )
  }

  // Authorised to set a new password.
  return (
    <AuthLayout title="Set new password" subtitle="Choose a strong password for your account">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Input
          id="password"
          label="New password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          {...register('password')}
          error={errors.password?.message}
          endAdornment={
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              // Sits at the inner edge of the padding the input reserves for it, so a 44px
              // target does not cover the last character of a long password (W1-login-12).
              className="text-text-subtle absolute top-1/2 right-1 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          }
        />

        <Input
          id="confirmPassword"
          label="Confirm new password"
          type={showConfirm ? 'text' : 'password'}
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
          endAdornment={
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              className="text-text-subtle absolute top-1/2 right-1 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center"
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              aria-pressed={showConfirm}
            >
              {showConfirm ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          }
        />

        {error && (
          <p
            role="alert"
            className="bg-danger-bg border-danger text-danger-text-on-bg rounded-8 border p-3 text-sm"
          >
            {error}
          </p>
        )}

        <Button type="submit" pending={isSubmitting} className="w-full">
          Update password
        </Button>
      </form>
    </AuthLayout>
  )
}
