import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { Container, Display } from './v12/V12Kit'
import {
  IconArable,
  IconCheck,
  IconDairy,
  IconForestry,
  IconHorticulture,
  IconPin,
  IconSheepBeef,
  IconViticulture,
} from './LandingIcons'

// The home page as concept C, the "gate and board" (design-lab/src/ConceptC.tsx, the .v9
// variant), ported onto the product's own tokens. Ticket 08, rulings P3-3 and P3-6.
//
// THESIS — two front doors, and the board right under them. Straw means "I'm looking for
// work", the deep green means "I'm looking for staff", and the worker's door IS the search.
// The page is the marketplace rather than a picture of one, which is why the board below the
// doors fetches real listings and shows an empty state when there are none.
//
// WHAT THE PROTOTYPE HAD AND THIS DOES NOT (P3-6 §2, no invented content):
//   - the four "Example" listings, their made-up pay and rosters, and the note admitting it
//   - the general-job-site comparison figure, which quotes an advert nobody wrote
//   - the whole "What a good match looks like" section: its farm and its person are invented
// The live Home's own inventions went with them: the hero preview board, and the split cards
// with "12 applicants" and "3 shortlisted, 2 interviewing".
//
// CANON — one action green; straw is a fill on the work side only, so the hire door's ticks
// are brand-lite rather than concept C's straw; 900 only at 28px and up, 700 below it; every
// action is a pill through buttonClasses; the one authored moment is the hero rise (D5).

/* ============================ links and sectors ============================ */

const SECTORS = [
  'Dairy',
  'Sheep & beef',
  'Horticulture',
  'Viticulture',
  'Arable',
  'Forestry',
] as const
type Sector = (typeof SECTORS)[number]

const ALL_SECTORS = 'All sectors'

/** Every Home sector lands on a real `jobs.sector` value, so /jobs filters, pills, clears and
 *  saves it (P4 audit M2, M3). The CHECK allows `('dairy','sheep_beef','cropping','deer',
 *  'mixed','other')` (migration 013) and the job wizard offers exactly those, so an orchard,
 *  vineyard or forestry job is filed under `other`, and that is where those three point. They
 *  used to send the sector word as `q`, a title search no "Orchard hand" listing can match. */
const SECTOR_VALUE: Record<Sector, string> = {
  Dairy: 'dairy',
  'Sheep & beef': 'sheep_beef',
  Horticulture: 'other',
  Viticulture: 'other',
  Arable: 'cropping',
  Forestry: 'other',
}

/** A sector is NEVER folded into the keyword: /jobs reads `q` as one `ILIKE '%…%'` on the
 *  title, so "pruner Viticulture" matches nothing "pruner" alone would. With a keyword, the
 *  three sectors that share `other` are dropped rather than narrowed to it: a pruner filed
 *  under Mixed would otherwise vanish from a search for "pruner". */
function jobsFor(sector: string, keyword = ''): string {
  const params = new URLSearchParams()
  const q = keyword.trim()
  const value = SECTOR_VALUE[sector as Sector]
  if (q) params.set('q', q)
  if (value && !(q && value === 'other')) params.set('sector', value)
  const search = params.toString()
  return search ? `/jobs?${search}` : '/jobs'
}

/** Role names only: no counts, and no claim about how many of each are listed. */
const SECTOR_ROLES: Record<Sector, string> = {
  Dairy: 'Herd manager, 2IC, farm assistant, relief milker',
  'Sheep & beef': 'Shepherd, stock manager, general hand, fencer',
  Horticulture: 'Orchard hand, packhouse supervisor, grower',
  Viticulture: 'Vineyard hand, pruner, machinery operator',
  Arable: 'Tractor driver, harvest operator, irrigation',
  Forestry: 'Planting crew, silviculture, harvesting',
}

const SECTOR_ICON: Record<Sector, typeof IconDairy> = {
  Dairy: IconDairy,
  'Sheep & beef': IconSheepBeef,
  Horticulture: IconHorticulture,
  Viticulture: IconViticulture,
  Arable: IconArable,
  Forestry: IconForestry,
}

