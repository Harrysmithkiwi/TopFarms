import type { ReactNode } from 'react'
import { useAudience } from '@/contexts/AudienceContext'
import { ShellNav } from './ShellNav'
import { ShellFooter } from './ShellFooter'

// v14 public shell (docs/design/MARKETING-DESIGN.md). THE pattern for public routes: a
// page wraps its content in <PublicShell> and gets the single nav bar, footer, canvas and
// focus ring in one move. Pages flip atomically — a page is either entirely inside the
// shell or entirely on the old system, never half-styled.
//
// The v13 UtilityBar (audience toggle) is retired per the 2026-08-24 comp: the nav shows
// both audiences at once instead of asking the visitor to configure the page. The
// AudienceContext and data-aud survive — Pricing still carries per-audience copy via
// .emp-only/.seek-only, and the employer default is correct for every route the nav sends
// there.
//
// Adding a route in six months: build the page, wrap it in PublicShell, done.
// Do not import ShellNav/ShellFooter individually into pages.

export function PublicShell({ children }: { children: ReactNode }) {
  const { audience } = useAudience()
  return (
    // v3.0: cream ground, and a flex column so <main> grows and the footer sits at the
    // bottom of a short page (404, legal) instead of leaving a bare band under it.
    <div
      className="v13-shell bg-bg text-text font-body relative flex min-h-screen flex-col [font-variant-numeric:tabular-nums]"
      data-aud={audience}
    >
      {/* First focusable element on every public route. */}
      <a
        href="#main"
        className="focus-visible:outline-brand border-border text-text bg-surface sr-only rounded-full border px-4 py-2 text-[15px] font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Skip to content
      </a>
      <ShellNav />
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <ShellFooter />
    </div>
  )
}
