import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Sheet } from '@/components/ui/Dialog'

/**
 * DrawerShell — the right-anchored drawer chrome shared by the admin record surfaces
 * (Profile, Lead Staging, Seeker Staging, Outreach). Built on ui/Dialog's `Sheet`, which
 * owns the scrim, the header (label + close), focus, Escape and outside-click close.
 *
 * Always-mounted-when-open: the caller renders it only while the drawer is open, and
 * `onClose` fires on every dismiss. The caller owns the content and the data; `footer`
 * holds the sticky primary actions.
 *
 * Focus return is handled here, not by the Sheet. Radix hands focus back to its own
 * Trigger on close, and these drawers have none: they open from a row button the page
 * owns, and the page unmounts the drawer on close. Focus fell to <body>, so a keyboard
 * operator lost their place in the table after every record. The element that held
 * focus when the drawer mounted is remembered and refocused once the drawer is gone.
 */
export function DrawerShell({
  label,
  onClose,
  children,
  footer,
}: {
  label: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const [returnTo] = useState(() =>
    typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null),
  )
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      // After Radix's own close handling (also a 0ms timeout), and only if the drawer
      // really went away (StrictMode re-runs this cleanup on mount) and the opener is
      // still on the page.
      setTimeout(() => {
        if (!mounted.current && returnTo?.isConnected) returnTo.focus()
      }, 0)
    }
  }, [returnTo])

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title={label}
      side="right"
      footer={footer}
      // The Sheet's body is its direct child; contain its scroll so it does not chain
      // to the page under the scrim (W6-drawers-03).
      className="*:overscroll-contain"
    >
      <div className="space-y-5 p-6">{children}</div>
    </Sheet>
  )
}

/** DrawerSection — a labelled block inside a drawer, divided from the one above it. */
export function DrawerSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="border-border space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
      <h3 className="text-label text-text-muted font-medium">{label}</h3>
      {children}
    </section>
  )
}
