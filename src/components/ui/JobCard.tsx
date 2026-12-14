import { Eye, Pencil, Pause, Play, Archive, CheckCircle, Copy, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { labelFrom, type JobListing, type JobStatus } from '@/types/domain'
import { CONTRACT_TYPE_PREFS } from '@/lib/constants'
import { formatPay } from '@/lib/formatPay'

interface JobCardProps {
  job: JobListing
  onPause?: () => void
  onEdit?: () => void
  onArchive?: () => void
  onMarkFilled?: () => void
  onDuplicate?: () => void
  /** An action on this listing is in flight: the buttons disable so a double tap cannot double-fire. */
  busy?: boolean
  className?: string
}

// Six hand-rolled status pills. Four tinted themselves with an alpha fill of a colour in no
// token set — a retired fern, an ochre, a bootstrap red, a Tailwind blue — while three of them
// already paired that with the correct *-text-on-bg partner, so the text was gated and the
// background it sat on was not. Each row is now a semantic pair whose ratio is checked by
// name: success 6.35, warn 6.37, danger 6.80, info 6.59. Draft and Archived are META CHIPS —
// a draft is a fact, not a signal (Brand_and_Design.md, two badge families).
const STATUS_CONFIG: Record<JobStatus, { label: string; bgClass: string; textClass: string }> = {
  active: { label: 'Active', bgClass: 'bg-success-bg', textClass: 'text-success-text-on-bg' },
  paused: { label: 'Paused', bgClass: 'bg-warn-bg', textClass: 'text-warn-text-on-bg' },
  draft: { label: 'Draft', bgClass: 'bg-surface-2', textClass: 'text-text-muted' },
  expired: { label: 'Expired', bgClass: 'bg-danger-bg', textClass: 'text-danger-text-on-bg' },
  filled: { label: 'Filled', bgClass: 'bg-info-bg', textClass: 'text-info-text-on-bg' },
  archived: { label: 'Archived', bgClass: 'bg-surface-2', textClass: 'text-text-subtle' },
}

function getDaysRemaining(expiresAt?: string): number | null {
  if (!expiresAt) return null
  const diffMs = new Date(expiresAt).getTime() - Date.now()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

/**
 * Dashboard job listing card.
 * Shows title, region, salary, contract type, status badge, days remaining, and action buttons.
 * Action buttons are conditional on job status.
 */
export function JobCard({
  job,
  onPause,
  onEdit,
  onArchive,
  onMarkFilled,
  onDuplicate,
  busy = false,
  className,
}: JobCardProps) {
  const statusCfg = STATUS_CONFIG[job.status]
  const salary = formatPay(job.salary_min, job.salary_max, job.pay_unit)
  const daysLeft = getDaysRemaining(job.expires_at)

  const canPause = job.status === 'active'
  const canResume = job.status === 'paused'
  const canEdit = job.status === 'draft' || job.status === 'active' || job.status === 'paused'
  const canArchive = job.status !== 'archived'
  const canMarkFilled =
    job.status === 'active' || job.status === 'paused' || job.status === 'expired'
  const canDuplicate = job.status !== 'draft'
  // An ended listing cannot reopen (124 refuses expired -> active), so its copy is a repost.
  const isRepost = job.status === 'expired' || job.status === 'filled'

  return (
    <div
      className={cn(
        'bg-surface border-border flex flex-col gap-4 rounded-12 border-[1.5px] p-5',
        className,
      )}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-body text-text truncate text-base font-bold">{job.title}</h3>
          <p className="font-body text-text-muted mt-0.5 text-xs">{job.region}</p>
        </div>

        {/* Status badge */}
        <span
          className={cn(
            'font-body text-micro flex-shrink-0 rounded-full px-2.5 py-1 font-medium',
            statusCfg.bgClass,
            statusCfg.textClass,
          )}
        >
          {statusCfg.label}
        </span>
      </div>

      {/* Job meta */}
      <div className="font-body text-text-muted flex flex-wrap gap-3 text-xs">
        {salary && <span>{salary}</span>}
        {job.contract_type && <span>{labelFrom(CONTRACT_TYPE_PREFS, job.contract_type)}</span>}
        {job.views_count > 0 && (
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {job.views_count.toLocaleString('en-NZ')} {job.views_count === 1 ? 'view' : 'views'}
          </span>
        )}
      </div>

      {/* Days remaining indicator for active listings */}
      {job.status === 'active' && daysLeft !== null && (
        <p
          className={cn(
            'font-body text-xs',
            daysLeft <= 7 ? 'text-danger-text-on-bg font-medium' : 'text-text-muted',
          )}
        >
          {/* Ceil of the time left: 0 or below means expires_at has already passed, whatever
              the day count, so it never claims "today" for a listing a week overdue. */}
          {daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining` : 'Past its end date'}
        </p>
      )}

      {/* Action buttons */}
      <div className="border-border flex flex-wrap gap-2 border-t pt-1">
        {canEdit && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onEdit} className="flex items-center gap-1.5">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        )}

        {canPause && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onPause} className="flex items-center gap-1.5">
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            Pause
          </Button>
        )}

        {canResume && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onPause} className="flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Resume
          </Button>
        )}

        {canMarkFilled && (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={onMarkFilled}
            className="flex items-center gap-1.5"
          >
            <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Mark as filled
          </Button>
        )}

        {canDuplicate && onDuplicate && (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={onDuplicate}
            className="flex items-center gap-1.5"
          >
            {isRepost ? (
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isRepost ? 'Post it again' : 'Duplicate'}
          </Button>
        )}

        {canArchive && (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={onArchive}
            className="text-text-subtle hover:text-text-muted flex items-center gap-1.5"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            Archive
          </Button>
        )}
      </div>
    </div>
  )
}
