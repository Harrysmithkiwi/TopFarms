import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
import { toStorageKey } from '@/pages/verification/DocumentUpload'

// get-applicant-document-url signs `document_url` after stripping a leading
// "employer-documents/". A full public URL (what FileDropzone returns) cannot be signed.
describe('employer document key', () => {
  it('turns a public URL into the bucket-prefixed key the edge function signs', () => {
    expect(
      toStorageKey('https://x.supabase.co/storage/v1/object/public/employer-documents/emp1/lease.pdf'),
    ).toBe('employer-documents/emp1/lease.pdf')
  })
  it('leaves an existing key alone', () => {
    expect(toStorageKey('employer-documents/emp1/lease.pdf')).toBe('employer-documents/emp1/lease.pdf')
  })
})
