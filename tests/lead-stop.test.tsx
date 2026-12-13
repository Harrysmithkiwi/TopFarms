import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// L-15 · STOP and the do-not-contact list (Q36, Q39, Q40, Q46, Q57).
//
// The behaviour is SQL (migration 114) and CI has no database. It was run end to end against
// a throwaway local Postgres 17: STOP deletes the lead and its staging capture, stores only
// sha256 keys, logs no name, and _lead_intake then refuses a hashed email, a hashed Facebook
// profile URL and a re-harvested ad URL, with an unrelated control still inserted. What this
// file holds is the shape that makes those results true, so it cannot quietly regress.

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8')
const SQL = read('supabase/migrations/114_lead_stop_hashed.sql')
const LEAD_INTAKE_FN = read('supabase/functions/lead-intake/index.ts')
const LEAD_HARVEST_FN = read('supabase/functions/lead-harvest/index.ts')

function fnBody(name: string): string {
  const i = SQL.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`)
  expect(i, `${name} not defined in 114`).toBeGreaterThan(-1)
  const rest = SQL.slice(i)
  return rest.slice(0, rest.search(/\n\$(function)?\$;/))
}

describe('114 — only hashes are stored', () => {
  it('a CHECK refuses any plaintext key', () => {
    expect(SQL).toMatch(/CHECK \(fingerprint ~ '\^\[0-9a-f\]\{64\}\$'\)/)
  })

  it('existing plaintext keys are re-keyed as sha256 of themselves before the CHECK', () => {
    const update = SQL.indexOf("SET fingerprint = encode(extensions.digest(fingerprint, 'sha256'), 'hex')")
    expect(update).toBeGreaterThan(-1)
    expect(update).toBeLessThan(SQL.indexOf('ADD CONSTRAINT lead_suppression_fingerprint_is_sha256'))
  })

  it('the key set covers hashed email and hashed Facebook profile URL', () => {
    const contact = fnBody('_lead_contact_keys')
    expect(contact).toMatch(/'email:' \|\| lower\(btrim\(p_structured->'contact'->>'email'\)\)/)
    expect(contact).toMatch(/'email:' \|\| lower\(btrim\(p_structured->>'application_email'\)\)/)
    expect(contact).toMatch(/'fb:' \|\| public\._lead_fb_profile\(p_structured->'contact'->>'url'\)/)
    expect(fnBody('_lead_identity_keys')).toMatch(/\|\| public\._lead_contact_keys\(p_structured\)/)
    // Every key goes through the hash, and blanks never become one.
    expect(fnBody('_lead_hash')).toMatch(/nullif\(btrim\(p\), ''\) IS NULL THEN NULL/)
  })
})

describe('114 — STOP deletes and keeps no name', () => {
  const stop = fnBody('admin_lead_stop')

  it('is admin-gated', () => {
    expect(stop).toMatch(/PERFORM public\._admin_gate\(\)/)
  })

  it('deletes the lead and the matching staging rows', () => {
    expect(stop).toMatch(/DELETE FROM public\.leads/)
    expect(stop).toMatch(/DELETE FROM public\.lead_staging/)
    expect(stop).toMatch(/INSERT INTO public\.lead_suppression/)
  })

  it('deletes on contact keys only, never on name, body or ref', () => {
    // Prod 2026-12-13: name keys and source_refs repeat across different people (multi-lead
    // pastes, same-named farms). A delete driven by them removes people who never said STOP.
    const hop = stop.slice(stop.indexOf('One hop'), stop.indexOf('INSERT INTO public.lead_suppression'))
    expect(hop).toMatch(/_lead_contact_keys\(st\.structured\) && v_contact/)
    expect(hop).toMatch(/_lead_row_contact_keys\(l\) && v_contact/)
    expect(hop).not.toMatch(/_lead_identity_keys|_lead_row_keys/)
    expect(stop).toMatch(/DELETE FROM public\.lead_staging WHERE id = ANY \(v_staging_ids\)/)
  })

  it('a job title is not a name key', () => {
    expect(fnBody('_lead_identity_keys')).toMatch(/lower\(btrim\(n\)\) IS DISTINCT FROM lower\(btrim\(r\)\)/)
  })

  it('writes no display_name or key into the audit log', () => {
    const audit = stop.slice(stop.indexOf('INSERT INTO public.admin_audit_log'))
    expect(audit).not.toMatch(/display_name|v_keys\)|'key'/)
    expect(audit).toMatch(/leads_deleted/)
  })

  it('the 087 entry point now runs STOP rather than keeping the row', () => {
    expect(fnBody('admin_lead_suppress')).toMatch(/RETURN public\.admin_lead_stop\(p_lead_id, NULL\)/)
  })
})

describe('the Facebook import and lead harvest skip a hashed address', () => {
  it('_lead_intake refuses on any identity key, before it inserts', () => {
    const intake = fnBody('_lead_intake')
    const check = intake.indexOf(
      'WHERE s.fingerprint = ANY (public._lead_identity_keys(p_structured, p_raw_excerpt, p_source_ref))',
    )
    expect(check).toBeGreaterThan(-1)
    expect(intake.indexOf('INSERT INTO lead_staging')).toBeGreaterThan(check)
  })

  it('the Facebook import (lead-intake) has no path around _lead_intake', () => {
    expect(LEAD_INTAKE_FN).toMatch(/'fb_own_group', 'fb_manual_capture'/)
    expect(LEAD_INTAKE_FN).toMatch(/db\.rpc\('_lead_intake'/)
    expect(LEAD_INTAKE_FN).not.toMatch(/from\('lead_staging'\)\s*\.insert|from\('leads'\)\s*\.insert/)
  })

  it('lead harvest has no path around _lead_intake', () => {
    expect(LEAD_HARVEST_FN).toMatch(/db\.rpc\('_lead_intake'/)
    expect(LEAD_HARVEST_FN).not.toMatch(/from\('lead_staging'\)\s*\.insert|from\('leads'\)\s*\.insert/)
  })
})

// ── the button ──────────────────────────────────────────────────────────────────────────
const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: rpcMock } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { StopLeadControl } from '@/components/admin/StopLeadControl'

describe('Remove lead (STOP) button', () => {
  beforeEach(() => rpcMock.mockReset())

  it('confirms, then calls admin_lead_stop with the lead id', async () => {
    rpcMock.mockResolvedValue({ data: { stopped: true }, error: null })
    const onRemoved = vi.fn()
    render(<StopLeadControl leadId="lead-1" name="Ferniehurst Station" onRemoved={onRemoved} />)

    await userEvent.click(screen.getByRole('button', { name: 'Remove lead (STOP)' }))
    expect(rpcMock).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete and keep hash' }))

    await waitFor(() => expect(onRemoved).toHaveBeenCalled())
    expect(rpcMock).toHaveBeenCalledWith('admin_lead_stop', {
      p_lead_id: 'lead-1',
      p_staging_id: null,
    })
  })

  it('passes a staging id for a seeker, and shows the error without closing', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'Forbidden: admin role required' } })
    const onRemoved = vi.fn()
    render(<StopLeadControl stagingId="stg-1" name={null} onRemoved={onRemoved} />)

    await userEvent.click(screen.getByRole('button', { name: 'Remove lead (STOP)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete and keep hash' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Forbidden: admin role required')
    expect(rpcMock).toHaveBeenCalledWith('admin_lead_stop', {
      p_lead_id: null,
      p_staging_id: 'stg-1',
    })
    expect(onRemoved).not.toHaveBeenCalled()
  })
})
