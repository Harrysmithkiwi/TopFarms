import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Wave 4 ticket E (W4-docs-01/02). A failed profile lookup used to fall through to
// "Set up your seeker profile first" after a 5s skeleton: an onboarded seeker on a bad
// connection was told to onboard. The lookup error must be an ErrorState with a retry
// that re-enters loading; only a genuine no-row reaches the no-profile state.

type Result = { data: unknown; error: unknown }
const results: Record<string, Result[]> = { seeker_profiles: [], seeker_documents: [] }

function chain(table: string) {
  const next = () => results[table].shift() ?? { data: null, error: null }
  const q: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'order', 'update', 'delete']) q[m] = () => q
  q.maybeSingle = () => Promise.resolve(next())
  q.then = (res: (r: Result) => unknown) => Promise.resolve(next()).then(res)
  return q
}

vi.mock('@/lib/supabase', () => ({
  supabase: { from: (t: string) => chain(t), storage: { from: () => ({ remove: vi.fn() }) } },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { SeekerDocuments } from '@/pages/dashboard/seeker/SeekerDocuments'

const renderPage = () =>
  render(
    <MemoryRouter>
      <SeekerDocuments />
    </MemoryRouter>,
  )

beforeEach(() => {
  results.seeker_profiles = []
  results.seeker_documents = []
})

describe('SeekerDocuments states (W4-docs-01/02)', () => {
  it('a lookup error shows ErrorState with retry, not the no-profile message', async () => {
    results.seeker_profiles.push({ data: null, error: { message: 'network' } })
    renderPage()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(screen.queryByText(/set up your seeker profile/i)).toBeNull()
  })

  it('retry re-enters loading, then shows the documents', async () => {
    results.seeker_profiles.push({ data: null, error: { message: 'network' } })
    renderPage()
    const retry = await screen.findByRole('button', { name: /try again/i })
    results.seeker_profiles.push({ data: { id: 'sp1' }, error: null })
    results.seeker_documents.push({
      data: [
        {
          id: 'd1',
          filename: 'cv.pdf',
          document_type: 'cv',
          file_size_bytes: 2048,
          uploaded_at: '2026-12-01T00:00:00Z',
          storage_path: 'x',
        },
      ],
      error: null,
    })
    fireEvent.click(retry)
    // Loading, never the empty state, between retry and result.
    expect(screen.getByRole('status')).toHaveTextContent(/loading your documents/i)
    expect(screen.queryByText(/no documents/i)).toBeNull()
    expect(await screen.findByText('cv.pdf')).toBeInTheDocument()
  })

  it('a genuine no-row shows the no-profile state straight away', async () => {
    results.seeker_profiles.push({ data: null, error: null })
    renderPage()
    expect(await screen.findByText(/set up your seeker profile/i)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a documents fetch error is also ErrorState with retry', async () => {
    results.seeker_profiles.push({ data: { id: 'sp1' }, error: null })
    results.seeker_documents.push({ data: null, error: { message: 'boom' } })
    renderPage()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText(/no documents/i)).toBeNull()
  })

  it('the type select is named for its file', async () => {
    results.seeker_profiles.push({ data: { id: 'sp1' }, error: null })
    results.seeker_documents.push({
      data: [
        {
          id: 'd1',
          filename: 'licence.jpg',
          document_type: 'licence',
          file_size_bytes: 10,
          uploaded_at: '2026-12-01T00:00:00Z',
          storage_path: 'x',
        },
      ],
      error: null,
    })
    renderPage()
    expect(await screen.findByRole('combobox', { name: /document type for licence\.jpg/i })).toBeInTheDocument()
  })

  it('delete asks in a destructive dialog, then removes the row', async () => {
    results.seeker_profiles.push({ data: { id: 'sp1' }, error: null })
    results.seeker_documents.push({
      data: [
        {
          id: 'd1',
          filename: 'cv.pdf',
          document_type: 'cv',
          file_size_bytes: 10,
          uploaded_at: '2026-12-01T00:00:00Z',
          storage_path: 'x',
        },
      ],
      error: null,
    })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /delete cv\.pdf/i }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(/cv\.pdf will be removed/i)
    results.seeker_documents.push({ data: null, error: null }) // the row delete
    fireEvent.click(within(dialog).getByRole('button', { name: /^delete$/i }))
    await waitFor(() => expect(screen.queryByText('cv.pdf')).toBeNull())
  })
})
