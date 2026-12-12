import type { ReactNode } from 'react'
import { AdminSidebar, AdminMobileNav } from './AdminSidebar'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="bg-bg min-h-screen">
      {/* First Tab stop on every admin route, so the operator skips the 14 nav links
          (W6-shell-02). Same pattern as DashboardLayout and PublicShell. */}
      <a
        href="#main"
        className="focus-visible:outline-brand border-border text-text bg-surface sr-only rounded-full border px-4 py-2 text-sm font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Skip to content
      </a>
      <div className="flex">
        <AdminSidebar />
        <div className="min-w-0 flex-1">
          {/* Mobile-only top bar + slide-in nav; desktop uses the rail above. */}
          <AdminMobileNav />
          <main id="main" tabIndex={-1} className="px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-[1200px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  )
}
