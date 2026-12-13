// Migrations 117 and 118 (security review 2026-12-14): the client roles write only named
// columns on the tables they write, and nothing on the rest. A later migration that grants INSERT, UPDATE or ALL on
// one of them table-wide to anon or authenticated (or on ALL TABLES IN SCHEMA public) brings
// the forgeries back, so it fails here. Text check: CI cannot reach the database.

import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const DIR = resolve(__dirname, '..', 'supabase/migrations')
const TABLES_117 = ['applications', 'employer_profiles', 'jobs', 'seeker_documents']
// 118: column-scoped (client writes these) ...
const SCOPED_118 = [
  'seeker_profiles', 'seeker_contacts', 'saved_jobs', 'saved_searches', 'job_skills', 'training_demand',
]
// ... no client write at all ...
const REVOKED_118 = [
  'seeker_skills', 'user_roles', 'employer_verifications', 'match_scores',
  'listing_fees', 'placement_fees', 'analytics_events', 'skills',
]
// ... and closed to clients entirely, reads included.
const CLOSED_118 = ['message_threads', 'messages']
const TABLES = [...TABLES_117, ...SCOPED_118, ...REVOKED_118, ...CLOSED_118]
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

describe('column-scoped client writes (117, 118)', () => {
  it('117 is on disk and revokes table-wide INSERT and UPDATE on all four tables', () => {
    const f = files.find((x) => x.startsWith(`${FROM}_`))
    expect(f, '117 migration missing').toBeDefined()
    const sql = readFileSync(resolve(DIR, f!), 'utf8')
    for (const t of TABLES_117) {
      expect(sql).toMatch(
        new RegExp(`REVOKE INSERT, UPDATE ON public\\.${t} FROM anon, authenticated;`),
      )
      expect(sql).toMatch(
        new RegExp(`GRANT [^;]*\\(\\s*[a-z_]+[^;]*ON public\\.${t} TO authenticated`),
      )
    }
  })

  it('118 is on disk, scopes the seeker tables and closes the rest', () => {
    const f = files.find((x) => x.startsWith('118_'))
    expect(f, '118 migration missing').toBeDefined()
    const stmts = statements(readFileSync(resolve(DIR, f!), 'utf8'))
    const revokes = (t: string, privs: RegExp) =>
      stmts.some(
        (s) =>
          privs.test(s) &&
          new RegExp(`^REVOKE .+ ON (.+, )?public\\.${t}(,| ).*FROM anon, authenticated$`).test(s),
      )
    for (const t of [...SCOPED_118, ...REVOKED_118]) {
      expect(revokes(t, /^REVOKE INSERT, UPDATE ON /), `${t}: REVOKE INSERT, UPDATE missing`).toBe(true)
    }
    for (const t of SCOPED_118) {
      expect(stmts.some((s) => new RegExp(`^GRANT .*\\(.*ON public\\.${t} TO authenticated$`).test(s))).toBe(true)
    }
    for (const t of REVOKED_118) {
      expect(stmts.some((s) => /^GRANT /.test(s) && s.includes(`public.${t} `))).toBe(false)
    }
    for (const t of CLOSED_118) {
      expect(revokes(t, /^REVOKE ALL ON /), `${t}: REVOKE ALL missing`).toBe(true)
      expect(stmts.some((s) => /^GRANT /.test(s) && s.includes(`public.${t}`))).toBe(false)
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

  it('no migration from 118 on grants anything on the message tables to a client role', () => {
    const offenders = files
      .filter((f) => parseInt(f.slice(0, 3), 10) >= 118)
      .flatMap((f) =>
        statements(readFileSync(resolve(DIR, f), 'utf8'))
          .filter(
            (s) =>
              /^GRANT /i.test(s) &&
              /\bTO\b.*\b(anon|authenticated|public)\b/i.test(s) &&
              (CLOSED_118.some((t) => new RegExp(`public\\.${t}\\b`).test(s)) ||
                /ALL TABLES IN SCHEMA public/i.test(s)),
          )
          .map((s) => `${f}: ${s}`),
      )
    expect(offenders, 'message_threads and messages are closed to clients (118)').toEqual([])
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
    expect(tableWideGrants('GRANT INSERT ON public.seeker_profiles TO authenticated;')).toHaveLength(1)
    expect(tableWideGrants('GRANT ALL ON public.messages TO authenticated;')).toHaveLength(1)
  })
})
