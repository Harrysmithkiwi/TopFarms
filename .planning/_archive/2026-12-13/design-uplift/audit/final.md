# Final whole-app impeccable audit — 2026-12-12, HEAD 09be422

An independent, read-only re-audit. I did not read `audit/phase-4.md` or any handoff.

**Canon:** `docs/_canonical/Brand_and_Design.md` v3.0, the `src/index.css` `@theme` tokens,
`docs/DESIGN.md` §5–§6, and CLAUDE.md §10.

**Severity** follows the caller's rubric:

- **P0**: an a11y blocker, data leak, crash, unreachable action, or breach of a canon hard
  rule. A hard rule is a CLAUDE.md §10 non-negotiable or a row of the DESIGN.md §5 "Blocking"
  table.
- **P1**: a clear defect.
- **P2**: polish.

## Summary

| | Count |
|---|---|
| **P0** | 3 |
| **P1** | 4 |
| **P2** | 13 |

| Gate | Command | Result |
|---|---|---|
| impeccable detector | `node /Users/harrysmith/.claude/plugins/cache/impeccable/impeccable/4.0.4/skills/impeccable/scripts/detect.mjs src` | **Exit 0**, no output. `--json` returns `[]`. The detector is v4.0.4. The skill that loaded is v4.8.0, and its `impeccable context` exited 0. |
| design gate | `npm run design-gate` | **Exit 0**: "0 hardcoded value(s) in src/ (pin 0)". This covers hex values and arbitrary sizes against the ramp. |

**Audit health score (impeccable audit.md): 15/20, Good.**

| Dimension | Score |
|---|---|
| Accessibility | 3 |
| Performance | 3 |
| Theming | 3 |
| Responsive | 3 |
| Implementation integrity | 3 |

- **Verdict: pass.** The system is coherent and product-specific, and the detector and design
  gate are both clean.
- **Where the risk sits:** two of the three P0s are in `SearchJobCard`, the card every seeker
  scrolls on `/jobs`.
- **Why no screenshot caught them:** the fixture board has zero jobs, so no screenshot renders
  that card.

### Coverage and its limits

**Screenshots opened, by route.** 390px unless a width or state is noted.

- **Public:**
  - `/` (390).
  - `/jobs`: 1440, 390, and the error state. The default 390 shot already shows the empty
    state; `_jobs_390_empty` was not opened separately.
  - `/login`, `/signup`, `/forgot-password` (reduced-motion shot), `/pricing`, `/for-employers`,
    `/privacy`, and `/terms` (1440).
- **Employer:**
  - `/jobs/new`, `/onboarding/employer`, `/dashboard/employer/verification`.
  - `/dashboard/employer`: 1440 and error.
- **Seeker:**
  - `/dashboard/seeker`: 390 and error.
  - `/dashboard/seeker/applications`: loading.
  - `/dashboard/seeker/profile`, `/saved`, `/saved-searches`, `/documents`.
- **Admin:**
  - `/admin` (1440).
  - `/admin/employers`, `/seekers`, `/jobs`, `/placements`, `/skills`, `/analytics`, `/leads`,
    `/leads/staging`, `/leads/seekers`, `/leads/outreach`.
  - `/admin/revenue`: default and error.
  - `/admin/documents`: empty.

**What that leaves out:**

- **Every route has at least one shot opened.** About 40 of the 136 files were looked at.
- **Variant states:** most `_loading`, `_empty` and `_reduced` variants were not opened one by
  one. The ones opened share a single `ErrorState`, skeleton and empty pattern.
- **No screenshot exists for these, so they were audited by code only:**
  - `/jobs/:id`. There was no first job to resolve, and this route carries the seeker match UI.
  - The applicants page, job edit, and seeker onboarding. All three are in `SKIPPED` in
    `scripts/design-states.mjs`.
  - Every render of `SearchJobCard`.
- **Unauthorised state:** checked by code only. `ProtectedRoute.tsx:74` renders
  `<AccessDenied>`, so it does not redirect. Not exercised in a screenshot.
- **Touch targets:** the sweep was partial. It was a regex for small `h-`/`w-`/`p-` on
  `button`/`Link`/`a`, plus manual checks of dismiss, close, Button `sm`, and bookmark. A
  rendered hit-test was not run.
