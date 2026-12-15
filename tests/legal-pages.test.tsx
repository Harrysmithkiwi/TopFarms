import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { MemoryRouter } from 'react-router'
import { AudienceProvider } from '@/contexts/AudienceContext'
import { Terms } from '@/pages/legal/Terms'
import { Privacy } from '@/pages/legal/Privacy'
import { usePageMeta } from '@/lib/usePageMeta'

// Wave 2 ticket 03 — the legal pages carry pricing v3 (P3-4, legal-draft.md).
//
// Every expected string below was extracted mechanically from
// .planning/_archive/2026-12-13/design-uplift/waves/wave-2/legal-draft.md, not retyped. The draft is the
// operator's ruling and it is the independent source of truth: if the page and the draft
// ever disagree, this file is what says so.
//
// The seam is the page component, because a reader observes rendered text, not JSX.

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: null, role: null, signOut: vi.fn(), loading: false }),
}))
vi.mock('@/lib/usePageMeta', () => ({ usePageMeta: vi.fn() }))

// 2026-12-14 pilot pass (business review B3, P3-P6): the fee and guarantee strings below were
// changed with the draft PR "Terms and Privacy pilot pass", pending Harry's ruling. Until he rules,
// this file holds the DRAFT, not a ruled text.
const TERMS_5 = {
  free: 'Posting job listings is free, with no limit on the number of listings. Creating an account and browsing is free for job seekers.',
  fee: "Employers pay a one-off placement fee only when they hire through TopFarms. The fee is set by the salary band on the listing, as shown on our pricing page: $200 + GST for roles under $55,000, $400 + GST for $55,000 to $80,000, and $800 + GST for $80,000 and above. A role whose title includes manager, head, senior or supervisor moves up one band. A role paid by the hour is $200 + GST, before any move up a band for its title. All fees are in NZD and exclude GST, which is added to the invoice. The employer accepts the fee when they shortlist a candidate, which is when the candidate's contact details and CV are released. The fee is invoiced when the employer confirms the hire and is payable within 14 days. Invoices are issued and paid through Stripe.",
  guarantee:
    'Replacement guarantee. Permanent and fixed-term placements include a replacement guarantee: 90 days for permanent roles and 30 days for fixed-term roles (listed as "Fixed term / contract"), counted from the day the person starts work. Casual and relief placements carry no guarantee. If the person hired leaves within that period, we will rematch and relist the role free of charge, and no placement fee is payable for the replacement. If no replacement is shortlisted within 60 days of the person leaving, the original placement fee becomes a credit against the employer\'s next placement fee. The guarantee does not give a cash refund, except where the law requires otherwise.',
  hire: "Confirming a hire. When a candidate accepts a job offer from an employer, the employer must confirm the hire on TopFarms within 7 days of the acceptance. The placement fee applies to any hire of a candidate introduced through TopFarms, for any role, made within 6 months of the candidate's contact details being released to the employer, whether or not the hire is confirmed on TopFarms. A candidate is introduced through TopFarms when the employer shortlists them.",
  workerNeverPays: "The placement fee is the employer's cost. An employer must not deduct it from a worker's pay, ask a worker to pay it, or recover it from a worker in any other way.",
  exclusionsLead: 'The guarantee does not apply if:',
  exclusions: [
    'the placement fee invoice was not paid within 14 days;',
    'the role is made redundant, restructured or materially changed; or',
    "the employer ends the employment for reasons other than the person's performance or conduct.",
  ],
}

const PRIVACY_LINES = {
  payment:
    'Payment information — placement fee invoices are issued and paid through Stripe. We do not store your full card details; Stripe provides us a payment record.',
  invoicing: 'To invoice placement fees and send service emails (verification, notifications).',
}

function renderPage(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <AudienceProvider>{ui}</AudienceProvider>
    </MemoryRouter>,
  )
}

/** JSX already single-spaces its text; this makes the assertion immune to how it reflows. */
function flat(el: HTMLElement): string {
  return (el.textContent ?? '').replace(/\s+/g, ' ')
}

beforeEach(() => {
  vi.mocked(usePageMeta).mockClear()
  sessionStorage.clear()
})

