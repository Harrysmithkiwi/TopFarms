// Migration 117 (security review 2026-12-14, B1-B3, P1, P2): the client roles write only
// named columns on these four tables. A later migration that grants INSERT, UPDATE or ALL on
// one of them table-wide to anon or authenticated (or on ALL TABLES IN SCHEMA public) brings
// the forgeries back, so it fails here. Text check: CI cannot reach the database.

import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const DIR = resolve(__dirname, '..', 'supabase/migrations')
const TABLES = ['applications', 'employer_profiles', 'jobs', 'seeker_documents']
const FROM = 117

const files = readdirSync(DIR)
  .filter((f) => /^\d{3}_.*\.sql$/.test(f) && parseInt(f.slice(0, 3), 10) >= FROM)
  .sort()

// Statements without comments, so a commented-out GRANT is not counted.
function statements(sql: string): string[] {
  return sql
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.replace(/\s+/g, ' ').trim())
}

// A privilege list is table-wide when INSERT, UPDATE or ALL appears without a "(columns)".
const TABLE_WIDE = /\b(INSERT|UPDATE|ALL(?: PRIVILEGES)?)\b(?!\s*\()/i

function tableWideGrants(sql: string): string[] {
  return statements(sql).filter((s) => {
    const m = s.match(/^GRANT (.+?) ON (?:TABLE )?(.+?) TO (.+)$/i)
    if (!m) return false
    const [, privs, target, grantees] = m
    if (!/\b(anon|authenticated|public)\b/i.test(grantees)) return false
    if (!TABLE_WIDE.test(privs)) return false
    if (/ALL TABLES IN SCHEMA public/i.test(target)) return true
    return target
      .split(',')
      .map((t) => t.trim().replace(/^public\./i, ''))
      .some((t) => TABLES.includes(t))
  })
}

describe('column-scoped client writes (117)', () => {
  it('117 is on disk and revokes table-wide INSERT and UPDATE on all four tables', () => {
    const f = files.find((x) => x.startsWith(`${FROM}_`))
    expect(f, '117 migration missing').toBeDefined()
    const sql = readFileSync(resolve(DIR, f!), 'utf8')
    for (const t of TABLES) {
      expect(sql).toMatch(
        new RegExp(`REVOKE INSERT, UPDATE ON public\\.${t} FROM anon, authenticated;`),
      )
      expect(sql).toMatch(
        new RegExp(`GRANT [^;]*\\(\\s*[a-z_]+[^;]*ON public\\.${t} TO authenticated`),
      )
    }
  })

  it('no migration from 117 on grants table-wide INSERT, UPDATE or ALL to a client role', () => {
    const offenders = files.flatMap((f) =>
      tableWideGrants(readFileSync(resolve(DIR, f), 'utf8')).map((s) => `${f}: ${s}`),
    )
    expect(
      offenders,
      'Grant the columns the client writes instead, e.g. GRANT UPDATE (col) ON public.jobs TO authenticated',
    ).toEqual([])
  })

  it('the detector catches the shapes it guards against', () => {
    expect(tableWideGrants('GRANT UPDATE ON public.jobs TO authenticated;')).toHaveLength(1)
    expect(
      tableWideGrants('GRANT ALL ON TABLE public.applications TO anon, authenticated;'),
    ).toHaveLength(1)
    expect(
      tableWideGrants('GRANT SELECT, INSERT ON public.seeker_documents TO authenticated;'),
    ).toHaveLength(1)
    expect(
      tableWideGrants('GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;'),
    ).toHaveLength(1)
    expect(tableWideGrants('GRANT UPDATE (title) ON public.jobs TO authenticated;')).toHaveLength(0)
    expect(tableWideGrants('GRANT SELECT ON public.jobs TO anon;')).toHaveLength(0)
    expect(tableWideGrants('GRANT UPDATE ON public.jobs TO service_role;')).toHaveLength(0)
    expect(tableWideGrants('-- GRANT UPDATE ON public.jobs TO authenticated;')).toHaveLength(0)
  })
})
