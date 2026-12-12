import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation } from 'react-router'
import { Mail, ArrowLeft } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { authErrorMessage } from '@/lib/authErrors'
import { usePageMeta } from '@/lib/usePageMeta'
import { sanitizeReturnTo } from '@/lib/returnTo'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

type FormValues = z.infer<typeof schema>

export function ForgotPassword() {
  usePageMeta('Forgot password | TopFarms', 'Send yourself a TopFarms password reset link.')
  const { resetPassword } = useAuth()
  const location = useLocation()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [sentTo, setSentTo] = useState('')
  // Inline, as on Login: a toast leaves while the form it describes is still on screen.
  const [error, setError] = useState<string | null>(null)

  // The admin sign-in sends people here with `{ back: '/admin' }`, because /login is the wrong
  // door for them. Sanitised, so a crafted link cannot aim the way out off-site.
  const back = sanitizeReturnTo((location.state as { back?: string } | null)?.back) ?? '/login'

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await resetPassword(data.email)
      if (result.error) {
        setError(authErrorMessage(result.error.message))
      } else {
        setSentTo(data.email)
        setEmailSent(true)
      }
    } catch {
      setError(authErrorMessage())
    } finally {
      setIsSubmitting(false)
    }
  }

  const backToLogin = (
    <Link
      to={back}
      className="text-brand inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium underline"
    >
      <ArrowLeft size={14} aria-hidden="true" />
      Back to sign in
    </Link>
  )

  if (emailSent) {
    return (
      <AuthLayout title="Check your email" subtitle="Password reset link sent">
        <div className="space-y-6">
          <div className="flex justify-center">
            <div className="bg-brand-50 flex h-16 w-16 items-center justify-center rounded-full">
              {/* The deep green, not the bright accent. The accent on this tint measures
                  2.94:1, under the 3:1 floor for a non-text mark. */}
              <Mail size={32} className="text-brand" aria-hidden="true" />
            </div>
          </div>

          {/* The whole view swaps for the form, and a screen reader was given no way to
              notice. The region is the message, not the icon or the way out. */}
          <div className="space-y-2 text-center" role="status">
            <p className="text-text-muted text-sm">
              We&rsquo;ve sent a password reset link to{' '}
              <span className="text-text font-medium break-words">{sentTo}</span>. Open the link to
              set a new password.
            </p>
            <p className="text-text-muted text-xs">
              The link expires after 1 hour. Check your spam folder if you don&rsquo;t see it.
            </p>
          </div>

          <div className="flex justify-center">{backToLogin}</div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we’ll send a reset link"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Input
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          spellCheck={false}
          {...register('email')}
          error={errors.email?.message}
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
          Send reset link
        </Button>

        <div className="flex justify-center">{backToLogin}</div>
      </form>
    </AuthLayout>
  )
}