describe('Terms §5: free listings, a placement fee, a guarantee (W2-legal-01)', () => {
  it('carries the three ruled paragraphs verbatim', () => {
    const { container } = renderPage(<Terms />)
    const text = flat(container)
    expect(text).toContain(TERMS_5.free)
    expect(text).toContain(TERMS_5.fee)
    expect(text).toContain(TERMS_5.guarantee)
    expect(text).toContain(TERMS_5.hire)
  })

  it('forbids passing the fee on to the worker', () => {
    const { container } = renderPage(<Terms />)
    expect(flat(container)).toContain(TERMS_5.workerNeverPays)
  })

  it('no longer says every placement fee carries a guarantee', () => {
    const { container } = renderPage(<Terms />)
    expect(flat(container)).not.toContain('Every placement fee includes')
  })

  it('carries the exclusions as list items', () => {
    const { container } = renderPage(<Terms />)
    expect(flat(container)).toContain(TERMS_5.exclusionsLead)
    const items = [...container.querySelectorAll('li')].map((li) =>
      (li.textContent ?? '').replace(/\s+/g, ' '),
    )
    for (const exclusion of TERMS_5.exclusions) expect(items).toContain(exclusion)
  })

  it('keeps the /pricing link on "pricing page"', () => {
    renderPage(<Terms />)
    expect(screen.getByRole('link', { name: 'pricing page' })).toHaveAttribute('href', '/pricing')
  })

  it('no longer says listings are paid or non-refundable', () => {
    const { container } = renderPage(<Terms />)
    const text = flat(container)
    expect(text).not.toContain('listing fees are non-refundable')
    expect(text).not.toContain('priced per listing')
  })
})

describe('Privacy: placement-fee invoicing, not listing payments (W2-legal-02)', () => {
  it('carries both ruled lines verbatim', () => {
    const { container } = renderPage(<Privacy />)
    const text = flat(container)
    expect(text).toContain(PRIVACY_LINES.payment)
    expect(text).toContain(PRIVACY_LINES.invoicing)
  })

  it('no longer mentions listing payments', () => {
    const { container } = renderPage(<Privacy />)
    const text = flat(container)
    expect(text).not.toContain('listing payments')
    expect(text).not.toContain('payments for job listings')
  })
})

describe('Privacy: pilot pass (B2, P2)', () => {
  it('names every processor and the Seoul hosting', () => {
    const { container } = renderPage(<Privacy />)
    const text = flat(container)
    for (const name of ['Supabase', 'Vercel', 'Stripe', 'Resend', 'Cloudflare', 'Sentry', 'Firecrawl', 'Anthropic'])
      expect(text).toContain(name)
    expect(text).toContain('Seoul, South Korea')
  })

  it('tells people collected indirectly how to have their details deleted', () => {
    const { container } = renderPage(<Privacy />)
    const text = flat(container)
    expect(text).toContain('Information we collect from somewhere other than you')
    expect(text).toContain('If you reply STOP')
  })
})

describe('legal titles and dates (W2-legal-03, W2-legal-04, W2-legal-07)', () => {
  it('Terms is sentence case in the h1 and the document title', () => {
    renderPage(<Terms />)
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of service' })).toBeInTheDocument()
    expect(usePageMeta).toHaveBeenCalledWith(
      'Terms of service — TopFarms',
      'The terms that govern use of TopFarms.',
    )
  })

  it('Privacy is sentence case, and its meta keeps the Privacy Act', () => {
    renderPage(<Privacy />)
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument()
    expect(usePageMeta).toHaveBeenCalledWith(
      'Privacy policy — TopFarms',
      'How TopFarms collects, uses, and protects your personal information under the New Zealand Privacy Act 2020.',
    )
  })

  it.each([
    ['Terms', <Terms key="t" />],
    ['Privacy', <Privacy key="p" />],
  ])('%s was last updated 14 December 2026', (_name, ui) => {
    const { container } = renderPage(ui)
    expect(flat(container)).toContain('Last updated: 14 December 2026')
  })
})

describe('LegalLayout material (v3.0 canon)', () => {
  // A source scan: jsdom has no cascade, so an alpha ink class renders identically to a
  // token one. The property worth holding is in the source.
  const layout = readFileSync(resolve(__dirname, '..', 'src/pages/legal/LegalLayout.tsx'), 'utf-8')
    .split('\n')
    .filter((l) => {
      const t = l.trimStart()
      return !t.startsWith('//') && !t.startsWith('*') && !t.startsWith('/*')
    })
    .join('\n')

  it('uses the ink tokens, never alpha ink', () => {
    expect(layout).not.toMatch(/text-text\//)
    expect(layout).toContain('text-text-muted')
  })

  it('sets legal h2s at 700 and off the display face', () => {
    expect(layout).toContain('[&_h2]:font-bold')
    expect(layout).not.toMatch(/font-serif|font-display/)
  })
})
