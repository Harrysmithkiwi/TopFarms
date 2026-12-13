import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AudienceProvider } from '@/contexts/AudienceContext'
import { ForEmployers } from '@/pages/ForEmployers'
import { Pricing } from '@/pages/Pricing'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// v12 port of /for-employers and /pricing (docs/design/v12-DIRECTIVE.md §0 scope line).
//
// WHY THIS SUITE EXISTS: these two routes were explicitly left on the v13 world when Home
// landed, so "See pricing" from the new landing dropped the visitor into the old design
// mid-journey. That is a recipient-visible seam on the surface the first outreach lands on.
//
// The port is a COSTUME CHANGE. So the assertions come in two halves: the content half pins
// that nothing was rewritten (every price, band and claim survives verbatim — 1.19 is a
// commercial fact carried forward, not a design decision), and the world half pins that the
// v13 idiom is actually gone rather than merely recoloured.

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: null, role: null, signOut: vi.fn(), loading: false }),
}))

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (vi
      .fn()
      .mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never)
})

function renderPage(node: React.ReactElement) {
  return render(
    <MemoryRouter>
      <AudienceProvider>{node}</AudienceProvider>
    </MemoryRouter>,
  )
}

const EMPLOYERS_SRC = readFileSync(join(process.cwd(), 'src/pages/ForEmployers.tsx'), 'utf-8')
const PRICING_SRC = readFileSync(join(process.cwd(), 'src/pages/Pricing.tsx'), 'utf-8')
// Wave 2 ticket 08 deleted V12Sections with the v12 landing. The guard below follows the
// landing's sections to their new home rather than retiring with the old file: the reflex it
// exists to stop is reuse, and the new file is what a future session would reuse from.
const SECTIONS_SRC = readFileSync(join(process.cwd(), 'src/components/landing/HomeC.tsx'), 'utf-8')
const HOME_SRC = readFileSync(join(process.cwd(), 'src/pages/Home.tsx'), 'utf-8')

describe('the two ported routes now live in the v12 world', () => {
  it.each([
    ['ForEmployers', EMPLOYERS_SRC],
    ['Pricing', PRICING_SRC],
  ])('%s uses the V12 kit rather than hand-rolled chrome', (_name, src) => {
    expect(src).toContain("from '@/components/landing/v12/V12Kit'")
  })

  it.each([
    ['ForEmployers', EMPLOYERS_SRC],
    ['Pricing', PRICING_SRC],
  ])('%s drops the retired v13 devices', (_name, src) => {
    // v11 1.6-1.8, retired: the dark green panel and its repeating-gradient grille.
    expect(src).not.toContain('v13-dark')
    expect(src).not.toContain('repeating-linear-gradient')
    // The v13 palette must not survive alongside the fern ramp; two worlds on one page is
    // exactly the seam this port exists to close.
    expect(src).not.toMatch(/\bbg-green(-\d)?\b/)
    expect(src).not.toMatch(/\bbg-lime\b/)
    expect(src).not.toMatch(/\bfont-bricolage\b/)
  })

  // The hand-drawn pastoral SVGs were rejected by the operator twice. They regenerated the
  // second time only because the component file still existed and reuse is the default
  // reflex. The file is deleted; this gate is what stops a third time.
  it.each([
    ['ForEmployers', EMPLOYERS_SRC],
    ['Pricing', PRICING_SRC],
    ['HomeC', SECTIONS_SRC],
    ['Home', HOME_SRC],
  ])('%s ships no hand-drawn scene illustration', (_name, src) => {
    expect(src).not.toMatch(/<Pastoral(Hero|Band|Vignette)/)
    expect(src).not.toContain("from '@/components/landing/PastoralScene'")
  })

  it('the PastoralScene component no longer exists', () => {
    expect(existsSync(join(process.cwd(), 'src/components/landing/PastoralScene.tsx'))).toBe(false)
  })

  it('no eyebrow label survives above a heading (v12 §5)', () => {
    // The v13 page opened with a "For employers" kicker above the h1. The directive bans the
    // device on this surface; the h1 and the page title still carry the meaning.
    //
    // Scoped to NON-LINK elements deliberately: the shell's nav legitimately links to
    // /for-employers with that same text, and a bare queryByText cannot tell a kicker from
    // navigation. The eyebrow is the uppercase-tracked label, so pin its shape too.
    const { container } = renderPage(<ForEmployers />)
    const nonLinkEyebrow = [...container.querySelectorAll('p, span, div')].filter(
      (el) => el.children.length === 0 && el.textContent?.trim() === 'For employers',
    )
    expect(nonLinkEyebrow).toHaveLength(0)
    expect(EMPLOYERS_SRC).not.toMatch(/uppercase/)
    expect(EMPLOYERS_SRC).not.toMatch(/tracking-\[\.08em\]/)
  })

  it('fern-500 is never used as text (v12 §2 — 3.54:1 on fern-900)', () => {
    for (const src of [EMPLOYERS_SRC, PRICING_SRC]) {
      expect(src).not.toMatch(/text-fern-500/)
    }
  })
})

