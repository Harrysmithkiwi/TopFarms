import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { formatPay } from '@/lib/formatPay'
import { JobStep4Compensation } from '@/pages/jobs/steps/JobStep4Compensation'

// L-09: one pay formatter, and an hourly 28 never reads as $28 a year.

describe('formatPay', () => {
  it('short style: k for salaries, whole dollars for hourly, one suffix', () => {
    expect(formatPay(65000, 80000, 'year')).toBe('$65k–80k/yr')
    expect(formatPay(28, 32, 'hour')).toBe('$28–32/hr')
    expect(formatPay(70000, 70000, 'year')).toBe('$70k/yr')
    expect(formatPay(55500, 75000, 'year')).toBe('$55.5k–75k/yr')
    expect(formatPay(65000, null, 'year')).toBe('From $65k/yr')
    expect(formatPay(undefined, 32, 'hour')).toBe('Up to $32/hr')
  })

  it('long style spells the unit out and pins the locale', () => {
    expect(formatPay(65000, 85000, 'year', 'long')).toBe('$65,000 to $85,000 per year')
    expect(formatPay(28, 32, 'hour', 'long')).toBe('$28 to $32 per hour')
  })

  it('no pay stated is null, so the caller picks its own fallback', () => {
    expect(formatPay(null, null, 'year')).toBeNull()
    expect(formatPay(0, 0, 'hour')).toBeNull()
  })

  it('defaults to a yearly salary', () => {
    expect(formatPay(65000, 80000)).toBe('$65k–80k/yr')
  })
})

describe('job form: the per-hour choice', () => {
  it('is not offered unless the job is casual', () => {
    render(<JobStep4Compensation onComplete={vi.fn()} contractType="permanent" />)
    expect(screen.queryByRole('radiogroup', { name: 'Pay is' })).not.toBeInTheDocument()
  })

  it('on a casual job, saves an hourly rate with its unit', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<JobStep4Compensation onComplete={onComplete} contractType="casual" />)
    await user.click(screen.getByRole('radio', { name: 'Per hour' }))
    await user.type(screen.getByLabelText(/^Minimum/), '28')
    await user.type(screen.getByLabelText('Maximum'), '32')
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0]).toMatchObject({
      salary_min: 28,
      salary_max: 32,
      pay_unit: 'hour',
    })
  })

  it('rejects a salary typed as an hourly rate', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<JobStep4Compensation onComplete={onComplete} contractType="casual" />)
    await user.click(screen.getByRole('radio', { name: 'Per hour' }))
    await user.type(screen.getByLabelText(/^Minimum/), '65000')
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    expect(await screen.findByText(/over \$250 an hour/i)).toBeInTheDocument()
    expect(onComplete).not.toHaveBeenCalled()
  })
})

describe('migration 115', () => {
  const sql = readFileSync(
    resolve(__dirname, '..', 'supabase/migrations/115_jobs_pay_unit.sql'),
    'utf8',
  )

  it('hourly is casual-only in the database, not just the form (Q53)', () => {
    expect(sql).toMatch(/CHECK \(pay_unit = 'year' OR contract_type = 'casual'\)/)
  })

  it('match score treats hourly pay as not stated (Q45), and a unit change rescores', () => {
    expect(sql).toMatch(/v_job\.salary_max IS NULL OR v_job\.pay_unit = 'hour'/)
    expect(sql).toMatch(/OLD\.pay_unit\s+IS NOT DISTINCT FROM NEW\.pay_unit/)
  })
})
