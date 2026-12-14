import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// zod 4 replaced zod 3's default error text with "Too small: expected number to be >=0" and
// "Invalid input: expected number, received NaN". Three number fields had no message of their
// own, so that text reached employers and seekers. Each now says what to enter, in our voice.

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

const { JobStep2FarmDetails } = await import('@/pages/jobs/steps/JobStep2FarmDetails')
const { SeekerStep2Experience } = await import('@/pages/onboarding/steps/SeekerStep2Experience')

// A number input cannot hold 'abc' in a browser, but a resumed draft or an autofill can hand
// the resolver anything; defaultValues is the way to put a bad value in front of it.
const notANumber = 'abc' as unknown as number

describe('herd size (post a job, step 2)', () => {
  it('asks for a number, and for 0 or more, in plain words', async () => {
    const onComplete = vi.fn()
    render(
      <JobStep2FarmDetails
        sector="dairy"
        onComplete={onComplete}
        defaultValues={{
          shed_type: ['rotary'],
          visa_sponsorship: false,
          couples_welcome: false,
          herd_size_min: notANumber,
          herd_size_max: -5,
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /save & continue/i }))
    expect(await screen.findByText('Enter the herd size as a number')).toBeInTheDocument()
    expect(screen.getByText('Enter 0 or more')).toBeInTheDocument()
    expect(screen.queryByText(/expected number/i)).toBeNull()
    expect(onComplete).not.toHaveBeenCalled()
  })
})

describe('years of experience (seeker onboarding, step 2)', () => {
  it('asks for a number', async () => {
    render(
      <SeekerStep2Experience
        onComplete={vi.fn()}
        sectorPref={['sheep_beef']}
        defaultValues={{ years_experience: notANumber }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(
      await screen.findByText('Enter your years of experience as a number'),
    ).toBeInTheDocument()
  })

  // 'Enter 0 or more' and 'Enter 50 or fewer' are a backstop only: the input carries min/max,
  // so the browser's own validation stops an out-of-range value before the form submits.
})
