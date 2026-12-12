import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Wave 3 ticket 04: seeker steps 1-3 are sector-aware and the document states are real.

const { maybeSingle } = vi.hoisted(() => ({ maybeSingle: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
    storage: { from: () => ({ upload: vi.fn(), remove: vi.fn() }) },
  },
}))

vi.mock('@/hooks/useAuth', () => {
  const auth = { session: { user: { id: 'u-1' } } }
  return { useAuth: () => auth }
})

const { SeekerStep2Experience } = await import('@/pages/onboarding/steps/SeekerStep2Experience')
const { SeekerStep3Qualifications } =
  await import('@/pages/onboarding/steps/SeekerStep3Qualifications')
const { DocumentUploader } = await import('@/components/ui/DocumentUploader')

beforeEach(() => {
  maybeSingle.mockReset()
  maybeSingle.mockResolvedValue({ data: { id: 'sp-1' }, error: null })
})

describe('step 2: dairy questions follow the sector', () => {
  it('hides shed types and herd sizes from a non-dairy seeker and clears them in the payload', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep2Experience onComplete={onComplete} sectorPref={['sheep_beef']} />)

    expect(screen.queryByRole('group', { name: /shed types/i })).toBeNull()
    expect(screen.queryByRole('group', { name: /herd sizes/i })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    const payload = onComplete.mock.calls[0][0]
    expect(payload.shed_types_experienced).toEqual([])
    expect(payload.herd_sizes_worked).toEqual([])
  })

  it('asks a dairy seeker, with each checkbox group named by its legend', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep2Experience onComplete={onComplete} sectorPref={['dairy', 'deer']} />)

    expect(screen.getByRole('group', { name: /shed types/i })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /herd sizes/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0]).toHaveProperty('shed_types_experienced')
  })
})

describe('step 3: titled for every sector, DairyNZ only for dairy', () => {
  it('drops the DairyNZ level for a non-dairy seeker and clears it in the payload', async () => {
    const onComplete = vi.fn()
    render(<SeekerStep3Qualifications onComplete={onComplete} sectorPref={['cropping']} />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toMatch(/dairy/i)
    expect(screen.queryByText(/dairynz/i)).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1))
    expect(onComplete.mock.calls[0][0].dairynz_level).toBeNull()
  })

  it('shows an error with a retry when the documents lookup fails, then the uploader', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    render(<SeekerStep3Qualifications onComplete={vi.fn()} />)

    expect(await screen.findByText(/could not load your documents/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText(/drag and drop, or click to select/i)).toBeInTheDocument()
  })
})

describe('DocumentUploader announces its error and ties it to the control', () => {
  it('shows a refused file in an alert described by the file input', async () => {
    const { container } = render(
      <DocumentUploader
        seekerProfileId="sp-1"
        bucket="seeker-documents"
        path="u-1/documents"
        accept={{ 'application/pdf': ['.pdf'] }}
        maxSize={1}
      />,
    )
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, new File(['too big'], 'cv.pdf', { type: 'application/pdf' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/cv\.pdf is too large/i)
    expect(input.getAttribute('aria-describedby')).toBe(alert.id)
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })
})
