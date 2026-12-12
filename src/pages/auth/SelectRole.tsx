import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { AuthLayout, type AuthRole } from '@/components/layout/AuthLayout'
import { RoleDoors } from '@/pages/auth/RoleDoors'
import { useAuth } from '@/hooks/useAuth'
import { usePageMeta } from '@/lib/usePageMeta'
import { supabase } from '@/lib/supabase'
import { dashboardPathFor } from '@/lib/routing'
import { consumeReturnTo } from '@/lib/returnTo'
import { SectionSkeleton } from '@/components/ui/Skeleton'

export function SelectRole() {
  usePageMeta(
    'Choose your role | TopFarms',
    'Tell TopFarms whether you are looking for work or looking for staff.',
  )
  const { session, role, loading, refreshRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // One tap commits (select-role-01, the confirm step, is deferred), so the tapped role is the
  // state: it disables both doors, labels the one that was tapped, and continues that door on
  // the left. A failure puts it back to null, which re-enables the doors and takes the panel
  // back to its no-role ground.
  const [savingRole, setSavingRole] = useState<AuthRole | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Referentially stable, as <Navigate>'s effect lists `state` in its dependencies
  // (src/components/layout/ProtectedRoute.tsx).
  const fromState = useMemo(
    () => ({ from: location.pathname + location.search }),
    [location.pathname, location.search],
  )

  // Inside the layout it resolves into, as Suspended does, so the page does not jump from a
  // bare skeleton to the split screen when the session read lands.
  if (loading) {
    return (
      <AuthLayout title="Checking your account">
        <SectionSkeleton rows={2} label="Checking your account" />
      </AuthLayout>
    )
  }

  if (!session) return <Navigate to="/login" replace state={fromState} />
  if (role) {
    // Existing user back from an OAuth round trip: honour the target parked
    // before the redirect (src/lib/returnTo.ts), else the usual dashboard.
    const dest = consumeReturnTo() ?? dashboardPathFor(role)
    return <Navigate to={dest} replace />
  }

  const handleRoleSelect = async (selectedRole: AuthRole) => {
    setSavingRole(selectedRole)
    setError(null)
    try {
      const { error: rpcError } = await supabase.rpc('set_user_role', { p_role: selectedRole })
      if (rpcError) {
        setError('We could not save your role. Please try again.')
        setSavingRole(null)
        return
      }
      // Carry the outreach attribution across the OAuth round trip. Best-effort: a
      // failure here must never block someone finishing signup, so it is swallowed —
      // the cost is one unattributed lead, not a lost account.
      const ref = sessionStorage.getItem('tf-signup-ref')
      if (ref) {
        sessionStorage.removeItem('tf-signup-ref')
        await supabase.auth.updateUser({ data: { ref } }).catch(() => {})
      }
      await refreshRole()
      // No reset on the way out: this navigates away, so clearing `savingRole` would only
      // flash the doors back to life on a component about to unmount.
      navigate(`/onboarding/${selectedRole}`, { replace: true })
    } catch {
      setError('We could not save your role. Check your connection and try again.')
      setSavingRole(null)
    }
  }

  return (
    <AuthLayout title="Choose your role" subtitle="How will you use TopFarms?" role={savingRole}>
      <div className="space-y-4">
        <RoleDoors
          prompt="I am joining as…"
          value={savingRole}
          onSelect={handleRoleSelect}
          saving={savingRole !== null}
        />
        {error && (
          <p role="alert" className="text-danger-text-on-bg text-sm">
            {error}
          </p>
        )}
      </div>
    </AuthLayout>
  )
}