- **Capture artefacts, not defects:**
  - The mobile bottom nav floats mid-page in full-page shots. It is fixed-position, and
    `MobileBottomNav.tsx:28` carries the spacer.
  - The white sidebar ends at about 900px. `Sidebar.tsx:38` is
    `sticky h-[calc(100vh-56px)]`, so the shot cuts it at the viewport.

### Clean sweeps (verified, nothing filed)

- **Seekers never see a number.**
  - Both `MatchBreakdown` (`:89`) and `ExpandableCardTabs` (`:39`) default to
    `audience='worker'`.
  - `SearchJobCard`, `ApplicationCard`, the `SeekerDashboard` recommendations, and the
    `JobDetail` sticky bar all render `MatchBand`, which shows a word.
  - `MatchCircle` appears only in `ApplicantPanel` (employer side) and behind `showNumbers`.
- **Radii.** Only `8 / 12 / 16 / door / full` (pill) are in use. `door` appears only in `HomeC`
  and `RoleDoors`.
- **Weights.** Nothing uses `font-semibold`, `font-light`, `font-[`, or an inline
  `fontWeight`, apart from the sanctioned Stripe block. The one exception is `font-extrabold`
  at F-04.
- **Motion.**
  - No `transition-all`.
  - No duration over 300ms outside the authored 480ms rise.
  - `animate-spin` appears only in `Pending.tsx`.
- **Focus.** No `outline-none` without a replacement ring, except at F-01.
- **Hex.** The only literals are the sanctioned ones: the Google logos in `Login` and `SignUp`,
  and the `theme-color` meta in `root.tsx`. No Tailwind default-palette classes appear.
- **Copy.**
  - No "sorted" or "triage" in user copy.
  - No "Click …".
  - Action labels are "Find work" and "Post a job" only. I ran a full, untruncated grep for
    other job-action phrasings. Every hit was an `aria-label`, a comment, an error-report key,
    or FAQ prose. The `SeekerDashboard` search submit reads "Find work" (`:703`).
- **Headings.** `/`, `/pricing` and `/for-employers` each have exactly one `h1`, via
  `Display as="h1"`: `HomeC.tsx:177`, `Pricing.tsx:135`, `ForEmployers.tsx:87`. `Display`
  defaults to `h2`. No `h1` is in Title Case.
- **Rows.** All seven admin tables that use `onRowClick` render `RowOpenButton`, so every row
  is keyboard-reachable.
- **Backdrops and dialogs.**
  - The `Nav` and `ShellNav` backdrops pair with Escape handling and `aria-expanded`.
  - Dialog close, the training-card dismiss and the bookmark are 44px.
  - Button `sm` is `h-11` below `md`.
- **Reduced motion.** It is deliberate. `motion-rise`, dialogs and the spinner override the
  global kill with fades or a pulse (`index.css:390-436`).
- **Rates.**
  - `AdminAnalytics` `pct()` (`:97`) does produce 100% on a cohort of 1. The count is always
    beside it: the funnel rows show raw n, and the retention table has a SIZE column. So the
    DESIGN.md §6 denominator rule holds there, and nothing is filed.
  - The one place the denominator is missing is F-16.

## Findings

