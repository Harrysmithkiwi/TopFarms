import { Link, useLocation } from 'react-router'
import { CirclePlus, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { SEEKER_NAV, isNavItemActive, type SeekerNavItem } from '@/lib/seekerNav'
import { useNewApplicationCounts } from '@/lib/newApplicants'
import { NewApplicationsBadge } from '@/components/ui/NewApplicationsBadge'

type NavItem = Pick<SeekerNavItem, 'to' | 'label' | 'icon' | 'also'>

const employerItems: NavItem[] = [
  // Per-job applicant pages sit under Dashboard: it is where the employer opened them from.
  { to: '/dashboard/employer', label: 'Dashboard', icon: LayoutDashboard, also: ['/dashboard/employer/jobs'] },
  // W5-shell-01: one item left "where am I" unanswered on every other employer route.
  // Keep in step with Nav.tsx employerLinks (tests/wave5-F-shell.test.tsx checks parity).
  { to: '/jobs/new', label: 'Post a job', icon: CirclePlus },
  { to: '/dashboard/employer/verification', label: 'Verification', icon: ShieldCheck },
  // 'Applications' link removed 2026-04-29 (NAV-02 — employer flow is per-job at
  // /dashboard/employer/jobs/:id/applicants, no aggregate page exists).
  // 'My Listings' (/listings), 'Farm Profile' (/farm-profile), 'Settings' (/settings) removed
  // 2026-05-04 (UAT-04 — routes unregistered in main.tsx; pages don't exist yet).
]

// Seeker items come from the shared SEEKER_NAV source (src/lib/seekerNav.ts)
// — this list drifted against Nav.tsx and ShellNav.tsx three ways before it
// was centralised ("Find Jobs" vs "Find Work" vs "Find work").
const seekerItems: NavItem[] = SEEKER_NAV

// One row style for nav items and Sign out. transition-colors, not transition-all; a
// focus ring that paints (outline-2 on focus-visible, no outline-none in front of it).
const ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-8 px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

export function Sidebar() {
  const { role, signOut } = useAuth()
  const { pathname } = useLocation()

  const items = role === 'employer' ? employerItems : seekerItems
  // Employers only (the hook stays idle for anyone else); hidden while loading or on error.
  const newApps = useNewApplicationCounts()
  const newTotal = newApps.status === 'ready' ? newApps.total : 0

  return (
    // Sticky under the 56px Nav (W5-shell-08), so Sign out stays by the nav on a long page.
    <aside className="bg-surface border-border sticky top-14 hidden h-[calc(100vh-56px)] w-60 flex-shrink-0 flex-col self-start overflow-y-auto border-r md:flex">
      {/* See Nav.tsx: the two navigation landmarks need distinct names. */}
      <nav aria-label="Dashboard sections" className="flex flex-col gap-0.5 p-3">
        {items.map((item) => {
          // Link + isNavItemActive rather than NavLink: NavLink's own matching cannot
          // light Saved on /dashboard/seeker/saved-searches (W4-saved-05).
          const active = isNavItemActive(item, pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={[
                ROW,
                // Phase 5.0a: white on brand-hover (5.02:1), AdminSidebar's filled active
                // state. Was --color-brand on a 5% tint, 3.04:1, an AA failure.
                active ? 'bg-brand-hover text-text-on-brand font-bold' : 'text-text-muted hover:bg-surface-2',
              ].join(' ')}
            >
              <item.icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
              {item.to === '/dashboard/employer' && newTotal > 0 && (
                // The space keeps the accessible name "Dashboard 3 new applications".
                <>
                  {' '}
                  <NewApplicationsBadge count={newTotal} className="ml-auto" />
                </>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-border mt-auto border-t p-3">
        <button
          type="button"
          onClick={() => signOut()}
          className={`${ROW} text-text-muted hover:bg-surface-2`}
        >
          <LogOut size={18} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}
