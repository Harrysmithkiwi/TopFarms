---
status: ready-for-agent
wave: 2
area: Public
source: .planning/design-uplift/audit/wave-2.md
rulings: [P2-0, P2-1, P3-3, P3-4, P3-5]
---

# Wave 2 spec: public pages on v3.0 (concept C)

## Problem Statement

A visitor who lands on any public page sees the v14 site, not concept C. The ground is a
grey-green (`surface-2`), not cream. Every marketing and legal heading is 500 weight, so
the 900 display voice exists only on the 404. Buttons come in three families; the job
board's search button and empty-state action are 8px rectangles. On a phone the header
takes three rows.

Some of the copy is wrong:
- The pricing page quotes an agency-fee statistic with no source.
- Prices omit GST, though TopFarms is GST-registered and the Commerce Commission requires it.
- The Terms say listings are paid and non-refundable, but listings are free.
- The Privacy policy talks about listing payments.
- The seeker pricing view tells people to use a toggle that no longer exists, and says
  "Employers pay to list a job".
- The empty job board promises an automatic alert that is manual by design.
- The chrome and meta tags position the product as New Zealand-only (against P2-1).

## Solution

Port the public shell and the public pages to concept C's material, using the canon tokens
(`src/index.css`), not the prototype's CSS:

- **Shell.** Cream ground on every public route. A sticky cream header like concept C's.
  On wide screens it shows the nav links, "Sign in", "Create a profile" and "Post a job".
  Below `lg` it shows the wordmark, "Sign in" and a "Menu" disclosure holding the links and
  both actions (Escape closes it and returns focus). Signed in, the role links and avatar
  menu stay. The footer uses the same lockup as the header, positioning-free copy and 44px
  targets. There is a skip link, and `<main>` grows so the footer sits at the bottom of
  short pages.
- **Marketing kit.** `Display` is Satoshi 900 at −0.03em with a 28px floor. `Btn` is a
  bold pill with the press scale and the canon secondary (white on the border token).
- **Copy.** The legal and pricing text is applied verbatim from `legal-draft.md`, with
  "+ GST" on every fee figure. The agency statistic is removed. Seeker pricing copy tells
  the truth. The /jobs empty state promises nothing it can't keep.
- **Labels.** One label per intent everywhere public: "Find work", "Post a job". "Create a
  profile" stays as the seeker sign-up label (concept C, P3-3).
- **Job board and job detail.** Every button goes through the shared `Button` (pill).
  Inputs are 16px below `md` (R1). Titles are 900.
- **Landing page.** The concept C port moves last and is blocked on one operator question:
  the door photographs are unlicensed placeholders (`design-lab/REPORT.md` §12), and the
  photography spec is owed before the port (`Brand_and_Design.md` §Imagery). Until that is
  answered the production homepage only loses its NZ positioning and its fake italic.

## User Stories

