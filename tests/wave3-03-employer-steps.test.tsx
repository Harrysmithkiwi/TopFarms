import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Step5Verification } from '@/pages/onboarding/steps/Step5Verification'
import { Step6Pricing } from '@/pages/onboarding/steps/Step6Pricing'
import { Step7Preview } from '@/pages/onboarding/steps/Step7Preview'
import { Step8Complete } from '@/pages/onboarding/steps/Step8Complete'

const wrap = (el: React.ReactElement) => render(<MemoryRouter>{el}</MemoryRouter>)

function checklistItem(name: RegExp) {
  return screen.getAllByRole('listitem').find((li) => name.test(li.textContent ?? ''))!
}

describe('Step 8 checklist (W3-employer-onboarding-04)', () => {
  const base = { farm_name: 'Te Awa', about_farm: 'Family-run dairy.' }

  it('counts accommodation_available === false as answered', () => {
    wrap(<Step8Complete profileData={{ ...base, accommodation_available: false }} />)
    expect(checklistItem(/Accommodation answered/).textContent).toMatch(/, done$/)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Your farm profile is complete',
    )
  })

  it('does not tick an unanswered item, and the headline says so', () => {
    wrap(<Step8Complete profileData={{ ...base, accommodation_available: undefined }} />)
    expect(checklistItem(/Accommodation answered/).textContent).toMatch(/not done yet$/)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Your farm profile is ready',
    )
  })

  it('fires onComplete exactly once (ONBOARD-EMP-CTA-01)', () => {
    const onComplete = vi.fn()
    const { rerender } = wrap(<Step8Complete onComplete={onComplete} />)
    rerender(
      <MemoryRouter>
        <Step8Complete onComplete={onComplete} />
      </MemoryRouter>,
    )
    expect(onComplete).toHaveBeenCalledTimes(1)
  })
})

describe('Step 7 preview (W3-emp-step7-03)', () => {
  it('shows labels, not slugs', () => {
    const { container } = wrap(
      <Step7Preview
        onComplete={vi.fn()}
        onGoToStep={vi.fn()}
        profileData={{
          farm_type: 'dairy',
          farm_types: ['sheep_beef', 'cropping'],
          shed_type: ['rotary', 'swing_over'],
          milking_frequency: 'twice_a_day',
          ownership_type: ['owner_operator'],
          calving_system: 'year_round',
          distance_from_town_km: '5-15km',
          accommodation_available: true,
          accommodation_type: 'cottage',
          couples_welcome: true,
          partner_role: 'farm_worker',
          vehicle_provided: true,
          vehicle_types: ['farm_vehicle', 'atv'],
          career_development: ['dairynz_pathway'],
          hiring_frequency: 'seasonally',
        }}
      />,
    )
    const text = container.textContent ?? ''
    expect(text).toContain('Sheep & Beef, Cropping')
    expect(text).toContain('Rotary, Swing-over')
    expect(text).toContain('Cottage')
    expect(text).toContain('Farm vehicle, ATV or quad bike')
    expect(text).not.toMatch(
      /sheep_beef|swing_over|twice_a_day|owner_operator|year_round|farm_worker|farm_vehicle|dairynz_pathway/,
    )
  })

  it('gives every Edit button a distinct name that reaches its step', () => {
    const onGoToStep = vi.fn()
    wrap(<Step7Preview onComplete={vi.fn()} onGoToStep={onGoToStep} profileData={{}} />)
    const names = ['farm type', 'farm details', 'culture and team', 'work and accommodation']
    names.forEach((n, i) => {
      screen.getByRole('button', { name: `Edit ${n}` }).click()
      expect(onGoToStep).toHaveBeenLastCalledWith(i)
    })
  })
})

describe('Step 5 phone (W3-emp-step5-02)', () => {
  it('no longer collects a phone number it cannot save', () => {
    wrap(<Step5Verification onComplete={vi.fn()} onBack={vi.fn()} />)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText(/phone/i)).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Start now' })).toHaveLength(3)
  })
})

describe('Step 6 pricing (W3-emp-step6)', () => {
  it('shows every fee + GST', () => {
    wrap(<Step6Pricing onComplete={vi.fn()} />)
    const fees = screen.getAllByRole('definition').map((d) => d.textContent)
    expect(fees).toEqual(['$200 + GST', '$400 + GST', '$800 + GST'])
  })
})
