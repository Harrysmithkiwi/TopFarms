import { useState } from 'react'
import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ProfileDrawer } from '@/components/admin/ProfileDrawer'
import { Tag } from '@/components/ui/Tag'

// type (not interface): AdminTable<TRow extends Record<string, unknown>> needs
// the implicit index signature that only type-alias object literals get.
type EmployerRow = {
  user_id: string
  name: string | null
  email: string
  verification_tier: 'unverified' | 'email' | 'nzbn' | 'featured'
  joined: string
  jobs_count: number
  is_active: boolean
}

/**
 * Verification-tier → Tag display map.
 * Source: UI-SPEC §"Per-view primary actions and states" — Employer list table.
 *   unverified → Tag variant="grey" "Unverified"
 *   email      → Tag variant="blue" "Email verified" (a bare "Email" did not say what it meant)
 *   nzbn       → Tag variant="green" "NZBN"
 *   featured   → Tag variant="warn" "Featured"
 */
const TIER_DISPLAY: Record<
  EmployerRow['verification_tier'],
  { label: string; variant: 'grey' | 'blue' | 'green' | 'warn' }
> = {
  unverified: { label: 'Unverified', variant: 'grey' },
  email: { label: 'Email verified', variant: 'blue' },
  nzbn: { label: 'NZBN', variant: 'green' },
  featured: { label: 'Featured', variant: 'warn' },
}

/**
 * EmployerList — `/admin/employers`.
 *
 * Composes <AdminTable rpc="admin_list_employers"> for the searchable / paginated
 * employer table. Each row click opens <ProfileDrawer userId={...}/> for that user.
 * Drawer state (userId + initialActive) is held here so it survives row swaps and
 * reflects the freshest is_active boolean for the row that triggered open.
 *
 * Copy + Tag mapping locked by UI-SPEC §"Per-view primary actions and states".
 */
export function EmployerList() {
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null)
  const [drawerActive, setDrawerActive] = useState(true)

  return (
    <div className="space-y-6">
      <AdminPageHeader eyebrow="People" title="Employers" />

      <AdminTable<EmployerRow>
        rpc="admin_list_employers"
        inCard
        searchable
        searchPlaceholder="Search by name or email…"
        emptyHeading="No employers yet"
        emptyBody="Employers will appear here once they sign up."
        errorCopy="Failed to load employers. Refresh the page or check your connection."
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'tier', label: 'Tier' },
          { key: 'status', label: 'Status' },
          { key: 'joined', label: 'Joined' },
          { key: 'jobs', label: 'Jobs' },
        ]}
        renderRow={(row, onClick) => (
          <>
            <td className="text-text px-4 py-3 text-sm">
              {/* `||` not `??`: an empty-string name is no name. Without one the email is the
                  label, so it is not repeated underneath (W6-employers-02). */}
              <RowOpenButton onClick={onClick}>
                <span className="break-all">{row.name || row.email}</span>
              </RowOpenButton>
              {row.name && <div className="text-text-muted text-label break-all">{row.email}</div>}
            </td>
            <td className="px-4 py-3">
              <Tag variant={TIER_DISPLAY[row.verification_tier].variant}>
                {TIER_DISPLAY[row.verification_tier].label}
              </Tag>
            </td>
            <td className="px-4 py-3">
              {row.is_active ? (
                <Tag variant="green">Active</Tag>
              ) : (
                <Tag variant="red">Suspended</Tag>
              )}
            </td>
            <td className="text-text-muted text-label px-4 py-3">
              {new Date(row.joined).toLocaleDateString('en-NZ', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </td>
            <td className="text-text px-4 py-3 text-sm">
              {row.jobs_count}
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
