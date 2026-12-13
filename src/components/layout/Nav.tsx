// v13 port: SURVIVING legacy component. Scope is now JobSearchLayout (/jobs,
// 3c work) and DashboardLayout (product surfaces, a later phase). Public content
// routes use ShellNav via PublicShell. Delete this file when its last consumer
// ports; do not add new consumers. See docs/design/v11-DIRECTIVE.md 1.17.
import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Menu, X, Leaf } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { dashboardPathFor } from '@/lib/routing'
import { SEEKER_NAV, isNavItemActive } from '@/lib/seekerNav'
import { useNewApplicationCounts } from '@/lib/newApplicants'
import { NewApplicationsBadge } from '@/components/ui/NewApplicationsBadge'

// Keep in step with Sidebar.tsx employerItems (tests/wave5-F-shell.test.tsx checks parity).
// On a phone this list IS the employer's nav: MobileBottomNav is seeker-only (W5-shell-05).
const employerLinks = [
  { to: '/dashboard/employer', label: 'Dashboard', also: ['/dashboard/employer/jobs'] },
  { to: '/jobs/new', label: 'Post a job' },
  { to: '/dashboard/employer/verification', label: 'Verification' },
  // 'Applications' link removed 2026-04-29 (NAV-02 — employer flow is per-job, no aggregate page).
  // 'My Listings' (/listings) and 'Settings' (/settings) removed 2026-05-04 (UAT-04 — routes
  // unregistered in main.tsx; pages don't exist yet). Employer hub is /dashboard/employer.
]

// Shared source (src/lib/seekerNav.ts) — this copy said "Find Work" while the
// Sidebar said "Find Jobs" and ShellNav said "Find work". One list now, and the
// mobile slide-out stops hiding Home/Saved/Profile from phone users.
const seekerLinks: { to: string; label: string; also?: string[] }[] = SEEKER_NAV.map(
  ({ to, label, also }) => ({ to, label, also }),
)

const publicLinks = [
  { to: '/jobs', label: 'Find work' },
  { to: '/for-employers', label: 'For employers' },
  { to: '/pricing', label: 'Pricing' },
]