1. As a visitor on any public page, I want one cream ground from header to footer, so that the site reads as one material.
2. As a phone visitor, I want a one-row header with a Menu button, so that the page starts within the first screen.
3. As a keyboard user, I want a skip link to the main content, so that I don't tab through the nav on every page.
4. As a keyboard user, I want the Menu to close on Escape and return focus to its button, so that I'm never stranded.
5. As a signed-in seeker or employer, I want my role links and avatar menu exactly as before, so that the shell port takes nothing from me.
6. As a touch user, I want every header and footer target to be at least 44px tall, so that I can hit it.
7. As a visitor on a short page (404, legal), I want the footer at the bottom of the window, so that there is no bare band under it.
8. As a reader, I want the same lockup in the header and footer, so that the brand is one mark.
9. As a reader, I want headings in the 900 display voice, so that the hierarchy is clear.
10. As any user, I want every button to be a pill with a press response, so that actions look and feel like one family.
11. As an employer reading /pricing, I want every fee shown "+ GST", so that I know what I'll be invoiced.
12. As an employer, I want the recruiter comparison without an unsourced percentage, so that I'm not asked to trust a figure nobody can cite.
13. As an employer, I want the guarantee FAQ to state the remedy and its exclusions, so that I know what happens if a hire leaves.
14. As a seeker who reaches the seeker pricing view, I want it to say employers list free and pay only on hire, with no instruction to use a missing toggle.
15. As an employer reading the Terms, I want §5 to match the pricing page, so that the contract and the price list agree.
16. As anyone reading the Privacy policy, I want it to describe placement-fee invoicing, not listing payments.
17. As a reader of the legal pages, I want "Last updated" to be the date the new text went live.
18. As a seeker on /jobs on a phone, I want a search field that doesn't zoom the page when I tap it, so that I don't lose my place.
19. As a seeker on an empty board, I want an honest message and one clear "Create a profile" action, with no promise of automatic alerts.
20. As a seeker, I want the search button labelled "Find work", so that the label matches the intent everywhere.
21. As a touch user on /jobs, I want quick-filter pills at least 44px tall.
22. As a signed-in seeker sorting results, I want "Best match", a word, not a score label.
23. As a visitor on a job, I want "Sign in" and "Create a profile" in the sticky bar, matching the header, in a bar that wraps on a phone instead of covering the page.
24. As a user copying a job link, I want "Link copied" only when the copy succeeded.
25. As a user on a job page, I want the salary formatted the same on server and client, so that nothing flickers.
26. As a user in the apply dialog, I want an ink-tinted scrim and pill buttons, matching the system.
27. As an employer on /for-employers, I want "See pricing" to look like a button and no empty green slab under the close.
28. As any reader, I want no New Zealand-only positioning in the chrome, the meta tags or the page copy (P2-1). Facts I need to act, such as the region list, NZD, NZBN and the governing law, stay.
29. As a visitor who lands on a 404, I want "Find work" and "Go home" as canon buttons.

## Implementation Decisions

- **Ground.** `PublicShell` paints `bg-bg` (cream). The nav is `bg-bg`, sticky at the top
  with a divider-token bottom rule. Cards and inputs stay white. Bands that were
  `surface-2` or white become cream or white (white bands are allowed; grey-green bands are
  not). The /jobs results area already paints `bg-bg`, so the seam goes.
- **Header breakpoint.** The desktop nav shows from `lg` (concept C used 961px; `lg` is the
  nearest canon step). The Menu disclosure is a plain `<button aria-expanded
  aria-controls>` and a `hidden` panel. No new dependency and no Radix. The behaviour comes
  from concept C's `useMenu`: Escape closes it and returns focus, and widening past the
  breakpoint closes it. It is re-implemented in `src/`. Nothing in `src/` may import from
  `design-lab/`.
- **Wordmark.** `font-bold` (700). The footer lockup gets the same leaf. Which mark to use
  is NOT decided (W2-chrome-02); this wave keeps the shipped leaf.
- **Skip link.** The first focusable element in `PublicShell`. It targets `<main id="main"
  tabIndex={-1}>`.
- **`Display`.** `font-black tracking-[-0.03em]`. Any call site whose clamp minimum is
  under 1.75rem (28px) has its minimum raised to 1.75rem rather than dropping the weight.
  Legal h2s are not `Display` and take 700 (under the floor).
- **`Btn`.** `font-bold`, `motion-safe:active:scale-[0.97]`, and the transition names
  `color, background-color, border-color, scale` (Tailwind v4 compiles `scale-*` to the
  `scale` property). Sizes: `md` 44px and `lg` 54px minimum height. The `outline` and
  `onScene` variants become white on `border-border-strong` when on white or cream, so the
  secondary always has a shape.
- **`Button` stays the app primitive.** /jobs, job detail and the 404 use `Button` or
  `Btn`. A `<Link>` styled as a button uses `Btn` on marketing pages. In the app it uses a
  `buttonClasses()` helper exported from `Button.tsx`, the same class string `Button`
  uses, because `Button` has no `asChild`. The Wave 1 handoff asked for this.
