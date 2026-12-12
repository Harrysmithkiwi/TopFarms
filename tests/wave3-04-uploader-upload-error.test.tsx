import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Wave 3 ticket 04: a failed upload is announced in the seeker's words, not the storage
// error's, and the alert describes the retry button. The toast is gone, so this alert is
// the only signal.

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    storage: {
      from: () => ({
        upload: vi.fn().mockResolvedValue({ error: { message: 'new row violates RLS policy' } }),
        remove: vi.fn(),
      }),
    },
  },
}))

// Radix Select is costly to drive in jsdom; a native select exercises the same callback.
vi.mock('@/components/ui/Select', () => ({
  Select: ({
    options,
    value,
    onValueChange,
    placeholder,
  }: {
    options: { value: string; label: string }[]
    value?: string
    onValueChange: (v: string) => void
    placeholder?: string
  }) => (
    <select
      aria-label={placeholder}
      value={value ?? ''}
      onChange={(e) => onValueChange(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

const { DocumentUploader } = await import('@/components/ui/DocumentUploader')

describe('DocumentUploader upload failure', () => {
  it('shows a plain sentence in an alert that describes the retry button', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <DocumentUploader
        seekerProfileId="sp-1"
        bucket="seeker-documents"
        path="u-1/documents"
        accept={{ 'application/pdf': ['.pdf'] }}
      />,
    )
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, new File(['pdf'], 'cv.pdf', { type: 'application/pdf' }))

    const typeSelect = await screen.findByRole('combobox', { name: /document type/i })
    const firstType = (typeSelect.querySelectorAll('option')[1] as HTMLOptionElement).value
    await user.selectOptions(typeSelect, firstType)
    await user.click(screen.getByRole('button', { name: 'Upload' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/cv\.pdf: upload failed\. try again\./i)
    expect(alert.textContent).not.toMatch(/rls/i)
    const retry = screen.getByRole('button', { name: /retry upload of cv\.pdf/i })
    expect(retry.getAttribute('aria-describedby')).toBe(alert.id)
  })
})
