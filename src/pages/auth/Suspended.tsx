import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { SectionSkeleton } from '@/components/ui/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import { reportError } from '@/lib/observability'
import { usePageMeta } from '@/lib/usePageMeta'

/**
 * Phase 21 Track B — gate page for suspended users.
 *
 * Routed at /suspended (registered in main.tsx OUTSIDE ProtectedRoute). The redirect
 * target for ProtectedRoute's isActive=false guard (Phase 21 plan 21-04). Without
 * this page, a suspended user navigating into a dashboard would loop on the
 * ProtectedRoute redirect.
 *
 * Locked message per Phase 21 CONTEXT.md "Gate page message" decision. NO links
 * into authenticated app surfaces — only Sign Out (clears the session so user can
 * sign back in if reactivated by admin via ProfileDrawer).
 */
export function Suspended() {
  const navigate = useNavigate()
  const { signOut, session, loading } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  // The heading and the tab title ARE the message, so neither may run ahead of the session
  // read: a visitor with no session must never be told their account is suspended, not even
  // for the moment the read is in flight.
  const confirmed = !loading && !!session
  usePageMeta(confirmed ? 'Account suspended | TopFarms' : 'Checking your account | TopFarms')

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      reportError('suspended: sign out', err)
      toast.error('Sign out failed. Please refresh the page.')
      setSigningOut(false)
    }
  }

  // W1-suspended-02: nothing sits above this route, so it was telling every visitor their
  // account was suspended — a signed-out one included, with a Sign out button for a session
  // that did not exist. The session read has to come first, and it has to be allowed to
  // finish: on a reload the session is null until it resolves, so redirecting on a falsy
  // session alone would bounce a genuinely suspended user straight back to login.
  if (loading) {
    return (
      <AuthLayout title="Checking your account">
        <SectionSkeleton rows={1} label="Checking your account" />
      </AuthLayout>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  return (
    <AuthLayout title="Account suspended">
      <div className="space-y-6">
        <p className="text-text-muted text-sm">
          Your account has been suspended. If you think this is an error, contact{' '}
          <a href="mailto:hello@topfarms.co.nz" className="text-brand underline">
            hello@topfarms.co.nz
          </a>
          .
        </p>

        <Button type="button" variant="primary" onClick={handleSignOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
    </AuthLayout>
  )
}