- **Inputs 16px below `md` (R1).** `Input`, `Select` and the raw inputs on public routes
  use `text-base md:text-[15px]`: the search input, both selects in the search hero and
  the sort control, and the apply textarea.
- **Pricing copy.** Every string comes from `legal-draft.md` §Pricing. The tier price
  becomes "$200–800 + GST" (en dash), each band line ends "+ GST", and the fee FAQ reads
  "$200, $400 or $800 + GST". The meta drops "NZ farm job ads". The card must hold "$200–800
  + GST" on one line at 768px, 1024px, 1440px and 390px. If it can't, "+ GST" goes on its
  own line under the figure in the period style. A figure that wraps is a defect.
- **Seeker pricing view.** The hero sub reads "Employers list for free and pay only when
  they hire. You do not pay to find work." The dead switch instruction becomes "Employers
  list for free and pay a one-off fee only when they hire." The hero's seeker "Create a
  profile" stays: the view is reachable signed out through `AudienceContext`'s default
  path, and the action is harmless.
- **Legal.** Apply Terms §5 and the two Privacy lines verbatim. Title case becomes sentence
  case ("Privacy policy", "Terms of service") to match the footer. "Last updated" is
  11 December 2026, and the handoff must tell Harry it should match the day he pushes. Body
  text uses the `text-text` / `text-text-muted` tokens, not alpha ink. The legal meta drops
  "the New Zealand agricultural recruitment marketplace". The Privacy meta keeps "Privacy
  Act 2020" (a legal fact).
- **NZ sweep (P2-1).** These change: `usePageMeta` DEFAULT_TITLE, `root.tsx` site meta,
  `routes/jobs.tsx` meta, JobSearch's client meta, the NotFound meta, the footer line, the
  Home eyebrow/strip/lede, and the Terms meta. These stay: region names, NZD, NZBN,
  governing law, Privacy Act, the phone format, the visa terms, and `addressCountry: 'NZ'`
  (structured data).
- **Empty /jobs.** "No jobs listed right now". The body becomes "New farm roles are posted
  as employers join. Create a profile so employers can find you when they do." The
  primary is "Create a profile" (`Btn`-style pill). The employer line becomes "Hiring
  instead? Post a job".
- **Labels.** Search submit "Find work". Mobile heading "Farm jobs". Job detail: "Browse
  Jobs" → "Find work", "Log In" → "Sign in", "Sign Up Free"/"Sign up free" → "Create a
  profile". "Apply Now" → "Apply" (an in-flow action, not an intent label). 404: "Open
  roles" → "Find work". Filter rail headings become sentence case.
- **Job detail authorisation (W2-job-detail-04).** Read `pg_policies` on `jobs` through the
  read-only MCP after verifying the project ref. The result is reported in the handoff. No
  migration in this wave.
- **Dead code.** `TrustedByStrip.tsx` is deleted (unrendered, carries an invented
  endorsement).

## Testing Decisions

- Test rendered behaviour through the page components (Testing Library). Source scans are
  for canon properties only, matching `display-face-floor` and `craft-ratchet`.
- **New:** `tests/public-shell.test.tsx` covers:
  - signed out: links and both actions; the Menu opens, Escape closes it and focus returns
  - signed-in seeker and employer: role links and avatar menu
  - skip link target
  - cream ground class
  - no "New Zealand" in the rendered text
