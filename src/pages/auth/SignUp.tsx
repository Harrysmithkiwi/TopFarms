import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, Link, useSearchParams } from 'react-router'
import { track } from '@vercel/analytics'
import { toast } from 'sonner'
import { Eye, EyeOff } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { RoleDoors } from '@/pages/auth/RoleDoors'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { usePageMeta } from '@/lib/usePageMeta'
import { passwordPolicy, passwordStrength } from '@/lib/passwordPolicy'
import { sanitizeReturnTo, storeReturnTo } from '@/lib/returnTo'
import { cn } from '@/lib/utils'

const schema = z.object({
  role: z.enum(['employer', 'seeker']),
  email: z.string().email('Please enter a valid email address'),
  // TF-010 / W1-signup-08: the policy and its 72-byte cap now live in one module, shared
  // with the reset form so a reset cannot weaken what sign-up protected.
  password: passwordPolicy,
  terms: z.boolean().refine((v) => v === true, { message: 'You must accept the terms' }),
})

type FormValues = z.infer<typeof schema>

export function SignUp() {
  // No country in either line (DECISIONS P2-1). The region list, NZBN and visa terms stay
  // where a user needs them; brand positioning does not name a market.
  usePageMeta(
    'Sign up | TopFarms',
    'Create a free TopFarms account to find farm work or post agricultural jobs.',
  )
  const navigate = useNavigate()
  const { signUpWithRole, signInWithOAuth } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [oauthLoading, setOauthLoading] = useState(false)

  const handleOAuth = async (provider: 'google') => {
    setOauthLoading(true)
    try {
      // OAuth leaves the app, so `?ref=` cannot ride in signUp metadata the way the
      // email path does. Stash it and let SelectRole write it after the round trip.
      // sessionStorage rather than a redirectTo param on purpose: the Supabase redirect
      // allowlist is a known-broken surface (go-live ticket 02), and this needs no
      // allowlist entry at all.
      if (attributionRef) sessionStorage.setItem('tf-signup-ref', attributionRef)
      // Same round-trip problem as `?ref=`: park the return target for
      // SelectRole/ConfirmEmail (src/lib/returnTo.ts).
      storeReturnTo(returnTo)
      await signInWithOAuth(provider)
    } catch {
      toast.error('Could not connect to Google. Please try again.')
      setOauthLoading(false)
    }
    // No finally — on success, browser redirects away and component unmounts
  }

  const [searchParams] = useSearchParams()
  const roleParam = searchParams.get('role')
  const initialRole = roleParam === 'employer' || roleParam === 'seeker' ? roleParam : null

  // Attribution: `?ref=` on an outreach link, carrying the first 8 hex characters of a
  // lead_staging id (a full UUID is still accepted — links already sent stay valid).
  // Validated rather than passed through: it lands in user metadata permanently, and a
  // junk value would sit there forever pretending to be a lead. Absent or malformed
  // simply means organic, which is a real and common case.
  const refParam = searchParams.get('ref')
  const attributionRef =
    refParam &&
    /^[0-9a-f]{8}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(refParam)
      ? refParam.toLowerCase()
      : null

  // Return target from `?next=` (e.g. "Sign up" on a job page). The email path
  // round-trips through the user's inbox, so it is parked in localStorage and
  // consumed by ConfirmEmail after verification — same browser only.
  const returnTo = sanitizeReturnTo(searchParams.get('next'))

  const [selectedRole, setSelectedRole] = useState<'employer' | 'seeker' | null>(initialRole)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (initialRole) {
      setValue('role', initialRole)
    }
  }, [initialRole, setValue])

  // Funnel: signup intent becomes concrete when a role is known (picked or
  // preselected via ?role=). Fires once per role value.
  useEffect(() => {
    if (selectedRole) track('signup_start', { role: selectedRole })
  }, [selectedRole])

  const passwordValue = watch('password', '')
  const strength = passwordStrength(passwordValue)

  const onRoleSelect = (role: 'employer' | 'seeker') => {
    setSelectedRole(role)
    setValue('role', role)
  }

  const onSubmit = async (data: FormValues) => {
    if (!data.role) return
    setIsSubmitting(true)
    try {
      const result = await signUpWithRole(data.email, data.password, data.role, attributionRef)
      if (result.error) {
        toast.error(result.error.message, {
          duration: Infinity,
          closeButton: true,
        })
      } else {
        track('signup_complete', { role: data.role, attributed: attributionRef ? 'yes' : 'no' })
        storeReturnTo(returnTo)
        // W1-verify-03: email sign-up creates no session, so /auth/verify could not read the
        // address back and said "your email address". Router state rather than a query param:
        // it is not a bookmarkable part of the URL and does not land in history or a referrer.
        navigate('/auth/verify', { state: { email: data.email } })
      }
    } catch {
      toast.error('An unexpected error occurred. Please try again.', {
        duration: Infinity,
        closeButton: true,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join TopFarms, the agricultural job marketplace"
      role={selectedRole}
    >
      {/* noValidate: the zod messages are the ones linked to the fields by aria-describedby.
          Without it the browser's own bubble fires first and the linked message never renders. */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* OAuth buttons — above role selection per locked decision */}
        <div className="space-y-3">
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
        </div>

        {/* OR divider */}
        <div className="flex items-center gap-3">
          <div className="bg-divider h-px flex-1" />
          <span className="text-text-muted text-xs">or</span>
          <div className="bg-divider h-px flex-1" />
        </div>

        {/* Role Selection */}
        <div>
          {/* A screen reader heard two unrelated buttons, neither of which said whether it was
              the one currently chosen — the selection was carried by border and text colour
              alone. RoleDoors groups them under the prompt and mirrors `selectedRole` in
              aria-pressed. First screen of the funnel outreach drives to, so it is the last
              place to make someone guess. docs/DESIGN.md §5. */}
          <RoleDoors
            prompt="I am joining as…"
            value={selectedRole}
            onSelect={onRoleSelect}
            errorId={errors.role ? 'role-error' : undefined}
          />
          {errors.role && (
            <p id="role-error" role="alert" className="text-danger-text-on-bg mt-1 text-[12px]">
              {errors.role.message}
            </p>
          )}
          {/* Hidden input so react-hook-form tracks role */}
          <input type="hidden" {...register('role')} />
        </div>

        {/* Show email/password only after role selected */}
        {selectedRole && (
          <>
            <Input
              id="email"
              label="Email address"
              type="email"
              autoComplete="email"
              spellCheck={false}
              {...register('email')}
              error={errors.email?.message}
            />

            <div>
              <Input
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                {...register('password')}
                error={errors.password?.message}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    // Sits at the inner edge of the padding the input reserves for it. Hung
                    // further in, a 44px target overlapped the last character of a long
                    // password (W1-login-12, the same shape on this page).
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

              {/* Strength meter. The track and the label are mounted with the field, not with
                  the first keystroke: a live region that appears already holding its text is
                  not reliably announced, so the label has to change inside a region the
                  screen reader is already watching (W1-signup-09). */}
              <div className="mt-2">
                <div className="bg-border h-[3px] overflow-hidden rounded-full">
                  <div
                    // The fill scales rather than animating its width, so a keystroke
                    // composites instead of re-laying out the row. The transition names the
                    // transform property because the scale is set inline here, not by a
                    // utility that writes the CSS scale property.
                    className={cn(
                      'h-full origin-left rounded-full',
                      'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out',
                      strength.barClass,
                    )}
                    style={{ transform: `scaleX(${strength.scale})` }}
                  />
                </div>
                {/* role and aria-live together, as src/components/ui/Skeleton.tsx does: the
                    role is what a test and a screen reader can both find, the attribute is
                    what the canon asks for by name. */}
                <p
                  role="status"
                  aria-live="polite"
                  className={cn('mt-1 min-h-4 text-[12px]', strength.textClass)}
                >
                  {strength.label}
                </p>
              </div>
            </div>

            {/* Terms. The 22px box sits inside a 44px label row: the native box alone is a
                ~13px target, and the label is what a thumb actually lands on. The two links
                are interactive descendants, so activating one does not toggle the box —
                that is HTML's label activation behaviour, not a handler of ours. */}
            <div>
              <label
                htmlFor="terms"
                className="text-text-muted flex min-h-11 cursor-pointer items-center gap-3 text-sm"
              >
                <input
                  id="terms"
                  type="checkbox"
                  {...register('terms')}
                  aria-invalid={errors.terms ? true : undefined}
                  aria-describedby={errors.terms ? 'terms-error' : undefined}
                  className="accent-brand size-[22px] shrink-0 rounded"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" rel="noopener" className="text-brand underline">
                    Terms of service
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noopener"
                    className="text-brand underline"
                  >
                    Privacy policy
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>
                </span>
              </label>
              {errors.terms && (
                <p id="terms-error" className="text-danger-text-on-bg mt-1 text-[12px]">
                  {errors.terms.message}
                </p>
              )}
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
          </>
        )}

        {/* Login link */}
        <p className="text-text-muted text-center text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-brand font-medium underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
