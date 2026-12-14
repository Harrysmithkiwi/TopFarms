import { describe, expect, it } from 'vitest'
import { calculatePlacementFee as clientFee, PLACEMENT_FEE_TIERS } from '@/types/domain'
import {
  calculatePlacementFee as serverFee,
  PLACEMENT_FEE_AMOUNTS,
} from '../supabase/functions/_shared/pricing.ts'

// THE test supabase/functions/_shared/pricing.ts names as its drift guard.
//
// The placement fee is the entire revenue model (directive 1.19). The server derivation is
// what gets invoiced; the browser copy is what the employer is quoted. If they drift, we quote
// a price we will not invoice.
//
// Ruling A2 (2026-12-13): this compares RESULTS over a table of inputs, not source text. The
// old version regex-matched the server file, which passed any refactor that kept the strings
// and failed any that kept the behaviour. The server module's only URL import is `import type`,
// which the transform erases, so vitest can import it directly.

type Unit = 'year' | 'hour'
type Row = [min: number | null, max: number | null, title: string, unit: Unit, amount: number]

const CASES: Row[] = [
  // Salary bands and their edges
  [40000, 50000, 'Farm Hand', 'year', 20000],
  [54999, 54999, 'Farm Hand', 'year', 20000],
  [55000, 55000, 'Farm Hand', 'year', 40000],
  [79999, 79999, 'Farm Hand', 'year', 40000],
  [80000, 80000, 'Farm Hand', 'year', 80000],
  [120000, 120000, 'Farm Hand', 'year', 80000],
  // Missing salary is the cheapest band (casual only: migration 122 requires salary_min otherwise)
  [null, null, 'Farm Hand', 'year', 20000],
  // Q1: a single figure counts as itself, not half of itself
  [90000, null, 'Farm Hand', 'year', 80000],
  [null, 90000, 'Farm Hand', 'year', 80000],
  [60000, null, 'Farm Hand', 'year', 40000],
  // Title bumps: up one band, case-insensitive, never past the top
  [30000, 30000, 'Farm Manager', 'year', 40000],
  [30000, 30000, 'Head Stockman', 'year', 40000],
  [30000, 30000, 'SENIOR Farm Hand', 'year', 40000],
  [30000, 30000, 'Calving Supervisor', 'year', 40000],
  [60000, 75000, 'Assistant Manager', 'year', 80000],
  [120000, 120000, 'Senior Manager', 'year', 80000],
  // Hourly (Q44): always the $200 band, whatever the figure, and the title bump still applies.
  // 90000 an hour is nonsense, which is the point: it proves the band ignores the figure.
  [28, 32, 'Relief Milker', 'hour', 20000],
  [90000, 90000, 'Relief Milker', 'hour', 20000],
  [null, null, 'Relief Milker', 'hour', 20000],
  [28, 32, 'Relief Farm Manager', 'hour', 40000],
  [90000, 90000, 'Senior Relief Milker', 'hour', 40000],
]

describe('placement fee: client quote matches server invoice', () => {
  it('the tier amounts are the same table on both sides', () => {
    for (const [tier, info] of Object.entries(PLACEMENT_FEE_TIERS)) {
      expect(PLACEMENT_FEE_AMOUNTS[tier as keyof typeof PLACEMENT_FEE_AMOUNTS]).toBe(info.amount)
    }
    expect(Object.keys(PLACEMENT_FEE_AMOUNTS).sort()).toEqual(
      Object.keys(PLACEMENT_FEE_TIERS).sort(),
    )
  })

  it.each(CASES)('%s–%s %s (%s) → %s cents, on both sides', (min, max, title, unit, amount) => {
    const client = clientFee(min, max, title, unit)
    const server = serverFee(min, max, title, unit)
    expect(server).toEqual({ tier: client.tier, amount: client.amount })
    expect(client.amount).toBe(amount)
  })
})
