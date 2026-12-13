import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

// L-24: the unsubscribe page. Opening the link changes nothing; only the button does, so a mail
// scanner pre-opening the link cannot turn a seeker's alerts off.

const invoke = vi.fn()
vi.mock('@/lib/supabase', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }))
vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

import { AlertUnsubscribe } from '@/pages/alerts/AlertUnsubscribe'

const TOKEN = 'v1.22222222-2222-4222-8222-222222222222.sig'

function renderAt(search: string) {
  return render(
    <MemoryRouter initialEntries={[`/alerts/unsubscribe${search}`]}>
      <AlertUnsubscribe />
    </MemoryRouter>,
  )
}

const press = () => fireEvent.click(screen.getByRole('button', { name: 'Stop job alert emails' }))

describe('AlertUnsubscribe page', () => {
  beforeEach(() => invoke.mockReset())

  it('idle: asks, and opening the page calls nothing', () => {
    renderAt(`?token=${encodeURIComponent(TOKEN)}`)
    expect(screen.getByRole('heading', { level: 1, name: 'Stop job alert emails?' })).toBeInTheDocument()
    expect(invoke).not.toHaveBeenCalled()
  })

  it('done: the button POSTs the token and confirms', async () => {
    invoke.mockResolvedValue({ data: 'ok', error: null })
    renderAt(`?token=${encodeURIComponent(TOKEN)}`)
    press()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'You won’t get job alert emails any more. You can turn them back on from your profile.',
    )
    expect(invoke).toHaveBeenCalledWith('alert-unsubscribe', { body: { token: TOKEN } })
  })

  it('sending: the button is busy while the request is in flight', async () => {
    let finish: (v: unknown) => void = () => {}
    invoke.mockReturnValue(new Promise((r) => (finish = r)))
    renderAt(`?token=${encodeURIComponent(TOKEN)}`)
    press()
    expect(await screen.findByRole('button', { name: /Stop job alert emails/ })).toHaveAttribute('aria-busy', 'true')
    finish({ data: 'ok', error: null })
    await screen.findByRole('status')
  })

  it('bad link: no token shows it without calling anything', () => {
    renderAt('')
    expect(screen.getByRole('heading', { level: 1, name: 'This link doesn’t work' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop job alert emails' })).toBeNull()
    expect(invoke).not.toHaveBeenCalled()
  })

  it('bad link: a refused token (400) shows it', async () => {
    invoke.mockResolvedValue({ data: null, error: { context: new Response('', { status: 400 }) } })
    renderAt(`?token=${encodeURIComponent(TOKEN)}`)
    press()
    expect(await screen.findByRole('heading', { level: 1, name: 'This link doesn’t work' })).toBeInTheDocument()
  })

  it('error: a failure offers a retry that tries again', async () => {
    invoke.mockResolvedValueOnce({ data: null, error: { context: new Response('', { status: 500 }) } })
    renderAt(`?token=${encodeURIComponent(TOKEN)}`)
    press()
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t stop your job alerts')
    invoke.mockResolvedValueOnce({ data: 'ok', error: null })
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('status')).toHaveTextContent('You won’t get job alert emails any more')
    expect(invoke).toHaveBeenCalledTimes(2)
  })
})
