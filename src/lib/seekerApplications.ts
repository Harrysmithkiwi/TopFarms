import { track } from '@vercel/analytics'
import { supabase } from '@/lib/supabase'

export type ApplyResult = 'applied' | 'already_applied'

/**
 * The one way a worker applies, from Find work or from a job page. It used to be written twice,
 * and only the job page recorded apply_submit, so the funnel missed every apply made from a
 * search card. Upsert so re-applying after a withdrawal reactivates the same row
 * (UNIQUE (job_id, seeker_id) otherwise blocks the insert forever). Any error other than a
 * duplicate is thrown to the caller, which owns the wording.
 */
export async function applyToJob(
  jobId: string,
  seekerId: string,
  coverNote: string,
): Promise<ApplyResult> {
  const { error } = await supabase
    .from('applications')
    .upsert(
      { job_id: jobId, seeker_id: seekerId, cover_note: coverNote || null, status: 'applied' },
      { onConflict: 'job_id,seeker_id' },
    )
  if (error?.code === '23505') return 'already_applied'
  if (error) throw error
  track('apply_submit', { jobId })
  return 'applied'
}
