import { supabase } from '@/lib/supabase'

/** What the copy carries: the columns 117 grants the client for INSERT on jobs, less status and
 *  start_date (a copy is a draft, and the old start date is stale). An allowlist, not a strip
 *  list: 122 added filled_at with no client grant, and a column-level grant is checked for
 *  every column the insert names, null or not, so `select('*')` minus a few keys stopped working
 *  the day a server-only column arrived. tests/post-it-again.test.tsx reads 117 to hold this. */
export const COPY_COLUMNS = [
  'employer_id', 'source', 'title', 'sector', 'role_type', 'contract_type', 'region',
  'shed_type', 'herd_size_min', 'herd_size_max', 'visa_sponsorship', 'couples_welcome', 'accommodation',
  'salary_min', 'salary_max', 'pay_unit', 'benefits',
  'description_overview', 'description_daytoday', 'description_offer', 'description_ideal',
  'breed', 'milking_frequency', 'calving_system', 'farm_area_ha', 'nearest_town', 'distance_from_town_km',
  'min_dairy_experience', 'seniority_level', 'qualifications', 'visa_requirements', 'pay_frequency',
  'on_call_allowance', 'hours_min', 'hours_max', 'weekend_roster',
] as const

type DbError = { code?: string; message?: string }

export type CopyResult =
  | { ok: true; id: string; skillsCopied: boolean }
  | { ok: false; error: DbError | null }

/**
 * Copies a listing into a new draft, skills included. `repost` (Post it again, on an expired or
 * filled listing) keeps the title; a duplicate of a live listing gets " (copy)" so the two can
 * be told apart. Expired -> active is refused by 124, so this is how a listing comes back.
 */
export async function copyJobAsDraft(jobId: string, repost: boolean): Promise<CopyResult> {
  const { data: src, error } = await supabase
    .from('jobs')
    .select(COPY_COLUMNS.join(', '))
    .eq('id', jobId)
    .single()
  if (error || !src) return { ok: false, error }

  // Pick, never spread: only granted columns reach the insert, whatever the read returned.
  const row = src as unknown as Record<string, unknown>
  const copy = Object.fromEntries(COPY_COLUMNS.map((c) => [c, row[c]]))
  const title = String(row.title ?? '')

  const { data: dup, error: insertError } = await supabase
    .from('jobs')
    .insert({
      ...copy,
      // Cut the title, not the suffix: the column holds 100 and " (copy)" is 7.
      title: repost ? title : `${title.slice(0, 93)} (copy)`,
      status: 'draft',
    })
    .select('id')
    .single()
  if (insertError || !dup) return { ok: false, error: insertError }

  // Skills come across so step 3 arrives filled. The draft already exists, so a failure here
  // doesn't undo it; the caller says the skills need adding again.
  const { data: skills, error: readError } = await supabase
    .from('job_skills')
    .select('skill_id, requirement_level')
    .eq('job_id', jobId)
  let skillsError = readError
  if (!readError && skills && skills.length > 0) {
    ;({ error: skillsError } = await supabase
      .from('job_skills')
      .insert(skills.map((s) => ({ ...s, job_id: dup.id }))))
  }
  if (skillsError) console.error('copy job: skills', skillsError)

  return { ok: true, id: dup.id, skillsCopied: !skillsError }
}
