import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { AudienceProvider } from '@/contexts/AudienceContext'
import { Home } from '@/pages/Home'

// Concept C landing suite (Wave 2 ticket 08), replacing the v12 suite.
//
// The v12 suite asserted the shape of a page that no longer exists: a hero preview board, a
// feature strip, the "two sides of the farming workforce" split cards. Those assertions
// retired with their sections. What did NOT retire is the set of product rules underneath
// them, which concept C carries forward unchanged and which this file re-pins to the new
// markup:
//
//   1.4  a worker is never shown a personal score  -> no digit+% anywhere on the page
//   1.5  the page never disparages applicants      -> the banned vocabulary stays absent
//   1.12 pricing lives at /pricing                 -> the free-listing claim links there
//   1.15 inventory honesty                         -> zero jobs renders an empty state,
//                                                     never an invented listing
//   P2-1 no New Zealand positioning in brand voice
//
// Plus ticket 08's own contract: two doors, licensed door photographs with the work door as
// the LCP, no invented example content anywhere, and three action labels on the whole page.

/** Swapped per test. The chain shape mirrors V12Roles' query, which the board inherits. */
const db = vi.hoisted(() => ({
  result: { data: [] as unknown[], error: null as unknown },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            limit: vi.fn().mockImplementation(() => Promise.resolve(db.result)),
          }),
        }),
      }),
    }),
  },
}))

vi.mock('@/lib/observability', () => ({ reportError: vi.fn() }))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ session: null, role: null, signOut: vi.fn(), loading: false }),
}))

beforeAll(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() })),
  )
  window.matchMedia =
    window.matchMedia ||
    (vi
      .fn()
      .mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never)
})

beforeEach(() => {
  sessionStorage.clear()
  db.result = { data: [], error: null }
})

function renderHome() {
  return render(
    <MemoryRouter>
      <AudienceProvider>
        <Home />
      </AudienceProvider>
    </MemoryRouter>,
  )
}

/** Where the work door's search actually lands, read off the router rather than the href. */
function Landed() {
  const { pathname, search } = useLocation()
  return <p data-testid="landed">{`${pathname}${search}`}</p>
}

function renderSearch() {
  return render(
    <MemoryRouter>
      <AudienceProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Landed />} />
        </Routes>
      </AudienceProvider>
    </MemoryRouter>,
  )
}

/** Every href the page offers. */
function hrefs(): string[] {
  return [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href') ?? '')
}

const ROW = {
  id: 'job-1',
  title: 'Herd manager',
  region: 'Waikato',
  contract_type: 'full-time',
  accommodation: { available: true },
  employer_profiles: { farm_name: 'Rangitata Pastoral' },
}

describe('concept C landing — the two doors', () => {
  it('leads with the hero line, as the page’s one h1', () => {
    renderHome()
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0].textContent).toBe('The right people. The right farm.')
  })

  it('offers both doors', () => {
    renderHome()
    expect(
      screen.getByRole('heading', { name: /i’m looking for work/i, level: 2 }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /i’m looking for staff/i, level: 2 }),
    ).toBeInTheDocument()
  })

  it('puts the search inside the work door, at a size iOS will not zoom', () => {
    renderHome()
    const form = screen.getByRole('search')
    expect(form.getAttribute('action')).toBe('/jobs')
    // R1 (DECISIONS P3-3): 16px or larger, or iOS zooms the page on focus.
    for (const field of [
      screen.getByLabelText(/role or keyword/i),
      screen.getByLabelText(/^sector$/i),
    ]) {
      expect(field.className).toMatch(/\btext-(base|lg|xl)\b/)
    }
  })

  it('rings focus in ink on the straw door and in white on the green one', () => {
    renderHome()
    // The ring has to beat buttonClasses' own green one, which sits on the element itself, so
    // the parent's [&_:focus-visible] rule cannot be relied on for a button.
    const find = screen.getByRole('button', { name: 'Find work' })
    expect(find.className).toMatch(/focus-visible:outline-text\b/)
    // cn() must have dropped buttonClasses' own green ring, not merely followed it.
    expect(find.className).not.toMatch(/focus-visible:outline-brand\b/)
    const hire = screen
      .getByRole('heading', { name: /i’m looking for staff/i, level: 2 })
      .closest('article') as HTMLElement
    expect(within(hire).getByRole('link', { name: 'Post a job' }).className).toMatch(
      /focus-visible:outline-white\b/,
    )
  })
})