/* ================================== the hero ================================== */

/** The work door's search. Without JS the form still reaches the board on the keyword; the
 *  sector select carries no `name` deliberately, because its option text is not the `sector`
 *  value /jobs reads ("Sheep & beef" is `sheep_beef`). With JS, jobsFor maps it. */
function Search() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [sector, setSector] = useState<string>(ALL_SECTORS)
  const field = 'grid gap-0.5 rounded-8 px-3 py-2'
  // No outline-none: in Tailwind v4 that silently kills the ring, and the ink ring the shell
  // paints on :focus-visible is the one the straw door needs anyway.
  const control = 'text-text min-h-8 w-full bg-transparent text-base font-medium'

  return (
    <form
      action="/jobs"
      role="search"
      aria-label="Search farm jobs"
      onSubmit={(e) => {
        e.preventDefault()
        void navigate(jobsFor(sector, q))
      }}
      className="mt-5 grid gap-2 rounded-16 bg-surface p-2 sm:grid-cols-[minmax(0,1fr)_auto]"
    >
      <label className={`${field} sm:col-span-2`}>
        <span className="text-text-muted text-sm font-medium">Role or keyword</span>
        <input
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Shepherd, relief milker, tractor driver"
          className={`${control} placeholder:text-text-subtle`}
        />
      </label>
      <label className={`${field} bg-bg`}>
        <span className="text-text-muted text-sm font-medium">Sector</span>
        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className={`${control} cursor-pointer`}
        >
          <option>{ALL_SECTORS}</option>
          {SECTORS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className={buttonClasses({
          size: 'lg',
          className:
            'bg-text text-white hover:bg-brand-900 focus-visible:outline-text self-stretch px-7 text-base',
        })}
      >
        Find work
      </button>
    </form>
  )
}

const HIRE_POINTS = ['Listing is free', 'Applicants matched to the job', 'You deal with them directly']

// Concentric: the door's own radius less its 10px inset (R2, the Craft rules).
//
// Below lg the doors are stacked full width, so an unbounded photo box fills whatever is left
// of the row: measured 721x480 at 820px from a 612x408 frame, upscaled and pushing the door to
// 920px tall. Below lg it is a band, which also keeps both doors reachable on a phone.
const DOOR_PHOTO = 'm-2.5 h-32 min-h-0 overflow-hidden rounded-16 sm:h-40 lg:h-auto'

