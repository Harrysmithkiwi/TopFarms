import { Link, useLocation } from 'react-router'
import { useAuth } from '@/hooks/useAuth'
import { SEEKER_NAV_PRIMARY, isNavItemActive } from '@/lib/seekerNav'

/**
 * Seeker-only bottom navigation for phones. Hidden on md+ where the Sidebar
 * (dashboard) or ShellNav links (job search) carry the same items.
 *
 * Before this, the dashboard Sidebar was `hidden md:flex`, so on a phone the
 * only nav was the top slide-out's three links — Home, Saved and Profile were
 * unreachable except by typing a URL.
 *
 * Layouts that render this add `pb-16 md:pb-0` so content clears the bar.
 * Icons pair with visible labels — never icon-only — and the active state is
 * colour + weight, not colour alone.
 */
export function MobileBottomNav() {
  const { session, role } = useAuth()
  const { pathname } = useLocation()
  if (!session || role !== 'seeker') return null

  return (
    <>
      {/* In-flow spacer: rendered by the layout at the END of the document so
          the last content — including the footer — scrolls clear of the fixed
          bar. Without it the bar permanently covers the bottom ~64px. It carries
          the safe-area inset too, or the home indicator eats the last row. */}
      <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Quick links"
        className="bg-surface border-border fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="flex h-16">
          {SEEKER_NAV_PRIMARY.map((item) => {
            const active = isNavItemActive(item, pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                // 64px tall, a fifth of the width: well over 44px both ways. Labels 12px
                // (was 11), 500 at rest and 700 when active (was font-semibold).
                className={[
                  'focus-visible:outline-brand flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[12px] leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2',
                  active ? 'text-brand-hover font-bold' : 'text-text-muted font-medium',
                ].join(' ')}
              >
                <item.icon size={20} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
