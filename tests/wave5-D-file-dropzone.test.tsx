import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileDropzone } from '@/components/ui/FileDropzone'

// Wave 5 ticket D. The dropzone was a focusable <div> with no role and no name: a keyboard
// user tabbed onto something that announced as nothing, and a refused file printed a red line
// that no screen reader heard. These tests hold the three things that fixed it: a real button,
// an error that is announced, and that error belonging to the control.

const upload = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        upload: (...a: unknown[]) => upload(...a),
        getPublicUrl: (p: string) => ({ data: { publicUrl: `https://x.test/${p}` } }),
        remove: vi.fn(),
      }),
    },
  },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

const props = {
  bucket: 'employer-documents',
  path: 'u-1/documents',
  accept: { 'application/pdf': ['.pdf'] },
  maxSize: 1024,
  label: 'Drag and drop your document, or choose a file',
}

afterEach(() => {
  vi.restoreAllMocks()
  upload.mockReset()
})

describe('FileDropzone: keyboard', () => {
  it('is reached by Tab as a named button, and Enter opens the file picker', async () => {
    const user = userEvent.setup()
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)

    await user.tab()
    const button = screen.getByRole('button', { name: /choose a file/i })
    expect(button).toHaveFocus()

    await user.keyboard('{Enter}')
    // Exactly once: the button's click bubbles to the zone's opener. Twice would mean a
    // second handler is also opening the picker.
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('has one tab stop, not a focusable zone plus a button', async () => {
    const user = userEvent.setup()
    render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)
    await user.tab()
    expect(screen.getByRole('button', { name: /choose a file/i })).toHaveFocus()
    await user.tab()
    expect(document.body).toHaveFocus()
  })
})

describe('FileDropzone: a refused file', () => {
  it('is announced in an alert next to the zone and described on the input and button', async () => {
    const { container } = render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const bad = new File(['x'], 'farm.exe', { type: 'application/x-msdownload' })

    fireEvent.change(input, { target: { files: [bad] } })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/farm\.exe/)
    expect(alert).toHaveTextContent(/pdf/i)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    // Both the format hint and the error describe the input.
    expect(input.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2)
    expect(input.getAttribute('aria-describedby')).toContain(alert.id)
    const button = screen.getByRole('button', { name: /choose a file/i })
    expect(button.getAttribute('aria-describedby')).toContain(alert.id)
    expect(upload).not.toHaveBeenCalled()
  })

  it('says the limit when the file is too large', async () => {
    const { container } = render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const big = new File(['x'.repeat(4096)], 'lease.pdf', { type: 'application/pdf' })

    fireEvent.change(input, { target: { files: [big] } })

    expect(await screen.findByRole('alert')).toHaveTextContent(/lease\.pdf is too large/i)
  })
})

describe('FileDropzone: upload outcome is inline', () => {
  it('shows a plain sentence, not the storage error, when the upload fails', async () => {
    upload.mockResolvedValue({ error: { message: 'new row violates row-level security policy' } })
    const { container } = render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] },
    })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/could not upload a\.pdf/i)
    expect(alert).not.toHaveTextContent(/row-level/i)
  })

  it('keeps the zone pending through the caller and shows the caller failure inline', async () => {
    upload.mockResolvedValue({ error: null })
    const onUploadComplete = vi.fn().mockRejectedValue(new Error('rpc failed'))
    const { container } = render(<FileDropzone {...props} onUploadComplete={onUploadComplete} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => expect(onUploadComplete).toHaveBeenCalled())
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not save a\.pdf/i)
  })

  it('keeps macrons and spaces out of the storage key', async () => {
    upload.mockResolvedValue({ error: null })
    const { container } = render(<FileDropzone {...props} onUploadComplete={vi.fn()} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'Pukekohe Rōpū lease.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => expect(upload).toHaveBeenCalled())
    expect(upload.mock.calls[0][0]).toMatch(/^u-1\/documents\/\d+-Pukekohe-Ropu-lease\.pdf$/)
  })

  it('after an "add another" upload, the zone is empty again and the status still says it saved', async () => {
    upload.mockResolvedValue({ error: null })
    const { container } = render(
      <FileDropzone
        {...props}
        resetOnComplete
        onUploadComplete={vi.fn().mockResolvedValue(undefined)}
      />,
    )
    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'shed.pdf', { type: 'application/pdf' })] },
    })

    expect(await screen.findByRole('status')).toHaveTextContent(/shed\.pdf uploaded/)
    expect(screen.getByRole('button', { name: /choose a file/i })).toBeInTheDocument()
  })
})