| id | severity | route | file:line | finding | fix |
|---|---|---|---|---|---|
| F-01 | **P0** | `/jobs` | `src/components/ui/SearchJobCard.tsx:101-106` | **Focus ring clipped. Code-inferred; render not verified (the fixture has 0 jobs).**<br>• The title `<button>` uses `focus:outline-none focus-visible:ring-2`, so its only indicator is a box-shadow drawn outside the button.<br>• The button is `block max-w-full` inside `<h3 class="truncate">`, and `truncate` sets `overflow:hidden`. The h3 therefore clips the ring at top, bottom and left, and at the right too whenever the title fills the line.<br>• At best, a sliver of ring survives on the right edge of a short title.<br>• This is the accordion toggle on the main seeker job card, so it fails DESIGN.md §5 Blocking "Focus". | Remove `focus:outline-none` and the ring, and let the global `:focus-visible` outline paint with a negative `outline-offset`. Or move `truncate` from the `h3` onto an inner `span`. Keyboard-check against one seeded job. |
| F-02 | **P0** | `/jobs` | `src/components/ui/SearchJobCard.tsx:155, 162, 165, 168` | **Meta-chip canon breach. Code-verified.** Job attributes render as status pills:<br>• shed types and "Accommodation" use `Tag variant="green"`<br>• "Visa sponsorship" uses `blue`<br>• "Couples welcome" uses `warn`, the caution colour<br>CLAUDE.md §10, Brand_and_Design §Components and DESIGN.md §5 all require meta chips to be `#F3F5F0` on `#3F4C44`: "Job attributes are facts, not signals". Region and contract type on the same row are correctly `grey`. | Set all four to `variant="grey"`. Optionally add a `MetaChip` alias for `Tag grey`, so the family is named rather than picked. |
| F-03 | **P0** | `/dashboard/employer/jobs/:id/applicants` (applicant panel) | `src/components/ui/ApplicantDocuments.tsx:115-129` | **Skeleton is silent to screen readers. Code-verified.** The loading branch renders two `animate-pulse` bars with no polite live region and no `aria-hidden`. `ApplicantPanel.tsx` has no `aria-live`, `role="status"` or `aria-busy` around it. This fails DESIGN.md §5 Blocking "Loading": every skeleton pairs with one polite live region. This is the only skeleton file in `src/` that contains no live region at all; I did not check how each of the others pairs its region. | Add `<p role="status" className="sr-only">Loading documents…</p>` and set `aria-hidden` on the bars. Or use `components/ui/Skeleton.tsx`, which already pairs them. |
| F-05 | P1 | `/jobs`, `/jobs/:id` | `src/components/ui/SearchJobCard.tsx:186-191`; `src/components/ui/JobDetailSidebar.tsx:115-119` | **The saved bookmark uses amber, the caution colour, for a toggled-on state** (`text-warn fill-warn`, `#F59E0B`).<br>• `#F59E0B` on white is about 2.2:1. That is under the 3:1 non-text floor for a state indicator (WCAG 1.4.11).<br>• `aria-pressed` covers assistive tech, not sighted users.<br>• It also cuts against canon: Brand_and_Design says amber (`#FEF3C7`) is never a selected state, and amber is the caution signal. | Saved: `text-brand-accent fill-brand-accent` (3.30:1 on white, non-text). Unsaved stays `text-text-muted`. |
| F-06 | P1 | `/jobs/:id` (seeker) | `src/components/ui/MatchBreakdown.tsx:70-75`, rendered for workers at `src/pages/jobs/JobDetail.tsx:968, 984` | **The worker-side breakdown uses the employer's third-person blocker copy.**<br>• A seeker reads about themselves as "They need housing and this role does not include it", or "The job is not the kind of engagement they asked for".<br>• Many readers have English as a second language (PRODUCT.md).<br>• `audience` already exists on the component; `GATE_LABELS` ignores it. | Add a worker set, chosen by `audience`: "You need housing and this role does not include it", "This is not the kind of work you asked for". |
| F-07 | P1 | `/jobs/:id`, `/jobs/new` step 6 | `src/pages/jobs/JobDetail.tsx:748-751`; `src/pages/jobs/steps/JobStep6Preview.tsx:291` | **Required-skill chips are tinted.** They use `success-bg` / `brand-50` + `brand-900`. Preferred skills are correctly `surface-2`. The legend at `JobDetail.tsx:724-730` also uses a `bg-warn` dot for "Bonus". This is P1, not P0: required vs preferred is arguably a requirement level rather than a bare fact, so the canon reading needs an operator ruling. | If the ruling is "facts": grey chips. The "Required" and "Preferred" group labels already carry the level. If the ruling is "signals": record the exception in Brand_and_Design §Components. |
| F-08 | P1 | `/jobs` | `src/components/ui/SearchJobCard.tsx:195-203` | **Match column layout.**<br>• `MatchBand` is a pill reading "Strong match", about 95px at 11px bold, inside a `w-[52px]` column. It will wrap inside a `rounded-full` pill or overflow.<br>• With no score, the card shows a 50px circle containing a bare "?". A screen reader announces it as "question mark" with no context.<br>• The "?" also appears for a logged-in seeker whose score is not yet computed, not only for visitors as the comment claims.<br>Code-verified; render not verified. | Drop the fixed width (`shrink-0 whitespace-nowrap`). Replace the "?" with nothing, or, for visitors only, a "Sign in to see your match" link. |
| F-04 | P2 | `/preview/shell` (dev and `*.vercel.app` only) | `src/pages/preview/ShellPreview.tsx:11-18, 25` | **Off-canon weight on a dev review page.**<br>• The `h1` uses `font-extrabold` (800). Canon allows 400/500/700/900 only.<br>• It is not P0: `enabled` gates the page to DEV, `VITE_ENABLE_PREVIEW_ROUTES`, or `*.vercel.app`, and the production hostname renders `NotFound`. | `font-black`, or delete the page as its own comment says to ("Delete this page when the port completes"). |
| F-09 | P2 | `/jobs` | `src/components/ui/SearchJobCard.tsx:213-216`; `src/index.css:351-359` | **Expanding a card.**<br>• It animates `max-height` up to a hard `max-h-[500px]`. That is a layout-property animation, and an Apply tab plus details may pass 500px at 390 (unverified).<br>• Under reduced motion, `motion-reduce:transition-opacity` loses to the global `transition-duration: 0.01ms !important`, so the canon 200ms fade becomes a jump. | Animate `grid-template-rows: 0fr→1fr` instead (no cap). Add a class override, as `.motion-rise` does. |
| F-10 | P2 | `/admin/*` tables | `src/components/admin/AdminTable.tsx:384` | Sort-header buttons are `min-h-6` (24px). That passes WCAG 2.5.8 but is under 44px. It is in the DESIGN.md §5 ratchet set, so not blocking. | `min-h-11` with a negative margin, or fold it into the admin-rail ratchet. |
| F-11 | P2 | `/jobs/:id` | `src/pages/jobs/JobDetail.tsx:567` | Title Case badge copy: "Premium Listing" / "Featured Listing". | "Premium listing" / "Featured listing". |
| F-12 | P2 | `/jobs` hero and filters | `src/components/ui/SearchHero.tsx:35-43, 115`; `src/lib/constants.ts:37` | Title Case data labels in visible UI: "All Regions", plus "Farm Manager", "Herd Manager", "Calf Rearer" and "Swing-Over" as hero chips and filter labels (`_jobs_1440.png`). Elsewhere the product uses sentence case ("Sheep & beef"). | Sentence-case the display labels and keep the stored values. |
| F-13 | P2 | error states | `src/pages/admin/AdminRevenue.tsx:153`, `AdminAnalytics.tsx:281`, `DailyBriefing.tsx:384`; `src/pages/dashboard/SeekerDashboard.tsx:494`; `src/pages/dashboard/employer/ApplicantDashboard.tsx:641` | Error headlines are split between two voices. These 5 say "We couldn't…", while about 64 say "We could not…". Compare `_admin_revenue_390_error` with `_dashboard_seeker_390_error`. | Use "We could not" (the majority). |
| F-14 | P2 | `/dashboard/seeker/profile` | `src/pages/dashboard/seeker/SeekerProfile.tsx:387-396` | The header row is `items-start` and the Edit button is `min-h-[44px]`, so "Edit" sits visibly lower than its `h2` (`_dashboard_seeker_profile_390.png`). | `items-center` on the header row. The 44px target is kept. |
| F-15 | P2 | `/jobs/:id` | `src/components/ui/JobDetailSidebar.tsx:136-137` | Every job's "Applications close …" notice is on `warn-bg` with a `text-warn` clock, whatever the date. That shows a caution signal for a routine fact, against DESIGN.md §2 Sparing-Status. | `surface-2` with muted text. Reserve warn for 7 days or fewer, as `JobCard.tsx:116-119` already does. |
| F-16 | P2 | `/admin` | `src/pages/admin/DailyBriefing.tsx:176-186` | **Email delivery rate has no denominator.**<br>• It reads "100% delivered · Healthy" and shows no count, though `value.total` is in the payload (`:28`). DESIGN.md §6 rules out a rate without its denominator.<br>• `rate ?? 0` also renders "0% · Low" when there is no value. | Show "{delivered} of {total} delivered", the raw count when total is small, and "No sends yet" at 0. |
| F-17 | P2 | seeker onboarding, `/`, seeker applications | `src/pages/onboarding/steps/SeekerStep1FarmType.tsx:17`; `SeekerStep3Qualifications.tsx:45`; `src/components/landing/HomeC.tsx:380, 590`; `src/components/ui/StatusBanner.tsx:17` | **Straw uses outside canon's list. Needs a ruling.**<br>• The hard rules all hold: seeker side, used as a fill, ink text, ink focus ring. The design gate passes them.<br>• Canon's list of straw uses is narrower: role doors, the selected role in sign-up, and seeker highlight panels. Its selected-state rule is brand-50 with a `#16A34A` border.<br>• Not on that list:<br>  – straw selected chips in seeker onboarding<br>  – `hover:bg-straw-2` on the public sector links that lead into Find work<br>  – `bg-straw-2 border-straw` on the offer banner in `ApplicationCard`<br>Flagged only; nothing changed. Onboarding was not rendered (it is in `SKIPPED`). | Operator ruling. Either add these uses to the straw list in Brand_and_Design, or revert the onboarding chips to brand-50 and the sector-link hover to `surface-hover`. |
| F-18 | P2 | portal page headers; global | `docs/DESIGN.md` §2 One-Green Rule vs `docs/_canonical/Brand_and_Design.md` (`#14532D` = display); e.g. `src/pages/dashboard/EmployerDashboard.tsx:434`; `src/components/layout/AppErrorBoundary.tsx:37` | **Doc conflict, plus two token slips.**<br>• DESIGN.md says `Brand 900` is "not a headline beside a `Brand` button". Every portal `h1` is `text-brand-900` beside a brand "Post a job" button (`_dashboard_employer_1440.png`). Brand_and_Design v3.0 names `#14532D` the display colour and wins on colour, so the code follows the higher authority and DESIGN.md has drifted.<br>• `AppErrorBoundary.tsx:37` carries a dead `rgba(220,38,38,0.1)` fallback for a token that exists.<br>• 7 `bg-white` sit where `bg-surface` is meant (`HomeC.tsx:121`, `ShellNav.tsx:162`, `JobDetail.tsx:1014, 1043`, and 3 skip links). | Reword the DESIGN.md One-Green Rule to match v3.0. Drop the rgba fallback. Change `bg-white` to `bg-surface`. Flag only; do not change code for the rule. |
| F-19 | P2 | seeker portal and applicants page | `src/pages/dashboard/seeker/SavedJobs.tsx:205`, `SavedSearches.tsx:381`, `MyApplications.tsx:395, 427`, `SeekerDocuments.tsx:191, 205`; `src/pages/dashboard/employer/ApplicantDashboard.tsx:853` | **Empty states use two patterns.** These seven sites put the empty state on a `surface-2` panel with no icon. The employer dashboard, `/jobs` and admin use a white card or bare ground with an icon. Canon reserves `surface-2` for table headers and meta chips (DESIGN.md §2 Neutral). | Use the shared empty pattern (white card on cream, icon, named next action). |
| F-20 | P2 | `/admin/skills` at 390 | `src/pages/admin/AdminSkillCoverage.tsx` (column order; render `_admin_skills_390.png`) | At 390 the first visible column is the repeated "Category". The competency name is truncated, and the supply and demand counts, which are the page's whole point, are off-screen behind a horizontal scroll. | Put competency first and the counts next. Show category as a group header or a secondary line. |

