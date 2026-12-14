// Executes src/lib/seekerApplications.ts against a stubbed supabase client. Applying from Find
// work and from the job page were two hand-written upserts; only the job page recorded
// apply_submit, so the pilot funnel undercounted every apply made from the search card.

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { execSync } from 'node:child_process'

const { upsert, from, track } = vi.hoisted(() => {
  const upsert = vi.fn()
  return { upsert, from: vi.fn(() => ({ upsert })), track: vi.fn() }
})
vi.mock('@/lib/supabase', () => ({ supabase: { from } }))
vi.mock('@vercel/analytics', () => ({ track }))

import { applyToJob } from '@/lib/seekerApplications'

beforeEach(() => vi.clearAllMocks())

describe('applyToJob', () => {
  it('upserts over a withdrawn row and records apply_submit', async () => {
    upsert.mockResolvedValue({ error: null })
    await expect(applyToJob('job-1', 'seeker-1', '')).resolves.toBe('applied')
    expect(from).toHaveBeenCalledWith('applications')
    expect(upsert).toHaveBeenCalledWith(
      { job_id: 'job-1', seeker_id: 'seeker-1', cover_note: null, status: 'applied' },
      { onConflict: 'job_id,seeker_id' },
    )
    expect(track).toHaveBeenCalledWith('apply_submit', { jobId: 'job-1' })
  })

  it('reports a duplicate as already applied, without counting it', async () => {
    upsert.mockResolvedValue({ error: { code: '23505', message: 'dup' } })
    await expect(applyToJob('job-1', 'seeker-1', 'hi')).resolves.toBe('already_applied')
    expect(track).not.toHaveBeenCalled()
  })

  it('throws any other error to the caller', async () => {
    upsert.mockResolvedValue({ error: { code: '42501', message: 'denied' } })
    await expect(applyToJob('job-1', 'seeker-1', 'hi')).rejects.toBeTruthy()
    expect(track).not.toHaveBeenCalled()
  })
})

describe('no page writes an application itself', () => {
  it('the applications upsert lives only in lib/seekerApplications', () => {
    // Files that both name the applications table and upsert. Prettier splits the chain over
    // lines, so a one-line pattern would match nothing and pass vacuously.
    const hits = execSync(
      `git grep -l --untracked --all-match -e "from('applications')" -e "\\.upsert(" -- src`,
      { encoding: 'utf8' },
    )
    expect(hits.trim().split('\n')).toEqual(['src/lib/seekerApplications.ts'])
  })
})
