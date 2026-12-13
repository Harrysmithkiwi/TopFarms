import { PublicShell } from '@/components/shell/PublicShell'
import { usePageMeta } from '@/lib/usePageMeta'
import { Container, Display, Btn } from '@/components/landing/v12/V12Kit'
import { PLACEMENT_FEE_TIERS } from '@/types/domain'

// v12 port (docs/design/v12-DIRECTIVE.md §0 scope line): ONE route, audience-switched view.
// Pricing model v3 (directive 1.19) is a COMMERCIAL fact, not a design decision, so a port
// that "tidied" a number would be changing the business, and `tests/pricing-parity.test.ts`
// guards the client copy against the server derivation regardless.
//
// Wave 2 ticket 02 (P3-4) changed the WORDING of the fees, not the amounts: TopFarms is
// GST-registered, so every fee figure carries "+ GST", the range takes an en dash, and the
// unsourced agency statistic in the recruiter answer is gone. The guarantee and recruiter
// answers are verbatim from `.planning/_archive/2026-12-13/design-uplift/waves/wave-2/legal-draft.md`.
//
// Carried forward from the v13 page, deliberately and unchanged:
//   1.12 — pricing lives at /pricing; pinned by test.
//   1.11 — the per-audience swap. Both strings live in the DOM and CSS picks one, so the page
//          is correct with no JS. The mechanism is `.v13-shell[data-aud]` in index.css and
//          PublicShell still carries both the class and the attribute — verified before this
//          port, because a rename there would have silently shown employers the seeker page.
//   1.17c — the seeker view is stated plainly and is never an empty page.
//   ONE h1 — both audience strings sit inside a single shared h1 element. Two h1s split the
//          outline for crawlers even though display:none keeps one out of the a11y tree.
//
// Dropped by v12 §5: the dark green panels and their repeating-gradient grille. The
// highlighted tier reads on `fern-100` rather than a dark fill — v12 §2 bans `fern-500` as
// text on dark panels (3.54:1) and the pale plate keeps the emphasis without going near that
// rule. Featured ($99) remains deliberately absent, not forgotten.

// The fee amounts come from the same table calculatePlacementFee reads (ruling A2), so the
// page cannot quote a figure the invoice disagrees with. Terms stays hand-written on purpose.
// Hourly roles (casual only) take the entry fee before any title bump (Q44, L-09).
const FEE = {
  entry: PLACEMENT_FEE_TIERS.entry.displayAmount,
  experienced: PLACEMENT_FEE_TIERS.experienced.displayAmount,
  senior: PLACEMENT_FEE_TIERS.senior.displayAmount,
}

const tiers = [
  {
    name: 'Listing',
    price: 'Free',
    gst: false,
    period: 'every listing, always',
    description: 'Post every role you have. No card, no catch, no limit.',
    highlight: false,
    features: [
      'Unlimited listings',
      '30-day listing',
      'Applicants matched to the job',
      'Applications to your inbox',
    ],
  },
  {
    name: 'Placement',
    price: `${FEE.entry}–${FEE.senior.slice(1)}`,
    gst: true,
    period: 'once, only if you hire',
    description: 'Set by the salary band on your listing. You know it before anyone applies.',
    highlight: true,
    features: [
      `Under $55k: ${FEE.entry} + GST`,
      `$55k to $80k: ${FEE.experienced} + GST`,
      '$80k and above: $800 + GST',
      'Manager, head, senior and supervisor roles move up one band',
      `Hourly roles: ${FEE.entry} + GST`,
      'Invoiced Net-14 on confirmed hire',
    ],
  },
  {
    name: 'Guarantee',
    price: 'Included',
    gst: false,
    period: 'with every placement fee',
    description: 'If the hire does not last, you do not pay twice for the same seat.',
    highlight: false,
    features: [
      'Permanent roles: 90 days',
      'Fixed term roles: 30 days',
      'We rematch and relist free',
      'No placement fee on the replacement',
    ],
  },
]