// `links={false}`: the page shows the Sidebar, which is the desktop nav. Two identical
// link rows side by side was W4 finding (shell duplication), so the header drops its row.
// The bar is brand-900, where the global brand-hover ring is invisible: controls here ring white.
const RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export function Nav({ links = true }: { links?: boolean } = {}) {
  const { session, role, signOut } = useAuth()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuButton = useRef<HTMLButtonElement>(null)

  const navLinks = session ? (role === 'employer' ? employerLinks : seekerLinks) : publicLinks

  const avatarLetter = session?.user?.email?.[0]?.toUpperCase() ?? '?'

  // Employers only (idle for anyone else). Rides on the employer's Dashboard link.
  const newApps = useNewApplicationCounts()
  const newBadge = (to: string) =>
    to === '/dashboard/employer' && newApps.status === 'ready' && newApps.total > 0 ? (
      // The space keeps the accessible name "Dashboard 3 new applications".
      <>
        {' '}
        <NewApplicationsBadge count={newApps.total} className="ml-1" />
      </>
    ) : null

  const navLinkClass = (isActive: boolean) =>
    [
      `text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${RING}`,
      // white/50 on brand-900 was 3.84:1 (axe serious, Phase 4.6); /70 clears 4.5
      isActive ? 'text-white bg-surface/8' : 'text-white/70 hover:text-white',
    ].join(' ')

  return (
    <>
      {/* aria-label, paired with the Sidebar's: a dashboard renders two navigation
          landmarks, and axe's landmark-unique flags a pair a screen reader user cannot
          tell apart when jumping between them. */}
      <nav
        aria-label="Main"
        className="bg-brand-900 sticky top-0 z-50 flex h-14 items-center border-b border-white/6 px-4 md:px-6"
      >
        {/* Logo */}
        <Link
          to="/"
          // The wordmark is the body face at 700 title case, per the Logo section — not
          // the display weight.
          // Leaf and full stop in brand-accent, as AuthLayout and the canon Logo section.
          // brand-accent on brand-900 is ~2.8:1 (was text-brand, 1.82:1); Wave 2 owns the mark.
          className={`font-body text-text-on-brand mr-8 inline-flex flex-shrink-0 items-center gap-1.5 rounded-8 text-[20px] font-bold ${RING}`}
          aria-label="TopFarms"
        >
          <Leaf size={20} className="text-brand-accent" aria-hidden="true" />
          <span>
            TopFarms<span className="text-brand-accent">.</span>
          </span>
        </Link>

        {/* Desktop nav links */}
        <div className={links ? 'hidden flex-1 items-center gap-1 md:flex' : 'flex-1'}>
          {links &&
            navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                aria-current={isNavItemActive(link, pathname) ? 'page' : undefined}
                className={navLinkClass(isNavItemActive(link, pathname))}
              >
                {link.label}
                {newBadge(link.to)}
              </Link>
            ))}
        </div>

        {/* Desktop right section */}
        <div className="ml-auto hidden items-center gap-3 md:flex">
          {session ? (
            <div
              className="relative"
              onKeyDown={(e) => {
                if (e.key === 'Escape' && userMenuOpen) {
                  setUserMenuOpen(false)
                  userMenuButton.current?.focus()
                }
              }}
            >
              {/* A disclosure, not an ARIA menu: two links/buttons in a popover need no
                  menu roles or arrow keys, only aria-expanded and Escape. 44px target; a
                  white disc, because the old brand disc was 1.82:1 against the bar. */}
              <button
                ref={userMenuButton}
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${RING}`}
                aria-label="User menu"
                aria-expanded={userMenuOpen}
                aria-controls="user-menu"
              >
                <span className="bg-surface text-brand-900 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold">
                  {avatarLetter}
                </span>
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div
                    id="user-menu"
                    className="bg-surface border-border absolute top-12 right-0 z-20 w-48 rounded-8 border py-1 shadow-lg"
                  >
                    {role && (
                      <Link
                        to={dashboardPathFor(role)}
                        onClick={() => setUserMenuOpen(false)}
                        className="hover:bg-surface-2 text-text flex min-h-11 items-center px-4 text-sm transition-colors"
                      >
                        Dashboard
                      </Link>
                    )}
                    {role && <hr className="border-border my-1" />}
                    {/* My Profile + Settings dropdown items: add back when /profile and /settings
                        routes are registered in main.tsx (Phase 17/18 nav consolidation). */}
                    {/* Same label and weight as the Sidebar's: signing out is not destructive. */}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        signOut()
                      }}
                      className="hover:bg-surface-2 text-text flex min-h-11 w-full items-center px-4 text-left text-sm transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className={`hover:bg-surface/8 text-text-on-brand rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${RING}`}
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                // white on brand was 3.30:1 (axe serious, Phase 4.6)
                className={`bg-brand-hover text-surface rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${RING}`}
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className={`hover:bg-surface/8 text-text-on-brand ml-auto flex h-11 w-11 items-center justify-center rounded-8 transition-colors md:hidden ${RING}`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </nav>

      {/* Mobile slide-out menu */}
      {mobileOpen && (
        <div
          className="bg-brand-900 fixed inset-x-0 top-14 z-40 border-b border-white/6 shadow-lg md:hidden"
        >
          <div className="space-y-1 px-4 py-3">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                aria-current={isNavItemActive(link, pathname) ? 'page' : undefined}
                className={[
                  `flex min-h-11 items-center rounded-8 px-3 text-sm font-medium transition-colors ${RING}`,
                  // white/60 on brand-900 is ~4.4:1, under AA; /70 clears 4.5 (as the desktop row).
                  isNavItemActive(link, pathname)
                    ? 'bg-surface/8 font-bold text-white'
                    : 'text-white/70 hover:text-white',
                ].join(' ')}
              >
                {link.label}
                {newBadge(link.to)}
              </Link>
            ))}
          </div>

          <div className="border-t border-white/6 px-4 py-3">
            {session ? (
              <button
                onClick={() => {
                  setMobileOpen(false)
                  signOut()
                }}
                type="button"
                className={`flex min-h-11 w-full items-center rounded-8 px-3 text-left text-sm font-medium text-white/70 transition-colors hover:text-white ${RING}`}
              >
                Sign out
              </button>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={`text-text-on-brand flex min-h-11 flex-1 items-center justify-center rounded-full border border-white/20 px-3 text-sm font-medium transition-colors ${RING}`}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className={`bg-brand-hover text-surface flex min-h-11 flex-1 items-center justify-center rounded-full px-3 text-sm font-bold transition-colors ${RING}`}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
