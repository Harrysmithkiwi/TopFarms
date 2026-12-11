# Wave 2 (Public) audit: findings only

**Wave:** 2, Public. **Date:** 2026-12-09. **Canon:** `src/index.css` → `docs/_canonical/Brand_and_Design.md` v3.0 → `docs/DESIGN.md` / `docs/PRODUCT.md` → `.planning/design-uplift/DECISIONS.md` → concept C (`design-lab/src/ConceptC.tsx`, `concept-c.css`).

**Screens:** home, for-employers, pricing, jobs (empty board), privacy, terms, not-found, all captured at 1440 and 390 in `shots/wave-2/`. **job-detail is uncaptured** because prod has no active job, so /jobs has nothing to link to (`capture-log.json`: `"failed": "no job link on /jobs"`). It is audited from `src/pages/jobs/JobDetail.tsx` only, and every finding on it is marked *(code only)*.

**Skills that ran, in the brief's order:**
1. **impeccable**: `context.mjs` loaded PRODUCT.md and DESIGN.md. The `audit` dimensions were applied, and the bundled detector (`scripts/detect.mjs`) was run over the wave's sources: 3 hits, all `design-system-font-size`. The `critique` lens was applied by reading. Every step that edits was skipped.
2. **web-design-guidelines**: the bundled `references/command.md` rules were applied to the source files.
3. **emil break-ui**: Phases 1–2 only, by reading code. Limits were looked up in `JobStep1Basics.tsx:11` and `001_initial_schema.sql:119`. No toggle, fixture or route was built.
4. **gstack-design-review**: Phases 1–6 against the PNGs only. Skipped: the clean-tree check, browser/Aside setup, design setup, telemetry and learnings prompts, DOM detector, Phases 7+ and the baseline JSON.

**Severity:** P0 is a rule violation, a break or an a11y blocker. P1 is visible canon drift. P2 is polish. P3 is a nit. Every Status is "reported".

---


> **Verification status (orchestrator, 2026-12-09).** Every row was written by an audit subagent and is **reported**. Rows marked **verified** were opened at the cited `file:line` by the orchestrator and hold. The rest are verified at `file:line` when Phase 3's `/to-spec` promotes them into a ticket; a row that fails that check is struck from the spec, not built.

