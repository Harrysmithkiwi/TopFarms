import { describe, it, expect } from 'vitest'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// The trust ladder had three copies with two rules (architecture review, 2026-12-14). The tested
// copy fed only the employer's own dashboard; workers saw the job pages' copies, which still
// required phone, so every farm read "Basic" to workers while its own dashboard said "Verified".
// One module now owns the rule: this guard fails if a second copy appears.

const grep = (pattern: string) =>
  execSync(`git grep -l --untracked -E "${pattern}" -- src`, { encoding: 'utf8' }).trim().split('\n')

describe('the trust ladder has one home', () => {
  it('computeTrustLevel is defined only in src/lib/trust.ts', () => {
    expect(grep('function computeTrustLevel|const computeTrustLevel')).toEqual(['src/lib/trust.ts'])
  })

  it.each(['src/pages/jobs/JobDetail.tsx', 'src/pages/jobs/JobSearch.tsx'])(
    '%s takes the rule from lib/trust',
    (file) => {
      expect(readFileSync(file, 'utf8')).toMatch(/from '@\/lib\/trust'/)
    },
  )
})
