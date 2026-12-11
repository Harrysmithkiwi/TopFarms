/**
 * W4-search-01 — a failed load must not read as "you have none".
 *
 * SavedSearches fired a toast and fell through to the empty state, so a seeker
 * whose connection dropped was told their saved searches do not exist. That is
 * the exact collapse ErrorState.tsx:13-16 forbids: loading, empty and failed
 * stay distinct.
 *
 * Mock harness mirrors tests/saved-search-list.test.tsx.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type React from 'react'

const navigateMock = vi.hoisted(() => vi.fn())
vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router')
  return { ...actual, useNavigate: () => navigateMock }
})

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: { user: { id: 'user-123' } }, role: 'seeker', loading: false }),
}))

vi.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

const toastMock = vi.hoisted(() => {
  const fn: any = vi.fn()
  fn.success = vi.fn()
  fn.error = vi.fn()
  return fn
})
vi.mock('sonner', () => ({ toast: toastMock }))

const orderMock = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: orderMock }) }),
      delete: () => ({ eq: vi.fn().mockResolvedValue({ error: null }) }),
      update: () => ({ eq: vi.fn().mockResolvedValue({ error: null }) }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    }),
  },
}))

import { SavedSearches } from '@/pages/dashboard/seeker/SavedSearches'

const ROW = {
  id: 'r1',
  user_id: 'user-123',
  name: 'Dairy in Waikato',
  search_params: 'region=Waikato',
  created_at: '2026-05-04T00:00:00Z',
  updated_at: '2026-05-04T00:00:00Z',
}

beforeEach(() => {
  orderMock.mockReset()
  toastMock.error.mockReset()
  navigateMock.mockReset()
})

function renderPage() {
  return render(
    <MemoryRouter>
      <SavedSearches />
    </MemoryRouter>,
  )
}

describe('SavedSearches — failed load state (W4-search-01)', () => {
  it('shows an error with a retry, not the empty state, when the load fails', async () => {
    orderMock.mockResolvedValue({ data: null, error: { message: 'network' } })
    renderPage()

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.queryByText(/You haven't saved any searches yet/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })

  it('retry refetches and shows loading again, never the empty copy mid-refetch', async () => {
    orderMock.mockResolvedValueOnce({ data: null, error: { message: 'network' } })
    renderPage()
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())

    // Second response is deferred so the loading window is observable.
    let release: (v: unknown) => void = () => {}
    orderMock.mockReturnValueOnce(new Promise((r) => (release = r)))
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText(/You haven't saved any searches yet/i)).not.toBeInTheDocument()

    release({ data: [ROW], error: null })
    await waitFor(() => expect(screen.getByText('Dairy in Waikato')).toBeInTheDocument())
  })

  it('still shows the empty state when the load succeeds with no rows', async () => {
    orderMock.mockResolvedValue({ data: [], error: null })
    renderPage()

    await waitFor(() =>
      expect(screen.getByText(/You haven't saved any searches yet/i)).toBeInTheDocument(),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