describe('ForEmployers — content survived the port', () => {
  it('keeps its one h1 and the narrowed promise', () => {
    renderPage(<ForEmployers />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent('What happens after you post.')
  })

  it('keeps all three steps, in order, with their copy', () => {
    renderPage(<ForEmployers />)
    for (const h of ['Post the whole job', 'Applicants arrive matched', 'You decide who to ring']) {
      expect(screen.getByText(h)).toBeInTheDocument()
    }
    // v11 1.5 carried forward as a prohibition — this is the sentence that carries it now.
    expect(screen.getByText(/Every applicant stays on the list/)).toBeInTheDocument()
    expect(screen.getByText(/Nothing is auto-rejected on your behalf/)).toBeInTheDocument()
  })

  it('keeps every listing-includes claim', () => {
    renderPage(<ForEmployers />)
    for (const h of [
      '30 days live',
      'Matched applicants throughout',
      'Every listing free',
      // Wave 2 ticket 06: the title now matches the hedge in its body.
      'Verified documents shown',
    ]) {
      expect(screen.getByText(h)).toBeInTheDocument()
    }
    expect(screen.queryByText('Documents already verified')).not.toBeInTheDocument()
  })

  it('says applicants are matched, never sorted (ticket 06)', () => {
    renderPage(<ForEmployers />)
    expect(
      screen.getByText('Applicants are matched as they apply, not once when the listing closes.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/stays ordered/)).not.toBeInTheDocument()
  })

  it('the step numeral is a plain display numeral, not an icon tile', () => {
    renderPage(<ForEmployers />)
    for (const n of ['01', '02', '03']) {
      const el = screen.getByText(n)
      expect(el.className).not.toMatch(/rounded-full/)
      expect(el.className).toMatch(/font-black/)
      expect(el.className).toMatch(/tabular-nums/)
    }
  })

  // Both scoped to <main>: the shell is ticket 01's, and a footer change should not fail a
  // page assertion.
  it('every step and card title is 700', () => {
    const { container } = renderPage(<ForEmployers />)
    const titles = [...container.querySelectorAll('main h3')]
    expect(titles.length).toBe(7)
    for (const t of titles) expect(t.className).toMatch(/font-bold/)
  })

  it('the close panel has no empty decorative half', () => {
    // for-employers-01: a leftover photo slot that stacked into an empty green slab at 390.
    const { container } = renderPage(<ForEmployers />)
    expect([...container.querySelectorAll('main div[aria-hidden="true"]')]).toHaveLength(0)
  })

  it('still routes to real destinations only', () => {
    const { container } = renderPage(<ForEmployers />)
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs.length).toBeGreaterThan(0)
    for (const h of hrefs) {
      expect(h).toBeTruthy()
      expect(h).not.toBe('#')
    }
    expect(hrefs).toContain('/signup?role=employer')
    expect(hrefs).toContain('/pricing')
  })
})

describe('Pricing — the numbers are untouched', () => {
  // Wave 2 ticket 02 (P3-4): the amounts do not move, but TopFarms is GST-registered, so
  // every fee figure now carries "+ GST" and the range takes an en dash.
  it('keeps the v3 bands verbatim, with GST (1.19, a commercial fact)', () => {
    renderPage(<Pricing />)
    // "+ GST" is a block child of the figure, so the figure reads "$200–800 + GST" as one
    // run to a screen reader while never wrapping mid-figure.
    expect(screen.getByText('$200–800')).toHaveTextContent('$200–800 + GST')
    expect(screen.getByText('Under $55k: $200 + GST')).toBeInTheDocument()
    expect(screen.getByText('$55k to $80k: $400 + GST')).toBeInTheDocument()
    expect(screen.getByText('$80k and above: $800 + GST')).toBeInTheDocument()
    expect(screen.getByText('Manager, head, senior and supervisor roles move up one band')).toBeInTheDocument()
  })

  it('shows no fee figure without "+ GST"', () => {
    const { container } = renderPage(<Pricing />)
    const employer = [...container.querySelectorAll('.emp-only')]
    expect(employer.length).toBeGreaterThan(0)
    // Own text nodes, not textContent: the price element's "+ GST" is a child, and a
    // parent would otherwise inherit any descendant's GST and pass vacuously.
    const own = (el: Element) =>
      [...el.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent ?? '')
        .join(' ')
    const fees = employer
      .flatMap((el) => [...el.querySelectorAll('*')])
      .filter((el) => /\$(200|400|800)(?!\d)/.test(own(el)))
    expect(fees.length).toBeGreaterThanOrEqual(5)
    for (const el of fees) expect(el.textContent).toMatch(/\+ GST/)
  })

  it('the tier price is the 900 display figure, not a 500 serif (pricing-03)', () => {
    expect(PRICING_SRC).toMatch(/font-black tracking-\[-0\.03em\]/)
    expect(PRICING_SRC).not.toMatch(/font-medium/)
  })

  it('quotes no agency statistic (pricing-01)', () => {
    const { container } = renderPage(<Pricing />)
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/15 to 20/)
    expect(text).not.toMatch(/of first-year salary/)
    expect(
      screen.getByText(
        'Ours is a fixed fee of $200 to $800 + GST, published on this page before anyone applies, with a guarantee attached.',
      ),
    ).toBeInTheDocument()
  })

  it('states the guarantee remedy and its exclusions (P3-4)', () => {
    renderPage(<Pricing />)
    const guarantee = screen.getByText(/Every placement fee includes a replacement guarantee/)
    expect(guarantee).toHaveTextContent('becomes a credit against your next placement')
    expect(guarantee).toHaveTextContent('if the invoice was not paid within 14 days')
    expect(guarantee).toHaveTextContent('redundant, restructured or materially changed')
    expect(guarantee).toHaveTextContent('Casual and relief work carries no guarantee')
    // The subscription answer is unchanged by P3-4.
    expect(screen.getByText(/No subscriptions, no contracts/)).toBeInTheDocument()
  })

  it('tells a seeker the truth: employers list free, and no dead toggle (pricing-02)', () => {
    const { container } = renderPage(<Pricing />)
    const seeker = [...container.querySelectorAll('.seek-only')]
      .map((el) => el.textContent ?? '')
      .join(' ')
    expect(seeker).toMatch(/Employers list for free and pay only when they hire/)
    expect(seeker).toMatch(/Employers list for free and pay a one-off fee only when they hire/)
    expect(seeker).not.toMatch(/pay to list|per listing|employer view/i)
  })

  it('keeps listing free and unlimited, and the guarantee windows', () => {
    renderPage(<Pricing />)
    expect(screen.getByText('Unlimited listings')).toBeInTheDocument()
    expect(screen.getByText('Permanent roles: 90 days')).toBeInTheDocument()
    expect(screen.getByText('Fixed term roles: 30 days')).toBeInTheDocument()
  })

  it('does not resurrect the retired listing ladder or Featured', () => {
    // Directive 1.19 retired the 100/150/200 ladder and "first listing free"; Featured ($99)
    // is deliberately absent, not forgotten.
    const { container } = renderPage(<Pricing />)
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/first listing free/i)
    expect(text).not.toMatch(/\$99\b/)
  })

  it('keeps exactly one h1 carrying both audience strings (1.11)', () => {
    renderPage(<Pricing />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    // Both strings live in the DOM; CSS picks one, so the page is correct without JS.
    expect(within(h1s[0]).getByText('What it costs')).toBeInTheDocument()
    expect(within(h1s[0]).getByText(/Workers never pay/)).toBeInTheDocument()
  })

  it('keeps the audience-swap hooks the shell CSS drives', () => {
    // .v13-shell[data-aud="seeker"] in index.css is the mechanism. A port that dropped these
    // class names would silently serve employers the seeker page.
    const { container } = renderPage(<Pricing />)
    expect(container.querySelectorAll('.emp-only').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('.seek-only').length).toBeGreaterThan(0)
  })

  it('never shows a worker a numeric match score (1.4, carried forward)', () => {
    const { container } = renderPage(<Pricing />)
    // A digit immediately followed by % — the shape 1.4 forbids. Dollar figures are fine.
    expect(container.textContent ?? '').not.toMatch(/\d\s*%/)
  })
})

describe('both pages keep the accessibility floor', () => {
  it.each([
    ['ForEmployers', <ForEmployers key="e" />],
    ['Pricing', <Pricing key="p" />],
  ])('%s marks every decorative svg aria-hidden', (_name, node) => {
    const { container } = renderPage(node)
    const svgs = [...container.querySelectorAll('svg')]
    expect(svgs.length).toBeGreaterThan(0)
    for (const svg of svgs) {
      expect(svg.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it.each([
    ['ForEmployers', <ForEmployers key="e" />],
    ['Pricing', <Pricing key="p" />],
  ])('%s gives every section heading an accessible name', (_name, node) => {
    const { container } = renderPage(node)
    for (const section of container.querySelectorAll('section[aria-labelledby]')) {
      const id = section.getAttribute('aria-labelledby')!
      expect(container.querySelector(`#${id}`), `no element carries id="${id}"`).toBeTruthy()
    }
  })
})