describe('concept C landing — the door photographs', () => {
  it('serves both doors from the licensed crops in public/photos/doors', () => {
    const { container } = renderHome()
    const imgs = [...container.querySelectorAll('img')]
    expect(imgs.length).toBe(2)
    for (const img of imgs) {
      expect(img.getAttribute('src')).toMatch(/^\/photos\/doors\//)
      expect(img.getAttribute('alt')).toBeTruthy()
      // Explicit box on both: the work door is the LCP and neither may shift layout.
      expect(img.getAttribute('width')).toBeTruthy()
      expect(img.getAttribute('height')).toBeTruthy()
    }
  })

  it('makes the work door the LCP and lazy-loads the hire door', () => {
    const { container } = renderHome()
    const work = container.querySelector('img[src*="work-"]')!
    const hire = container.querySelector('img[src*="hire-"]')!
    expect(work.getAttribute('fetchpriority')).toBe('high')
    expect(work.getAttribute('loading')).not.toBe('lazy')
    expect(hire.getAttribute('loading')).toBe('lazy')
    expect(hire.getAttribute('srcset')).toMatch(/1900w/)
    expect(hire.getAttribute('sizes')).toBeTruthy()
  })

  it('describes what is happening without claiming who the person is', () => {
    const { container } = renderHome()
    const alts = [...container.querySelectorAll('img')].map((i) => i.getAttribute('alt') ?? '')
    expect(alts).toContain('A farm worker walks among dairy calves in early morning light.')
    expect(alts).toContain('A farmer stands in a moving mob of sheep under low cloud.')
    for (const alt of alts) expect(alt).not.toMatch(/image of|photo of|TopFarms/i)
  })
})

describe('concept C landing — the board carries real listings only', () => {
  it('renders the honest empty state when the query returns no rows', async () => {
    renderHome()
    await waitFor(() =>
      expect(screen.getByText(/no roles listed right now/i)).toBeInTheDocument(),
    )
    expect(screen.getByText(/new farm roles appear here as employers join/i)).toBeInTheDocument()
    expect(hrefs()).toContain('/signup?role=seeker')
    expect(hrefs()).toContain('/signup?role=employer')
  })

  it('renders a row from real columns only, with no invented pay or roster', async () => {
    db.result = { data: [ROW], error: null }
    renderHome()
    // Scoped to the board: the Dairy sector card names "Herd manager" among its typical roles.
    const board = screen.getByRole('heading', { name: /jobs on the board/i }).closest('section')!
    const row = await within(board as HTMLElement).findByRole('link', { name: /herd manager/i })
    expect(row.getAttribute('href')).toBe('/jobs/job-1')
    const card = row.closest('li')!
    expect(within(card).getByText('Rangitata Pastoral')).toBeInTheDocument()
    expect(within(card).getByText('Waikato')).toBeInTheDocument()
    expect(within(card).getByText('Full-time')).toBeInTheDocument()
    expect(within(card).getByText('Accommodation')).toBeInTheDocument()
    // Pay and roster are not columns of this query, so the row may never show them.
    expect(card.textContent ?? '').not.toMatch(/\$|roster|on, \d off/i)
  })

  it('says so when the query fails, and still offers the full board', async () => {
    db.result = { data: null, error: { message: 'boom' } }
    renderHome()
    await waitFor(() =>
      expect(screen.getByText(/roles could not be loaded/i)).toBeInTheDocument(),
    )
    expect(hrefs()).toContain('/jobs')
  })

  it('announces the loading state rather than showing silent shapes', () => {
    renderHome()
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
  })

  it('ships none of the invented example content concept C prototyped (P3-6)', async () => {
    db.result = { data: [ROW], error: null }
    const { container } = renderHome()
    await screen.findByRole('link', { name: /herd manager/i })
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/Example/)
    expect(text).not.toMatch(/12 applicants/)
    expect(text).not.toMatch(/shortlisted/i)
    expect(text).not.toMatch(/made.up|not live jobs/i)
    // The invented match example and the general-job-site comparison went with them.
    expect(text).not.toMatch(/Riverbend Dairy|what a good match looks like|general job site/i)
  })
})