## Patterns

- **`SearchJobCard` is the hotspot.** It holds F-01, F-02, F-05, F-08 and F-09. It is the most-used
  seeker surface, and no screenshot or e2e state renders it because the fixture board is empty.
  The single highest-leverage fix to the gate is to seed one job into the design-states fixture
  so that `/jobs` and `/jobs/:id` get rendered.
- **Badge-family discipline.** It holds in admin, where status pills are correct, and slips on
  job attributes (F-02, F-07). Job attributes look like status, which is how they slipped.
- **The gates are honest but blind to these P0s.** The detector, design gate, radius test and
  display-face ratchet are all green and agree with my greps. None of them reads the dimensions
  the three P0s live in:
  - a focus ring clipped by `overflow`
  - chip semantics
  - an sr-only live region missing next to a skeleton

## Re-audit at 15e04e2

This re-audit covers one commit, `15e04e2`. The only `src/` changes are in
`ApplicantDocuments.tsx`, `JobDetailSidebar.tsx`, `MatchBreakdown.tsx` and `SearchJobCard.tsx`,
plus one new test, `tests/final-audit-p0.test.tsx`. I read the diff, checked each fix at
file:line, and swept again.

| | Count now |
|---|---|
| **P0** | 0 |
| **P1** | 2 |
| **P2** | 13 |

