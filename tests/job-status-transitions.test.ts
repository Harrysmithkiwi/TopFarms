import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// 124 makes the job listing state machine real, as data. The dashboard renders its buttons from
// JobCard's can* flags; any button the database refuses is a toast that says "Failed". This pins
// the two together, the way pipeline-transitions.test.ts pins VALID_TRANSITIONS to 097.

const SQL = readFileSync(
  join(process.cwd(), 'supabase/migrations/124_job_status_state_machine.sql'),
  'utf-8',
)
const CARD = readFileSync(join(process.cwd(), 'src/components/ui/JobCard.tsx'), 'utf-8')

function employerEdges(): string[] {
  const start = SQL.indexOf('INSERT INTO public.job_status_transitions (from_status, to_status, actor) VALUES')
  const block = SQL.slice(start, SQL.indexOf('ON CONFLICT DO NOTHING', start))
  return [...block.matchAll(/\('(\w+)',\s*'(\w+)',\s*'employer'\)/g)].map((m) => `${m[1]}->${m[2]}`)
}

function statusesFor(flag: string): string[] {
  const line = CARD.slice(CARD.indexOf(`const ${flag} =`), CARD.indexOf('\n  const', CARD.indexOf(`const ${flag} =`) + 1))
  return [...line.matchAll(/job\.status === '(\w+)'/g)].map((m) => m[1])
}

describe('124 — job listing transitions match the dashboard buttons', () => {
  const edges = employerEdges()

  it('seeds employer edges', () => {
    expect(edges.length).toBeGreaterThan(5)
  })

  it.each([
    ['canPause', 'paused'],
    ['canResume', 'active'],
    ['canMarkFilled', 'filled'],
  ])('every status that shows %s may move to %s', (flag, to) => {
    const froms = statusesFor(flag)
    expect(froms.length).toBeGreaterThan(0)
    for (const from of froms) expect(edges).toContain(`${from}->${to}`)
  })

  it('archive is allowed from every status but archived', () => {
    for (const from of ['draft', 'active', 'paused', 'filled', 'expired']) {
      expect(edges).toContain(`${from}->archived`)
    }
  })

  it('no client edge publishes, expires, or reopens', () => {
    expect(edges.filter((e) => e.endsWith('->expired'))).toEqual([])
    expect(edges).not.toContain('draft->active')
    for (const from of ['filled', 'expired', 'archived']) {
      expect(edges.filter((e) => e.startsWith(`${from}->`) && !e.endsWith('->archived') && !e.endsWith('->filled'))).toEqual([])
    }
  })

  it('a client insert must be a draft', () => {
    expect(SQL).toMatch(/TG_OP = 'INSERT'[\s\S]*NEW\.status IS DISTINCT FROM 'draft'/)
  })
})