function Hero() {
  return (
    <section aria-labelledby="home-h1" className="pt-3 pb-10 sm:pt-6 sm:pb-16">
      <Container>
        <Display
          as="h1"
          id="home-h1"
          className="motion-rise text-text text-[clamp(2.25rem,1rem+3.9vw,4.5rem)] leading-none"
          style={{ animationDelay: '0ms' }}
        >
          The right people. The right farm.
        </Display>
        <p
          className="motion-rise text-text-muted mt-4 max-w-[40rem] text-[clamp(1.0625rem,1.5vw,1.375rem)] leading-snug font-medium text-pretty"
          style={{ animationDelay: '50ms' }}
        >
          Farm jobs and farm workers, matched on what decides a hire: the roster, the house, the
          herd and the pay.
        </p>
        {/* On a phone the hire door sits below a full-height straw door, so the employer keeps
            a one-line path on the first screen. */}
        <p
          className="motion-rise text-text mt-3.5 flex flex-wrap items-center gap-x-2.5 text-lg font-medium md:hidden"
          style={{ animationDelay: '90ms' }}
        >
          Looking for staff?
          <Link
            to="/signup?role=employer"
            className="text-brand inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline"
          >
            Post a job
          </Link>
        </p>

        <div className="mt-6 grid gap-3 lg:mt-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <article
            className="motion-rise rounded-door bg-straw text-text grid min-h-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)] [&_:focus-visible]:outline-text"
            style={{ animationDelay: '120ms' }}
          >
            <div className="flex flex-col p-6 sm:p-8">
              <Display as="h2" className="text-text text-[clamp(1.75rem,2.9vw,2.75rem)] leading-tight">
                I&rsquo;m looking for work
              </Display>
              <p className="mt-3 max-w-[26rem] text-[clamp(1rem,1.25vw,1.1875rem)] leading-snug font-medium text-pretty max-md:hidden">
                Every listing shows the roster, the house and the pay before you apply.
              </p>
              <Search />
              {/* Stacked at every width. Beside the button the note gets 150-170px and breaks
                  into five or more lines, measured at 390, 1024 and 1440. */}
              <div className="border-text/20 mt-4 flex flex-col items-start gap-3.5 border-t pt-4">
                <p className="max-w-[24rem] flex-1 text-base font-medium text-pretty">
                  The board is new and still filling. Build your profile now and apply the day a
                  farm posts.
                </p>
                <Link
                  to="/signup?role=seeker"
                  className={buttonClasses({ size: 'lg', className: 'focus-visible:outline-text' })}
                >
                  Create a profile
                </Link>
              </div>
            </div>
            <div className={`${DOOR_PHOTO} max-md:hidden`}>
              <img
                src="/photos/doors/work-calves-612.webp"
                alt="A farm worker walks among dairy calves in early morning light."
                width={612}
                height={408}
                fetchPriority="high"
                className="h-full w-full object-cover object-[28%_50%]"
              />
            </div>
          </article>

          <article
            className="motion-rise rounded-door bg-brand-900 grid min-h-0 text-white lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] [&_:focus-visible]:outline-white"
            style={{ animationDelay: '180ms' }}
          >
            <div className="flex flex-col p-6 sm:p-8">
              <Display as="h2" className="text-[clamp(1.75rem,2.9vw,2.75rem)] leading-tight text-white">
                I&rsquo;m looking for staff
              </Display>
              <p className="text-text-on-dark mt-3 max-w-[21rem] text-[clamp(1rem,1.25vw,1.1875rem)] leading-snug font-medium text-pretty">
                Post the job free and meet people whose experience fits your farm.
              </p>
              <ul className="mt-5 grid gap-2 text-lg font-bold max-md:hidden">
                {HIRE_POINTS.map((point) => (
                  <li key={point} className="flex items-center gap-2.5">
                    <IconCheck className="text-brand-lite h-5.5 w-5.5 shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-1.5 pt-7">
                <Link
                  to="/signup?role=employer"
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'lg',
                    className: 'focus-visible:outline-white',
                  })}
                >
                  Post a job
                </Link>
                <Link
                  to="/for-employers"
                  className="focus-visible:outline-white inline-flex min-h-11 items-center text-lg font-bold underline decoration-2 underline-offset-4"
                >
                  How hiring works
                </Link>
              </div>
            </div>
            <div className={DOOR_PHOTO}>
              <img
                src="/photos/doors/hire-muster-960.webp"
                srcSet="/photos/doors/hire-muster-960.webp 960w, /photos/doors/hire-muster-1900.webp 1900w"
                sizes="(max-width: 1023px) 100vw, 22vw"
                alt="A farmer stands in a moving mob of sheep under low cloud."
                width={1900}
                height={1267}
                loading="lazy"
                className="h-full w-full object-cover object-[46%_50%]"
              />
            </div>
          </article>
        </div>
      </Container>
    </section>
  )
}

/* ================================== the board ================================== */

// Concept C's board material, with the rows fed by the live query this page has always run
// and all four of its states. The prototype's four invented listings and the note admitting
// they were invented are gone (P3-6 §2): a claim about inventory has to be true, so when
// there is nothing active the board says so and offers both ways out.

interface Role {
  id: string
  title: string
  region: string
  contract_type: string | null
  accommodation: Record<string, unknown> | null
  employer_profiles: { farm_name: string } | null
}

const SELECT =
  'id, title, region, contract_type, accommodation, employer_profiles:marketplace_employer_profiles!inner(farm_name)'

/** Chips come from real columns only. An absent column renders nothing rather than a guess. */
function chips(r: Role): string[] {
  const out: string[] = []
  if (r.contract_type) {
    out.push(r.contract_type.charAt(0).toUpperCase() + r.contract_type.slice(1))
  }
  const acc = r.accommodation
  if (acc && typeof acc === 'object' && acc.available === true) out.push('Accommodation')
  return out.slice(0, 2)
}

