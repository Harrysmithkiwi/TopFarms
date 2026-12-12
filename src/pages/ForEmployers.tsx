import { PublicShell } from '@/components/shell/PublicShell'
import { usePageMeta } from '@/lib/usePageMeta'
import { Container, Display, Btn, IconPlate } from '@/components/landing/v12/V12Kit'
import { IconCheck, IconLeaf, IconShield, IconTag } from '@/components/landing/LandingIcons'

// v12 port (docs/design/v12-DIRECTIVE.md §0 scope line: this route was explicitly left on
// v13 when Home landed, so "See pricing" from the new landing dropped the visitor into the
// old world mid-journey). What the page says is still the v13 port's narrowing (directive
// 1.17d): not a second landing page, but "what happens after you post". Wave 2 ticket 06
// changed two sentences only: the applicant list is MATCHED, never sorted, and the verified
// documents title now matches the hedge in its body.
//
// Three v12 rules bite here and are worth naming, because each removes something the v13
// page had:
//
//   §5 NO EYEBROW LABELS — the "For employers" kicker above the h1 is dropped. It is the one
//      piece of text that goes, and it goes because the directive bans the device on this
//      surface, not because the words were wrong; the h1 and the page title still say it.
//   v11 §1.6-1.8, retired — no dark green panel, no repeating-gradient grille, no bar
//      treatment. The sequence numerals survive because they are step ORDER, which is
//      semantic, not the display device 1.8 retired.
//   §2 FORM — pills for every action, 1rem card radius, the one shadow. No second button
//      shape is introduced; if one were needed that would be a gap in V12Kit, not an
//      exception to it.
//
// Scene work removed 2026-08-24 with the rest of the hand-drawn SVG: the comp grounds these
// pages in photography, none exists yet, and an illustrated substitute is the exact failure
// being undone. Clean grounds until real imagery arrives.

const SEQUENCE = [
  {
    n: '01',
    h: 'Post the whole job',
    p: 'Job type, roster, stock class, visa type, housing, location and pay. The things a farm hire actually turns on, not just a title and a region.',
  },
  {
    n: '02',
    h: 'Applicants arrive matched',
    p: 'Every applicant is matched against the job you posted, with the reason for each one written in plain language. Every applicant stays on the list.',
  },
  {
    n: '03',
    h: 'You decide who to ring',
    p: 'Open the strongest fits first. Shortlist to unlock contact details and CV. Nothing is auto-rejected on your behalf.',
  },
]

const INCLUDED: { icon: React.ReactNode; h: string; p: string }[] = [
  {
    icon: <IconTag className="h-[22px] w-[22px]" />,
    h: '30 days live',
    p: 'Renew or repost at any time from your dashboard.',
  },
  {
    icon: <IconCheck className="h-[22px] w-[22px]" />,
    h: 'Matched applicants throughout',
    p: 'Applicants are matched as they apply, not once when the listing closes.',
  },
  {
    icon: <IconLeaf className="h-[22px] w-[22px]" />,
    h: 'Every listing free',
    p: 'Post as many roles as you like. No card required.',
  },
  {
    icon: <IconShield className="h-[22px] w-[22px]" />,
    h: 'Verified documents shown',
    p: 'Where an applicant has uploaded and verified documents, you see that status.',
  },
]

export function ForEmployers() {
  usePageMeta(
    'For employers | TopFarms',
    'How posting a farm job on TopFarms works: post the whole job, applicants arrive matched, with the reason for each, and you decide who to ring. Every listing free.',
  )

  return (
    <PublicShell>
      {/* ── Hero ── */}
      {/* The comp grounds this in photography. No photography exists yet, and inventing an
          illustrated substitute is the failure this build exists to undo, so the ground stays
          clean until real imagery is supplied. */}
      <section className="border-border relative isolate overflow-hidden border-b bg-surface">
        <Container className="relative py-20 text-center sm:py-24">
          {/* The page's one authored moment (canon §Motion): the hero rise, as on Home. */}
          <Display
            as="h1"
            className="motion-rise mx-auto max-w-[18ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.06]"
            style={{ animationDelay: '0ms' }}
          >
            What happens after you post.
          </Display>
          <p
            className="motion-rise text-text-muted mx-auto mt-5 max-w-[44ch] text-base leading-relaxed sm:text-lg"
            style={{ animationDelay: '50ms' }}
          >
            Three steps, and the list stays yours the whole way through.
          </p>
          <div
            className="motion-rise mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
            style={{ animationDelay: '90ms' }}
          >
            <Btn to="/signup?role=employer" size="lg">
              Post a job
            </Btn>
            <Btn to="/pricing" variant="outline" size="lg">
              See pricing
            </Btn>
          </div>
        </Container>
      </section>

      {/* ── How posting works ── */}
      <section aria-labelledby="seq-h2" className="py-20 sm:py-24">
        <Container>
          <Display className="text-[clamp(1.75rem,3.2vw,2.3rem)]">
            <span id="seq-h2">How posting works</span>
          </Display>
          <div className="mt-10 grid gap-9 md:grid-cols-3">
            {SEQUENCE.map((s) => (
              <div key={s.n}>
                {/* Step ORDER, so the numeral stays. It is a plain display numeral now: the
                    tile it used to sit in added a row of identical plates above every
                    heading (for-employers-04). */}
                <p className="text-brand text-display-m leading-none font-black tabular-nums">
                  {s.n}
                </p>
                <h3 className="text-brand-900 mt-4 text-[1.0625rem] leading-snug font-bold">
                  {s.h}
                </h3>
                <p className="text-text-muted mt-2.5 max-w-[42ch] text-base leading-relaxed">
                  {s.p}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── What a listing includes ── */}
      <section aria-labelledby="incl-h2" className="bg-surface py-20 sm:py-24">
        <Container>
          <Display className="text-[clamp(1.75rem,3.2vw,2.3rem)]">
            <span id="incl-h2">What a listing includes</span>
          </Display>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <div
                key={item.h}
                className="border-border rounded-16 bg-surface border p-7 shadow-lg"
              >
                <IconPlate>{item.icon}</IconPlate>
                <h3 className="text-brand-900 mt-4 text-[1.0625rem] leading-snug font-bold">
                  {item.h}
                </h3>
                <p className="text-text-muted mt-2.5 max-w-[46ch] text-base leading-relaxed">
                  {item.p}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Close ── one panel. The second cell was a leftover photo slot: empty, and at 390
          it stacked into a tall blank green slab under the copy (for-employers-01). */}
      <Container className="py-20 sm:py-24">
        <div className="bg-brand-50 border-border rounded-16 border px-8 py-12 sm:px-11">
          <Display className="max-w-[34ch] text-[clamp(1.75rem,3vw,2.1rem)] leading-[1.16]">
            Every listing free. Workers never pay.
          </Display>
          <p className="text-text-muted mt-4 max-w-[24rem] text-lg leading-relaxed">
            Prices published, no calls, no quotes.
          </p>
          {/* M7: the close is the last place an employer decides, so it carries the action. */}
          <div className="mt-6 flex flex-col items-start gap-3.5 sm:flex-row">
            <Btn to="/signup?role=employer">Post a job</Btn>
            <Btn to="/pricing" variant="outline">
              See pricing
            </Btn>
          </div>
        </div>
      </Container>
    </PublicShell>
  )
}