const faqs = [
  {
    q: 'Is listing really free?',
    a: 'Yes, and there is no limit. Post one role or ten. No card is required to post a job, and there is no listing fee at any tier. We only earn if you actually hire someone.',
  },
  {
    q: 'Is there a fee when I hire someone?',
    a: `Yes, one. A one-off placement fee of ${FEE.entry}, ${FEE.experienced} or ${FEE.senior} + GST, set by the salary band on your listing. You accept it when you shortlist a candidate, which is what unlocks their phone, email and CV, and it is invoiced on Net-14 terms when you confirm the hire. Until you shortlist, you see their full profile, match breakdown and summary free.`,
  },
  {
    q: 'What happens if the person does not work out?',
    a: 'Every placement fee includes a replacement guarantee. On permanent roles it runs 90 days, the same window as the trial period in your employment agreement. On fixed term roles it runs 30 days. If they leave inside that window we rematch the role and relist it free, and you pay no placement fee for the replacement. If we have not found you a replacement to shortlist within 60 days, your fee becomes a credit against your next placement. The guarantee does not apply if the invoice was not paid within 14 days, if the role is made redundant, restructured or materially changed, or if you end the employment for reasons other than performance or conduct. Casual and relief work carries no guarantee, because the window would outlive most of those jobs.',
  },
  {
    q: 'How long does a listing stay active?',
    a: 'All listings are active for 30 days. You can renew or repost at any time from your dashboard, free.',
  },
  {
    q: 'How does this compare to a recruiter?',
    a: 'Ours is a fixed fee of $200 to $800 + GST, published on this page before anyone applies, with a guarantee attached.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Placement fees are invoiced through Stripe on Net-14 terms, payable by card or bank transfer. All prices are in NZD. There is nothing to pay to post a job, so no card is needed to get started.',
  },
  {
    q: 'Is there a subscription or contract?',
    a: 'No subscriptions, no contracts, no minimum. Listing is free and the placement fee is a one-off, only when you hire.',
  },
]

const SEEKER_FREE: [string, string][] = [
  [
    'A profile that does the filtering',
    'Set housing, roster, job type, stock class and visa type once. Every job is matched against it.',
  ],
  ['Applying to any listing', 'No limit, no credit, no upsell at the point of applying.'],
  [
    'Seeing the fit before you apply',
    'You see how well a job matches you, and why, before you spend the time.',
  ],
  ['Your documents, stored once', 'Upload once and reuse across applications.'],
]

