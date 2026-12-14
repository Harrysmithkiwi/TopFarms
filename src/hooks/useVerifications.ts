import { useState, useEffect, useCallback, useRef } from 'react'
import { reportError } from '@/lib/observability'
import { supabase } from '@/lib/supabase'
import { computeTrustLevel } from '@/lib/trust'
import type { EmployerVerification, TrustLevel } from '@/types/domain'

interface UseVerificationsReturn {
  verifications: EmployerVerification[]
  loading: boolean
  trustLevel: TrustLevel
  refresh: () => Promise<void>
}

export { computeTrustLevel } from '@/lib/trust'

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
