import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

// W5-dashboard-21: the email rung only synced when the employer opened the verification hub,
// so the dashboard badge read "Unverified" until then. The hook now syncs once itself.

const rpc = vi.fn()
let rows: { method: string; status: string }[] = []
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    from: () => ({ select: () => ({ eq: async () => ({ data: rows, error: null }) }) }),
  },
}))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

import { useVerifications } from '@/hooks/useVerifications'

beforeEach(() => {
  rpc.mockReset()
})

describe('useVerifications self-sync', () => {
  it('syncs when email is not yet verified, then shows the synced rung', async () => {
    rows = []
    rpc.mockImplementation(async () => {
      rows = [{ method: 'email', status: 'verified' }]
      return { error: null }
    })
    const { result } = renderHook(() => useVerifications('e1'))
    await waitFor(() => expect(result.current.trustLevel).toBe('basic'))
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(rpc).toHaveBeenCalledWith('employer_sync_self_verifications')
  })

  it('does not call the RPC when email is already verified', async () => {
    rows = [{ method: 'email', status: 'verified' }]
    const { result } = renderHook(() => useVerifications('e1'))
    await waitFor(() => expect(result.current.trustLevel).toBe('basic'))
    expect(rpc).not.toHaveBeenCalled()
  })
})
