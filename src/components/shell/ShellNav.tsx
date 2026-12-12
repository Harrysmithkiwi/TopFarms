import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useAuth } from '@/hooks/useAuth'
import { dashboardPathFor } from '@/lib/routing'
import { SEEKER_NAV_PRIMARY } from '@/lib/seekerNav'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { IconLeaf } from '@/components/landing/LandingIcons'

// v3.0 shell nav (concept C). ONE row at every width: wordmark, links, Sign in, the green
// seeker action and the secondary employer action. Below lg the links and both actions move
// into a Menu disclosure, so the page starts within the first screen on a phone — the v14
// bar wrapped to three rows there.
//
// Signed in, the ROLE link sets, the avatar menu and sign-out are preserved verbatim; they
// are on the port's must-not-lose list. Old Nav.tsx stays untouched until every consumer
// has moved to the shell.
//
// ONE LABEL PER INTENT: "Post a job" is the page's only employer action label; "For
// employers" is a learn destination, not an action, so the two coexist. "Create a profile"
// is the sanctioned seeker sign-up label (P3-3). Sign in is a quiet link.

const MENU_ID = 'shell-menu'
const USER_MENU_ID = 'shell-user-menu'

// The bar's rendered height (44px row + py-2 + 1px rule) is mirrored in src/index.css as
// --header-h, which the sticky rows on /jobs and job detail offset by. Change both together.

const publicLinks = [
  { to: '/jobs', label: 'Find work' },
  { to: '/for-employers', label: 'For employers' },
  { to: '/pricing', label: 'Pricing' },
]

// Preserved from Nav.tsx (see its comments for the removal history). Seeker
// links now come from the shared SEEKER_NAV source (src/lib/seekerNav.ts) so
// this bar, the dashboard sidebar and the mobile bottom nav agree on labels.
const authedEmployerLinks = [{ to: '/dashboard/employer', label: 'Dashboard' }]
const authedSeekerLinks = SEEKER_NAV_PRIMARY.map(({ to, label }) => ({ to, label }))

/**
 * The Menu disclosure, re-implemented from concept C's useMenu. A disclosure, not a dialog:
 * no focus trap and no scroll lock. Escape closes it and returns focus to the button, and
 * crossing lg closes it so it cannot sit open underneath the desktop nav.
 *
 * matchMedia is only touched while the panel is open, which is also what keeps every suite
 * that renders the shell closed free of a polyfill.
 */
function useMenu() {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      btn.current?.focus()
    }
    const mq = window.matchMedia('(min-width: 64rem)')
    const onMq = () => mq.matches && setOpen(false)
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [open])
  return {
    open,
    btn,
    toggle: () => setOpen((o) => !o),
    close: useCallback(() => setOpen(false), []),
  }
}

