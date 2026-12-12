import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// The steps pull @/lib/supabase in transitively via ChipSelector.
vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn(), rpc: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { Step1FarmType } from '@/pages/onboarding/steps/Step1FarmType'
import { Step2FarmDetails } from '@/pages/onboarding/steps/Step2FarmDetails'
import { Step4Accommodation } from '@/pages/onboarding/steps/Step4Accommodation'

const checked = () =>
  screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')

describe('Step 1: farm type is a keyboard radiogroup', () => {
  it('has one tab stop and the arrow keys move and select', async () => {
    const user = userEvent.setup()
    render(<Step1FarmType onComplete={vi.fn()} />)

    const stops = screen.getAllByRole('radio').filter((r) => r.tabIndex === 0)
    expect(stops).toHaveLength(1)

    await user.tab()
    expect(document.activeElement).toBe(stops[0])
    await user.keyboard('{ArrowRight}')
    expect(checked()).toHaveLength(1)
    expect(checked()[0]).toHaveAccessibleName(/sheep/i)
    expect(document.activeElement).toBe(checked()[0])

    await user.keyboard('{ArrowLeft}{ArrowLeft}') // wraps from the first to the last
    expect(checked()[0]).toHaveAccessibleName(/^other/i)
    expect(checked()[0].tabIndex).toBe(0)
  })

  it('links the validation error to the group', async () => {
    render(<Step1FarmType onComplete={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    const group = await screen.findByRole('radiogroup')
    await waitFor(() => expect(group).toHaveAttribute('aria-invalid', 'true'))
    expect(group).toHaveAccessibleDescription(/choose the type of farm/i)
  })
})

describe('Step 2: dairy-only fields follow farm_types', () => {
  const SEED = {
    farm_name: 'Green Valley',
    region: 'Waikato',
    // Stale dairy answers, as a farm that was dairy and switched would carry.
    herd_size: 400,
    shed_type: ['rotary'],
    milking_frequency: 'twice_a_day',
    breed: 'Jersey',
  }

  it('hides the dairy questions for a non-dairy farm and clears their values', async () => {
    const onComplete = vi.fn()
    render(<Step2FarmDetails onComplete={onComplete} defaultValues={{ ...SEED, farm_types: ['sheep_beef'] }} />)

    expect(screen.queryByLabelText(/herd size/i)).toBeNull()
    expect(screen.queryByLabelText(/breed/i)).toBeNull()
    expect(screen.queryByText(/shed type/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    const p = onComplete.mock.calls[0][0]
    expect(p.farm_types).toEqual(['sheep_beef'])
    expect(p.herd_size).toBeNull()
    expect(p.breed).toBeNull()
    expect(p.milking_frequency).toBeNull()
    expect(p.shed_type).toEqual([])
  })

  it('shows them, pre-filled, for a dairy farm and keeps the values', async () => {
    const onComplete = vi.fn()
    render(<Step2FarmDetails onComplete={onComplete} defaultValues={{ ...SEED, farm_types: ['dairy'] }} />)

    expect(screen.getByLabelText(/herd size/i)).toHaveValue(400)
    expect(screen.getByLabelText(/breed/i)).toHaveValue('Jersey')

    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    const p = onComplete.mock.calls[0][0]
    expect(p.herd_size).toBe(400)
    expect(p.breed).toBe('Jersey')
    expect(p.shed_type).toEqual(['rotary'])
  })
})

describe('Step 4: values in hidden branches are cleared on submit', () => {
  it('clears partner role, accommodation and vehicle answers when their toggles are off', async () => {
    const onComplete = vi.fn()
    render(
      <Step4Accommodation
        onComplete={onComplete}
        defaultValues={{
          couples_welcome: true,
          partner_role: 'farm_worker',
          accommodation_available: true,
          accommodation_type: 'house',
          accommodation_extras: ['furnished'],
          vehicle_provided: true,
          vehicle_types: ['car'],
        }}
      />,
    )

    for (const name of [/couples welcome/i, /accommodation provided/i, /vehicle provided/i]) {
      const sw = screen.getByRole('switch', { name })
      expect(sw).toHaveAttribute('aria-checked', 'true')
      fireEvent.click(sw)
      expect(sw).toHaveAttribute('aria-checked', 'false')
    }

    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    const p = onComplete.mock.calls[0][0]
    expect(p.couples_welcome).toBe(false)
    expect(p.partner_role).toBeNull()
    expect(p.accommodation_available).toBe(false)
    expect(p.accommodation_type).toBeNull()
    expect(p.accommodation_extras).toEqual([])
    expect(p.vehicle_provided).toBe(false)
    expect(p.vehicle_types).toEqual([])
  })

  it('keeps them while the toggles are on', async () => {
    const onComplete = vi.fn()
    render(
      <Step4Accommodation
        onComplete={onComplete}
        defaultValues={{
          couples_welcome: true,
          partner_role: 'farm_worker',
          accommodation_available: true,
          accommodation_type: 'house',
          vehicle_provided: true,
          vehicle_types: ['car'],
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalled())
    const p = onComplete.mock.calls[0][0]
    expect(p.partner_role).toBe('farm_worker')
    expect(p.accommodation_type).toBe('house')
    expect(p.vehicle_types).toEqual(['car'])
  })
})