const ROW = 'rounded-12 bg-bg p-5'

/** The featured-roles query, lifted out of Board so Good to know can read the same result
 *  (P4 audit M1). `roles` is null while loading. */
function useFeaturedRoles() {
  const [roles, setRoles] = useState<Role[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    void (async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select(SELECT)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(4)
      if (!alive) return
      if (error) {
        reportError('landing: featured roles', error)
        setFailed(true)
        setRoles([])
        return
      }
      setRoles((data ?? []) as unknown as Role[])
    })()
    return () => {
      alive = false
    }
  }, [])

  return { roles, failed }
}

function Board({ roles, failed }: { roles: Role[] | null; failed: boolean }) {
  return (
    <section aria-labelledby="home-board" className="bg-surface py-14 sm:py-20">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <Display id="home-board" className="text-[clamp(1.875rem,3.6vw,3.25rem)] leading-tight">
            Jobs on the board
          </Display>
          <nav aria-label="Browse the board by sector" className="flex flex-wrap gap-2">
            {SECTORS.map((s) => (
              <Link
                key={s}
                to={jobsFor(s)}
                className="bg-bg text-text hover:bg-straw-2 inline-flex min-h-11 items-center rounded-full px-4 text-base font-bold transition-colors duration-150 motion-safe:active:scale-[0.97]"
              >
                {s}
              </Link>
            ))}
          </nav>
        </div>

        {roles === null && (
          <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" role="status">
            <span className="sr-only">Loading open roles</span>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={ROW} aria-hidden="true">
                <span className="bg-surface-2 block h-5 w-3/4 rounded-full" />
                <span className="bg-surface-2 mt-3 block h-4 w-1/2 rounded-full" />
                <span className="bg-surface-2 mt-6 block h-4 w-2/5 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {roles !== null && roles.length === 0 && (
          <div className="border-divider mt-6 rounded-door border-2 border-dashed px-6 py-14 text-center">
            <p className="text-text text-xl font-bold">
              {failed ? 'Roles could not be loaded' : 'No roles listed right now'}
            </p>
            <p className="text-text-muted mx-auto mt-2 max-w-[32rem] text-lg font-medium text-pretty">
              {failed
                ? 'Something went wrong at our end. The full board is still there.'
                : 'New farm roles appear here as employers join. Build your profile now and apply the day a farm posts.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {failed ? (
                <Link to="/jobs" className={buttonClasses({ size: 'lg' })}>
                  Find work
                </Link>
              ) : (
                <>
                  <Link to="/signup?role=seeker" className={buttonClasses({ size: 'lg' })}>
                    Create a profile
                  </Link>
                  <Link
                    to="/signup?role=employer"
                    className={buttonClasses({ variant: 'outline', size: 'lg' })}
                  >
                    Post a job
                  </Link>
                </>
              )}
            </div>
          </div>
        )}

        {roles !== null && roles.length > 0 && (
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <li key={r.id} className={ROW}>
                <Link to={`/jobs/${r.id}`} className="block">
                  <h3 className="text-text text-xl leading-tight font-bold tracking-[-0.02em]">
                    {r.title}
                  </h3>
                  {r.employer_profiles?.farm_name && (
                    <p className="text-text-muted mt-1 text-base font-medium">
                      {r.employer_profiles.farm_name}
                    </p>
                  )}
                  <p className="text-text-muted mt-2 flex items-center gap-1.5 text-base font-medium">
                    <IconPin className="text-brand-accent h-4 w-4 shrink-0" />
                    {r.region}
                  </p>
                  {chips(r).length > 0 && (
                    <span className="mt-4 flex flex-wrap gap-2">
                      {chips(r).map((c) => (
                        <span
                          key={c}
                          className="bg-surface-2 text-text-muted rounded-full px-2.5 py-1 text-sm font-medium"
                        >
                          {c}
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  )
}

/* ================================== the steps ================================== */

const WORK_STEPS = [
  {
    h: 'Build your profile once',
    p: 'Your experience, the stock and machinery you know, and what you need from a roster and a house.',
  },
  {
    h: 'See the jobs that fit',
    p: 'Every listing sets out the roster, housing, herd and pay, so you can rule a job in or out in seconds.',
  },
]

const HIRE_STEPS = [
  {
    h: 'Post the job, free',
    p: 'The operation, the roster, the house and the pay, in the terms farm workers search by.',
  },
  { h: 'See people who fit', p: 'Applicants arrive matched against what the job needs.' },
]

const LANE = 'rounded-door p-6 sm:p-8'
const STEP_N =
  'block text-[clamp(2.5rem,4vw,3.75rem)] leading-none font-black tracking-[-0.04em] [font-variant-numeric:tabular-nums]'

function Lane({
  label,
  steps,
  className,
  body,
}: {
  label: string
  steps: { h: string; p: string }[]
  className: string
  body: string
}) {
  // The lane label is a legend, not an eyebrow: with two lanes side by side it is the only
  // thing that says which side you are reading, and it names the list for a screen reader.
  const id = `lane-${label.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <div className={`${LANE} ${className}`}>
      <p id={id} className="text-base font-bold">
        {label}
      </p>
      <ol aria-labelledby={id} className="mt-5 grid content-start gap-6 sm:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.h}>
            <span className={STEP_N} aria-hidden="true">
              {i + 1}
            </span>
            <h3 className="mt-3 text-[clamp(1.25rem,1.7vw,1.5rem)] leading-tight font-bold">
              {s.h}
            </h3>
            <p className={`${body} mt-2 max-w-[24rem] text-lg font-medium text-pretty`}>
              {s.p}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Steps() {
  return (
    <section aria-labelledby="home-steps" className="py-14 sm:py-20">
      <Container>
        <Display id="home-steps" className="text-[clamp(1.875rem,3.6vw,3.25rem)] leading-tight">
          How it works, from both sides
        </Display>
        <div className="mt-6 grid gap-3 lg:mt-8 lg:grid-cols-2">
          <Lane
            label="Looking for work"
            steps={WORK_STEPS}
            className="bg-straw-2 text-text"
            body="text-text-muted"
          />
          <Lane
            label="Looking for staff"
            steps={HIRE_STEPS}
            className="bg-brand-900 text-white [&_:focus-visible]:outline-white"
            body="text-text-on-dark"
          />
          <div className="rounded-door bg-text grid items-center gap-x-10 gap-y-2 p-6 text-white sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.2fr)] sm:p-8 lg:col-span-2">
            <span className={STEP_N} aria-hidden="true">
              3
            </span>
            <h3 className="text-[clamp(1.5rem,2.2vw,2rem)] leading-tight font-bold tracking-[-0.028em]">
              Then you talk to each other
            </h3>
            <p className="text-text-on-dark text-lg font-medium text-pretty">
              Worker and farmer deal with each other directly. No agency in the middle, and no one
              speaking for you.
            </p>
          </div>
        </div>
      </Container>
    </section>
  )
}

/* ============================ sectors, and good to know ============================ */

function Sectors() {
  return (
    <section aria-labelledby="home-sectors" className="pt-2 pb-10 sm:pb-14">
      <Container>
        <Display id="home-sectors" className="text-[clamp(1.875rem,3.6vw,3.25rem)] leading-tight">
          What kind of farm work?
        </Display>
        {/* One panel divided like the bars of a gate, not six separate cards. */}
        <ul className="bg-surface rounded-door mt-6 grid overflow-hidden sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
          {SECTORS.map((s) => {
            const Icon = SECTOR_ICON[s]
            return (
              <li key={s} className="border-bg -mt-0.5 -ml-0.5 border-t-2 border-l-2">
                <Link
                  to={jobsFor(s)}
                  className="text-text hover:bg-straw-2 grid h-full grid-cols-[2.125rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 p-6 transition-colors duration-150 focus-visible:outline-offset-[-5px] sm:p-8"
                >
                  <Icon className="text-brand-accent row-span-2 h-8.5 w-8.5 self-start" />
                  <span className="text-[clamp(1.25rem,1.7vw,1.5rem)] leading-tight font-bold tracking-[-0.02em]">
                    {s}
                  </span>
                  <span className="text-text-muted col-start-2 text-sm font-medium text-pretty">
                    {SECTOR_ROLES[s]}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}

const KNOW: { q: string; a: ReactNode }[] = [
  {
    q: 'What does it cost?',
    a: (
      <>
        Looking for work is free. Listing a job is free. A farm pays a placement fee only when it
        hires someone, and the bands are on the{' '}
        <Link
          to="/pricing"
          className="text-brand font-bold whitespace-nowrap underline decoration-2 underline-offset-4"
        >
          Pricing
        </Link>{' '}
        page.
      </>
    ),
  },
  {
    q: 'Is TopFarms an agency?',
    a: 'No. We do not interview, shortlist or place anyone. Farms and workers find each other here and deal with each other directly.',
  },
]

/** Only true while the board is empty, so it shows only then: loaded, not failed, no roles
 *  (P4 audit M1). Before this it rendered unconditionally and contradicted the board above
 *  it the day the first job went up. */
const QUIET = {
  q: 'Why is the board quiet?',
  a: 'It is new, and farms are posting their first jobs now. Build your profile today and you can apply the day a job that suits you goes up.',
}

function GoodToKnow({ boardEmpty }: { boardEmpty: boolean }) {
  const items = boardEmpty ? [...KNOW, QUIET] : KNOW
  return (
    <section aria-labelledby="home-know" className="py-10 sm:py-14">
      <Container>
        <Display id="home-know" className="text-[clamp(1.875rem,3.6vw,3.25rem)] leading-tight">
          Good to know
        </Display>
        <dl className="border-text mt-5 border-b-2 sm:mt-7">
          {items.map((k) => (
            <div
              key={k.q}
              className="border-text grid gap-x-8 gap-y-2 border-t-2 py-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:py-7"
            >
              <dt className="text-[clamp(1.25rem,1.9vw,1.625rem)] leading-tight font-bold tracking-[-0.022em]">
                {k.q}
              </dt>
              <dd className="text-text-muted max-w-[38rem] text-[clamp(1.0625rem,1.3vw,1.1875rem)] font-medium text-pretty">
                {k.a}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  )
}

/* ================================== the close ================================== */

const HALF = 'grid gap-2.5 p-7 sm:p-10'
const HALF_ACTION =
  'inline-block py-1 text-[clamp(2.25rem,5.4vw,4.75rem)] leading-none font-black tracking-[-0.04em] underline decoration-[0.06em] underline-offset-[0.14em]'

function Close() {
  return (
    <section aria-labelledby="home-close" className="pt-10 pb-14 sm:pt-14 sm:pb-20">
      <Container>
        <Display id="home-close" className="text-[clamp(1.875rem,3.6vw,3.25rem)] leading-tight">
          So, which side of the gate are you on?
        </Display>
        <div className="rounded-door mt-6 grid overflow-hidden sm:grid-cols-2 lg:mt-8">
          <div className={`${HALF} bg-straw text-text [&_:focus-visible]:outline-text`}>
            <span className="text-lg font-bold">I&rsquo;m looking for work</span>
            <Link to="/signup?role=seeker" className={`${HALF_ACTION} focus-visible:outline-offset-[-6px]`}>
              Create a profile
            </Link>
          </div>
          <div className={`${HALF} bg-brand-900 text-white [&_:focus-visible]:outline-white`}>
            <span className="text-lg font-bold">I&rsquo;m looking for staff</span>
            <Link
              to="/signup?role=employer"
              className={`${HALF_ACTION} focus-visible:outline-offset-[-6px]`}
            >
              Post a job
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}

export function HomeC() {
  const { roles, failed } = useFeaturedRoles()
  return (
    <>
      <Hero />
      <Board roles={roles} failed={failed} />
      <Steps />
      <Sectors />
      <GoodToKnow boardEmpty={roles !== null && !failed && roles.length === 0} />
      <Close />
    </>
  )
}
