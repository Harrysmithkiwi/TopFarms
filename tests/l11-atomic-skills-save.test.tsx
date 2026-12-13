// L-11 — the seeker skills step saves through one RPC (save_my_seeker_skills, migration
// 112) and never deletes or inserts seeker_skills rows from the client. The atomicity
// itself is a property of the SQL (one call = one transaction, no EXCEPTION handler);
// the static block at the bottom pins the parts of the migration that make it hold.

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const { rpcMock, fromMock, deleteMock, insertMock, toastError } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
  deleteMock: vi.fn(),
  insertMock: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: rpcMock, from: fromMock },
}))
vi.mock('sonner', () => ({ toast: { error: toastError, success: vi.fn() } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

// The real picker fetches the taxonomy; this stub only shows what is selected.
vi.mock('@/components/ui/SkillsPicker', () => ({
  SkillsPicker: ({ selectedSkills }: { selectedSkills: { skill_id: string; proficiency: string }[] }) => (
    <ul data-testid="selected">
      {selectedSkills.map((s) => (
        <li key={s.skill_id}>{`${s.skill_id}:${s.proficiency}`}</li>
      ))}
    </ul>
  ),
}))

import { SeekerStep4Skills } from '@/pages/onboarding/steps/SeekerStep4Skills'

const EXISTING = [
  { skill_id: 'skill-a', proficiency: 'advanced' },
  { skill_id: 'skill-b', proficiency: 'basic' },
]

beforeEach(() => {
  rpcMock.mockReset()
  fromMock.mockReset()
  deleteMock.mockReset()
  insertMock.mockReset()
  toastError.mockReset()
  fromMock.mockImplementation(() => ({
    select: () => ({ eq: () => Promise.resolve({ data: EXISTING, error: null }) }),
    delete: deleteMock,
    insert: insertMock,
  }))
})

async function renderAndSubmit(onComplete = vi.fn()) {
  render(<SeekerStep4Skills onComplete={onComplete} seekerId="sp-1" />)
  await screen.findByText('skill-a:advanced')
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  return onComplete
}

describe('SeekerStep4Skills saves through save_my_seeker_skills', () => {
  it('calls the RPC once with the selection and makes no client delete or insert', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null })
    const onComplete = await renderAndSubmit()

    await waitFor(() => expect(onComplete).toHaveBeenCalledWith({}))
    expect(rpcMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenCalledWith('save_my_seeker_skills', { p_skills: EXISTING })
    expect(deleteMock).not.toHaveBeenCalled()
    expect(insertMock).not.toHaveBeenCalled()
  })

  it('on error keeps the selection, shows the error and does not advance', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'boom', code: '23503' } })
    const onComplete = await renderAndSubmit()

    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Failed to save skills. Please try again.'))
    expect(onComplete).not.toHaveBeenCalled()
    expect(screen.getByText('skill-a:advanced')).toBeInTheDocument()
    expect(screen.getByText('skill-b:basic')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).not.toBeDisabled()
  })
})

describe('migration 112 keeps the replace atomic and caller-scoped', () => {
  const sql = readFileSync(
    resolve(__dirname, '..', 'supabase/migrations/112_save_seeker_skills_rpc.sql'),
    'utf8',
  )
  const body = sql.slice(sql.indexOf('AS $$'), sql.lastIndexOf('$$;'))

  it('is SECURITY DEFINER with an empty search_path and one jsonb argument', () => {
    expect(sql).toMatch(/FUNCTION public\.save_my_seeker_skills\(p_skills jsonb\)/)
    expect(sql).toContain('SECURITY DEFINER')
    expect(sql).toContain("SET search_path = ''")
  })

  it('resolves the profile from auth.uid() and re-checks the seeker role', () => {
    expect(body).toContain('auth.uid()')
    expect(body).toMatch(/WHERE sp\.user_id = v_uid/)
    expect(body).toMatch(/public\.get_user_role\(v_uid\) IS DISTINCT FROM 'seeker'/)
  })

  it('has no EXCEPTION handler, so any error rolls back the delete', () => {
    expect(body).not.toMatch(/\bEXCEPTION\s+WHEN\b/i)
  })

  it('validates input before it deletes anything', () => {
    expect(body.indexOf("jsonb_typeof(p_skills) <> 'array'")).toBeGreaterThan(-1)
    expect(body.indexOf("jsonb_typeof(p_skills) <> 'array'")).toBeLessThan(
      body.indexOf('DELETE FROM public.seeker_skills'),
    )
  })

  it('is executable by authenticated only', () => {
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION public\.save_my_seeker_skills\(jsonb\) FROM PUBLIC, anon, service_role;/)
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.save_my_seeker_skills\(jsonb\) TO authenticated;/)
  })
})
