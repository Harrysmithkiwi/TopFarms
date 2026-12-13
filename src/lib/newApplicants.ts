// New applications, in one place (Harry's ruling 2026-12-14: dashboard only, no email).
//
// "New" = viewed_at IS NULL on the employer's own jobs, withdrawn excluded. The same rule
// lives in SQL (get_my_new_application_counts, migration 119) for the counts and in
// isNewApplication for the pill on a row the board has already loaded. Counts load on page
// load only; there is no realtime, so a badge drops on the next navigation, not instantly.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'

export function isNewApplication(app: { viewed_at?: string | null; status: string }): boolean {
  return !app.viewed_at && app.status !== 'withdrawn'
}

export interface NewApplicationCounts {
  byJob: Map<string, number>
  total: number
}

export function tallyNewApplications(
  rows: { job_id: string; new_count: number }[] | null | undefined,
): NewApplicationCounts {
  const byJob = new Map<string, number>()
  let total = 0
  for (const r of rows ?? []) {
    if (r.new_count > 0) {
      byJob.set(r.job_id, r.new_count)
      total += r.new_count
    }
  }
  return { byJob, total }
}

// ponytail: Sidebar, Nav and the dashboard all mount on one page; they share one in-flight
// call rather than firing three. Cleared once settled, so the next page load asks again.
let inflight: Promise<NewApplicationCounts> | null = null

function fetchCounts(): Promise<NewApplicationCounts> {
  inflight ??= (async () => {
    try {
      const { data, error } = await supabase.rpc('get_my_new_application_counts' as never)
      if (error) throw error
      return tallyNewApplications(data as { job_id: string; new_count: number }[] | null)
    } finally {
      inflight = null
    }
  })()
  return inflight
}

export type NewApplicationsState =
  | { status: 'idle' | 'loading' | 'error' }
  | ({ status: 'ready' } & NewApplicationCounts)

/** Employers only: anyone else stays idle and never calls the RPC. */
export function useNewApplicationCounts(): NewApplicationsState & { reload: () => void } {
  const { role } = useAuth()
  const [nonce, setNonce] = useState(0)
  // Which load the result answers; a result for an older nonce reads as loading.
  const [result, setResult] = useState<{ nonce: number; counts: NewApplicationCounts | null }>()

  useEffect(() => {
    if (role !== 'employer') return
    let cancelled = false
    fetchCounts().then(
      (counts) => !cancelled && setResult({ nonce, counts }),
      (err: unknown) => {
        reportError('new application counts', err)
        if (!cancelled) setResult({ nonce, counts: null })
      },
    )
    return () => {
      cancelled = true
    }
  }, [role, nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  if (role !== 'employer') return { status: 'idle', reload }
  if (result?.nonce !== nonce) return { status: 'loading', reload }
  if (!result.counts) return { status: 'error', reload }
  return { status: 'ready', ...result.counts, reload }
}

/** The employer opened an application. Resolves the stamp, or null if the server refused. */
export async function markApplicationViewed(applicationId: string): Promise<string | null> {
  const viewedAt = new Date().toISOString()
  const { error } = await supabase
    .from('applications')
    .update({ viewed_at: viewedAt })
    .eq('id', applicationId)
  if (error) {
    reportError('applicant dashboard: mark viewed', error)
    return null
  }
  return viewedAt
}
