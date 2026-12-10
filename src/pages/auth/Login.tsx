import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Eye, EyeOff } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { usePageMeta } from '@/lib/usePageMeta'
import { authErrorMessage } from '@/lib/authErrors'
import { dashboardPathFor } from '@/lib/routing'
import { sanitizeReturnTo, storeReturnTo } from '@/lib/returnTo'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export function Login() {
  usePageMeta('Log in | TopFarms', 'Log in to your TopFarms account.')
  const { signIn, signInWithOAuth, session, role, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [oauthLoading, setOauthLoading] = useState(false)
  // One inline error surface for everything that can fail on this page. A toast leaves while
  // the form it describes is still on screen.
  const [authError, setAuthError] = useState<string | null>(null)

  // Where to land after auth. `?next=` (links from job pages) outranks router
  // state (ProtectedRoute bounces); both are sanitised to same-origin paths.
  const returnTo =
    sanitizeReturnTo(searchParams.get('next')) ??
    sanitizeReturnTo((location.state as { from?: string } | null)?.from)

  const handleOAuth = async (provider: 'google') => {
    setAuthError(null)
    setOauthLoading(true)
    // The OAuth redirect destroys this tab's JS context — park the target so
    // SelectRole/ConfirmEmail can pick it up on the way back.
    storeReturnTo(returnTo)
    try {
      await signInWithOAuth(provider)
    } catch {
      setAuthError('Could not connect to Google. Please try again.')
      setOauthLoading(false)
    }
    // No finally — on success, browser redirects away and component unmounts
  }
  const didSubmit = useRef(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  // After successful login, role is loaded via onAuthStateChange — navigate when ready
  useEffect(() => {
    if (didSubmit.current && !loading && session && role) {
      const dest = returnTo ?? dashboardPathFor(role)
      navigate(dest, { replace: true })
    }
  }, [session, role, loading, navigate, returnTo])

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true)
    setAuthError(null)
    try {
      const result = await signIn(data.email, data.password)
      if (result.error) {
        setAuthError(authErrorMessage(result.error.message))
      } else {
        didSubmit.current = true
        toast.success('Logged in successfully!')
        // Navigation handled by useEffect above once role loads
      }
    } catch {
      setAuthError(authErrorMessage())
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to your TopFarms account">
      {/* noValidate: the zod messages are the ones linked to the fields by aria-describedby.
          Without it the browser's own bubble fires first and the linked message never renders. */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* OAuth buttons — above email/password form per locked decision */}
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOAuth('google')}
          disabled={oauthLoading}
          className="w-full gap-3"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
              fill="#4285F4"
            />
            <path
              d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
              fill="#34A853"
            />
            <path
              d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
              fill="#FBBC05"
            />
            <path
              d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 2.58 9 3.58Z"
              fill="#EA4335"
            />
          </svg>
          {oauthLoading ? 'Connecting to Google…' : 'Continue with Google'}
        </Button>

        {/* OR divider */}
        <div className="flex items-center gap-3">
          <div className="bg-divider h-px flex-1" />
          <span className="text-text-muted text-xs">or</span>
          <div className="bg-divider h-px flex-1" />
        </div>

        <Input
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          spellCheck={false}
          {...register('email')}
          error={errors.email?.message}
        />

        <div className="space-y-2">
          <Input
            id="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            {...register('password')}
            error={errors.password?.message}
            endAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                // Sits at the inner edge of the padding the input reserves for it. Hung further
                // in, a 44px target overlapped the last character of a long password.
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
          <Link
            to="/forgot-password"
            className="text-brand inline-flex min-h-11 items-center text-xs underline underline-offset-2"
          >
            Forgot password?
          </Link>
        </div>

        {authError && (
          <p
            role="alert"
            className="bg-danger-bg border-danger text-danger-text-on-bg rounded-8 border p-3 text-sm"
          >
            {authError}
          </p>
        )}

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </Button>

        {/* Signup link */}
        <p className="text-text-muted text-center text-sm">
          Don&rsquo;t have an account?{' '}
          <Link to="/signup" className="text-brand font-medium underline">
            Sign up
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
