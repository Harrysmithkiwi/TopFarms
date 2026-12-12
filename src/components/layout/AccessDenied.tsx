import { Link } from 'react-router'
import { dashboardPathFor } from '@/lib/routing'
import { buttonClasses } from '@/components/ui/buttonClasses'
import type { UserRole } from '@/types/domain'

// docs/DESIGN.md §5 Unauthorised: render the access-denied view in place, never a
// redirect that bounces the user back to where they started. Lifted verbatim out of
// AdminLoginPage, where this was the only correct implementation in the codebase, so
// ProtectedRoute could stop redirecting. Both callers now share this one.

const REASON: Record<UserRole, string> = {
  admin: 'Your account does not have admin privileges.',
  employer: 'This page is for employer accounts.',
  seeker: 'This page is for job seeker accounts.',
}

export function AccessDenied({
  requiredRole,
  role,
}: {
  requiredRole: UserRole
  role: UserRole
}) {
  return (
    <div className="bg-bg flex min-h-screen items-center justify-center p-6">
      <div className="flex w-full max-w-md flex-col gap-4">
        {/* Tokens, not inline styles. The heading takes danger-text-on-bg, the AA-safe
            partner of danger-bg; bare --color-danger on that tint was under 4.5:1. */}
        <div role="alert" className="rounded-12 border-danger bg-danger-bg border-[1.5px] p-4">
          {/* h1, not p: this IS the page, and the route renders nothing else. A screen-reader
              user navigating by heading found no heading at all here. role="alert" on the
              container still announces it on arrival; the two are complementary. */}
          <h1 className="font-body text-danger-text-on-bg text-[17px] font-bold">Access denied</h1>
          <p className="font-body text-text-muted mt-1 text-[15px]">{REASON[requiredRole]}</p>
        </div>
        {/* W4-shell-06: the shared pill (700, press scale, focus ring), not a hand-rolled
            rounded-8 link. */}
        <Link to={dashboardPathFor(role)} className={buttonClasses({ variant: 'primary', size: 'md' })}>
          {role === 'admin' ? 'Back to the admin portal' : 'Back to your dashboard'}
        </Link>
      </div>
    </div>
  )
}