export function Pricing() {
  usePageMeta(
    'Pricing | TopFarms',
    'Published pricing for farm job ads. Every listing free and unlimited, one placement fee of $200 to $800 + GST only if you hire, with a replacement guarantee. Workers never pay.',
  )

  return (
    <PublicShell>
      {/* ── Hero. One h1; the audience strings swap inside it. ── */}
      {/* The comp grounds this in photography. No photography exists yet, and inventing an
          illustrated substitute is the failure this build exists to undo, so the ground stays
          clean until real imagery is supplied. */}
      <section className="border-border relative isolate overflow-hidden border-b bg-surface">
        <Container className="relative py-20 text-center sm:py-24">
          {/* The page's one authored moment (canon §Motion): the hero rise, as on Home. */}
          <Display
            as="h1"
            className="motion-rise mx-auto max-w-[20ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.06]"
            style={{ animationDelay: '0ms' }}
          >
            <span className="emp-only">What it costs</span>
            <span className="seek-only">Free, always. Workers never pay.</span>
          </Display>
          <p
            className="emp-only motion-rise text-text-muted mx-auto mt-5 max-w-[46ch] text-base leading-relaxed sm:text-lg"
            style={{ animationDelay: '50ms' }}
          >
            Published in the open. No calls, no quotes. Every listing is free, you pay once only
            if you hire, and workers never pay.
          </p>
          <p
            className="seek-only motion-rise text-text-muted mx-auto mt-5 max-w-[46ch] text-base leading-relaxed sm:text-lg"
            style={{ animationDelay: '50ms' }}
          >
            Not to apply, not to match, not ever. Employers list for free and pay only when they
            hire. You do not pay to find work.
          </p>
          {/* The wrapper carries seek-only, not the Btn: the toggle forces display:block,
              which would stretch the pill to the full container width if it sat on the link. */}
          <div className="seek-only motion-rise mt-9" style={{ animationDelay: '90ms' }}>
            <Btn to="/signup?role=seeker" size="lg">
              Create a profile
            </Btn>
          </div>
        </Container>
      </section>

      {/* ── Employer view: the fee table. CSS default. ── */}
      <div className="emp-only">
        <section aria-labelledby="tiers-h2" className="py-20 sm:py-24">
          <Container>
            <h2 id="tiers-h2" className="sr-only">
              What it costs
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {tiers.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-16 border p-7 shadow-lg ${
                    tier.highlight ? 'border-brand bg-brand-50' : 'border-border bg-surface'
                  }`}
                >
                  <p className="text-brand-900 text-sm font-bold">{tier.name}</p>
                  {/* The range is the longest figure and sets the size. The 3-up grid is
                      tightest at 768 (161px inside the card), so the clamp minimum is the
                      28px display floor and GST takes its own line. Estimate and arithmetic
                      in ticket 02 Comments; worth one browser check at 768. */}
                  <p className="font-display text-brand-900 mt-3 text-[clamp(1.75rem,3.6vw,2.6rem)] leading-none font-black tracking-[-0.03em] whitespace-nowrap">
                    {tier.price}
                    {tier.gst && (
                      // The leading space is explicit: JSX drops the newline, which would
                      // leave a screen reader with "800+ GST".
                      <span className="text-text-muted mt-1 block text-sm font-normal tracking-normal">
                        {' '}
                        + GST
                      </span>
                    )}
                  </p>
                  <p className="text-text-muted mt-2 text-sm">{tier.period}</p>
                  <p className="text-text-muted mt-4 text-base leading-relaxed">
                    {tier.description}
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5">
                    {tier.features.map((f) => (
                      <li key={f} className="text-text text-base leading-relaxed">
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="text-text-muted mt-6 text-sm">
              All prices in NZD. Workers never pay: not to apply, not to match, not ever.
            </p>
          </Container>
        </section>

        <section aria-labelledby="faq-h2" className="bg-surface py-20 sm:py-24">
          <Container>
            <Display className="text-[clamp(1.75rem,3.2vw,2.3rem)]">
              <span id="faq-h2">Questions</span>
            </Display>
            <div className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
              {faqs.map((faq) => (
                <div key={faq.q}>
                  <h3 className="text-brand-900 text-[1.0625rem] leading-snug font-bold">
                    {faq.q}
                  </h3>
                  <p className="text-text-muted mt-2.5 max-w-[60ch] text-base leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </Container>
        </section>
      </div>

      {/* ── Seeker view: stated plainly, never an empty page (directive 1.17c). ── */}
      <div className="seek-only">
        <section aria-labelledby="free-h2" className="bg-surface py-20 sm:py-24">
          <Container>
            <Display className="text-[clamp(1.75rem,3.2vw,2.3rem)]">
              <span id="free-h2">What free actually covers</span>
            </Display>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {SEEKER_FREE.map(([h, p]) => (
                <div
                  key={h}
                  className="border-border rounded-16 bg-surface border p-7 shadow-lg"
                >
                  <h3 className="text-brand-900 text-[1.0625rem] leading-snug font-bold">{h}</h3>
                  <p className="text-text-muted mt-2.5 max-w-[46ch] text-base leading-relaxed">
                    {p}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-text-muted mt-6 text-sm">
              Employers list for free and pay a one-off fee only when they hire.
            </p>
          </Container>
        </section>
      </div>

      {/* ── Close ── */}
      <Container className="py-20 sm:py-24">
        <div className="bg-brand-50 border-border relative isolate overflow-hidden rounded-16 border">
          <div className="relative px-6 py-14 text-center sm:py-16">
            <Display className="mx-auto max-w-[20ch] text-[clamp(1.8rem,3.4vw,2.4rem)]">
              The whole job. The whole person.
            </Display>
            <div className="mt-7 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Btn to="/signup?role=employer" size="lg">
                Post a job
              </Btn>
              <Btn to="/signup?role=seeker" variant="outline" size="lg">
                Create a profile
              </Btn>
            </div>
          </div>
        </div>
      </Container>
    </PublicShell>
  )
}
