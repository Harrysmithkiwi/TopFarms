/**
 * W3-seeker-step5-01/-02. The partner's name had no column (it was collected and dropped),
 * and housing sub-options were saved even after "Need on-farm accommodation?" was turned off.
 * They must go as [], not undefined: the shell spreads the step's data over the saved profile
 * and upserts it, so an undefined key drops out of the JSON and leaves the stale array.
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }))

import { SeekerStep5LifeSituation } from '@/pages/onboarding/steps/SeekerStep5LifeSituation'

describe('SeekerStep5LifeSituation payload', () => {
  it('clears housing sub-options when accommodation is not needed', async () => {
    const onComplete = vi.fn()
    render(
      <SeekerStep5LifeSituation
        onComplete={onComplete}
        defaultValues={{ accommodation_needed: false, housing_sub_options: ['couples'] }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0].housing_sub_options).toEqual([])
  })

  it('keeps housing sub-options when accommodation is needed', async () => {
    const onComplete = vi.fn()
    render(
      <SeekerStep5LifeSituation
        onComplete={onComplete}
        defaultValues={{ accommodation_needed: true, housing_sub_options: ['couples'] }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0].housing_sub_options).toEqual(['couples'])
  })

  it('does not collect a partner name it cannot save', () => {
    render(
      <SeekerStep5LifeSituation onComplete={vi.fn()} defaultValues={{ couples_seeking: true }} />,
    )
    expect(screen.queryByLabelText(/partner/i)).toBeNull()
  })
})
