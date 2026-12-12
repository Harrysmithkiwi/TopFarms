import { cn } from '@/lib/utils'

interface JobOption {
  id: string
  title: string
  applicant_count: number
}

interface ApplicantDashboardSidebarProps {
  farmName: string
  jobs: JobOption[]
  selectedJobId: string
  onJobSelect: (jobId: string) => void
  stats: { applied: number; shortlisted: number; hired: number }
  // Phase 4.2: the page renders this twice — desktop rail (hidden md:block)
  // and inside the mobile bottom sheet (w-full), same as FilterSidebar.
  className?: string
}

export function ApplicantDashboardSidebar({
  farmName,
  jobs,
  selectedJobId,
  onJobSelect,
  stats,
  className,
}: ApplicantDashboardSidebarProps) {
  return (
    <aside className={cn('w-[260px] flex-shrink-0 space-y-4', className)}>
      {/* Farm header */}
      <div className="overflow-hidden rounded-12">
        <div className="bg-brand-900 px-4 py-3 text-white">
          {/* Card title: Satoshi 700, not the display face (canon v3.0). */}
          <h2 className="font-body text-base font-bold break-words">{farmName}</h2>
        </div>
        {/* Listing selector */}
        <div className="bg-surface border-border rounded-b-12 border border-t-0 p-3">
          <label
            htmlFor="applicant-dashboard-listing"
            className="font-body text-text-muted mb-1.5 block text-label font-medium"
          >
            Listing
          </label>
          <select
            id="applicant-dashboard-listing"
            value={selectedJobId}
            onChange={(e) => onJobSelect(e.target.value)}
            // Native select kept: a listing switch is one choice from a short list, and the OS picker
            // is the best one on a phone. Styled to the Input recipe (white, 46px, 8 radius, ring).
            className="font-body text-text border-border bg-surface focus-visible:outline-brand min-h-11.5 w-full cursor-pointer rounded-8 border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title} ({job.applicant_count})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick stats */}
      <div className="bg-surface border-border rounded-12 border p-4">
        <h3 className="font-body text-text-muted mb-3 text-label font-medium">
          At a glance
        </h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: 'Active', value: stats.applied },
            { label: 'Shortlisted', value: stats.shortlisted },
            { label: 'Hired', value: stats.hired },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-body text-text text-base font-bold tabular-nums">{stat.value}</p>
              <p className="font-body text-text-muted text-label">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