- Pricing: `tests/marketing-v12-port.test.tsx` owns the pricing pins and is updated to the
  "+ GST" strings. A new assertion checks that no fee figure appears without "+ GST" and
  that "15 to 20 percent" is gone. `tests/pricing-parity.test.ts` must stay green unchanged
  (the amounts don't move).
- Legal: a render test asserts the new §5 sentences, the two Privacy lines, and no "listing
  fees are non-refundable".
- /jobs: render tests assert the empty state copy and that the search submit is "Find
  work". Search and empty-state buttons carry `rounded-full`. The 390 layout is checked in
  the browser, not in jsdom.
- Job detail: fixture render. Labels; clipboard rejection shows no success toast; the
  salary is formatted `en-NZ`.
- Ratchets: `display-face-floor` pins fall, `craft-ratchet` (`transition-all` 32) falls,
  and both are re-pinned to the new counts. Add the cream-ground pairs (`text-muted` and
  `text-subtle` on `bg`, `border` on `bg` as non-text) to `contrast.mjs` if they are
  missing, and watch the gate fail on a planted bad pair.
- Prior art: `tests/landing-page.test.tsx`, `tests/marketing-v12-port.test.tsx`,
  `tests/auth-layout.test.tsx`, `tests/craft-ratchet.test.ts`.

## Out of Scope

- The homepage port to concept C (ticket 08, blocked on the operator; see Solution).
- The logo decision (W2-chrome-02).
- The invented preview counts on Home (W2-home-07) and the Home layout rows (W2-home-01–04,
  08–11, 13). The port replaces them; they are not patched on a page that is going away.
- The global reduced-motion rule (W2-chrome-13, Phase 4) and the Dialog/Pending/Textarea
  primitives (between Waves 2 and 3, P3-3).
- `jobs.contract_type` versus "fixed term" (W2-pricing-04). P3-4 §2 settles the copy, and
  the schema is not this wave's.
- Featured/Premium badges on job detail (W2-job-detail-11). These are data-driven and
  harmless until a tier ships; carried.

## Further Notes

- Struck after `file:line` verification: W2-jobs-01, already fixed in d1e3d95
  (`SearchHero.tsx:117-126` now wraps). W2-chrome-07 is no longer open: concept C carries
  "Create a profile" and P3-3 adopted concept C.
- Verified at `file:line` on 2026-12-11: chrome-01, 03, 04, 05, 08, 10, 11, 12, 14;
  pricing-01, 02, 03, 05, 07; jobs-02, 03, 04, 05, 06, 07, 08, 11; job-detail-01, 02, 09,
  10; legal-01, 02, 03, 04, 05; not-found-01, 03, 05, 06; for-employers-01, 02, 03, 05, 06.
  The rest are verified by the ticket that owns them before it builds.

## GSTACK REVIEW REPORT

`/gstack-plan-design-review`, 2026-12-11. **Degraded:** non-interactive under P2-0. Remedies
were auto-decided against canon (P3-3: "happy to follow your recommendations"), not asked
one by one. Mockups were skipped: no new layout is being invented, and the landing port is
blocked. No outside voices were run. The design-doc lookup and learnings were not run.

| Pass | Before | After | Note |
|---|---|---|---|
| 1 Information architecture | 7 | 8 | Pricing (persuade) passes all five checks except FAQPage JSON-LD, which is out of scope and carried. The header hierarchy is fixed: brand, links, Sign in, green action, secondary. |
| 2 Interaction states | 7 | 9 | Added: the Menu closes on route change (ticket 01). The four data states on /jobs and job detail are kept. Clipboard failure is specified. The signed-in nav while the session resolves keeps today's behaviour. |
| 3 Journey | 7 | 8 | Seeker path: Find work → empty board → Create a profile, with no false promise. The employer path keeps "Post a job" on every page. |
| 4 AI slop | 6 | 8 | The radial halo is removed (/jobs). The ForEmployers icon-tile stack goes. The Home cookie-cutter rows wait for the port (ticket 08). |
| 5 Design system | 8 | 9 | Tokens only. The focus ring `#16A34A` on cream measures 3.10:1 (non-text, passes 3:1). |
| 6 Responsive and a11y | 6 | 9 | One-row phone header, 44px targets, 16px inputs below md, skip link, sticky bar wraps. |
| 7 Unresolved | — | — | The logo (W2-chrome-02) and the landing photography (ticket 08). |

VERDICT: plan ready for build on tickets 01–07. Ticket 08 blocked.

**UNRESOLVED DECISIONS:**
- Landing door photography: licence, source and crop (ticket 08). Asked at the end of the wave.
- Logo mark (W2-chrome-02), carried.
