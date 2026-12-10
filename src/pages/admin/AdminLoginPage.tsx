import { useState } from 'react'
import { Link } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { useAuth } from '@/hooks/useAuth'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { Wordmark } from '@/components/layout/AuthLayout'
import { authErrorMessage } from '@/lib/authErrors'
import { DailyBriefing } from '@/pages/admin/DailyBriefing'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { RouteSkeleton } from '@/components/ui/Skeleton'
import { AccessDenied } from '@/components/layout/AccessDenied'

const signInSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})
type SignInForm = z.infer<typeof signInSchema>

// Spinner block — mirrors src/components/layout/ProtectedRoute.tsx:13-26 byte-for-byte.
// CONTEXT Q2 explicitly DEFERS extraction to a shared <AuthLoadingSpinner> primitive,
// so the inline duplication is intentional within the scope of Phase 20.1.
function SpinnerBlock() {
  return (
    <div className="bg-bg min-h-screen">
      <RouteSkeleton />
    </div>
  )
}

// Standalone admin login form. Email + password ONLY (CONTEXT GA-1).
// No OAuth providers. No useNavigate (RESEARCH Pitfall 9 — let AuthContext drive
// the post-login render via AdminGate's re-render rather than racing the role-load).
export function AdminLoginPage() {
  const { signIn } = useAuth()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
  })

  // Per RESEARCH Pitfall 9: do NOT navigate manually after signIn().
  // AdminGate re-renders via AuthContext state-change and routes to the right branch
  // (admin -> AdminLayout, non-admin -> AccessDenied).
  async function onSubmit(values: SignInForm) {
    setSubmitError(null)
    const result = await signIn(values.email, values.password)
    if (result.error) {
      // W1-admin-09: GoTrue's own wording went straight into the box. The map turns the three
      // causes a person actually hits into a sentence with a next step.
      setSubmitError(authErrorMessage(result.error.message))
    }
    // On success: do nothing. AuthContext fires SIGNED_IN, AdminGate re-renders.
  }

  return (
    // Root landmark (W1-admin-05). This page has no shell around it, so without one the admin
    // sign-in had no main landmark at all — the same gap AuthLayout closed for /login.
    <main className="bg-bg text-text flex min-h-screen items-center justify-center p-6">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Wordmark />

        <div className="flex flex-col gap-1">
          <p className="font-body text-text-muted text-xs tracking-wide uppercase">Admin login</p>
          <h1 className="font-display text-3xl font-black tracking-[-0.03em]">
            Sign in to TopFarms admin
          </h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
          />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            {...register('password')}
            error={errors.password?.message}
            endAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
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

          {/* W1-admin-01: the message was the danger fill colour sitting on its own tint. The
              AA-safe partner is the dedicated red text token. */}
          {submitError && (
            <div
              role="alert"
              className="bg-danger-bg border-danger text-danger-text-on-bg font-body rounded-8 border p-3 text-sm"
            >
              {submitError}
            </div>
          )}

          <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        {/* W1-admin-07: /login is the wrong door for whoever signs in here, so the reset
            carries the way back with it and ForgotPassword honours it. */}
        <div className="font-body flex flex-col items-start gap-2 text-sm">
          <Link
            to="/forgot-password"
            state={{ back: '/admin' }}
            className="text-brand inline-flex min-h-11 items-center underline"
          >
            Forgot password?
          </Link>
          <Link to="/" className="text-brand inline-flex min-h-11 items-center underline">
            Back to main site
          </Link>
        </div>
      </div>
    </main>
  )
}

// AdminGate — hybrid route component. Branches on auth state.
// Mirrors ProtectedRoute.tsx decision tree but INVERTS the unauthenticated branch
// (renders AdminLoginPage in-place instead of redirecting to /login).
//
// Branching order is LOAD-BEARING (RESEARCH Pitfall 1, Pattern 1):
//   1. loading           -> spinner          (mirrors ProtectedRoute.tsx:13-26)
//   2. !session          -> AdminLoginPage   (the inversion vs ProtectedRoute)
//   3. role === null     -> spinner          (AUTH-FIX-02 race window;
//                                             mirrors ProtectedRoute.tsx:41-55;
//                                             MUST come before the role !== 'admin' check)
//   4. role !== 'admin'  -> AccessDenied (inline, NOT redirect — CONTEXT Q3)
//   5. role === 'admin'  -> AdminLayout + DailyBriefing
export function AdminGate() {
  const { session, role, loading } = useAuth()

  if (loading) {
    return <SpinnerBlock />
  }

  if (!session) {
    return <AdminLoginPage />
  }

  if (role === null) {
    return <SpinnerBlock />
  }

  if (role !== 'admin') {
    return <AccessDenied requiredRole="admin" role={role} />
  }

  return (
    <AdminLayout>
      <DailyBriefing />
    </AdminLayout>
  )
}
