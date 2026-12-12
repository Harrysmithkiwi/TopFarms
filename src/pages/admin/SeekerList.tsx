import { useState } from 'react'
import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ProfileDrawer } from '@/components/admin/ProfileDrawer'
import { Tag } from '@/components/ui/Tag'

// type (not interface): AdminTable<TRow extends Record<string, unknown>> needs
// the implicit index signature that only type-alias object literals get.
type SeekerRow = {
  user_id: string
  name: string
  email: string
  region: string | null
  onboarding_complete: boolean
  onboarding_step: number
  match_scores_computed: boolean
  joined: string
  is_active: boolean
}

/**
 * SeekerList — `/admin/seekers`.
 *
 * Composes <AdminTable rpc="admin_list_seekers"> for the searchable / paginated
 * seeker table. Each row click opens <ProfileDrawer userId={...}/> for that user.
 *
 * Onboarding state Tag mapping (UI-SPEC §"Per-view primary actions and states"):
 *   onboarding_complete=true  → Tag variant="green" "Complete"
 *   onboarding_complete=false → Tag variant="warn" "Step N of 7" (N clamped), "Not started" at 0
 *
 * Match-scores Tag mapping:
 *   match_scores_computed=true  → Tag variant="green" "Ready"
 *   match_scores_computed=false → Tag variant="grey" "Pending"
 */
// ponytail: mirrors TOTAL_STEPS in SeekerOnboarding.tsx (not exported; ProfileDrawer
// hard-codes it too). Export it from there when the wizard changes length.
const SEEKER_ONBOARDING_STEPS = 7

function onboardingLabel(step: number): string {
  if (!step || step < 1) return 'Not started'
  return `Step ${Math.min(step, SEEKER_ONBOARDING_STEPS)} of ${SEEKER_ONBOARDING_STEPS}`
}

export function SeekerList() {
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null)
  const [drawerActive, setDrawerActive] = useState(true)

  return (
    <div className="space-y-6">
      <AdminPageHeader eyebrow="People" title="Seekers" />

      <AdminTable<SeekerRow>
        rpc="admin_list_seekers"
        inCard
        searchable
        searchPlaceholder="Search by name or email…"
        emptyHeading="No seekers yet"
        emptyBody="Seekers will appear here once they sign up."
        errorCopy="Failed to load seekers. Refresh the page or check your connection."
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'onboarding', label: 'Onboarding' },
          { key: 'scores', label: 'Scores' },
          { key: 'region', label: 'Region' },
          { key: 'joined', label: 'Joined' },
          { key: 'active', label: 'Active' },
        ]}
        renderRow={(row, onClick) => (
          <>
            <td className="text-text px-4 py-3 text-sm">
              {/* With no name the email is the label, so it is not repeated (W6-seekers-03). */}
              <RowOpenButton onClick={onClick}>
                <span className="break-all">{row.name || row.email}</span>
              </RowOpenButton>
              {row.name && <div className="text-text-muted text-label break-all">{row.email}</div>}
            </td>
            <td className="px-4 py-3">
              {row.onboarding_complete ? (
                <Tag variant="green">Complete</Tag>
              ) : (
                <Tag variant="warn">{onboardingLabel(row.onboarding_step)}</Tag>
              )}
            </td>
            <td className="px-4 py-3">
              {row.match_scores_computed ? (
                <Tag variant="green">Ready</Tag>
              ) : (
                <Tag variant="grey">Pending</Tag>
              )}
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {row.region ?? '—'}
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {new Date(row.joined).toLocaleDateString('en-NZ', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </td>
            <td className="px-4 py-3">
              {row.is_active ? (
                <Tag variant="green">Active</Tag>
              ) : (
                <Tag variant="red">Suspended</Tag>
              )}
            </td>
          </>
        )}
        onRowClick={(row) => {
          setDrawerUserId(row.user_id)
          setDrawerActive(row.is_active)
        }}
      />

      <ProfileDrawer
        userId={drawerUserId}
        initialActive={drawerActive}
        onClose={() => setDrawerUserId(null)}
        onActiveChanged={(next) => setDrawerActive(next)}
      />
    </div>
  )
}