| Gate | Result |
|---|---|
| impeccable detector `node …/4.0.4/…/detect.mjs src` | exit 0, no findings |
| `npm run design-gate` | exit 0, "0 hardcoded value(s)" |
| vitest via `heavy`: `final-audit-p0`, `wave5-B-applicants`, `wave4-A-match-words`, `job-detail-sidebar-nulls`, `match-breakdown-ui`, `tap-targets`, `match-numbers-hidden-from-seekers`, `match-scoring-v3`, `canonical-tokens`, `radius-scale`, `display-face-floor` | 11 files, 52 tests, all pass, exit 0 |
| `tsc -b` | **not run.** It writes `.tsbuildinfo`, and this pass is read-only apart from this file. The `GATE_LABELS` re-type is `Record<'worker'\|'employer', …>`, indexed by an `audience` of that same union, so I expect no type error. That is unverified. |

### How F-01 was verified

- **Code** (`SearchJobCard.tsx:108`): the button now carries
  `after:absolute after:inset-0 after:rounded-12 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand`.
- **Compiled CSS:** I ran the class list through the repo's own
  `node_modules/tailwindcss` `compile()`. It emits
  `.focus-visible\:after\:ring-2:focus-visible::after { box-shadow: …ring-shadow… }` and
  `--tw-ring-color: var(--color-brand)` on the same pseudo-element. The selector is correct.
