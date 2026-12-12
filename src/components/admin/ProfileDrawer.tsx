import { useState, useEffect, useMemo, useCallback } from 'react'
import { Tag } from '@/components/ui/Tag'
import { Toggle } from '@/components/ui/Toggle'
import { Timeline } from '@/components/ui/Timeline'
import { Button } from '@/components/ui/Button'
import { AdminNotesField } from './AdminNotesField'
import { DetailSkeleton } from '@/components/ui/Skeleton'
import { DrawerShell } from './DrawerShell'
import { ErrorState } from '@/components/ui/ErrorState'
import { isAuthFailure } from './AdminTable'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

type EmployerProfile = {
  role: 'employer'
  name: string | null
  email: string
  region: string | null
  join_date: string
  last_sign_in: string | null
  verification_tier: 'unverified' | 'email' | 'nzbn' | 'featured'
  total_jobs_posted: number
}

type SeekerProfile = {
  role: 'seeker'
  name: string
  email: string
  region: string | null
  join_date: string
  last_sign_in: string | null
  onboarding_complete: boolean
  onboarding_step: number
  match_scores_computed: boolean
}

type DrawerProfile = EmployerProfile | SeekerProfile

interface AuditEntry {
  id: string
  action: string
  admin_id: string
  payload: Record<string, unknown>
  created_at: string
}

interface AdminNote {
  id: string
  admin_id: string
  content: string
  created_at: string
}

interface ProfileDrawerProps {
  userId: string | null
  /** Initial active state — typically passed from the row that opened the drawer. */
  initialActive: boolean
  onClose: () => void
  /** Called after a successful suspend/reactivate so caller can refresh row state. */
  onActiveChanged?: (next: boolean) => void
}

const TIER_LABEL: Record<
  EmployerProfile['verification_tier'],
  { label: string; variant: 'grey' | 'blue' | 'green' | 'warn' }
> = {
  unverified: { label: 'Unverified', variant: 'grey' },
  email: { label: 'Email', variant: 'blue' },
  nzbn: { label: 'NZBN', variant: 'green' },
  featured: { label: 'Featured', variant: 'warn' },
}

function formatJoinDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * ProfileDrawer — right-anchored slide-in drawer for admin user inspection.
 *
 * Sections (per UI-SPEC §"Drawer sections"):
 *   1. Profile header (role-keyed: employer or seeker)
 *   2. Account state — Toggle + inline confirm row before commit
 *   3. Admin notes (composes <AdminNotesField/>)
 *   4. Audit log Timeline (admin_audit_log entries for this user)
 *
 * Suspend/reactivate UX: clicking Toggle reveals an inline confirm row in the
 * drawer. Confirm fires admin_set_user_active RPC, refreshes audit timeline,
 * surfaces error inline if RPC fails.
 *
 * Chrome is DrawerShell (v2 reunification): one drawer implementation across
 * admin, so this inherits the shared 420px width, focus trap, and Escape/
 * backdrop close instead of keeping a private copy.
 */