describe('concept C landing — routes and labels', () => {
  it('sends every sector to the board as a real jobs.sector filter', () => {
    renderHome()
    const sectorLinks = hrefs().filter((h) => h.startsWith('/jobs?'))
    expect(sectorLinks.length).toBeGreaterThanOrEqual(6)
    for (const h of sectorLinks) expect(h).toMatch(/^\/jobs\?sector=/)
    // dairy, sheep_beef and cropping are values jobs.sector can hold (migration 013). The
    // other three have none; the job wizard files them under `other`, so they go there rather
    // than becoming a title search for the sector word (P4 audit M2).
    expect(sectorLinks).toContain('/jobs?sector=dairy')
    expect(sectorLinks).toContain('/jobs?sector=cropping')
    expect(sectorLinks).toContain('/jobs?sector=other')
    expect(sectorLinks.some((h) => /[?&]q=/.test(h))).toBe(false)
  })

  it.each([
    ['Viticulture', 'pruner', '/jobs?q=pruner'],
    ['Dairy', 'relief milker', '/jobs?q=relief+milker&sector=dairy'],
    ['Viticulture', '', '/jobs?sector=other'],
  ])(
    'searches %s for "%s" at %s',
    async (sector, keyword, destination) => {
      // /jobs reads q as one ILIKE on the title (JobSearch.tsx:293), so a sector folded in
      // beside the keyword matches nothing the keyword alone would have found. A keyword with
      // one of the `other` sectors drops the sector: a pruner filed under Mixed still shows.
      renderSearch()
      if (keyword) await userEvent.type(screen.getByLabelText(/role or keyword/i), keyword)
      await userEvent.selectOptions(screen.getByLabelText(/^sector$/i), sector)
      await userEvent.click(screen.getByRole('button', { name: 'Find work' }))
      expect(await screen.findByTestId('landed')).toHaveTextContent(destination)
    },
  )

  it('carries exactly three action labels, plus the nav-shaped links', () => {
    const { container } = renderHome()
    const main = container.querySelector('main')!
    // "Pricing" and the sector links are nav-shaped, not actions. A sector link is identified
    // by its href, not its text: the sector card carries its typical roles inside the link.
    const ALLOWED = new Set(['Find work', 'Post a job', 'Create a profile', 'How hiring works', 'Pricing'])
    const labels = [...main.querySelectorAll('a, button')]
      .filter((el) => !(el.getAttribute('href') ?? '').startsWith('/jobs?'))
      .map((el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim())
    expect(labels.length).toBeGreaterThan(5)
    for (const label of labels) {
      expect(ALLOWED, `unexpected action label "${label}"`).toContain(label)
    }
    for (const wanted of ['Find work', 'Post a job', 'Create a profile']) {
      expect(labels).toContain(wanted)
    }
  })

  it('ships no dead links', () => {
    renderHome()
    const all = hrefs()
    expect(all.length).toBeGreaterThan(0)
    for (const h of all) {
      expect(h).not.toBe('#')
      expect(h).not.toBe('')
    }
  })
})

describe('concept C landing — product rules carried forward', () => {
  it('P2-1: carries no New Zealand positioning', () => {
    const { container } = renderHome()
    expect(container.textContent ?? '').not.toMatch(/New Zealand|NZ\b/)
  })

  it('1.4: never shows a worker a personal score', () => {
    const { container } = renderHome()
    expect(container.textContent ?? '').not.toMatch(/\d+\s?%/)
  })

  it('1.5: never disparages applicants', () => {
    const { container } = renderHome()
    const text = (container.textContent ?? '').toLowerCase()
    for (const banned of [
      'time-waster',
      'timewaster',
      'unqualified',
      'weed out',
      'filter out the',
      'no-hopers',
    ]) {
      expect(text).not.toContain(banned)
    }
  })

  it('says matched, never sorted', () => {
    const { container } = renderHome()
    expect(container.textContent ?? '').toMatch(/matched/i)
    expect(container.textContent ?? '').not.toMatch(/\bsorted\b/i)
  })

  it('1.12: states the pricing position and links out, without bands on the page', () => {
    const { container } = renderHome()
    expect(container.textContent).toMatch(/listing (a job )?is free/i)
    expect(hrefs()).toContain('/pricing')
    expect(container.textContent).not.toMatch(/\$200|\$400|\$800/)
  })
})

describe('concept C landing — accessibility floor', () => {
  it('hides every decorative mark from assistive tech', () => {
    const { container } = renderHome()
    const svgs = [...container.querySelectorAll('svg')]
    expect(svgs.length).toBeGreaterThan(0)
    for (const svg of svgs) expect(svg.getAttribute('aria-hidden')).toBe('true')
  })

  it('gives every region of content a heading', () => {
    const { container } = renderHome()
    const main = container.querySelector('main')!
    for (const section of main.querySelectorAll('section[aria-labelledby]')) {
      const id = section.getAttribute('aria-labelledby')!
      expect(container.querySelector(`#${id}`), `no element carries id="${id}"`).toBeTruthy()
    }
    // Every section in main is labelled: a region with no heading is the defect DESIGN.md §5
    // calls out as invisible to axe.
    expect(main.querySelectorAll('section:not([aria-labelledby])')).toHaveLength(0)
  })

  it('gives the sector list real list semantics', () => {
    renderHome()
    const sectors = screen.getByRole('heading', { name: /what kind of farm work/i })
      .closest('section') as HTMLElement
    expect(within(sectors).getAllByRole('listitem')).toHaveLength(6)
  })

  it('runs one authored moment, on the hero only', () => {
    const { container } = renderHome()
    const risen = [...container.querySelectorAll('.motion-rise')]
    // h1, lede, the phone hire strip and the two doors (D5).
    expect(risen).toHaveLength(5)
    expect(container.querySelectorAll('main .animate-pulse')).toHaveLength(0)
  })
})
