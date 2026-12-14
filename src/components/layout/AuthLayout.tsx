import { useState } from 'react'
import { Link } from 'react-router'
import { IconLeaf } from '@/components/landing/LandingIcons'

// Concept C's "door, continued" (design-lab/src/SignUpC.tsx), ported into the one layout all
// seven auth routes share. You walked through a door to get here; half the screen keeps that
// door's colour and its promise, half is the form. On a phone it is a strip on top.
// No country positioning (P2-1); tests/auth-layout.test.tsx holds that out.

export type AuthRole = 'seeker' | 'employer'

/** The leaf lockup that links home. Shared with the admin sign-in, which had no mark. */
export function Wordmark() {
  return (
    <Link
      to="/"
      aria-label="TopFarms home"
      className="inline-flex min-h-11 items-center gap-1.5 self-start text-xl font-bold tracking-tight"
    >
      <IconLeaf className="text-brand-accent h-5 w-5" />
      <span>
        TopFarms<span className="text-brand-accent">.</span>
      </span>
    </Link>
  )
}

interface AuthLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
  /** Continues the door the person came through. Sign-up and select-role pass it. */
  role?: AuthRole | null
}

/**
 * Only k / promise / next / after come from concept C's DOOR. Its submit and other.label
 * strings ("Create a profile", "Post a job" used as a switch) are near-miss action labels and
 * stay behind. `next` is the real onboarding sequence in plain words: SeekerOnboarding's
 * STEP_LABELS minus Complete, and EmployerOnboarding's minus Complete — Preview included,
 * which concept C dropped.
 */
const DOOR = {
  seeker: {
    ground: 'bg-straw text-text [&_:focus-visible]:outline-text',
    k: 'I’m looking for work',
    promise: 'Build your profile now and apply the day a farm posts.',
    next: [
      'The farm work you want',
      'Your experience',
      'Qualifications',
      'Skills',
      'Your situation: house, family, dogs',
      'Visa',
    ],
    after: 'Then farms that post a job that fits can see you.',
  },
  employer: {
    ground: 'bg-brand-900 text-white [&_:focus-visible]:outline-white',
    k: 'I’m looking for staff',
    promise: 'Post the job free and meet people whose experience fits your farm.',
    next: [
      'Your type of farm',
      'Farm details',
      'How the farm runs',
      'Accommodation',
      'Verification',
      'Pricing',
      'Preview',
    ],
    after: 'Then post your first job. Listing is free.',
  },
} as const

const NO_ROLE = {
  ground: 'bg-bg text-text',
  promise: 'The right people. The right farm.',
} as const

export function AuthLayout({ children, title, subtitle, role = null }: AuthLayoutProps) {
  const d = role ? DOOR[role] : null
  // The authored moment is one rise on mount (D5). The promise node is never remounted, so it
  // rises once whatever happens to the role afterwards. The role-only copy rises only when a
  // role was already known at mount: picking a role later swaps copy inside nodes that are
  // already there, which is why both of them are mounted (and class-hidden) from the start.
  const [roseWithRole] = useState(role !== null)
  const riseWithRole = roseWithRole ? 'motion-rise' : ''

  return (
    <div
      data-role={role ?? 'none'}
      className="bg-bg text-text flex min-h-screen flex-col [font-variant-numeric:tabular-nums] md:flex-row"
    >
      <aside
        aria-label={d ? d.k : 'TopFarms'}
        className={`flex flex-col gap-7 px-5 pt-4 pb-7 transition-[background-color,color] duration-[240ms] ease-out md:w-1/2 md:justify-between md:p-12 ${d ? d.ground : NO_ROLE.ground}`}
      >
        <Wordmark />

        <div className="grid max-w-[34rem] gap-4">
          <p className={`text-base font-bold ${d ? '' : 'hidden'} ${riseWithRole}`}>{d?.k}</p>
          <p className="motion-rise font-display text-3xl leading-[1.02] font-black tracking-[-0.03em] text-balance md:text-[clamp(30px,3.6vw,52px)]" style={{ animationDelay: '80ms' }}>
            {d ? d.promise : NO_ROLE.promise}
          </p>
          {/* The phone strip is the wordmark, the k line and the promise only, so the form's
              first field stays above the fold. */}
          {/* No door yet (a typed /signup or /login): name both doors so the panel isn't empty. */}
          {!d && (
            <dl className="mt-3 hidden gap-4 border-t-2 border-current pt-5 text-base md:grid">
              {(['seeker', 'employer'] as const).map((r) => (
                <div key={r}>
                  <dt className="font-bold">{DOOR[r].k}</dt>
                  <dd className="mt-1 font-medium text-pretty">{DOOR[r].promise}</dd>
                </div>
              ))}
            </dl>
          )}
          <div
            className={`mt-3 border-t-2 border-current pt-5 ${d ? 'hidden md:block' : 'hidden'} ${riseWithRole}`}
            style={{ animationDelay: '160ms' }}
          >
            <p className="text-base font-bold">What you&rsquo;ll add next</p>
            <ol className="mt-3 grid list-decimal gap-1.5 pl-6 text-base font-medium">
              {d?.next.map((n) => <li key={n}>{n}</li>)}
            </ol>
            <p className="mt-3.5 text-base font-bold text-pretty">{d?.after}</p>
          </div>
        </div>
      </aside>

      {/* <main>, not a div: this layout has no shell around it, so /login and /signup had no
          main landmark at all. DashboardLayout and AdminLayout both provide one. */}
      {/* Top-aligned under the strip on a phone so the first field stays above the fold;
          centred beside the door on a wide screen. */}
      <div className="flex flex-1 flex-col items-center px-6 py-10 md:justify-center md:py-12">
        <main className="w-full max-w-md">
          {(title || subtitle) && (
            <div className="mb-7">
              {title && <h1 className="font-display mb-2 text-3xl font-black tracking-[-0.03em]">{title}</h1>}
              {subtitle && <p className="text-text-muted text-base">{subtitle}</p>}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  )
}
