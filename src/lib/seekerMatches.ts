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
): Promise<{ data: (SeekerMatch & { jobs: J })[] | null; error: unknown }> {
  const { data, error } = await supabase.rpc('get_my_match_bands', { p_job_ids: null })
  if (error) return { data: null, error }
  const rows = (data ?? []) as SeekerMatch[]
  if (rows.length === 0) return { data: [], error: null }

  const { data: jobs, error: jobsError } = await supabase
    .from('jobs')
    .select(jobSelect)
    .in(
      'id',
      rows.map((r) => r.job_id),
    )
    .eq('status', 'active')
  if (jobsError) return { data: null, error: jobsError }

  const byId = new Map(((jobs ?? []) as unknown as J[]).map((j) => [j.id, j]))
  const out = rows.flatMap((r) => {
    const job = byId.get(r.job_id)
    return job ? [{ ...r, jobs: job }] : []
  })
  return { data: out.slice(0, limit), error: null }
}
