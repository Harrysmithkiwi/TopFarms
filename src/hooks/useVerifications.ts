import { useState, useEffect, useCallback, useRef } from 'react'
import { reportError } from '@/lib/observability'
import { supabase } from '@/lib/supabase'
import type { EmployerVerification, TrustLevel } from '@/types/domain'

interface UseVerificationsReturn {
  verifications: EmployerVerification[]
  loading: boolean
  trustLevel: TrustLevel
  refresh: () => Promise<void>
}

/**
 * Computes aggregate trust level from a list of employer verifications.
 * - unverified: no verifications with status='verified'
 * - basic: email verified
 * - verified: email + (nzbn OR document) verified
 * - fully_verified: email + (nzbn OR document) + farm_photo all verified
 *
 * Phone was dropped from the ladder on 2026-08-17, operator decision, for two reasons.
 *
 * It was UNEARNABLE: phone auth is disabled project-wide, so `updateUser({ phone })` returns
 * 500 "Unable to get SMS provider" for every employer. Because both upper tiers required it,
 * EVERY employer was capped at `basic` — including one who had confirmed email, submitted a
 * real NZBN, uploaded an ownership deed and added farm photos. They showed workers the
 * weakest badge while having supplied the strongest evidence.
 *
 * And it was the WRONG SIGNAL. An NZBN is a government business-registry number and a
 * lease/ownership deed is a legal document; both are real evidence a farm exists and that
 * this person runs it. A confirmed mobile proves someone held a phone for thirty seconds.
 * Gating the top tiers on the weakest evidence inverted the hierarchy — so identity is now
 * what promotes an employer to `verified`, which is what the badge was always meant to say.
 */
// Exported for tests. The ladder is the badge workers judge an employer by, and it had no
// coverage at all until the phone tier was removed — nothing failed when it changed.
export function computeTrustLevel(verifications: EmployerVerification[]): TrustLevel {
  const verified = new Set(
    verifications.filter((v) => v.status === 'verified').map((v) => v.method),
  )

  if (verified.size === 0) return 'unverified'

  const hasEmail = verified.has('email')
  const hasIdentity = verified.has('nzbn') || verified.has('document')
  const hasPhoto = verified.has('farm_photo')

  if (hasEmail && hasIdentity && hasPhoto) return 'fully_verified'
  if (hasEmail && hasIdentity) return 'verified'
  if (hasEmail) return 'basic'

  return 'unverified'
}

/**
 * Loads and refreshes employer verifications from Supabase.
 * Returns the list of verifications plus computed trust level.
 */
export function useVerifications(employerId: string | null): UseVerificationsReturn {
  const [verifications, setVerifications] = useState<EmployerVerification[]>([])
  // Starts loading when there is an employer, so callers never paint "Not started" for the
  // frame before the first fetch (W5 ticket D).
  const [loading, setLoading] = useState(Boolean(employerId))
  // One sync attempt per employer per mount. See the comment at the sync below.
  const syncedFor = useRef<string | null>(null)

  const fetchVerifications = useCallback(async () => {
    if (!employerId) {
      setVerifications([])
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('employer_verifications')
        .select('id, employer_id, method, status, verified_at, created_at')
        .eq('employer_id', employerId)

      if (error) {
        console.error('useVerifications: failed to load verifications', error)
        return
      }

      const rows = (data as EmployerVerification[]) ?? []
      setVerifications(rows)

      // The email rung lives in auth.users and is copied across by
      // employer_sync_self_verifications (SECURITY DEFINER, scoped to auth.uid(), idempotent).
      // Only the verification hub used to call it, so the dashboard badge read "Unverified"
      // until the employer happened to open the hub (W5-dashboard-21). Every caller of this
      // hook is the signed-in employer's own page, so the sync lives here once.
      const emailVerified = rows.some((v) => v.method === 'email' && v.status === 'verified')
      if (!emailVerified && syncedFor.current !== employerId) {
        syncedFor.current = employerId
        const { error: syncError } = await supabase.rpc('employer_sync_self_verifications')
        if (syncError) {
          reportError('useVerifications: sync self verifications', syncError)
          return
        }
        const { data: again } = await supabase
          .from('employer_verifications')
          .select('id, employer_id, method, status, verified_at, created_at')
          .eq('employer_id', employerId)
        if (again) setVerifications(again as EmployerVerification[])
      }
    } finally {
      setLoading(false)
    }
  }, [employerId])

  useEffect(() => {
    fetchVerifications()
  }, [fetchVerifications])

  return {
    verifications,
    loading,
    trustLevel: computeTrustLevel(verifications),
    refresh: fetchVerifications,
  }
}
