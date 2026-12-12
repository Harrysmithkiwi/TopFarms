import { useState } from 'react'
import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ProfileDrawer } from '@/components/admin/ProfileDrawer'
import { Tag } from '@/components/ui/Tag'

// type (not interface): AdminTable<TRow extends Record<string, unknown>> needs
// the implicit index signature that only type-alias object literals get.
type JobRow = {
  id: string
  title: string
  status: string
  employer_id: string
  employer_name: string | null
  applicant_count: number
  days_live: number
  last_applicant_at: string | null
  created_at: string
}

/**
 * Job-status → Tag display map.
 * Source: UI-SPEC §"Per-view primary actions and states" — Jobs management table.
 *   active   → green
 *   filled   → grey
 *   expired  → warn
 *   archived → grey
 * Falls back to grey for unknown variants (defensive — admin_list_jobs RPC
 * returns whatever is in jobs.status; CHECK constraint may evolve).
 */
const STATUS_VARIANT: Record<string, 'green' | 'grey' | 'warn' | 'red'> = {
  active: 'green',
  filled: 'grey',
  expired: 'warn',
  archived: 'grey',
}

/** "active" → "Active", "on_hold" → "On hold": the pill never shows a raw slug (W6-jobs-03). */
const statusLabel = (status: string) => {
  const words = status.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * JobsManagement — `/admin/jobs`.
 *
 * Composes <AdminTable rpc="admin_list_jobs"> for the searchable / paginated
 * jobs table. Each row click opens <ProfileDrawer userId={row.employer_id}/>
 * targeting the employer behind the job (per CONTEXT.md MVP scope item 6:
 * drawer on rows in views 2/3/4 — jobs is view 4).
 *
 * Jobs are not people, so the natural drill-down is the job's employer.
 * JobRow has no is_active flag for the employer; pass initialActive={true}
 * as the safe default — drawer refetches on mount via admin_get_user_profile
 * and reflects truth on first toggle interaction. Acceptable tradeoff per
 * CONTEXT.md "MVP scope" — drawer on view 4 is a "light" inspector, not a
 * primary mutation surface.
 *
 * Copy + Tag mapping locked by UI-SPEC §"Per-view primary actions and states".
 */
export function JobsManagement() {
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Jobs & Revenue"
        title="Jobs"
        description="Select an employer to open their profile."
      />

      <AdminTable<JobRow>
        rpc="admin_list_jobs"
        inCard
        searchable
        searchPlaceholder="Search by title or employer…"
        emptyHeading="No jobs posted"
        emptyBody="Jobs will appear here once employers post them."
        errorCopy="Failed to load jobs. Refresh the page or check your connection."
        columns={[
          { key: 'title', label: 'Title' },
          { key: 'status', label: 'Status' },
          { key: 'applicants', label: 'Applicants' },
          { key: 'employer', label: 'Employer' },
          { key: 'days_live', label: 'Days live' },
          { key: 'last_applicant', label: 'Last applicant' },
        ]}
        renderRow={(row, onClick) => (
          <>
            {/* A long title wraps to two lines and stops, rather than widening the table
                (W6-jobs-04). The full title stays in the accessible name and tooltip. */}
            <td className="text-text px-4 py-3 text-sm">
              <span className="line-clamp-2 max-w-xs" title={row.title}>
                {row.title}
              </span>
            </td>
            <td className="px-4 py-3">
              <Tag variant={STATUS_VARIANT[row.status] ?? 'grey'}>{statusLabel(row.status)}</Tag>
            </td>
            <td className="text-text px-4 py-3 text-sm">
              {row.applicant_count}
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {/* Labelled only when there is no name to read: an aria-label would
                  replace the employer's name as the control's accessible name. */}
              <RowOpenButton
                onClick={onClick}
                label={row.employer_name ? undefined : `Open employer for ${row.title}`}
              >
                {row.employer_name ?? '—'}
              </RowOpenButton>
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {row.days_live}
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {row.last_applicant_at
                ? new Date(row.last_applicant_at).toLocaleDateString('en-NZ', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : '—'}
            </td>
          </>
        )}
        onRowClick={(row) => setDrawerUserId(row.employer_id)}
      />

      <ProfileDrawer
        userId={drawerUserId}
        initialActive={true}
        onClose={() => setDrawerUserId(null)}
      />
    </div>
  )
}
