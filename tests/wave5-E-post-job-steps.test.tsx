import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// Wave 5 ticket E: the post-a-job steps and the live preview sidebar.

const { fromMock, rpcMock } = vi.hoisted(() => ({ fromMock: vi.fn(), rpcMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({ supabase: { from: fromMock, rpc: rpcMock } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))
// The picker loads its own catalogue; step 3's own questions are what is under test here.
vi.mock('@/components/ui/SkillsPicker', () => ({ SkillsPicker: () => null }))

import { JobStep2FarmDetails } from '@/pages/jobs/steps/JobStep2FarmDetails'
import { JobStep3Skills } from '@/pages/jobs/steps/JobStep3Skills'
import { JobStep4Compensation } from '@/pages/jobs/steps/JobStep4Compensation'
import { JobStep6Preview } from '@/pages/jobs/steps/JobStep6Preview'
import { JobStep8Success } from '@/pages/jobs/steps/JobStep8Success'
import { LivePreviewSidebar } from '@/components/ui/LivePreviewSidebar'

beforeEach(() => {
  fromMock.mockReset()
  rpcMock.mockReset()
})

describe('step 4: compensation', () => {
  it('accepts a fixed salary (min equals max)', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<JobStep4Compensation onComplete={onComplete} onBack={vi.fn()} />)
    await user.type(screen.getByLabelText(/^Minimum/), '65000')
    await user.type(screen.getByLabelText('Maximum'), '65000')
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0]).toMatchObject({ salary_min: 65000, salary_max: 65000 })
  })

  it('rejects an hourly rate typed into the yearly field', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<JobStep4Compensation onComplete={onComplete} onBack={vi.fn()} />)
    await user.type(screen.getByLabelText(/^Minimum/), '28')
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    expect(await screen.findByText(/yearly salary in dollars/i)).toBeInTheDocument()
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('Q1: a permanent job needs a minimum salary; a casual one may leave pay blank', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    const { unmount } = render(
      <JobStep4Compensation onComplete={onComplete} onBack={vi.fn()} contractType="permanent" />,
    )
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    expect(await screen.findByText(/enter the minimum salary/i)).toBeInTheDocument()
    expect(onComplete).not.toHaveBeenCalled()
    unmount()

    render(<JobStep4Compensation onComplete={onComplete} onBack={vi.fn()} contractType="casual" />)
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
  })

  it('says why Continue waits when "Other" is ticked and empty', async () => {
    const user = userEvent.setup()
    render(<JobStep4Compensation onComplete={vi.fn()} onBack={vi.fn()} />)
    await user.click(screen.getByRole('checkbox', { name: 'Other' }))
    const cont = screen.getByRole('button', { name: /save & continue/i })
    expect(cont).toBeDisabled()
    expect(cont).toHaveAccessibleDescription(/describe the other benefit/i)
    await user.type(screen.getByLabelText('Other benefit'), 'Firewood')
    expect(cont).toBeEnabled()
  })
})

describe('step 2: hidden accommodation details are cleared', () => {
  it('saves accommodation as { available: false } once it is switched off', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(
      <JobStep2FarmDetails
        sector="sheep_beef"
        onComplete={onComplete}
        defaultValues={{
          visa_sponsorship: false,
          couples_welcome: false,
          accommodation: { available: true, type: 'house', pets: true },
        }}
      />,
    )
    await user.click(screen.getByRole('switch', { name: 'Accommodation available' }))
    await user.click(screen.getByRole('button', { name: /save & continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0].accommodation).toEqual({ available: false })
  })
})

describe('step 3: dairy-only question', () => {
  function mockSkills() {
    fromMock.mockReturnValue({
      select: () => ({ eq: () => Promise.resolve({ data: [], error: null }) }),
    })
  }

  it('does not ask a sheep and beef listing for minimum dairy experience', async () => {
    mockSkills()
    render(<JobStep3Skills jobId="j1" sector="sheep_beef" onComplete={vi.fn()} />)
    await screen.findByRole('heading', { name: 'Skills' })
    expect(screen.queryByText('Minimum dairy experience')).toBeNull()
  })

  it('still asks a dairy listing', async () => {
    mockSkills()
    render(<JobStep3Skills jobId="j1" sector="dairy" onComplete={vi.fn()} />)
    expect(await screen.findByText('Minimum dairy experience')).toBeInTheDocument()
  })
})

describe('step 6: a failed preview load is not a dead end', () => {
  it('offers a retry and Back, and the retry refetches', async () => {
    const single = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      .mockResolvedValueOnce({
        data: {
          id: 'j1',
          title: 'Herd manager',
          role_type: 'Herd manager',
          region: 'Waikato',
          sector: 'dairy',
          contract_type: 'permanent',
        },
        error: null,
      })
    fromMock.mockReturnValue({ select: () => ({ eq: () => ({ single }) }) })
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<JobStep6Preview jobId="j1" onComplete={vi.fn()} onBack={onBack} onGoToStep={vi.fn()} />)

    await user.click(await screen.findByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /try again|retry/i }))
    expect(await screen.findByText('Herd manager', { selector: 'p' })).toBeInTheDocument()
    // Five "Edit" buttons, each named for its section.
    expect(screen.getByRole('button', { name: 'Edit job basics' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit compensation' })).toBeInTheDocument()
  })
})

describe('step 8: "Post a job" is the only label for the action', () => {
  it('asks about another role in the heading, not the button', async () => {
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) }),
      }),
    })
    render(
      <MemoryRouter>
        <JobStep8Success jobId="j1" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Hiring for another role?' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Post a job' })).toHaveAttribute('href', '/jobs/new')
    expect(screen.queryByText(/post another/i)).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent(/live/i)
  })
})

describe('live preview sidebar', () => {
  it('says "1 seeker", not "1 seekers"', async () => {
    rpcMock.mockResolvedValue({
      data: { seekers_in_region: 1, seekers_with_shed: 0, seekers_active: 1 },
      error: null,
    })
    render(<LivePreviewSidebar completenessPercent={40} matchCriteria={{ region: 'Waikato' }} />)
    expect(await screen.findByText('1 seeker in the region')).toBeInTheDocument()
  })

  it('shows an error with a retry, not the empty copy, when the estimate fails', async () => {
    rpcMock
      .mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      .mockResolvedValueOnce({
        data: { seekers_in_region: 3, seekers_with_shed: 2, seekers_active: 1 },
        error: null,
      })
    const user = userEvent.setup()
    render(<LivePreviewSidebar completenessPercent={40} matchCriteria={{ region: 'Waikato' }} />)
    const retry = await screen.findByRole('button', { name: /try again|retry/i }, { timeout: 2000 })
    expect(screen.queryByText(/pick a region/i)).toBeNull()
    await user.click(retry)
    expect(
      await screen.findByText('3 seekers in the region', {}, { timeout: 2000 }),
    ).toBeInTheDocument()
  })
})
