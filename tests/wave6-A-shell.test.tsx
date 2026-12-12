import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

// Wave 6 ticket A: the admin shell. Rows W6-shell-01/02/10/18/19/20, W6-drawers-01,
// W6-daily-briefing-09. Driven by keyboard, as the operator would.

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))

vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: rpcMock },
}))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ signOut: vi.fn() }),
}))

import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { DrawerShell } from '@/components/admin/DrawerShell'
import { KpiCard } from '@/components/admin/KpiCard'
import { AreaChart } from '@/components/tremor/AreaChart'
import { BarChart } from '@/components/tremor/BarChart'

// recharts needs real dimensions; same stub as the tremor smoke tests.
beforeAll(() => {
  for (const prop of ['offsetWidth', 'offsetHeight', 'clientWidth', 'clientHeight'] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      value: prop.includes('Width') ? 600 : 300,
    })
  }
  global.ResizeObserver = class {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }
    observe() {
      this.cb(
        [{ contentRect: { width: 600, height: 300 } } as ResizeObserverEntry],
        this as unknown as ResizeObserver,
      )
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => rpcMock.mockReset())

async function tabTo(el: HTMLElement) {
  for (let i = 0; i < 30; i++) {
    if (document.activeElement === el) return
    await userEvent.tab()
  }
  expect.fail('never reached by Tab')
}

const tableProps = {
  rpc: 'admin_list_employers' as const,
  columns: [{ key: 'name', label: 'Name' }],
  emptyHeading: 'No employers yet',
  emptyBody: 'Employers appear here once they sign up.',
  errorCopy: 'Couldn’t load employers.',
}

describe('AdminTable rows', () => {
  it('W6-shell-01: Enter on the row control opens the row once', async () => {
    rpcMock.mockResolvedValue({
      data: { rows: [{ id: 'r1', name: 'Waikato Dairy' }], total: 1 },
      error: null,
    })
    const onRowClick = vi.fn()
    render(
      <AdminTable<Record<string, unknown>>
        {...tableProps}
        searchable={false}
        renderRow={(r, onClick) => (
          <td>
            <RowOpenButton onClick={onClick}>{String(r.name)}</RowOpenButton>
          </td>
        )}
        onRowClick={onRowClick}
      />,
    )
    const btn = await screen.findByRole('button', { name: 'Waikato Dairy' })
    await tabTo(btn)
    await userEvent.keyboard('{Enter}')
    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick).toHaveBeenCalledWith({ id: 'r1', name: 'Waikato Dairy' })
  })

  it('W6-shell-10: a read-only table does not dress its rows as clickable', async () => {
    rpcMock.mockResolvedValue({
      data: { rows: [{ id: 'r1', name: 'Milking' }], total: 1 },
      error: null,
    })
    render(
      <AdminTable<Record<string, unknown>>
        {...tableProps}
        searchable={false}
        renderRow={(r) => <td>{String(r.name)}</td>}
      />,
    )
    const cell = await screen.findByText('Milking')
    expect(cell.closest('tr')!.className).not.toMatch(/cursor-pointer/)
  })

  it('W6-shell-09: the error state is the shared ErrorState, with a retry', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { code: 'XX000', message: 'boom' } })
    render(<AdminTable<Record<string, unknown>> {...tableProps} renderRow={() => null} />)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t load employers.')
    expect(alert.innerHTML).not.toMatch(/color-danger\)/)
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
  })

  it('announces the empty state, and a long search term wraps', async () => {
    rpcMock.mockResolvedValue({ data: { rows: [], total: 0 }, error: null })
    render(<AdminTable<Record<string, unknown>> {...tableProps} renderRow={() => null} />)
    const heading = await screen.findByText('No employers yet')
    expect(heading.closest('[role="status"]')).not.toBeNull()
    expect(heading.className).toMatch(/break-words|wrap-anywhere|\[overflow-wrap:anywhere\]/)
  })
})

describe('AdminLayout skip link', () => {
  it('W6-shell-02: the first Tab stop skips to #main, which can take focus', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/employers']}>
        <AdminLayout>
          <p>Body</p>
        </AdminLayout>
      </MemoryRouter>,
    )
    await userEvent.tab()
    const link = screen.getByRole('link', { name: /skip to content/i })
    expect(document.activeElement).toBe(link)
    expect(link).toHaveAttribute('href', '#main')
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })
})

describe('DrawerShell', () => {
  function Harness() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open record
        </button>
        {open && (
          <DrawerShell label="Waikato Dairy" onClose={() => setOpen(false)}>
            <button type="button">Inside</button>
          </DrawerShell>
        )}
      </>
    )
  }

  it('is labelled, closes on Escape and hands focus back to the trigger', async () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open record' })
    await tabTo(trigger)
    await userEvent.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', { name: 'Waikato Dairy' })
    expect(dialog.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })
})

describe('KpiCard period', () => {
  it('W6-daily-briefing-09: a delta names what it is compared with', () => {
    render(<KpiCard label="Signups" value={4} delta={25} />)
    expect(screen.getByText(/vs prior day/i)).toBeInTheDocument()
  })

  it('a missing baseline says so in words', () => {
    render(<KpiCard label="Signups" value={4} delta={null} />)
    expect(screen.getByText(/no figure vs prior day/i)).toBeInTheDocument()
  })

  it('renders the period when given', () => {
    render(<KpiCard label="Invoiced" value="$1,200" period="This month" />)
    expect(screen.getByText('This month')).toBeInTheDocument()
  })
})

describe('charts', () => {
  const DATA = [
    { date: '29 Nov', Signups: 0 },
    { date: '30 Nov', Signups: 3 },
    { date: '1 Dec', Signups: 1 },
  ]

  it('W6-shell-20: startEndOnly with no data does not throw', () => {
    expect(() =>
      render(
        <div style={{ width: 600, height: 300 }}>
          <AreaChart
            data={[]}
            index="date"
            categories={['Signups']}
            startEndOnly
            ariaLabel="Signups"
          />
          <BarChart
            data={[]}
            index="date"
            categories={['Signups']}
            startEndOnly
            ariaLabel="Signups"
          />
        </div>,
      ),
    ).not.toThrow()
  })

  it('carries a text summary of its data for screen readers', () => {
    render(
      <div style={{ width: 600, height: 300 }}>
        <AreaChart data={DATA} index="date" categories={['Signups']} ariaLabel="Daily signups" />
      </div>,
    )
    const table = screen.getByRole('table', { name: 'Daily signups' })
    expect(table).toHaveTextContent('30 Nov')
    expect(table).toHaveTextContent('3')
  })

  it('W6-shell-06: no bare rounded in either chart', async () => {
    const { readFileSync } = await import('node:fs')
    for (const f of ['AreaChart', 'BarChart']) {
      const src = readFileSync(`src/components/tremor/${f}.tsx`, 'utf8')
      expect(src, f).not.toMatch(/\brounded(?=[\s"'`])/)
    }
  })
})
