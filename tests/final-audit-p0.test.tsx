import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// The three P0s the final independent audit found (audit/final.md F-01..F-03), plus F-05/F-06.
const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf-8')

describe('final audit P0s stay fixed', () => {
  it('F-01: the job-card focus ring is drawn on the stretched ::after, not the clipped button', () => {
    const s = read('src/components/ui/SearchJobCard.tsx')
    expect(s).toMatch(/focus-visible:after:ring-2/)
    expect(s).not.toMatch(/focus:outline-none focus-visible:ring-2/)
  })

  it('F-02: job attribute chips are the meta family only', () => {
    const s = read('src/components/ui/SearchJobCard.tsx')
    const tags = [...s.matchAll(/<Tag[^>]*variant="(\w+)"/g)].map((m) => m[1])
    expect(tags.length).toBeGreaterThan(0)
    expect(tags.filter((v) => v !== 'grey')).toEqual([])
  })

  it('F-03: the applicant documents skeleton is announced', () => {
    const s = read('src/components/ui/ApplicantDocuments.tsx')
    expect(s).toMatch(/role="status"[\s\S]{0,120}Loading documents/)
  })

  it('F-05: the saved bookmark is never amber', () => {
    for (const f of ['src/components/ui/SearchJobCard.tsx', 'src/components/ui/JobDetailSidebar.tsx']) {
      expect(read(f)).not.toMatch(/fill-warn/)
    }
  })

  it('F-06: a worker reads their own blockers in second person', () => {
    expect(read('src/components/ui/MatchBreakdown.tsx')).toMatch(/You need housing/)
  })
})
