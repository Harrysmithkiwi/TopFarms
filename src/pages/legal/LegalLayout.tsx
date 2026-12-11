import type { ReactNode } from 'react'
import { PublicShell } from '@/components/shell/PublicShell'
import { Display } from '@/components/landing/v12/V12Kit'

interface LegalLayoutProps {
  title: string
  updated: string
  children: ReactNode
}

/**
 * Shared container for /privacy and /terms.
 *
 * The CONTAINER is styled here; the legal text inside is never edited for style. Legal
 * pages are the one exemption to the zero-dash gate (directive 1.17b), because replacing
 * an em dash with a comma is editing legal wording.
 *
 * v3.0 (Wave 2 ticket 03): the h1 is the 900 display voice, the clause h2s are 700 and
 * sit under the 28px display floor by design, and the body uses the ink TOKENS. Alpha ink
 * on cream is not the same colour as `text-text-muted` and only one of them is measured.
 *
 * lining-nums on the h2 is belt and braces for clause numbers: a numeral in "1. What
 * TopFarms is" must never read as a lowercase letter.
 */
export function LegalLayout({ title, updated, children }: LegalLayoutProps) {
  return (
    <PublicShell>
      {/* 60ch: a legal page is read in clauses, not paragraphs, and the narrow
          measure keeps a numbered sub-clause on one or two lines. */}
      <article className="mx-auto max-w-[60ch] px-5 pt-12 pb-16">
        <Display as="h1" className="text-[clamp(2rem,4.4vw,2.9rem)] leading-[1.08]">
          {title}
        </Display>
        <p className="text-text-muted mt-3 text-[0.9375rem] font-medium">Last updated: {updated}</p>
        <div className="text-text [&_a]:text-brand [&_a:hover]:text-brand-900 [&_h2]:text-brand-900 mt-9 space-y-6 text-[1.0625rem] leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-11 [&_h2]:mb-3 [&_h2]:text-[clamp(1.35rem,2.2vw,1.6rem)] [&_h2]:font-bold [&_h2]:tracking-[-0.02em] [&_h2]:[font-variant-numeric:lining-nums] [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </article>
    </PublicShell>
  )
}