- **Why the h3 no longer clips the ring.** The `::after` is `position:absolute`, so its
  containing block is the nearest positioned ancestor, the card header `<div class="relative p-4">`
  (`:96`). Overflow clipping does not apply to an absolutely positioned descendant whose
  containing block is an ancestor of the clipping box. Both the `h3` and the button's own
  `truncate` are non-positioned boxes inside that header, so neither clips the ring.
  - Because `inset-0` makes the ring the header's outline, it draws 2px outside the header's
    rounded edge, sitting on the card's 1px border.
  - The card root (`bg-surface border rounded-12 border`) has no `overflow`. I also checked
    `JobSearch.tsx`, the list wrapper, and found no `overflow-hidden`.
- **Rendered check.** I rebuilt the same structure in plain CSS: a cream ground, a white card,
  a `position:relative; padding:16px` header, an `h3` and button both with
  `overflow:hidden; white-space:nowrap; text-overflow:ellipsis`, and the ring on `::after`. I
  loaded it in headless Chromium (playwright chromium_headless_shell-1254) and pressed Tab.
  `document.activeElement` was the button, the computed `::after` box-shadow was
  `rgb(21,128,61) 0 0 0 2px`, and the screenshot shows an unbroken green ring around the
  header, with a long title still ellipsised.
  - Limits: this was a plain-CSS reconstruction, not the app's own build, and the fixture
    still has 0 jobs.
- **Nothing else broke.**
  - `focus-visible:outline-none` sits in the utilities layer and beats both the base
    `:focus-visible` and `.v13-shell :focus-visible` outlines, so only one indicator shows.
  - The brand ring on the white card is about 5.0:1, above the 3:1 floor.
  - The bookmark keeps `z-10` above the stretched hit area, so its own focus outline is
    unaffected.
  - It is not the Tailwind v4 `outline-none` + `focus-visible:outline-*` trap: the indicator
    is a box-shadow on a different box.

