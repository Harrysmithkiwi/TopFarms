// Executes src/lib/hire.ts against a stubbed supabase client: the calls it makes, their order,
// and that a Supabase error reaches the caller instead of being swallowed.

import { describe, it, expect, vi, beforeEach } from 'vitest'

const { invoke, rpc, from, update, eq, calls } = vi.hoisted(() => {
  const calls: string[] = []
  const eq = vi.fn()
  const update = vi.fn(() => ({ eq }))
  return { calls, eq, update, invoke: vi.fn(), rpc: vi.fn(), from: vi.fn(() => ({ update })) }
})
vi.mock('@/lib/supabase', () => ({ supabase: { functions: { invoke }, rpc, from } }))

import { hireApplicant, fillJob, FillJobError, shortlistApplicant } from '@/lib/hire'

const ok = { data: null, error: null }
const boom = { message: 'boom' }

beforeEach(() => {
  calls.length = 0
  vi.clearAllMocks()
  invoke.mockImplementation(async (name: string) => (calls.push(`invoke:${name}`), ok))
  eq.mockImplementation(async () => (calls.push('update:applications'), ok))
  rpc.mockImplementation(async (name: string) => (calls.push(`rpc:${name}`), ok))
})

describe('hireApplicant', () => {
  it('raises the invoice, then marks the application hired', async () => {
    await hireApplicant('app-1', { rating: 4, fee: { tier: 'senior', amount: 80000 } })
    expect(calls).toEqual(['invoke:create-placement-invoice', 'update:applications'])
    expect(invoke).toHaveBeenCalledWith('create-placement-invoice', {
      body: { application_id: 'app-1', fee_tier: 'senior', amount_nzd: 80000, rating: 4 },
    })
    expect(from).toHaveBeenCalledWith('applications')
    expect(update).toHaveBeenCalledWith({ status: 'hired' })
    expect(eq).toHaveBeenCalledWith('id', 'app-1')
  })

  it('throws the invoice error and does not mark the application hired', async () => {
    invoke.mockResolvedValueOnce({ data: null, error: boom })
    await expect(hireApplicant('app-1')).rejects.toBe(boom)
    expect(from).not.toHaveBeenCalled()
  })

  it('throws the status-update error', async () => {
    eq.mockResolvedValueOnce({ error: boom })
    await expect(hireApplicant('app-1')).rejects.toBe(boom)
  })
})

describe('shortlistApplicant', () => {
  it('acknowledges the placement fee, then marks the application shortlisted', async () => {
    await shortlistApplicant('app-1', { tier: 'senior', amount: 80000 })
    expect(calls).toEqual(['invoke:acknowledge-placement-fee', 'update:applications'])
    expect(invoke).toHaveBeenCalledWith('acknowledge-placement-fee', {
      body: { application_id: 'app-1', fee_tier: 'senior', amount_nzd: 80000 },
    })
    expect(update).toHaveBeenCalledWith({ status: 'shortlisted' })
    expect(eq).toHaveBeenCalledWith('id', 'app-1')
  })

  it('a failed fee leaves the application where it was', async () => {
    invoke.mockResolvedValueOnce({ data: null, error: boom })
    await expect(shortlistApplicant('app-1', { tier: 'senior', amount: 80000 })).rejects.toBe(boom)
    expect(from).not.toHaveBeenCalled()
  })
})

describe('fillJob', () => {
  it('hires an offered pick, then fills the job', async () => {
    await fillJob('job-1', { id: 'app-1', status: 'offered' })
    expect(calls).toEqual(['invoke:create-placement-invoice', 'update:applications', 'rpc:mark_job_filled'])
    expect(rpc).toHaveBeenCalledWith('mark_job_filled', { p_job_id: 'job-1', p_applicant_id: 'app-1' })
  })

  it('only fills the job for an already-hired pick or an outside hire', async () => {
    await fillJob('job-1', { id: 'app-1', status: 'hired' })
    await fillJob('job-2', null)
    expect(calls).toEqual(['rpc:mark_job_filled', 'rpc:mark_job_filled'])
    expect(rpc).toHaveBeenLastCalledWith('mark_job_filled', { p_job_id: 'job-2', p_applicant_id: null })
  })

  it('refuses a pick that is not offered or hired, without calling anything', async () => {
    const err = await fillJob('job-1', { id: 'app-1', status: 'shortlisted' }).catch((e) => e)
    expect(err).toBeInstanceOf(FillJobError)
    expect(err.stage).toBe('hire')
    expect(calls).toEqual([])
  })

  it('a failed hire surfaces as stage hire and the job is not filled', async () => {
    invoke.mockResolvedValueOnce({ data: null, error: boom })
    const err = await fillJob('job-1', { id: 'app-1', status: 'offered' }).catch((e) => e)
    expect(err).toBeInstanceOf(FillJobError)
    expect(err.stage).toBe('hire')
    expect(err.reason).toBe(boom)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('a failed fill surfaces as stage fill with the Supabase error', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: boom })
    const err = await fillJob('job-1', null).catch((e) => e)
    expect(err).toBeInstanceOf(FillJobError)
    expect(err.stage).toBe('fill')
    expect(err.reason).toBe(boom)
  })
})
