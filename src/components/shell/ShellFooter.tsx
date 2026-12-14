import { Link } from 'react-router'
import { IconLeaf } from '@/components/landing/LandingIcons'

// v14 shell footer, per the 2026-08-24 comp: brand column + three link columns. Every
// target is a registered route (dead-link gate) — the comp's "Job Alerts", "Career
// Advice", "Find Candidates" and "Help Centre" have nothing behind them and are
// deliberately absent. /login and /signup?role=seeker are ALSO in the nav as of
// 2026-08-29 (the nav used to carry the employer signup alone); they stay here too
// because the footer is where someone who read the whole page looks for them.

const COLUMNS: { h: string; links: { to: string; label: string }[] }[] = [
  {
    h: 'For job seekers',
    links: [
      { to: '/jobs', label: 'Find work' },
      { to: '/signup?role=seeker', label: 'Create a profile' },
    ],
  },
  {
    h: 'For employers',
    links: [
      { to: '/signup?role=employer', label: 'Post a job' },
      { to: '/for-employers', label: 'How it works' },
      { to: '/pricing', label: 'Pricing' },
    ],
  },
  {
    h: 'Company',
    links: [
      { to: '/about', label: 'About TopFarms' },
      { to: '/privacy', label: 'Privacy policy' },
      { to: '/terms', label: 'Terms of service' },
    ],
  },
]

export function ShellFooter() {
  return (
    // Cream, not white: the ground runs from header to footer (D4). The divider token
    // carries the top rule.
    <footer className="border-divider bg-bg border-t px-5 py-12">
      <div className="mx-auto grid max-w-[1280px] gap-10 md:grid-cols-5 md:gap-8">
        <div className="space-y-3 md:col-span-2">
          {/* Same lockup as the header: the leaf, the wordmark at 700, the accent stop. */}
          <Link
            to="/"
            className="text-text inline-flex min-h-11 items-center gap-1.5 text-xl font-bold tracking-tight"
            aria-label="TopFarms"
          >
            <IconLeaf className="text-brand-accent h-5 w-5" aria-hidden="true" />
            <span>
              TopFarms<span className="text-brand-accent">.</span>
            </span>
          </Link>
          <p className="text-text-muted max-w-[36ch] text-sm leading-relaxed">
            Connecting agricultural employers with people looking for work.
          </p>
          <p className="text-text text-sm font-medium">Run by farmers, for farmers.</p>
          <p className="text-text-muted text-xs">
            &copy; 2026 TopFarms Limited &middot;{' '}
            <a className="hover:text-text underline underline-offset-4" href="mailto:hello@topfarms.co.nz">
              hello@topfarms.co.nz
            </a>
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.h}>
            <h2 className="text-text text-xs font-bold tracking-wider uppercase">{col.h}</h2>
            <ul className="mt-3 space-y-0.5">
              {col.links.map((l) => (
                <li key={l.to + l.label}>
                  <Link
                    className="text-text-muted hover:text-text inline-flex min-h-11 items-center text-sm transition-colors"
                    to={l.to}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
