import { supabase } from '@/lib/supabase'
import type { SeekerMatch } from '@/types/domain'

/**
 * The signed-in seeker's best matches on live jobs, as words (L-10).
 *
 * `get_my_match_bands` returns the caller's rows best first and never the number, so the order
 * survives without the score reaching the browser. The jobs come from a second query under the
 * seeker's own RLS ("authenticated users view active"), not from a join inside the definer
 * function, which would bypass that policy.
 *
 * ponytail: fetches every match row, then filters. Fine while a seeker's rows number in the
 * hundreds; add a limit to the RPC if `.in('id', …)` ever outgrows a URL.
 */
export async function fetchMyTopMatches<J extends { id: string }>(
  jobSelect: string,
  limit: number,
  /** When the seeker last looked (`seeker_profiles.matches_seen_at`). Pass it to get `isNew` and
   *  `newCount`; null means never looked, so every match is new. Omit it to skip both. */
  seenAt?: string | null,
): Promise<{
  data: (SeekerMatch & { jobs: J; isNew: boolean })[] | null
  error: unknown
  /** Matches on live jobs posted since `seenAt`, across ALL matches, not just the first `limit`. */
  newCount: number
}> {
  const { data, error } = await supabase.rpc('get_my_match_bands', { p_job_ids: null })
  if (error) return { data: null, error, newCount: 0 }
  const rows = (data ?? []) as SeekerMatch[]
  if (rows.length === 0) return { data: [], error: null, newCount: 0 }

  const track = seenAt !== undefined
  const { data: jobs, error: jobsError } = await supabase
    .from('jobs')
    .select(track ? `${jobSelect}, created_at` : jobSelect)
    .in(
      'id',
      rows.map((r) => r.job_id),
    )
    .eq('status', 'active')
  if (jobsError) return { data: null, error: jobsError, newCount: 0 }

  const byId = new Map(
    ((jobs ?? []) as unknown as (J & { created_at?: string })[]).map((j) => [j.id, j]),
  )
  const out = rows.flatMap((r) => {
    const job = byId.get(r.job_id)
    return job ? [{ ...r, jobs: job, isNew: track && isNewMatch(job.created_at, seenAt ?? null) }] : []
  })
  return {
    data: out.slice(0, limit),
    error: null,
    newCount: out.filter((r) => r.isNew).length,
  }
}

/**
 * A match is new when its job was posted after the seeker last looked.
 *
 * ponytail: keyed on `jobs.created_at`, because nothing records when a job went live and
 * `match_scores.calculated_at` is rewritten by every nightly rescore. A job created as a draft
 * and published after the seeker looked is missed. Add `jobs.published_at` if that bites.
 */
export function isNewMatch(jobCreatedAt: string | undefined, seenAt: string | null): boolean {
  if (seenAt === null) return true
  if (!jobCreatedAt) return false
  return Date.parse(jobCreatedAt) > Date.parse(seenAt)
}
