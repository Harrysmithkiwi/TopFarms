import type { ReactNode } from 'react'
import { Sheet } from '@/components/ui/Dialog'

/**
 * DrawerShell — the right-anchored drawer chrome shared by the admin record surfaces
 * (Profile, Lead Staging, Seeker Staging, Outreach). Built on ui/Dialog's `Sheet`, which
 * owns the scrim, the header (label + close), focus, Escape and outside-click close.
 *
 * Always-mounted-when-open: the caller renders it only while the drawer is open, and
 * `onClose` fires on every dismiss. The caller owns the content and the data; `footer`
 * holds the sticky primary actions.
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
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={label} side="right" footer={footer}>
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
