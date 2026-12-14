import type { ReactNode } from 'react'
import { Nav } from './Nav'
import { Sidebar } from './Sidebar'
import { MobileBottomNav } from './MobileBottomNav'

interface DashboardLayoutProps {
  children: ReactNode
  hideSidebar?: boolean
}

export function DashboardLayout({ children, hideSidebar = false }: DashboardLayoutProps) {
  return (
    <div className="bg-bg min-h-screen">
      {/* First focusable element on every dashboard route; same pattern as PublicShell. */}
      <a
        href="#main"
        className="focus-visible:outline-brand border-border text-text bg-surface sr-only rounded-full border px-4 py-2 text-base font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Skip to content
      </a>
      <Nav links={hideSidebar} />
      <div className="flex">
        {!hideSidebar && <Sidebar />}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-6">
          <div className="mx-auto max-w-[1280px]">{children}</div>
          {/* The one way to reach a person from a signed-in screen, seeker or employer. */}
          <p className="text-text-muted mx-auto mt-12 max-w-[1280px] text-sm">
            Questions?{' '}
            <a
              href="mailto:hello@topfarms.co.nz"
              className="hover:text-text focus-visible:outline-brand rounded-8 inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              hello@topfarms.co.nz
            </a>
          </p>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  )
}