| id | was | status at 15e04e2 | evidence |
|---|---|---|---|
| F-01 | P0 | **fixed** | Verified as above, at `SearchJobCard.tsx:108`. |
| F-02 | P0 | **fixed** | `SearchJobCard.tsx:147, 154, 159, 165, 168, 171`: every `Tag` is `variant="grey"`. |
| F-03 | P0 | **fixed** | `ApplicantDocuments.tsx:125-128`: `role="status"` wrapper, `sr-only` "Loading documents", and both bars `aria-hidden`. It matches the `Skeleton.tsx` pairing: `aria-hidden` shapes plus one status announcement. |
| F-04 | P2 | open | `ShellPreview.tsx:25` is unchanged. |
| F-05 | P1 | **fixed** | `SearchJobCard.tsx:189, 194` and `JobDetailSidebar.tsx:115, 119` now use `text-brand` / `fill-brand` (#15803D, about 5.0:1 on white). |
| F-06 | P1 | **fixed** | `MatchBreakdown.tsx:70-84, 130`: `GATE_LABELS` is keyed by `audience`, and the worker set is in second person ("You need housing…", "…you asked for"). The employer wording is unchanged. |
| F-07 | P1 | open | Skill chips at `JobDetail.tsx:748-751` and `JobStep6Preview.tsx:291` are unchanged. Still awaiting an operator ruling. |
| F-08 | P1 | **open (partly fixed)** | The "?" is now `aria-hidden` (`SearchJobCard.tsx:204`), so screen readers no longer hear "question mark". Still open: the `w-[52px]` column (`:198`) still holds a "Strong match" pill of about 95px, and the "?" circle still shows to a logged-in seeker whose score is not yet computed. Rendering is still unverified because the fixture has 0 jobs. |
| F-09 | P2 | open | unchanged |
| F-10 | P2 | open | unchanged |
| F-11 | P2 | open | unchanged |
| F-12 | P2 | open | unchanged |
| F-13 | P2 | open | unchanged |
| F-14 | P2 | open | unchanged |
| F-15 | P2 | open | unchanged. `JobDetailSidebar.tsx:136-137` still sits on `warn-bg`. |
| F-16 | P2 | open | unchanged |
| F-17 | P2 | open | unchanged (operator ruling) |
| F-18 | P2 | open | unchanged |
| F-19 | P2 | open | unchanged |
| F-20 | P2 | open | unchanged |

**New rows: none.**

- **Swept again under the same rules:**
  - detector and design gate
  - weights, radii, `transition-all`, `outline-none`, palette classes and hex
  - action labels, "sorted" and "Click" copy
  - numeric scores on seeker paths
  - `onClick` on non-interactive elements
  - skeleton live regions
- The only changes since `09be422` are the four files above, and none of them introduces a
  new P0.
- **Remaining P1s:** F-07 needs a ruling. F-08 is a layout risk that will stay unverifiable
  until one job is seeded into the design-states fixture, which remains the highest-leverage
  next step.

## Fix pass after 817135b (2026-12-12)

Fixed: F-04 (preview page and route deleted), F-08 (band sized by its text, no "?" placeholder), F-09 (`.tf-reveal` grid-rows reveal, reduced motion fades), F-10 (sort buttons 44px, negative margin), F-11, F-12 (`roleLabel()` display only; stored values unchanged), F-13, F-14, F-15 (warn only in the last 7 days), F-16 ("n of total delivered", "No sends yet"), F-18 (DESIGN.md One-Green Rule reworded to v3.0, rgba fallback dropped, `bg-white` → `bg-surface`), F-19 (empty states on the white card; icons not added), F-20 (competency and counts first).
Open for Harry: F-07, F-17. Gate: tsc, lint, design-gate 0, contrast 0 fails, vitest 202 files, build, detector `[]`. Not rendered: `SearchJobCard` still has no fixture job.
Follow-up: `roleLabel` has no lookbehind (Safari <16.4); seeker profile roles and the "Swing-over" shed label use sentence case; the board skeleton's match slot is a pill. `SearchJobCard` was rendered at 375px on a throwaway local route with two mock jobs: band fits, no placeholder, title truncates, the card opens to 146px via `.tf-reveal` and the closed card stays `inert`. Reduced motion was not emulated. F-19 is partial (white card, no icons). Hashes in these docs were remapped after the history rewrite.
