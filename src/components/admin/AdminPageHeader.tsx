import type { ReactNode } from 'react'

/**
 * Consistent admin page header: eyebrow + title + optional helper line, with an
 * optional right-aligned action. Mirrors the Daily Briefing card header treatment
 * (eyebrow uppercase / title) at page scale — the standard top of every admin
 * screen in the Phase-1 uplift.
 */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <div className="text-text-muted text-label font-medium">
            {eyebrow}
          </div>
        )}
        {/* Display M, the one portal page title (seeker, employer and admin alike, v3.0). */}
        <h1 className="font-display text-display-m text-brand-900 font-black break-words">
          {title}
        </h1>
        {description && <p className="text-text-muted mt-1 text-sm">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
