// Migration 123 (Harry's ruling Q3): a worker outside the job's region and its neighbours who has
// not said they will move tops out at Possible, and a blank field pays 40% of its points, not 60%.
//
// Proven on prod in a rolled-back transaction 2026-12-14 (LEDGER row 123): a Northland Farm Hand
// against a sparse Canterbury dairy Farm Hand job went 62 (Good) -> 51 (Possible); a full
// Northland profile against a full Canterbury job 79 (Good) -> 59 (Possible, capped).
//
// CI cannot reach the database, so these are text checks on the migration, the same as
// match-scoring-v3.test.tsx does for 093.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(__dirname, '..')
const read = (f: string) => readFileSync(resolve(ROOT, 'supabase/migrations', f), 'utf8')
const sql123 = read('123_match_distance_cap.sql')

function body(sql: string): string {
  const start = sql.indexOf('CREATE OR REPLACE FUNCTION public.compute_match_score')
  expect(start).toBeGreaterThan(-1)
  const a = sql.indexOf('$function$', start) + '$function$'.length
  return sql.slice(a, sql.indexOf('$function$', a))
}
const b123 = body(sql123)

describe('123: blank fields count for less', () => {
  it('pays 40% of a dimension when either side leaves it blank', () => {
    expect(b123).toMatch(/v_neutral constant numeric := 0\.4;/)
    // All ten blank branches go through the one constant; none still pays 60%.
    expect(b123.match(/\* v_neutral;/g)).toHaveLength(10)
    expect(b123).not.toMatch(/\* 0\.6;/)
  })

  it('leaves the preferred-skills weight alone (it is not a blank branch)', () => {
    expect(b123).toMatch(/15\.0 \* 0\.6 \* v_matched_preferred/)
  })
})

describe('123: a far worker who will not move tops out at Possible', () => {
  it('caps at 59, one under the Good cut-off in match_band', () => {
    expect(b123).toMatch(/v_total := LEAST\(v_total, 59\);/)
    expect(read('109_seeker_match_bands.sql')).toMatch(/>= 60 THEN 'good'/)
  })

  it('fires only when both regions are known and location scored nothing', () => {
    // v_location is 0 exactly when the regions differ, are not neighbours, and
    // open_to_relocate is not true. A blank region is unknown, not far.
    expect(b123).toMatch(
      /IF v_seeker\.region IS NOT NULL AND v_job\.region IS NOT NULL AND v_location = 0\s+AND NOT \(v_seeker\.region = ANY\(public\.get_adjacent_regions\(v_job\.region\)\)\) THEN/,
    )
  })

  it('counts a neighbour from either side (the adjacency table is one-way for Auckland)', () => {
    expect(b123).toMatch(/v_seeker\.region = ANY\(public\.get_adjacent_regions\(v_job\.region\)\)/)
  })

  it('applies the cap after the gates, so a blocked pair stays blocked', () => {
    expect(b123.indexOf('LEAST(v_total, 59)')).toBeGreaterThan(
      b123.indexOf('v_total := LEAST(100, GREATEST(0, ROUND(v_raw * v_multiplier)::int));'),
    )
  })

  it('records the cap in _meta, not as a gate (a capped pair is still matched)', () => {
    expect(b123).toMatch(/'distance_capped', v_distance_capped/)
    expect(b123).toMatch(
      /'gates', jsonb_build_object\('visa', v_gate_visa, 'terms', v_gate_terms,\s+'accommodation', v_gate_accom, 'sector', v_gate_sector\)/,
    )
  })
})

describe('123 changes nothing else', () => {
  it('is 115 plus the neutral constant and the cap, line for line', () => {
    const undone = b123
      .replace(/\* v_neutral;/g, '* 0.6;')
      .replace(/ {2}-- 123 \(Q3\): a side left blank[^\n]*\n {2}v_neutral[^\n]*\n {2}v_distance_capped[^\n]*\n/, '')
      .replace(/\n {2}-- 123 \(Q3\): both regions known[\s\S]*? {2}END IF;\n/, '')
      .replace(",\n                                  'distance_capped', v_distance_capped)", ')')
    expect(undone).toBe(body(read('115_jobs_pay_unit.sql')))
  })

  it('keeps the hard blocks at their multipliers', () => {
    for (const line of [
      'IF v_gate_visa   THEN v_multiplier := v_multiplier * 0.15;',
      'IF v_gate_terms  THEN v_multiplier := v_multiplier * 0.40;',
      'IF v_gate_accom  THEN v_multiplier := v_multiplier * 0.25;',
      'IF v_gate_sector THEN v_multiplier := v_multiplier * 0.35;',
    ]) expect(b123).toContain(line)
  })

  it('keeps the 080 ACL: postgres and service_role only', () => {
    expect(sql123).toMatch(/SECURITY DEFINER\s+SET search_path TO 'public'/)
    expect(sql123).toMatch(
      /REVOKE ALL ON FUNCTION public\.compute_match_score\(uuid, uuid\) FROM PUBLIC, anon, authenticated;/,
    )
    expect(sql123).toMatch(/GRANT EXECUTE ON FUNCTION public\.compute_match_score\(uuid, uuid\) TO service_role;/)
    expect(sql123).not.toMatch(/GRANT[^;]*compute_match_score[^;]*TO[^;]*authenticated/)
  })
})
