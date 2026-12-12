import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// Phase 4 AD2 (no fake zeros while the seeker queue loads or fails), AD3 (admin tables
// at 390: a minimum width inside a labelled, keyboard-reachable scroll region), AD5 (a
// wrong-shaped payload is the panel's error, not a render throw).

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: rpcMock,
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
  },
}))

import { AdminTable } from '@/components/admin/AdminTable'
import { AdminSeekerStaging } from '@/pages/admin/AdminSeekerStaging'
import { PlacementPipeline } from '@/pages/admin/PlacementPipeline'

beforeEach(() => {
  rpcMock.mockReset()
})

describe('AdminTable scroll region (AD3)', () => {
  it('has a minimum width and a named, focusable scroll region', async () => {
    rpcMock.mockResolvedValue({ data: { rows: [{ id: '1', name: 'A' }], total: 1 }, error: null })
    render(
      <AdminTable
        rpc="admin_list_employers"
        columns={[{ key: 'name', label: 'Name' }]}
        renderRow={(row: Record<string, unknown>) => <td>{String(row.name)}</td>}
        emptyHeading="None"
        emptyBody="None"
        errorCopy="We could not load employers."
      />,
    )
    const region = await screen.findByRole('region', { name: /scrolls sideways/i })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(region.className).toMatch(/overflow-x-auto/)
    expect(region.className).toMatch(/focus-visible:outline-2/)
    expect(region.querySelector('table')!.className).toMatch(/min-w-\[640px\]/)
  })
})

describe('AdminSeekerStaging KPI tiles (AD2)', () => {
  const kpiValues = () =>
    ['To review', 'Messaged', 'Replied', 'Signed up'].map(
      (l) => screen.getByRole('heading', { name: l }).parentElement!.textContent,
    )

  it('shows no numbers while the queue loads', () => {
    rpcMock.mockReturnValue(new Promise(() => {}))
    render(<AdminSeekerStaging />)
    for (const v of kpiValues()) expect(v).not.toMatch(/\d/)
  })

  it('hides the tiles when the queue fails, rather than showing zeros', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { code: '57014', message: 'timeout' } })
    render(<AdminSeekerStaging />)
    await screen.findByText('We could not load the seeker queue.')
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'To review' })).toBeNull())
  })

  it('shows real counts once loaded', async () => {
    rpcMock.mockResolvedValue({ data: { rows: [], total: 0 }, error: null })
    render(<AdminSeekerStaging />)
    await waitFor(() => expect(kpiValues()).toEqual(['To review0', 'Messaged0', 'Replied0', 'Signed up0']))
  })
})

describe('PlacementPipeline summary (AD5)', () => {
  it('a wrong-shaped summary is the panel error, not $NaN', async () => {
    rpcMock.mockImplementation((name: string) =>
      Promise.resolve(
        name === 'admin_get_placements_summary'
          ? { data: [], error: null }
          : { data: { rows: [], total: 0 }, error: null },
      ),
    )
    render(
      <MemoryRouter>
        <PlacementPipeline />
      </MemoryRouter>,
    )
    await screen.findByText('No placements yet')
    expect(document.body.textContent).not.toMatch(/NaN/)
    expect(screen.queryByRole('heading', { name: 'In-flight placements' })).toBeNull()
  })
})
