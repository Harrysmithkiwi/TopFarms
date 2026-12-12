import { Link } from 'react-router'
import { Bookmark } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SavedJob {
  job_id: string
  title: string
  farm_name: string
}

interface MyApplicationsSidebarProps {
  statusCounts: Record<string, number>
  totalCount: number
  activeFilter: string
  onFilterChange: (filter: string) => void
  savedJobs: SavedJob[]
  /** 0-100. Never shown to the worker as a number or bar (v11 §1.4, W4-apps-04):
   *  it only decides whether the "finish your profile" nudge renders. */
  profileStrength: number
  onRemoveSavedJob: (jobId: string) => void
  // Phase 4.2: rendered twice — desktop rail (hidden md:block) and inside the
  // mobile bottom sheet (w-full), same as FilterSidebar in JobSearch.
  className?: string
}

const FILTER_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'closed', label: 'Closed' },
]

export function MyApplicationsSidebar({
  statusCounts,
  totalCount,
  activeFilter,
  onFilterChange,
  savedJobs,
  profileStrength,
  onRemoveSavedJob,
  className,
}: MyApplicationsSidebarProps) {
  return (
    <aside className={cn('w-[260px] flex-shrink-0 space-y-4', className)}>
      {/* Status Summary */}
      <div className="bg-surface border-border rounded-12 border p-4">
        <h3 className="font-body text-text mb-3 text-[13px] font-medium">Application status</h3>
        <div className="space-y-2">
          {[
            // Was Tailwind's raw numbered ramp — blue-500, purple-500, orange-500,
            // green-500. Four colours from no token set, a fifth palette hiding behind a
            // grep that only ever matched the green one, and matched it by accident: a
            // word boundary sits between "green" and the numeric suffix, so the v13 token
            // pattern hit a Tailwind class it was never looking for. They map onto the
            // semantic roles the rest of the product already uses for these states.
            //
            // The -text-on-bg values rather than the base fills, deliberately. As base
            // fills two of the four would have come out WORSE than the Tailwind colours
            // they replace — info 2.77 against blue-500's 3.68, warn 2.15 against
            // orange-500's 2.80. These are 8px dots beside a visible text label, so the
            // colour is redundant and 1.4.11 does not bite either way; but a migration
            // that quietly loses contrast is still a migration that lost contrast. The
            // darker partners are 6.59, 8.19, 6.37 and 6.35 on white, and small dots read
            // better dark regardless.
            { label: 'Applied', key: 'applied', color: 'bg-info-text-on-bg' },
            { label: 'Shortlisted', key: 'shortlisted', color: 'bg-ai-text-on-bg' },
            { label: 'Interview', key: 'interview', color: 'bg-warn-text-on-bg' },
            { label: 'Offered', key: 'offered', color: 'bg-success-text-on-bg' },
          ].map((item) => (
            <div key={item.key} className="font-body flex items-center justify-between text-[13px]">
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', item.color)} />
                <span className="text-text-muted">{item.label}</span>
              </div>
              <span className="text-text font-medium tabular-nums">
                {statusCounts[item.key] ?? 0}
              </span>
            </div>
          ))}
        </div>
        <div className="border-border font-body mt-3 flex justify-between border-t pt-3 text-[13px]">
          <span className="text-text-muted">Total</span>
          <span className="text-text font-medium tabular-nums">{totalCount}</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="bg-surface border-border rounded-12 border p-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter applications">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={activeFilter === tab.value}
              onClick={() => onFilterChange(tab.value)}
              // 44px target, selected state announced (W4-apps-05). Same selected
              // treatment as SavedTabs.
              className={cn(
                'font-body focus-visible:outline-brand text-label inline-flex min-h-11 items-center rounded-full border px-4 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2',
                activeFilter === tab.value
                  ? 'bg-brand-50 border-brand-hover text-brand-900'
                  : 'bg-surface border-border text-text-muted hover:border-border-strong',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Saved Jobs */}
      <div className="bg-surface border-border rounded-12 border p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-body text-text flex items-center gap-1.5 text-[13px] font-medium">
            <Bookmark className="text-brand-accent h-3.5 w-3.5" aria-hidden="true" />
            Saved jobs
          </h3>
          <Link
            to="/dashboard/seeker/saved"
            className="font-body text-brand-hover focus-visible:outline-brand rounded-8 -my-3 inline-flex min-h-11 items-center text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            View all
          </Link>
        </div>
        {savedJobs.length === 0 ? (
          <div>
            <p className="font-body text-text-muted text-[13px]">No saved jobs.</p>
            <p className="font-body text-text-subtle mt-0.5 text-[12px]">
              Bookmark a job to save it for later.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {savedJobs.map((sj) => (
              <div key={sj.job_id} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/jobs/${sj.job_id}`}
                    className="font-body text-text hover:text-brand-hover focus-visible:outline-brand rounded-8 block truncate text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {sj.title}
                  </Link>
                  <p className="font-body text-text-subtle truncate text-[11px]">{sj.farm_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveSavedJob(sj.job_id)}
                  // Saved = filled brand-hover bookmark (5.0:1 on white, clears 1.4.11),
                  // not the old amber warn at 2.1:1 (W4-apps-06). Label names the job.
                  className="text-brand-hover hover:bg-surface-2 focus-visible:outline-brand -m-3 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={`Remove ${sj.title} from saved jobs`}
                >
                  <Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profile nudge. Next-step guidance only: no bar, no %, no red. The old
          meter graded the worker in alarm colour and spoke of "match scores"
          (W4-apps-03/04, v11 §1.4). Renders only while there is a next step. */}
      {profileStrength < 100 && (
        <div className="bg-surface border-border rounded-12 border p-4">
          <h3 className="font-body text-text mb-1 text-[13px] font-medium">Your profile</h3>
          <p className="font-body text-text-muted text-[13px]">
            Add your experience, skills and visa details so employers see the full picture.
          </p>
          <Link
            to="/dashboard/seeker/profile"
            className="font-body text-brand-hover focus-visible:outline-brand rounded-8 mt-1 -mb-3 inline-flex min-h-11 items-center text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Finish your profile
          </Link>
        </div>
      )}
    </aside>
  )
}
