// L-10 · match band computed on the server.
//
// Product rule (v11-DIRECTIVE §1.4): employers see match scores; a worker never sees a score for
// themselves. Until L-10 the five seeker readers selected match_scores.total_score and breakdown
// points and turned them into words in the browser, so the number sat in the network payload.
// Now they call get_my_match_bands (migration 109), which returns words only.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { MatchBand } from '@/components/ui/MatchBand'
import { MatchBreakdown } from '@/components/ui/MatchBreakdown'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import type { JobListing, SeekerMatch } from '@/types/domain'

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8')

const SEEKER_READERS = [
  'src/pages/dashboard/SeekerDashboard.tsx',
  'src/pages/dashboard/seeker/MyApplications.tsx',
  'src/pages/jobs/JobSearch.tsx',
  'src/pages/jobs/JobDetail.tsx',
  'src/pages/onboarding/steps/SeekerStep7Complete.tsx',
  'src/lib/seekerMatches.ts',
]

/** Exported for the self-check below: does this source read match_scores or a score directly? */
function readsScores(src: string): string[] {
  const hits: string[] = []
  if (/from\(\s*['"]match_scores['"]\s*\)/.test(src)) hits.push("from('match_scores')")
  if (/total_score/.test(src)) hits.push('total_score')
  return hits
}

describe('L-10: no seeker reader touches match_scores or total_score', () => {
  it.each(SEEKER_READERS)('%s', (file) => {
    expect(readsScores(read(file))).toEqual([])
  })

  it('the guard catches the pre-L-10 shape', () => {
    // The query JobSearch shipped before L-10. If this stops matching, the guard above is vacuous.
    const before = ".from('match_scores')\n  .select('job_id, total_score, breakdown')"
    expect(readsScores(before)).toEqual(["from('match_scores')", 'total_score'])
  })

  it('every reader calls get_my_match_bands', () => {
    // MyApplications reads no match at all since the band left the application card; it
    // stays in SEEKER_READERS so the no-score guard above still covers it.
    const readers = SEEKER_READERS.filter((f) => !f.endsWith('MyApplications.tsx'))
    const callers = readers.filter((f) => read(f).includes('get_my_match_bands'))
    const viaHelper = readers.filter((f) => read(f).includes('fetchMyTopMatches'))
    expect(new Set([...callers, ...viaHelper]).size).toBe(readers.length)
  })

  it('the 80/60 band cut-offs live only in SQL', () => {
    const band = read('src/components/ui/MatchBand.tsx')
    expect(band).not.toMatch(/min:\s*(80|60)/)
    expect(band).not.toMatch(/>=\s*(80|60)/)
    const sql = read('supabase/migrations/109_seeker_match_bands.sql')
    expect(sql).toMatch(/p_total_score >= 80 THEN 'strong'/)
    expect(sql).toMatch(/p_total_score >= 60 THEN 'good'/)
  })
})

describe('migration 109 shape', () => {
  const sql = read('supabase/migrations/109_seeker_match_bands.sql')
  it('is a definer function scoped to the caller, granted to authenticated only', () => {
    expect(sql).toMatch(/SECURITY DEFINER/)
    expect(sql).toMatch(/SET search_path = ''/)
    expect(sql).toMatch(/sp\.user_id = auth\.uid\(\)/)
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION public\.get_my_match_bands\(uuid\[\]\) FROM PUBLIC, anon/)
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.get_my_match_bands\(uuid\[\]\) TO authenticated;/)
  })
  it('returns no numeric column', () => {
    const returns = sql.match(/RETURNS TABLE \(([\s\S]*?)\)\nLANGUAGE/)![1]
    expect(returns).not.toMatch(/\b(int|integer|numeric|smallint|real|double)\b/)
    expect(returns).not.toMatch(/total_score|explanation\s+text/)
  })
  it('does not drop the seeker policy (110 does, after the deploy)', () => {
    expect(sql).not.toMatch(/DROP POLICY/)
    const revoke = read('supabase/migrations/110_revoke_seeker_match_scores_select.sql')
    expect(revoke).toMatch(/APPLY AFTER THE L-10 DEPLOY \(Q43\)/)
    expect(revoke).toMatch(/DROP POLICY IF EXISTS "match_scores: seekers view own scores"/)
  })
})

const MATCH: SeekerMatch = {
  job_id: 'j1',
  band: 'good',
  dimensions: {
    role: 'strong',
    skills: 'partly',
    location: 'differs',
    contract: 'strong',
    accommodation: null,
  },
  blockers: ['visa'],
  has_explanation: false,
}

describe('seeker components render the words they are given', () => {
  it('MatchBand renders each band word', () => {
    const { rerender } = render(<MatchBand band="strong" />)
    expect(screen.getByText('Strong match')).toBeTruthy()
    rerender(<MatchBand band="good" />)
    expect(screen.getByText('Good match')).toBeTruthy()
    rerender(<MatchBand band="possible" />)
    expect(screen.getByText('Possible match')).toBeTruthy()
  })

  it('MatchBreakdown (worker) renders dimension words and blockers, no band and no digits', () => {
    const { container } = render(<MatchBreakdown match={MATCH} />)
    const text = container.textContent ?? ''
    // A worker never sees a band for themselves (STRATEGY.md § Vision).
    expect(text).not.toMatch(/Strong match|Good match|Possible match/)
    expect(text).toContain('Strong')
    expect(text).toContain('Partly')
    expect(text).toContain('Differs')
    expect(text).toContain('Different region') // the "differs" context line
    expect(text).toContain('This role does not offer visa sponsorship')
    expect(text).toContain('Not counted: this match predates the current model')
    expect(text).not.toMatch(/\d/)
  })

  it('ExpandableCardTabs My match tab shows the strongest words first', async () => {
    const job = { id: 'j1', title: 'Herd manager', description_overview: 'x' } as JobListing
    render(
      <MemoryRouter>
        <ExpandableCardTabs
          job={job}
          match={MATCH}
          isLoggedIn
          appliedStatus={null}
          onApply={async () => {}}
        />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'My match' }))
    const panel = await screen.findByRole('tabpanel')
    const text = panel.textContent ?? ''
    expect(text).not.toMatch(/Strong match|Good match|Possible match/)
    // Top three: the two strongs (role, terms) in weight order, then the partly (skills).
    expect(text.indexOf('Role')).toBeLessThan(text.indexOf('Terms'))
    expect(text.indexOf('Terms')).toBeLessThan(text.indexOf('Skills'))
    expect(text).not.toContain('Location')
    expect(text).not.toMatch(/\d/)
  })
})

describe('L-10: generate-match-explanation never returns its text to the seeker', () => {
  it('responds without the explanation body', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync('supabase/functions/generate-match-explanation/index.ts', 'utf8')
    expect(src).not.toMatch(/JSON\.stringify\(\{\s*explanation/)
  })
})