## Shared chrome (header, footer, shell): applies to every screen below

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-chrome-01 | The public shell paints `bg-surface-2` (#F3F5F0, a grey-green) as the page ground. v3.0 says cream #FAF8F1 on every surface (D4), so no public page except the /jobs results area shows the cream ground. The nav bar repeats it. | `src/components/shell/PublicShell.tsx:24`, `src/components/shell/ShellNav.tsx:54` | impeccable-audit, gstack-design-review | P1 | verified |
| W2-chrome-02 | **Logo, needs an operator decision.** The header mark is the generic `IconLeaf`, the same glyph that is reused as a content icon ("Every listing free", "Built for the farm", ForEmployers "Every listing free"), so the mark is not distinctive. Brand_and_Design.md "Logo" specifies a stroked leaf; `docs/design/design-reference/TopFarms logo sheet.png` (2026-07-10) specifies the gable tile, but it is drawn in Inter 600 on the retired #0F3D22. Canon and the reference disagree. Do not pick one; the operator decides. | `ShellNav.tsx:61`; reuse at `src/components/landing/v12/V12Sections.tsx:220,246`, `src/pages/ForEmployers.tsx:61` | impeccable-critique, gstack-design-review | P1 | reported |
| W2-chrome-03 | The wordmark is `font-extrabold` (800). No 800 face is loaded, so it renders at 900. The spec says Satoshi 700. | `ShellNav.tsx:58`, `src/components/shell/ShellFooter.tsx:40` | impeccable-audit | P1 | reported |
| W2-chrome-04 | The footer lockup has no leaf mark while the header lockup has one, so there are two lockups. | `ShellFooter.tsx:40-41` | gstack-design-review | P2 | reported |
| W2-chrome-05 | NZ-specific positioning in the global chrome: "Connecting agricultural employers … across New Zealand." This conflicts with the "no NZ-specific brand positioning" rule, but `docs/PRODUCT.md` "Users" itself says "Two-sided NZ farm labour marketplace", so it needs an operator ruling on what counts as positioning. | `ShellFooter.tsx:44` | impeccable-critique | P1 | reported |
| W2-chrome-06 | At 390 the header takes three rows (logo / Sign in + two pills / nav links), about 160px of chrome. The "Post a job" pill sits flush against the right viewport edge (home_390, jobs_390, not-found_390). | `ShellNav.tsx:55,125` | gstack-design-review, break-ui | P2 | reported |
| W2-chrome-07 | The header carries a third action label, "Create a profile", next to "Post a job". Concept C uses the same label (`ConceptC.tsx` header), so flag it for a ruling on whether it is an action label alongside the two sanctioned ones. Do not treat it as a violation. | `ShellNav.tsx:136`, `ShellFooter.tsx:15` | impeccable-critique | P2 | reported |
| W2-chrome-08 | Touch targets under 44px: the avatar button is `h-9 w-9` (36px) and the footer links are `min-h-9` (36px). | `ShellNav.tsx:83`, `ShellFooter.tsx:60` | web-design-guidelines, impeccable-audit | P2 | reported |
| W2-chrome-09 | No skip link on any public route. | `PublicShell.tsx:27-28` | web-design-guidelines | P2 | reported |
| W2-chrome-10 | Shared `Btn` (every marketing CTA) has no `active:scale-[0.97]` press state (D5), uses `font-semibold` (600, renders 700), and has no 54/44/36 height steps (it is padding-sized). | `src/components/landing/v12/V12Kit.tsx:70-71` | impeccable-audit | P2 | reported |
| W2-chrome-11 | `Display`, the heading on every marketing and legal page, is `font-medium` (500) with −0.01em tracking. v3.0 display is 900 with −0.03em. Every Display heading in this wave renders light, and concept C's weight is absent. The detector also flags arbitrary sizes (e.g. `V12Sections.tsx:117`, 1.125rem, off the ramp). | `V12Kit.tsx:40` | impeccable-audit, gstack-design-review | P1 | reported |
| W2-chrome-12 | Stale comments: V12Kit says "Cormorant Garamond", and Home and V12Sections say "Inter … Newsreader". A comment is not canon, but it misleads the Phase 3 porter. | `V12Kit.tsx:23`, `src/pages/Home.tsx:17-18`, `V12Sections.tsx:19-22` | impeccable-audit | P3 | reported |
| W2-chrome-13 | Owed: the global reduced-motion rule zeroes every transition and animation. D5 wants 200ms opacity fades. | `src/index.css:343-352` | impeccable-audit | P2 | reported |
| W2-chrome-14 | Dead code with a false claim: `TrustedByStrip` is unrendered but still reads "Trusted by Leading New Zealand Farms" and uses a 550ms whileInView entrance. If it is ever re-imported it ships an invented-endorsement claim. | `src/components/landing/TrustedByStrip.tsx:23` | impeccable-critique | P2 | reported |

## Home (`/`)

The landing page is the reference implementation and moves last; the production homepage is never replaced. The concept C gaps below are recorded as findings. **Each needs an operator direction decision. Nothing here recommends shipping a new homepage.**

**Checked negative:** there is no pricing table on the landing page. Home renders only Hero / FeatureStrip / Recruitment / Roles / SplitCards / Sectors / Close (`Home.tsx:37-43`), and none of them carries a price. There are no counters, testimonials or logo walls (`Home.tsx:30-32`).

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-home-01 | **Concept C gap, doors (operator direction).** Concept C's hero is two role doors: work on straw, hire on green, door radius, photographs. Production has a split hero with a mock /jobs card and two pills. | `V12Sections.tsx:100-212` vs `design-lab/src/ConceptC.tsx:141-212` | impeccable-critique, gstack-design-review | P1 | reported |
| W2-home-02 | **Concept C gap, straw (operator direction).** No straw appears anywhere on the public pages. The seeker side has no straw fill. | no line (visual only) | impeccable-critique | P1 | reported |
| W2-home-03 | **Concept C gap, hero type (operator direction).** The h1 is 500 weight at `clamp(2.4rem,4.2vw,3.25rem)` with −0.02em tracking. Concept C is 900 at `clamp(2.25rem,1rem+3.9vw,4.5rem)` with −0.035em (the spec says −0.03em). There is no authored 480ms hero rise. | `V12Sections.tsx:110-116`; `concept-c.css:186-191` | impeccable-critique | P1 | reported |
| W2-home-04 | **Concept C gap, photography (operator direction).** Concept C doors use `/photos/calves.jpg` and `muster-wide-*.jpg`. The photography spec (source, licence, crop, alt) is owed before any port (Brand_and_Design.md "Imagery"). | `ConceptC.tsx:168-208` | impeccable-critique | P1 | reported |
| W2-home-05 | Owed: the second hero line is `italic`, and no Satoshi italic is loaded, so the browser fakes the slant. | `V12Sections.tsx:115` | impeccable-audit | P1 | reported |
| W2-home-06 | NZ positioning: the eyebrow "NZ agricultural recruitment", the feature strip "New Zealand only" and the hero lede "across New Zealand". These conflict with the no-NZ-positioning rule; PRODUCT.md conflicts back, so this needs an operator ruling. | `V12Sections.tsx:108`, `:219`, `:118-119` | impeccable-critique | P1 | reported |
| W2-home-07 | The illustrative previews show invented farms and invented counts: "12 applicants", "6 applicants", "3 shortlisted, 2 interviewing", "Strong match". They are aria-hidden but visible, and a visitor reads them as activity on an empty marketplace. Judge them against "no made-up statistics". | `V12Sections.tsx:59-92`, `:307-310`, `:334` | impeccable-critique, gstack-design-review | P1 | reported |
| W2-home-08 | "Two sides of the farming workforce." has no top padding. The heading sits directly on the bottom border of the Roles band at 1440 and 390. | `V12Sections.tsx:398` | gstack-design-review | P1 | reported |
| W2-home-09 | Hero preview chips wrap mid-row at 390 ("Full-time" breaks onto two lines next to the farm name; home_390). The chip has no `whitespace-nowrap`. | `V12Sections.tsx:188-192` | break-ui, gstack-design-review | P2 | reported |
| W2-home-10 | AI-slop tells: a cookie-cutter split hero (headline left, product card right, two buttons); a three-up icon + title + two-line grid; icon-in-tinted-circle sector row; "Ready for what's next?" generic close copy. | `V12Sections.tsx:283-291`, `:437-454`, `:466` | gstack-design-review, impeccable-critique | P2 | reported |
| W2-home-11 | The Roles empty state uses a dashed-border box with a serif-token 500 headline. The headline is `font-serif`, an alias of Satoshi, at 500 weight; it should be 900 at ≥28px or 700 as a card title. | `src/components/landing/v12/V12Roles.tsx:100-101` | impeccable-audit | P2 | reported |
| W2-home-12 | Roles four-states check: loading, empty, error and loaded are all present and correct. The error path drops the "Post a job" link by design. This held up. | `V12Roles.tsx:86-149` | break-ui | P3 | reported |
| W2-home-13 | Roles card: `farm_name` and `title` have no `break-words` or clamp. A 100-character title (zod max, `src/pages/jobs/steps/JobStep1Basics.tsx:11`; no DB limit found) makes one card in a four-up row much taller than the others. | `V12Roles.tsx:122` | break-ui | P2 | reported |

## For employers (`/for-employers`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-for-employers-01 | The close panel's right half is an empty `bg-brand-50` block, and at 390 it stacks into a roughly 13rem empty green slab under the copy (for-employers_390). It is a leftover photo slot. | `src/pages/ForEmployers.tsx:163` | gstack-design-review, break-ui | P1 | reported |
| W2-for-employers-02 | The "See pricing" `onScene` button is white with a white border on a white hero, so it renders as a bare text link and the secondary has no button shape. The spec's secondary is white on a #E5E8E2 border. | `ForEmployers.tsx:95`, `V12Kit.tsx:76` | gstack-design-review, impeccable-audit | P1 | reported |
| W2-for-employers-03 | The hero is `bg-white` and the bands alternate surface-2 and white. Cream appears nowhere (see W2-chrome-01). | `ForEmployers.tsx:83,125` | impeccable-audit | P1 | reported |
| W2-for-employers-04 | Step and card titles are `font-semibold`, which renders 700 (owed 600→700). The step numerals sit inside an IconPlate, adding a tile above every heading ([icon-tile-stack]). | `ForEmployers.tsx:111-113`, `:136-137` | impeccable-audit, gstack-design-review | P2 | reported |
| W2-for-employers-05 | Voice: "the list stays ordered as people apply" leans toward sorting. The canon says copy is "matched", never "sorted". The employer-side scoring copy itself is legitimate, since employers see scores. | `ForEmployers.tsx:57` | impeccable-critique | P3 | reported |
| W2-for-employers-06 | "Documents already verified" overclaims; the body hedges with "where an applicant has uploaded and verified". The title should match the hedge. | `ForEmployers.tsx:66-67` | impeccable-critique | P2 | reported |

## Pricing (`/pricing`)

The tier table on /pricing is legitimate. The rule bans pricing tables on the landing page only, and Home has none (see Home).

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-pricing-01 | **Unsourced statistic.** "A recruitment agency in New Zealand typically charges 15 to 20 percent of first-year salary … over $10,000". The only provenance in the repo is internal prose (`docs/design/v11-DIRECTIVE.md:553`), and `docs/PRODUCT.md` says "15–25%", so the two docs disagree. It needs a cited source or removal. | `src/pages/Pricing.tsx:88` | impeccable-critique | P0 | verified |
| W2-pricing-02 | **The seeker view gives a dead instruction:** "published on this page when you switch to the employer view". The audience toggle was retired (`PublicShell.tsx:11-15`), and `setAudience` has no caller in `src/` outside the context, so there is no switch. Signed-out visitors can never see the seeker view, and signed-in seekers are told to use a control that doesn't exist. | `Pricing.tsx:233-234`; `src/contexts/AudienceContext.tsx:73` | break-ui, impeccable-critique | P1 | reported |
| W2-pricing-03 | Tier prices use `font-serif … font-medium` (500) at 2.1–2.6rem, which is display size at the wrong weight. | `Pricing.tsx:168` | impeccable-audit | P1 | reported |
| W2-pricing-04 | The guarantee lists "Fixed term roles: 30 days", but `jobs.contract_type` is only `permanent / contract / casual` (`supabase/migrations/001_initial_schema.sql:119`). The copy and the data model disagree on what a fixed-term role is. | `Pricing.tsx:62`, `:80` | break-ui | P2 | reported |
| W2-pricing-05 | NZ positioning in the meta ("Published pricing for NZ farm job ads"). NZD as a currency is a fact; "NZ farm job ads" is positioning. Operator ruling (see W2-home-06). | `Pricing.tsx:116` | impeccable-critique | P2 | reported |
| W2-pricing-06 | The seeker hero shows "Create a profile" even to a signed-in seeker. The view only resolves for signed-in seekers (W2-pricing-02), who already have a profile. | `Pricing.tsx:141-145` | break-ui | P2 | reported |
| W2-pricing-07 | "$200-800" uses a hyphen; a range takes an en dash. | `Pricing.tsx:43` | web-design-guidelines | P3 | reported |
| W2-pricing-08 | The close panel is a `bg-brand-50` box with rounded-16. Marketing panels may take `door` in v3.0; it stays a 16, which is fine but not the concept C look. The secondary there is `onScene` white on brand-50, which renders correctly. | `Pricing.tsx:242` | impeccable-critique | P3 | reported |

## Jobs (`/jobs`, empty state captured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-jobs-01 | **Broken at 390:** the search input collapses to about 40px and shows "Se". The region Select is a fixed `w-[160px] shrink-0` and the button does not shrink, so the input (`min-w-0 flex-1`) gets what is left. A seeker cannot read what they type (jobs_390). | `src/components/ui/SearchHero.tsx:117`, `:126` | gstack-design-review, break-ui | P0 | fixed d1e3d95 |
| W2-jobs-02 | **Unsupported claim in the empty state:** "Create a profile now and we'll match you to roles the moment they land — you don't need to keep checking back." The seeker alert email is manual by design (project memory: waitlist promise gap; the operator alert is live, the seeker one is not). Verify or soften. | `src/pages/jobs/JobSearch.tsx:890-891` | impeccable-critique | P1 | reported |
| W2-jobs-03 | Off-canon action labels: "Search Jobs" (title case, a third label), "Post the first job free" (employer intent not labelled "Post a job"), and the mobile heading "Find Farm Jobs". | `SearchHero.tsx:133`, `JobSearch.tsx:902`, `:589` | impeccable-critique | P1 | reported |
| W2-jobs-04 | Buttons are not pill: the empty-state CTA and the Search button are `rounded-8`. The spec says all buttons are pill. | `JobSearch.tsx:895`, `SearchHero.tsx:131` | impeccable-audit | P1 | reported |
| W2-jobs-05 | The hero h1 is `font-normal` (400) at 28px, white on brand-900. Page titles are 900. The detector flags 28px as off-ramp. | `SearchHero.tsx:95` | impeccable-audit | P1 | reported |
| W2-jobs-06 | The hero band carries a radial brand glow ([radial-halo]). It is decoration with no content role. | `SearchHero.tsx:89` | gstack-design-review | P2 | reported |
| W2-jobs-07 | The quick-filter pills are about 26px tall (`py-1 text-[13px]`), under the 44px target, on the seeker's primary mobile surface. | `SearchHero.tsx:144` | web-design-guidelines | P2 | reported |
| W2-jobs-08 | The placeholder ends with "..." instead of "…". | `SearchHero.tsx:104` | web-design-guidelines | P3 | reported |
| W2-jobs-09 | Two grounds on one page: the header is surface-2 and the results area is cream (`bg-bg`), with a visible seam under the hero (jobs_1440). | `JobSearch.tsx:587`; `PublicShell.tsx:24` | gstack-design-review | P2 | reported |
| W2-jobs-10 | Filter rail headings are Title Case ("Role Type", "Shed Type", "Salary Range") against sentence case elsewhere. On an empty board the filters still render in full: eleven sections filter nothing. | no line (visual only) | gstack-design-review | P3 | reported |
| W2-jobs-11 | The sort option reads "Match Score" to seekers. It is not numeric, so it is not a §1.4 breach, but "Best match" fits the word-not-number rule better. | `JobSearch.tsx:838` | impeccable-critique | P3 | reported |
| W2-jobs-12 | Four states held up: skeleton, ErrorState with retry, filtered-empty versus true-empty, loaded. The seeker card uses MatchBand (a word, `src/components/ui/SearchJobCard.tsx:197`). | `JobSearch.tsx:847-905` | break-ui | P3 | reported |

## Job detail (`/jobs/:id`): **uncaptured, audited from code only**

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-job-detail-01 | Buttons are `rounded-8` throughout (MatchTeaser, the not-found CTA, both visitor bar CTAs, Apply Now, the modal buttons). Every one should be pill. *(code only)* | `src/pages/jobs/JobDetail.tsx:110,430,1017,1027,1072,1125,1133` | impeccable-audit | P1 | reported |
| W2-job-detail-02 | Off-canon labels: "Browse Jobs" (a retired label for the Find work intent, per the `V12Sections.tsx:32-34` comment), "Log In" against the header's "Sign in", "Sign Up Free" / "Sign up free" against "Create a profile", and "Apply Now". *(code only)* | `JobDetail.tsx:435,1022,1032,112,1079` | impeccable-critique | P1 | reported |
| W2-job-detail-03 | The job title h1 is `font-semibold` at 30px. Page titles are 900 ≥28px; the not-found and draft h1s are the same. *(code only)* | `JobDetail.tsx:563`, `:420`, `:452` | impeccable-audit | P1 | reported |
| W2-job-detail-04 | **Authorisation, unverified.** The draft gate admits any signed-in employer ("no ownership check needed"), so the page renders a draft for any employer whose client query returns it. The loader only seeds `status='active'` (`src/routes/job-detail.tsx:55`), so exposure depends on RLS on `jobs`, which was not checked here (no DB access in this wave). *(code only)* | `JobDetail.tsx:463` | web-design-guidelines (states/authorisation), impeccable-audit | P1 | reported |
| W2-job-detail-05 | Predicted break at 390: the visitor sticky bar puts "Sign up to see how you match and apply" and two buttons in one non-wrapping row (`justify-between gap-4`). The sentence squeezes to 3–4 lines and the bar grows past the `pb-24` page padding, so it covers the last content. *(code only)* | `JobDetail.tsx:1009`, `:522` | break-ui | P2 | reported |
| W2-job-detail-06 | Predicted break: the breadcrumb renders the full job title (zod max 100, `JobStep1Basics.tsx:11`; no DB limit found) with no truncate or `min-w-0`, so the save/share actions get pushed or wrap at 390. *(code only)* | `src/components/ui/Breadcrumb.tsx:36` | break-ui | P2 | reported |
| W2-job-detail-07 | `navigator.clipboard.writeText` is not awaited or caught. "Link copied" toasts even when the write is refused (insecure context or permission). *(code only)* | `JobDetail.tsx:529`, `:991` | break-ui, web-design-guidelines | P2 | reported |
| W2-job-detail-08 | Salary uses `toLocaleString()` with no locale on a server-rendered route, so server and client can disagree (a "72.000" browser) and cause a hydration mismatch. `formatDate` pins en-NZ but not the time zone. *(code only)* | `JobDetail.tsx:138`, `:144` | web-design-guidelines | P2 | reported |
| W2-job-detail-09 | The modal scrim is `bg-black/40`. Elevation canon tints with ink and never uses black; an ink scrim matches the system. *(code only)* | `JobDetail.tsx:1088` | impeccable-audit | P2 | reported |
| W2-job-detail-10 | `transition-all` appears on several buttons; the guideline is to list the properties. *(code only)* | `JobDetail.tsx:430,1017,1027,1072` | web-design-guidelines | P3 | reported |
| W2-job-detail-11 | "Premium Listing" / "Featured Listing" badges still render for tiers that pricing v3 no longer sells ("Featured ($99) remains deliberately absent", `Pricing.tsx:24-25`). *(code only)* | `JobDetail.tsx:557` | impeccable-critique | P3 | reported |
| W2-job-detail-12 | Held up: the worker never sees a number. `MatchBreakdown` defaults to `audience='worker'` → MatchBand word (`src/components/ui/MatchBreakdown.tsx:83-95`), the points line is employer-only (`:186`), and the sticky bar uses MatchBand (`JobDetail.tsx:1047`). Loading, error, not-found and draft states are all present (`:384-470`). *(code only)* | `JobDetail.tsx:958-974` | break-ui | P3 | reported |

## Privacy (`/privacy`) and Terms (`/terms`)

Legal text is not this audit's to reword (`src/pages/legal/LegalLayout.tsx:14-18`). The findings report contradictions for the operator, who is a lawyer.

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-legal-01 | **Terms contradict published pricing.** §5 says listings are "priced per listing" and "listing fees are non-refundable". Pricing v3 says every listing is free, with a placement fee on hire (`Pricing.tsx:27-66`). The terms do not mention the placement fee, invoicing or the guarantee. | `src/pages/legal/Terms.tsx:63-69` | impeccable-critique | P0 | verified |
| W2-legal-02 | Privacy says "payments for job listings are processed by Stripe" and "To process listing payments". Same contradiction with free listings. | `src/pages/legal/Privacy.tsx:34`, `:51` | impeccable-critique | P1 | reported |
| W2-legal-03 | The legal h1 and h2s use `Display` / `font-serif` at 500 weight. The h1 should be 900; the h2s are 1.35–1.6rem and under the 28px floor, so they take 700. | `LegalLayout.tsx:34`, `:38` | impeccable-audit | P1 | reported |
| W2-legal-04 | The page titles "Privacy Policy" / "Terms of Service" are Title Case while the footer links say "Privacy policy" / "Terms of service". | `Privacy.tsx:10`, `Terms.tsx:10`; `ShellFooter.tsx:29-30` | impeccable-critique | P3 | reported |
| W2-legal-05 | Body text uses an alpha ink (`text-text/85`, "Last updated" at `/60`) instead of the ink-2 token. The ratio is ungated by `scripts/contrast.mjs` since alpha is not a named pair. | `LegalLayout.tsx:37-38` | impeccable-audit | P2 | reported |
| W2-legal-06 | Straight quotes ("we", "us") and em dashes in the body. These are exempt from editing by the directive and noted only. | `Privacy.tsx:12` | web-design-guidelines | P3 | reported |
| W2-legal-07 | "Last updated: 23 July 2026" predates pricing v3 (2026-08-07), which is consistent with W2-legal-01. | `Privacy.tsx:10`, `Terms.tsx:10` | impeccable-critique | P2 | reported |

## Not found (`/nope-404`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W2-not-found-01 | "Open roles" labels the Find work intent. Only "Find work" / "Post a job" are sanctioned action labels. | `src/pages/NotFound.tsx:54` | impeccable-critique | P1 | reported |
| W2-not-found-02 | **Console error, reported as captured:** `Failed to load resource: the server responded with a status of 404` at 1440 and 390. The likely cause is the document's own HTTP 404 status for an unknown route, which is correct behaviour, but that is **unverified** (no network log in this wave). Confirm it is the document request and not a missing asset. | no line (capture-log.json `wave-2/not-found_*`) | gstack-design-review | P3 | reported |
| W2-not-found-03 | The h1 is `font-extrabold` (800, renders 900) with −.04em tracking. Weight is fine at 36–48px; the tracking is off canon (−0.03em). It is the only 900 heading on the public site, so the 404 out-weighs the homepage. | `NotFound.tsx:34` | impeccable-audit, gstack-design-review | P2 | reported |
| W2-not-found-04 | The footer stops mid-viewport with a bare grey band below it at 1440 (not-found_1440). `min-h-screen` sits on the shell but `<main>` does not grow. This affects every short page. | `PublicShell.tsx:24,28` | gstack-design-review | P2 | reported |
| W2-not-found-05 | Hand-rolled buttons instead of `Btn` (no arrow, no press scale); the secondary is an ink outline, which is not the spec's secondary (white on #E5E8E2). | `NotFound.tsx:43-54` | gstack-design-review | P2 | reported |
| W2-not-found-06 | NZ in the meta ("New Zealand agricultural jobs"); a straight apostrophe in "paddock's". | `NotFound.tsx:28`, `:35` | impeccable-critique, web-design-guidelines | P3 | reported |

---

## gstack-design-review baseline (Phases 1–6, from PNGs)

- **First impression (home_1440):** the page reads as competent and calm. My eye goes to (1) the mock job card, (2) the h1, (3) the green "Create a profile" in the header. The product preview outweighs the headline because the headline is 500 weight. In one word: *generic*.
- **Trunk test:** home, for-employers, pricing and legal PARTIAL (5/6: no search, and the you-are-here state is a pale pill). /jobs PASS. 404 PARTIAL.
- **Grades:** hierarchy C · typography D (display at 500 everywhere, three different h1 weights across routes) · colour B · spacing C (W2-home-08, W2-for-employers-01) · interaction C (no press state, 36px targets) · responsive C (W2-jobs-01) · content C (W2-pricing-01/02, W2-jobs-02) · motion B (one inert page, nothing to misuse) · perf not measured. **Design score C, AI slop score C** ("it is the template with the product's own tokens").

## Cross-screen themes

- Cream is not the ground on any public route; the shell is still surface-2 (W2-chrome-01).
- Display weight is 500 site-wide through `Display`. The v3.0 900 voice exists only on the 404 (W2-chrome-11, W2-not-found-03).
- Buttons split into three families: `Btn` pills, hand-rolled pills (404, nav) and `rounded-8` (jobs, job detail). None has the press scale.
- Action labels drift off-canon outside the marketing pages: "Open roles", "Browse Jobs", "Search Jobs", "Post the first job free", "Log In", "Sign Up Free".
- Pricing truth is split: /pricing says free listings, while Terms §5 and Privacy describe listing fees (W2-legal-01/02).
- NZ-specific copy appears in the eyebrow, the feature strip, the footer and four meta descriptions. The rule and PRODUCT.md conflict, so it needs one operator ruling.
- Claims without a source: the recruiter percentage, "we'll match you … the moment they land", and the invented preview counts on Home.
- Photo-slot leftovers from the v14 comp are empty blocks (ForEmployers close).
- Mobile chrome is heavy: a three-row header, and sub-44px pills and links.
- The four required states hold wherever data is fetched (Roles, JobSearch, JobDetail).

## Owed items touched

- Satoshi italic missing → W2-home-05.
- `font-semibold` renders 700 → W2-chrome-10, W2-for-employers-04 and most h3s in this wave.
- Global reduced-motion rule zeroes everything → W2-chrome-13.
- Buttons are pill in v3.0, but concept C uses 14–16px corners. Flagged, not resolved; this wave's `rounded-8` buttons are off both.
- Door photography spec owed → W2-home-04.
- PRODUCT.md principle 1 still says the chrome is Inter (`docs/PRODUCT.md:42`). Also, PRODUCT.md's "15–25%" disagrees with Pricing's "15 to 20" (W2-pricing-01).
- `--color-border` on cream is 1.16:1. Not observed on cream here, because cream is not yet the ground (W2-chrome-01); it bites when that lands.
- The header's generic leaf mark → W2-chrome-02 (needs an operator decision).
- Concept C h3s use 900 under 28px → for Wave 2 Home, the porter takes 700 for door h2s under 28px (`concept-c.css:227-229` clamps from 1.75rem).