export function ProfileDrawer({
  userId,
  initialActive,
  onClose,
  onActiveChanged,
}: ProfileDrawerProps) {
  const [profile, setProfile] = useState<DrawerProfile | null>(null)
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [notes, setNotes] = useState<AdminNote[]>([])
  const [loading, setLoading] = useState(false)
  /** Load failure: the server refused (unauthorised) or the call broke (error). */
  const [loadFailure, setLoadFailure] = useState<'error' | 'unauthorised' | null>(null)
  /** Suspend/reactivate failure, shown beside the confirm row. */
  const [error, setError] = useState<string | null>(null)

  // Suspend/reactivate state
  const [active, setActive] = useState(initialActive)
  const [pendingActive, setPendingActive] = useState<boolean | null>(null) // null = no pending change
  const [committing, setCommitting] = useState(false)

  const load = useCallback(() => {
    if (!userId) return
    setLoading(true)
    setLoadFailure(null)
    void Promise.all([
      supabase.rpc('admin_get_user_profile' as never, { p_user_id: userId } as never),
      supabase.rpc('admin_get_user_audit' as never, { p_user_id: userId } as never),
    ])
      .then(([profRes, auditRes]) => {
        if (profRes.error) throw profRes.error
        if (auditRes.error) throw auditRes.error
        setProfile(profRes.data as DrawerProfile)
        const auditPayload = auditRes.data as { audit?: AuditEntry[]; notes?: AdminNote[] } | null
        setAudit(auditPayload?.audit ?? [])
        setNotes(auditPayload?.notes ?? [])
      })
      .catch((e) => {
        console.error('ProfileDrawer load failed', e)
        setLoadFailure(isAuthFailure(e) ? 'unauthorised' : 'error')
      })
      .finally(() => setLoading(false))
  }, [userId])

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setAudit([])
      setNotes([])
      return
    }
    setActive(initialActive)
    setPendingActive(null)
    setError(null)
    load()
  }, [userId, initialActive, load])

  async function commitActiveChange(next: boolean) {
    if (!userId) return
    setCommitting(true)
    setError(null)
    try {
      const { error: rpcErr } = await supabase.rpc(
        'admin_set_user_active' as never,
        {
          p_user_id: userId,
          p_active: next,
        } as never,
      )
      if (rpcErr) {
        console.error('admin_set_user_active failed', rpcErr)
        setError(
          isAuthFailure(rpcErr)
            ? 'Your account no longer has admin access, so the status was not changed.'
            : 'The account status was not changed. Try again.',
        )
        return
      }
      setActive(next)
      setPendingActive(null)
      onActiveChanged?.(next)
      toast.success(next ? 'Account reactivated' : 'Account suspended')

      // Refresh audit timeline so the new row appears
      const { data: auditData } = await supabase.rpc(
        'admin_get_user_audit' as never,
        {
          p_user_id: userId,
        } as never,
      )
      const auditPayload = auditData as { audit?: AuditEntry[]; notes?: AdminNote[] } | null
      setAudit(auditPayload?.audit ?? [])
    } finally {
      setCommitting(false)
    }
  }

  const displayName = useMemo(() => profile?.name ?? profile?.email ?? '', [profile])

  if (!userId) return null

  return (
    <DrawerShell label={displayName || 'Profile'} onClose={onClose}>
      {loading && (
        <>
          {/* DetailSkeleton is aria-hidden; announce the wait once. */}
          <span role="status" className="sr-only">
            Loading profile
          </span>
          <DetailSkeleton />
        </>
      )}

      {!loading && loadFailure === 'unauthorised' && (
        <div role="alert" className="space-y-1">
          <p className="text-text text-base font-bold">Access denied</p>
          <p className="text-text-muted text-sm">
            Your account no longer has admin access to this profile. Sign in again as an admin.
          </p>
        </div>
      )}

      {!loading && loadFailure === 'error' && (
        <ErrorState message="We couldn’t load this profile" onRetry={load} />
      )}

      {!loading && profile && profile.role === 'employer' && (
        <div className="space-y-2">
          <h2
            className="text-text text-xl leading-7 font-bold"
            style={{ letterSpacing: '-0.01em' }}
          >
            {profile.name ?? profile.email}
          </h2>
          <div className="text-text-muted text-sm">{profile.email}</div>
          <div className="flex items-center gap-2 pt-1">
            <Tag variant={TIER_LABEL[profile.verification_tier].variant}>
              {TIER_LABEL[profile.verification_tier].label}
            </Tag>
          </div>
          <div className="text-label text-text-muted">
            Joined {formatJoinDate(profile.join_date)}
          </div>
          {profile.region && <div className="text-label text-text-muted">{profile.region}</div>}
          <div className="text-label text-text-muted">{profile.total_jobs_posted} jobs posted</div>
          {profile.last_sign_in && (
            <div className="text-label text-text-subtle">
              Last sign-in {new Date(profile.last_sign_in).toLocaleDateString()}
            </div>
          )}
        </div>
      )}

      {!loading && profile && profile.role === 'seeker' && (
        <div className="space-y-2">
          <h2
            className="text-text text-xl leading-7 font-bold"
            style={{ letterSpacing: '-0.01em' }}
          >
            {profile.name}
          </h2>
          <div className="text-text-muted text-sm">{profile.email}</div>
          {profile.region && <div className="text-label text-text-muted">{profile.region}</div>}
          <div className="flex items-center gap-2 pt-1">
            {profile.onboarding_complete ? (
              <Tag variant="green">Onboarding complete</Tag>
            ) : (
              <Tag variant="warn">Step {profile.onboarding_step} of 7</Tag>
            )}
            {profile.match_scores_computed ? (
              <Tag variant="green">Scores ready</Tag>
            ) : (
              <Tag variant="grey">Scores pending</Tag>
            )}
          </div>
          <div className="text-label text-text-muted">
            Joined {formatJoinDate(profile.join_date)}
          </div>
          {profile.last_sign_in && (
            <div className="text-label text-text-subtle">
              Last sign-in {new Date(profile.last_sign_in).toLocaleDateString()}
            </div>
          )}
        </div>
      )}

      {/* Account state section */}
      {!loading && profile && (
        <section className="border-border space-y-3 border-t pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {active ? <Tag variant="green">Active</Tag> : <Tag variant="red">Suspended</Tag>}
            </div>
            <Toggle
              checked={active}
              onCheckedChange={(next) => {
                // Don't immediately fire RPC — show confirm row
                setPendingActive(next)
              }}
              label={active ? 'Active' : 'Suspended'}
              disabled={committing}
            />
          </div>

          {/* Inline confirm row per UI-SPEC §"Suspend / reactivate UX" */}
          {pendingActive !== null && (
            <div className="bg-surface-2 border-border rounded-8 mt-3 border p-4">
              <div className="text-text text-sm font-bold">
                {pendingActive ? 'Reactivate this account?' : 'Suspend this account?'}
              </div>
              <div className="text-label text-text-muted mt-1 max-w-[60ch]">
                {pendingActive
                  ? `${displayName} will regain full access immediately. This action is logged.`
                  : `${displayName} will not be able to sign in or use TopFarms until reactivated. This action is logged.`}
              </div>
              {error && (
                <p
                  role="alert"
                  className="text-label text-danger-text-on-bg bg-danger-bg rounded-8 mt-3 px-3 py-2"
                >
                  {error}
                </p>
              )}
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingActive(null)}
                  disabled={committing}
                >
                  Cancel
                </Button>
                {pendingActive ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => commitActiveChange(true)}
                    pending={committing}
                  >
                    Reactivate account
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-danger text-danger-text-on-bg hover:bg-danger-bg"
                    onClick={() => commitActiveChange(false)}
                    pending={committing}
                  >
                    Suspend account
                  </Button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Admin notes */}
      {!loading && profile && (
        <section className="border-border space-y-3 border-t pt-4">
          <h3
            className="text-micro text-text-subtle font-medium uppercase"
            style={{ letterSpacing: '0.04em' }}
          >
            Notes
          </h3>
          <AdminNotesField targetUserId={userId} initialNotes={notes} />
        </section>
      )}

      {/* Audit log */}
      {!loading && profile && (
        <section className="border-border space-y-3 border-t pt-4">
          <h3
            className="text-micro text-text-subtle font-medium uppercase"
            style={{ letterSpacing: '0.04em' }}
          >
            Activity
          </h3>
          {audit.length === 0 ? (
            <div className="text-label text-text-subtle">No activity recorded yet.</div>
          ) : (
            <Timeline
              entries={audit.map((a) => ({
                title: a.action.replace(/_/g, ' '),
                date: new Date(a.created_at).toLocaleString(),
                description: JSON.stringify(a.payload).slice(0, 100),
              }))}
            />
          )}
        </section>
      )}
    </DrawerShell>
  )
}
