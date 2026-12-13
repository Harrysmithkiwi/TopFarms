import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { usePageMeta } from '@/lib/usePageMeta'

// L-24: the unsubscribe link in every job-alert email opens this page. Nothing changes until
// the button is pressed, because mail scanners pre-open links and a link that unsubscribed on
// open would turn alerts off for seekers who never clicked. Works signed out: the signed token
// is the auth, and the function refuses a forged or old one with a 400.

type Status = 'idle' | 'sending' | 'done' | 'badLink' | 'error'

const signInLink = (
  <Link to="/login" className="text-brand inline-flex min-h-11 items-center text-sm font-medium underline">
    Sign in to change job alerts
  </Link>
)

export function AlertUnsubscribe() {
  usePageMeta('Stop job alert emails | TopFarms')
  const [params] = useSearchParams()
  const token = params.get('token')
  const [status, setStatus] = useState<Status>(token ? 'idle' : 'badLink')

  const stop = async () => {
    setStatus('sending')
    const { error } = await supabase.functions.invoke('alert-unsubscribe', { body: { token } })
    if (!error) return setStatus('done')
    // A FunctionsHttpError carries the Response; 400 is the function refusing the token.
    if ((error as { context?: Response }).context?.status === 400) return setStatus('badLink')
    reportError('alert-unsubscribe', error)
    setStatus('error')
  }

  if (status === 'done') {
    return (
      <AuthLayout title="Job alerts are off">
        <p role="status" className="text-text-muted text-base">
          You won&rsquo;t get job alert emails any more. You can turn them back on from your profile.
        </p>
      </AuthLayout>
    )
  }

  if (status === 'badLink') {
    return (
      <AuthLayout title="This link doesn’t work">
        <div className="space-y-4">
          <p role="alert" className="text-text-muted text-base">
            This unsubscribe link is broken or out of date. You can turn job alerts off from your
            profile instead.
          </p>
          {signInLink}
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Stop job alert emails?">
      <div className="space-y-5">
        <p className="text-text-muted text-base">
          We&rsquo;ll stop emailing you when a new job matches you.
        </p>
        {status === 'error' ? (
          <ErrorState
            compact
            message="We couldn’t stop your job alerts. Check your connection and try again."
            onRetry={stop}
          />
        ) : (
          <Button size="lg" className="w-full" onClick={stop} pending={status === 'sending'}>
            Stop job alert emails
          </Button>
        )}
      </div>
    </AuthLayout>
  )
}