export function ShellNav() {
  const { session, role, signOut } = useAuth()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userBtn = useRef<HTMLButtonElement>(null)
  const { open, btn, toggle, close } = useMenu()

  // SH5: the avatar menu is a disclosure like Menu (no menu role, so Tab, not arrows, moves
  // through it). Escape closes it and hands focus back to the avatar; focus leaving the
  // wrapper closes it, so tabbing past "Sign out" no longer leaves it open over the page.
  useEffect(() => {
    if (!userMenuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setUserMenuOpen(false)
      userBtn.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [userMenuOpen])

  const navLinks = session
    ? role === 'employer'
      ? authedEmployerLinks
      : authedSeekerLinks
    : publicLinks

  const avatarLetter = session?.user?.email?.[0]?.toUpperCase() ?? '?'

  const linkClass = (isActive: boolean) =>
    [
      'inline-flex min-h-11 flex-none items-center rounded-full px-3.5 text-[15px] font-medium transition-colors',
      isActive ? 'bg-brand-50 text-text' : 'text-text-muted hover:text-text',
    ].join(' ')

  return (
    // z-40, not z-30: /jobs/:id pins its own breadcrumb bar at top-0 z-30 and would paint
    // over the header. Radix overlays portal after the shell at the same z, so a dialog
    // still covers this.
    <nav className="border-divider bg-bg sticky top-0 z-40 border-b" aria-label="Main">
      <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-5 py-2 lg:gap-10">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-xl font-bold tracking-tight"
          aria-label="TopFarms"
        >
          <IconLeaf className="text-brand-accent h-5 w-5" aria-hidden="true" />
          <span>
            TopFarms<span className="text-brand-accent">.</span>
          </span>
        </Link>

        {/* Section links, desktop only. Below lg they live in the Menu panel. */}
        <div className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => linkClass(isActive)}>
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {session ? (
            <div
              className="relative"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setUserMenuOpen(false)
              }}
            >
              <button
                type="button"
                ref={userBtn}
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="bg-brand focus-visible:outline-brand flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[15px] font-bold text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
                aria-label="User menu"
                aria-expanded={userMenuOpen}
                aria-controls={userMenuOpen ? USER_MENU_ID : undefined}
              >
                {avatarLetter}
              </button>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div
                    id={USER_MENU_ID}
                    // Safari does not focus a clicked button, so without this a click on
                    // Sign out would blur the wrapper and close the menu before it lands.
                    onMouseDown={(e) => e.preventDefault()}
                    className="border-border absolute top-12 right-0 z-20 w-48 rounded-16 border bg-surface py-1 shadow-lg"
                  >
                    {role && (
                      <Link
                        to={dashboardPathFor(role)}
                        onClick={() => setUserMenuOpen(false)}
                        className="text-text hover:bg-surface-2 focus-visible:outline-brand flex min-h-11 items-center px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
                      >
                        Dashboard
                      </Link>
                    )}
                    {role && <hr className="border-border my-1" />}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        signOut()
                      }}
                      className="text-danger-text-on-bg hover:bg-surface-2 focus-visible:outline-brand min-h-11 w-full cursor-pointer px-4 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            // Both audiences can create an account from the top of any page. Until
            // 2026-08-29 the only signup action here was the employer's, and seeker signup
            // lived in the footer alone — wrong for a seeker-first launch. Weighting
            // mirrors the hero: seeker action green, employer action secondary.
            <>
              <Link
                to="/login"
                className="text-text hover:text-brand-900 inline-flex min-h-11 items-center px-3 text-[15px] font-bold underline decoration-2 underline-offset-4"
              >
                Sign in
              </Link>
              <Link
                to="/signup?role=seeker"
                className={buttonClasses({ className: 'hidden md:h-11 lg:inline-flex' })}
              >
                Create a profile
              </Link>
              <Link
                to="/signup?role=employer"
                className={buttonClasses({
                  variant: 'outline',
                  className: 'hidden md:h-11 lg:inline-flex',
                })}
              >
                Post a job
              </Link>
            </>
          )}

          <button
            type="button"
            ref={btn}
            onClick={toggle}
            aria-expanded={open}
            aria-controls={MENU_ID}
            className={buttonClasses({ variant: 'outline', className: 'md:h-11 lg:hidden' })}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {/* The disclosure panel. No display utility below lg, so the hidden attribute is what
          closes it; the children only mount while it is open, which keeps a label from
          appearing twice in the document. */}
      <div id={MENU_ID} hidden={!open} className="border-divider border-t px-5 lg:hidden">
        {open && (
          <div className="mx-auto max-w-[1280px] pb-5">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={close}
                className="border-divider text-text flex min-h-13.5 items-center border-b text-[20px] font-bold"
              >
                {link.label}
              </Link>
            ))}
            {!session && (
              <>
                <Link
                  to="/signup?role=seeker"
                  onClick={close}
                  className={buttonClasses({ size: 'lg', className: 'mt-3 w-full' })}
                >
                  Create a profile
                </Link>
                <Link
                  to="/signup?role=employer"
                  onClick={close}
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'lg',
                    className: 'mt-2 w-full',
                  })}
                >
                  Post a job
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
