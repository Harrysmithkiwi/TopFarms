// "New matches" on the seeker dashboard: matches on live jobs posted since the seeker last
// looked (seeker_profiles.matches_seen_at, migration 121). The count runs over every match, not
// just the five the strip shows.
import { describe, it, expect, vi, beforeEach } from 'vitest'

const h = vi.hoisted(() => ({
  bands: [] as unknown[],
  jobs: [] as unknown[],
  selected: '' as string,
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async () => ({ data: h.bands, error: null }),
    from: () => {
      const c = {
        select: (cols: string) => ((h.selected = cols), c),
        in: () => c,
        eq: async () => ({ data: h.jobs, error: null }),
      }
      return c
    },
  },
}))

import { fetchMyTopMatches, isNewMatch } from '@/lib/seekerMatches'

const SEEN = '2026-12-10T00:00:00.000Z'
const band = (job_id: string) => ({ job_id, band: 'good', dimensions: {}, blockers: [], has_explanation: false })
const job = (id: string, created_at: string) => ({ id, title: id, created_at })

beforeEach(() => {
  // seven matches, best first; three on jobs posted after SEEN, one of them outside the top five
  h.bands = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(band)
  h.jobs = [
    job('a', '2026-12-11T00:00:00Z'),
    job('b', '2026-12-01T00:00:00Z'),
    job('c', '2026-12-12T00:00:00Z'),
    job('d', '2026-11-01T00:00:00Z'),
    job('e', '2026-11-02T00:00:00Z'),
    job('f', '2026-11-03T00:00:00Z'),
    job('g', '2026-12-13T00:00:00Z'),
  ]
})

describe('isNewMatch', () => {
  it('is new only when the job was posted after the seeker last looked', () => {
    expect(isNewMatch('2026-12-11T00:00:00Z', SEEN)).toBe(true)
    expect(isNewMatch('2026-12-09T00:00:00Z', SEEN)).toBe(false)
    expect(isNewMatch(undefined, SEEN)).toBe(false)
  })
  it('treats never-looked as all new', () => {
    expect(isNewMatch('2020-01-01T00:00:00Z', null)).toBe(true)
  })
})

describe('fetchMyTopMatches with seenAt', () => {
  it('counts new matches across all matches and marks the shown rows', async () => {
    const r = await fetchMyTopMatches<{ id: string }>('id, title', 5, SEEN)
    expect(h.selected).toBe('id, title, created_at')
    expect(r.newCount).toBe(3)
    expect(r.data!.map((x) => [x.job_id, x.isNew])).toEqual([
      ['a', true],
      ['b', false],
      ['c', true],
      ['d', false],
      ['e', false],
    ])
    // workers never see a number: rows carry the band word only
    expect(JSON.stringify(r.data)).not.toMatch(/score/)
  })
  it('tracks nothing when no seenAt is passed (other callers unchanged)', async () => {
    const r = await fetchMyTopMatches<{ id: string }>('id, title', 5)
    expect(h.selected).toBe('id, title')
    expect(r.newCount).toBe(0)
    expect(r.data!.every((x) => !x.isNew)).toBe(true)
  })
})
