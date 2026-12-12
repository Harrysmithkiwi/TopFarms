# Phase 4: whole-app impeccable audit (read-only)

Date: 2026-12-12. Base: `main` at `0646526` (Waves 3 to 6 landed). Procedure: impeccable `audit` (reference/audit.md), its regex detector over `src/` (`impeccable detect src`; 1 anti-pattern and 14 advisories), grep sweeps, `npm run design-gate` (passes, 2 of a pin of 9), and all 136 shots in `test-results/design-states/`. The screenshots were read in three parallel passes; each visual finding below was then traced to source. Anything I could not trace is marked **unverified**. No file was edited except this one.

## Final re-audit (after the fixes, on the last commit)

| Severity | Opening | Final |
|---|---|---|
| **P0** | 4 | **0** |
| **P1** | 14 | 0 open; S7 and S8 partly done (see `waves/phase-4/handoff.md`) |
| **P2** | 28 | Fixed where owned; the rest are listed as deferred in the handoff |

How the final P0 count was established, re-run on the final commit:
- `impeccable detect src`: exit 0, no findings. The last four (three 16px literals and a tab underline on a rounded tab, all P2) were fixed in the close-out commit.
- Each P0 class is a gate at zero: `font-semibold` 0 (`craft-ratchet` "canon weights"); bare and off-scale radii 0 (`radius-scale`); `transition-all` 0 (`craft-ratchet`, pin 0); design-gate `--max 0`; display-face floor 0/0/0.
- 44px targets: each named control asserted in `p4-J-board-counts` and `p4-K-controls`.
- Fresh `design:states` (136 shots) shows no crashing empty state; the admin empties render their real states.

## Summary (opening audit, before the fixes)

| Severity | Count |
|---|---|
| **P0** | **4** |
| **P1** | **14** |
| **P2** | **28** |

**All four P0s are code-level breaches of the canon hard rules the brief names: `font-semibold`, the five radii, no `transition-all`, and 44px targets.** They have one row per rule, not one per site. By rendered impact they are lighter than the label suggests:
- `font-semibold` draws at 700 because no 600 face ships, so nothing looks wrong;
- the bare `rounded` sites are mostly skeleton bars and one native checkbox.

They are rated P0 only because the brief defines a violated hard rule as P0, and none of them is held by a gate.

**Nothing in the product crashes or leaks.** The screenshot pass did raise two broken-looking candidates: four admin routes that crash to "Something went wrong" in the empty state, and `$NaN` on Placements. Both come from the capture harness, not the product:
- **Harness.** `scripts/design-states.mjs:66-68` answers **every** RPC with `[]`.
- **Database.** Every RPC behind those routes is declared `RETURNS jsonb`: `admin_get_daily_briefing`, `admin_get_system_alerts`, `admin_get_signups_trend`, the five `admin_analytics_*`, `admin_leads_worklist`, `admin_get_placements_summary` and `admin_revenue_reconciliation`. I read the latest `CREATE … RETURNS` for each in `supabase/migrations`. A real empty database returns an object, not an array.
- **The list tables survive `[]`.** `AdminTable.tsx:265-267` reads `payload?.rows ?? []`.

The harness defect is filed as AD4 (P1). The fact that a shape mismatch takes down the whole admin shell is filed as AD5 (P2).

### Health score

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 3 | Collapsed job cards keep invisible, focusable controls in the tab order (S1). The AI summary label is 3.86:1 at 11px (E1). |
| 2 | Performance | 3 | `transition-all` on `max-height` (P0-3); otherwise lean. |
| 3 | Theming | 3 | The token system holds. 273 arbitrary `text-[N]` literals and 50 `font-semibold` remain (P0-1, SH3). |
| 4 | Responsive | 2 | Admin tables crush to word fragments at 390 (AD3), and the Employer staging name cell overflows at 1440 (AD1). |
| 5 | Implementation integrity | 3 | Mostly coherent. The Home → /jobs sector handoff is broken in two different ways (M2, M3). |
| **Total** | | **14/20** | **Good**: address Responsive first. |

**Integrity verdict: PASS, with one systemic gap.** The portals are one coherent product-specific system:
- the cream ground holds;
- straw appears only on seeker panels and role doors;
- the radii and the tinted shadows hold;
- no worker sees a number.

The gap is at the seams between surfaces. The landing page sends parameters the board does not register (M2, M3), and the capture harness fakes an empty state the database cannot produce (AD4).

### Wave 2 carried items: what exactly is wrong

**(a) Board copy that goes stale once jobs exist.** The Home "Good to know" list renders `q: 'Why is the board quiet?'` with "It is new, and farms are posting their first jobs now" **unconditionally** (`src/components/landing/HomeC.tsx:620-623`). It does not depend on `roles.length`. The moment the board has jobs, the Home page contradicts the "Jobs on the board" strip directly above it. The other empty-board copy is correctly gated and is **not** a defect:
- `HomeC.tsx:390-399` sits behind `roles.length === 0`;
- `JobSearch.tsx:886-906` sits behind `jobs.length === 0` with no filters.

**(b) Sector links that find nothing.** All three entry points route through `jobsFor()` (`HomeC.tsx:64-73`): the six sector chips (`:365-376`), the six sector panels (`:577-581`) and the hero search's Sector select (`:115`). They fail in two different ways:
1. **Horticulture, Viticulture and Forestry** have no `jobs.sector` value, because the CHECK allows only dairy, sheep_beef, cropping, deer, mixed and other. They go to `/jobs?q=Horticulture`, and `q` is a title-only `ILIKE '%Horticulture%'` (`JobSearch.tsx:295-299`). A real "Orchard hand" or "Vineyard pruner" listing does not contain the sector word, so these links return nothing even when matching work is listed, and the seeker is shown a "Search: Horticulture" pill they never typed.
2. **Dairy, Sheep & beef and Arable** send `?sector=…`, and JobSearch does filter on it (`JobSearch.tsx:324-329`). But `sector` is in neither `FILTER_KEYS` (`src/lib/savedSearch.ts:17-31`) nor `PILL_LABEL_MAP` (`src/components/ui/ActiveFilterPills.tsx:8-26`), and `FilterSidebar` has no sector group. The result:
   - **The filter is invisible.** No pill appears.
   - **It cannot be removed.** "Clear all" is derived from `FILTER_KEYS`, so it leaves `sector` in place.
   - **A saved search drops it.**
   - **The empty state misreports the board.** `hasActiveFilters()` returns false, so a Dairy click with no dairy jobs shows "No jobs listed right now" (`JobSearch.tsx:867-889`) when the board may hold sheep and beef jobs. It should show "No jobs match your filters".

**(c) Waves 1–2 surfaces that fall below the bar set by later waves.** These are P0-1 (Pricing, V12Kit) and M5 to M10:
- **`font-semibold`** is still in Pricing (3) and V12Kit (1). It remains in the portals too (P0-1), so this is not a marketing-only lag.
- **Fixed-size `text-[…]` literals** are denser on the marketing pages than anywhere the later waves touched.
- **White section bands as page ground** on Home, For employers and Pricing.
- **An ink "Find work" button.**
- **"Scored" against "matched" vocabulary.**
- **No "Post a job" in the For employers close.**
- **The Sign in / Log in label split.**

Per CLAUDE.md §10, the landing page is the reference implementation. M5 and M6 are therefore **flagged, not to be changed silently**: reconcile them against concept C in `design-lab/` before touching either side.

---

## Findings

Columns: id | severity | surface (route) | file:line | finding | fix

### P0: canon hard rules (cross-surface, one row per rule)

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| P0-1 | P0 | all (marketing, seeker, employer, shared) | **50 sites in 20 files**, excluding the 3 in the dev-only `src/pages/preview/ShellPreview.tsx`: `src/pages/jobs/JobDetail.tsx` (12), `JobDetailSidebar.tsx` (7), `ApplicantDocuments.tsx` (7), `src/pages/Pricing.tsx:170`, `:214`, `:240`, `JobSearch.tsx:878`, `:888`, `PhoneVerification.tsx:129`, `:153`, `SearchJobCard.tsx:101`, `:126`, `MatchCircle.tsx:63`, `:71`, `SavedSearchesDropdown.tsx:161`, `:178`, `Tag.tsx:25` (shared: every tag in the app), `InfoBox.tsx:41`, `StatsStrip.tsx:28`, `SkillsPicker.tsx:140`, `Timeline.tsx:33`, `SeekerContactFields.tsx:31`, `ChipSelector.tsx:85`, `ApplicationTimeline.tsx:60`, `AICandidateSummary.tsx:61`, `ShellFooter.tsx:66`, `V12Kit.tsx:98` | `font-semibold` (600). Canon: Satoshi 400/500/700/900 only. It renders at 700 (no 600 face), so there is no visual change, but no gate holds the rule. | Use `font-bold` for titles and buttons and `font-medium` for labels. Add a ratchet test like `display-face-floor` and watch it fail first. |
| P0-2 | P0 | auth, `/jobs`, applicants | `src/pages/auth/SignUp.tsx:307`; `JobSearch.tsx:97`, `:98`, `:103`, `:801`; `AICandidateSummary.tsx:69`, `:73`, `:77`; gate: `tests/radius-scale.test.ts:27` | A bare `rounded` (Tailwind's 4px) is off the five-radius scale. The radius gate's `BANNED` regex requires a suffix, so it cannot see this case: a vacuous gate. | Extend `BANNED` with `\brounded(?![-\w])`, watch it fail on these 8 sites, then use `rounded-8` (or `rounded-full` for skeleton bars). |
| P0-3 | P0 | `/jobs` | `src/components/ui/SearchJobCard.tsx:211` | `transition-all` (banned) animates `max-height`, a layout property, with no `motion-reduce` variant. | Use `transition-[opacity,max-height] motion-reduce:transition-none`, or a `grid-template-rows` 0fr→1fr toggle. |
| P0-4 | P0 | `/jobs`, seeker, employer verification | `JobSearch.tsx:817-822` ("Save search", 13px text, no min height); `src/components/ui/FilterSidebar.tsx:203-207` ("Show all 16 regions", 12px); `src/components/saved-search/SavedSearchesDropdown.tsx:118-121` (saved-searches trigger); `src/pages/verification/PhoneVerification.tsx:175-178` (Resend code, 12px); `ExpandableCardTabs.tsx:142-147` ("See the full breakdown", 12px) | Standalone controls well under the 44px canon target. They are about 16–18px tall, so they may also fail WCAG 2.5.8's 24px unless the spacing exception holds. | Add `inline-flex min-h-11 items-center` (the pattern already used at `Login.tsx:179`). |

### Marketing (Home, ForEmployers, Pricing, legal, landing components)

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| M1 | P1 | `/` | `src/components/landing/HomeC.tsx:620-623` | "Why is the board quiet?" FAQ is unconditional and goes false the day jobs exist (carried item a). | Gate it on the same featured-roles result as the board strip, or reword it to be true in both states. |
| M2 | P1 | `/` → `/jobs` | `HomeC.tsx:51-73`, `:365-376`, `:577-581`; `src/pages/jobs/JobSearch.tsx:295-299` | Horticulture, Viticulture and Forestry links become a title `ILIKE` on the sector word and match nothing (carried item b1). | Add the missing sectors to the `jobs.sector` CHECK and the wizard, or map each sector to its `role_type` / keyword set. Do not send a bare sector word as `q`. |
| M3 | P1 | `/` → `/jobs` | `src/lib/savedSearch.ts:17-31`; `src/components/ui/ActiveFilterPills.tsx:8-26`; `JobSearch.tsx:324-329`, `:867-889` | The `sector` param filters but is unregistered: no pill, not cleared by Clear all, dropped by saved search, and it triggers the "No jobs listed right now" empty state (carried item b2). | Add `sector` to `FILTER_KEYS` and `PILL_LABEL_MAP` (with labels), and add a Sector group to `FilterSidebar`. |
| M5 | P2 (flag) | `/`, `/for-employers`, `/pricing` | `HomeC.tsx:359`; `src/pages/ForEmployers.tsx:83`, `:130`; `Pricing.tsx:131`, `:206`, `:229` | Full-width white (`bg-white` / `bg-surface`) section bands act as page ground. Canon: cream on every surface, white for cards and inputs only. | **Flag, do not change.** Check against concept C. If C has white bands, amend the canon wording; if not, move the bands to cream. |
| M6 | P2 (flag) | `/` hero | `HomeC.tsx:146-152` | The hero "Find work" submit is ink (`bg-text`) rather than the action green. Canon gives "Find work" the one action green. | **Flag.** Ink on straw is deliberate for contrast, so reconcile with concept C and write the exception into `Brand_and_Design.md` if it stands. |
| M7 | P2 | `/for-employers` | `ForEmployers.tsx:160-167` | The closing "Every listing free. Workers never pay." panel offers only "See pricing" and has no "Post a job". | Add a primary "Post a job" button and keep "See pricing" as the secondary. |
| M8 | P2 | `/for-employers` | `ForEmployers.tsx:38-39`, `:74` | "Applicants arrive scored" / "Every applicant is scored": the employer page leads with "scored" where Home says "matched" (`HomeC.tsx:160`). Numbers are allowed for employers, but the verb is the brand's. | Use "Applicants arrive matched, with the reason for each". |
| M9 | P2 | `/terms` | `src/pages/legal/Terms.tsx:129`, `:139` | An inline `style={{ textDecoration }}` sits where every other link uses a class, and the closing contact line's email is plain text. | Use the `underline` class and link the email. |
| M10 | P2 | `/`, `/pricing`, `/for-employers` | `HomeC.tsx` (26), `Pricing.tsx` (18), `ForEmployers.tsx` (11) `text-[…]` literals, e.g. `ForEmployers.tsx:114` `text-[1.75rem]`, `HomeC.tsx:395` `text-[1.0625rem]` | Arbitrary sizes off the ramp. The fluid display `clamp()`s are defensible; the fixed ones (`1.0625rem`, `0.875rem`, `1.75rem`) are not. | Map them to `text-base`, `text-lg` and `text-display-m`. |

### Auth

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| A1 | P2 | all, `/login` | `src/components/shell/ShellNav.tsx:167` vs `src/pages/auth/Login.tsx:25`, `:95`, `:195`; `src/pages/auth/SignUp.tsx:344` | One intent has two labels: the nav says "Sign in", while the login page, its button and the sign-up link say "Log in". | Pick one, preferably "Sign in" since it is already in the shell, and use it everywhere. |
| A2 | P2 | `/login`, `/forgot-password` at 1440 | `src/components/layout/AuthLayout.tsx:94-117` (NO_ROLE ground) | With no role, the left half is a cream void with only the promise line at the bottom left (`_login_1440.png`). It reads as a panel that failed to load. | Judge against concept C. Either give the no-role aside a surface, or centre the form when there is no role. |

### Onboarding

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| O1 | P2 | `/onboarding/seeker` step 7 | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:183`, `:223`, `:335`, `:342` | `text-[16px]` literals (detector) where `text-base` is the token. | Change to `text-base`. |

**Coverage note:** `/onboarding/seeker` was not captured; the harness index says it was "finished". `/onboarding/employer` and `/jobs/new` shots are clean apart from the full-page sidebar artefact described under Shared.

### Seeker (incl. `/jobs`)

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| S1 | P1 | `/jobs` | `src/components/ui/SearchJobCard.tsx:209-224` | The collapsed panel is always rendered with `max-h-0 opacity-0`, with no `inert` or `hidden`. Every collapsed card therefore keeps three tab buttons and a "View full listing" link in the tab order and the accessibility tree, and focus vanishes into invisible controls (WCAG 2.4.7 / 1.3.1). | Add `inert` when collapsed (or `hidden` plus `aria-hidden`), or render the panel only when `isExpanded`. |
| S2 | P1 | `/jobs` error | `JobSearch.tsx:799-806` | The error state still shows "0 jobs found" above "We could not load jobs" (`_jobs_390_error.png`), which is a false claim when nothing loaded. | Hide the count when `loadError` is set. |
| S3 | P1 | `/jobs` | `JobSearch.tsx:53`, `:804`, `:615` | "N jobs found" and the mobile "Show N results" use `jobs.length`, which is the 12-row page, not `totalCount` (`:131`, `:437`). With 30 jobs, page 1 says "12 jobs found". | Use `totalCount`. |
| S4 | P1 | `/jobs` card | `src/components/ui/ExpandableCardTabs.tsx:83-99` | Details / My match / Apply are plain buttons: no `role="tablist"`/`tab`, no `aria-selected` or `aria-pressed`. The active tab is conveyed only by colour and a border. | Use the tab pattern from `AdminDocumentsQueue.tsx:415-424` (it has `onTabKeyDown`), or add `aria-pressed`. |
| S5 | P1 | `/dashboard/seeker/profile` | `src/pages/dashboard/seeker/SeekerProfile.tsx:127` | The Skills row's value is hard-coded "Edit to review your selected skills". The seeker's saved skills, which are what employers match against, are never shown. | Render the selected skills, or a count plus names, and keep Edit as the action. |
| S7 | P2 | `/jobs` | `src/components/ui/SearchHero.tsx:65` | The search box is `useState('')`, so arriving from Home with `?q=pruner` shows an empty box while the results are filtered. | Initialise from `searchParams.get('q')`. |
| S8 | P2 | `/jobs` | `JobSearch.tsx:847-849`; `SearchHero.tsx:43`, `:108` | Title Case labels: "Most Recent", "Salary: High to Low", "Location: Nearest", "All Regions". The sort is also a native `<select>` beside the custom `Select`. | Use sentence case and the shared `Select`. |
| S9 | P2 | `/jobs` filters | `src/types/domain.ts:147` | Herd size reads "200 - 500" with a spaced hyphen, while salary uses an en dash (`FilterSidebar.tsx:239`). | Use "200–500". |
| S10 | P2 | `/jobs` filtered-empty | `JobSearch.tsx:877-879` | The empty-state h3 is `text-[17px] font-semibold`, off both the ramp and the weights. | Use `text-lg font-bold`. |
| S11 | P2 | `/jobs/:id` | `src/components/ui/JobDetailSidebar.tsx:71`, `:147` | Title Case headings ("Quick Facts", "Similar Jobs") with `font-semibold` at 13px. | Use "Quick facts" and "Similar jobs" with `font-bold`. |
| S12 | P2 | every protected route, loading | `src/components/layout/ProtectedRoute.tsx:24-29` | The auth/role loading state is a bare `RouteSkeleton` with no shell and skeleton bars at 1.03:1 on cream (`_dashboard_seeker_390_loading.png`). The layout jumps when the shell arrives. | Render the skeleton inside the matching layout shell, and use `bg-surface` bars on cream. |
| S13 | P2 | `/dashboard/seeker/saved-searches` error | `src/pages/dashboard/seeker/SavedSearches.tsx:375` | "We couldn't load…" where every other seeker page says "We could not load…". | Make the copy match. |
| S14 | P2 | seeker portal at 1440 | `SeekerDocuments.tsx:159` (`mx-auto max-w-3xl`), `SeekerProfile.tsx:341` (`mx-auto max-w-2xl`) vs `MyApplications` / `SavedJobs` (full width, left) | Sibling pages use different content widths and alignment, so the h1 jumps position between tabs. | Use one page-width rule for the seeker portal. |
| S15 | P2 (unverified) | `/dashboard/seeker` at 390 | — | In the full-page captures the bottom nav sits over "Add your visa or work rights" and the Qualifications card. This is probably an artefact of capturing a fixed nav full-page. | Check on a scrolled real viewport that the page has bottom padding ≥ the nav height. |

**Worker score check (verified in code):** no numeric score reaches a seeker.
- **`MatchBreakdown`** defaults to `audience = 'worker'` (`MatchBreakdown.tsx:94-95`), and only `ApplicantPanel.tsx:527` passes `employer`.
- **Seeker cards** (`SearchJobCard.tsx:197`, `ApplicationCard.tsx:206`, `JobDetail.tsx:1048`, `SeekerDashboard.tsx:529`) use `MatchBand`.
- **`ExpandableCardTabs.tsx:137`** shows words unless `showNumbers`.
- **`ProgressBar`** exposes no `aria-valuenow`.

The populated states were not captured, because the fixtures carry no data.

### Employer

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| E1 | P1 | applicants panel | `src/components/ui/AICandidateSummary.tsx:60-64`, `:80` | The "AI Summary" label (11px) and "Analyzing candidate fit..." (12px) are `--color-ai` #8B5CF6 on `--color-ai-bg` #F5F3FF, which is 3.86:1 and fails AA. The border and skeletons are raw `rgba(108,52,131,…)` (`:58`, `:70`, `:74`, `:78`), a purple that is not the `--color-ai` token. The copy also has Title Case, US "Analyzing" and three dots instead of an ellipsis. | Use `text-ai-text-on-bg` (#5B21B6), the `border-ai/20` and `bg-ai/10` tokens, and "AI summary" / "Analysing…". |
| E2 | P2 | applicants (score circle) | `src/components/ui/MatchCircle.tsx:71`, `:63` | "MATCH" is `text-[9px]`, below the 11px floor the token file declares, and both spans use `font-semibold`. | Use `text-micro font-bold`. |

**Coverage note:** `/dashboard/employer/jobs/:id/applicants`, `/jobs/:id` and `/jobs/:id/edit` were not captured because there is no live job. E1 and E2 are code-verified only.

### Admin

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| AD1 | P1 | `/admin/leads/staging` at 1440 | `src/pages/admin/AdminLeadsStaging.tsx:758-768` | The name cell's `max-w-[340px]` flex row is wider than its `<td>`. Long names and the "Possible duplicate" chip overlap the LANE ("Not set") and CONTACT columns (`_admin_leads_staging_1440.png`, rows Pāmu, T8 Tree Services, Accomplice, Hansen Timber). | Give the `<td>` a width with `min-w-0` on the button so the truncate engages, and move the chip to its own slot or under the name. |
| AD2 | P1 | `/admin/leads/seekers` | `src/pages/admin/AdminSeekerStaging.tsx:254-257` | The KPI tiles derive from `rows` (initially `[]`), so the loading and error states show real-looking zeros: To review 0, Messaged 0, Replied 0, Signed up 0. Employer staging gets this right. | Render skeleton tiles while loading and hide or dash them on error. |
| AD3 | P1 | admin tables at 390 | `src/components/admin/AdminTable.tsx:329` | The table is `w-full` with no minimum width, so at 390 the columns crush to word fragments ("CI Fi / xture / Farm"; emails over 8 lines; REGION clipped to "RE") on `_admin_employers_390` and `_admin_seekers_390`. Other tables clip at the card edge with no scroll cue. | Add `min-w-[640px]` (or per-table) so the existing `overflow-x-auto` scrolls, plus an edge fade; or reflow to cards below `md`. |
| AD4 | P1 | tooling | `scripts/design-states.mjs:66-68` | The "empty" fixture answers jsonb-object RPCs with `[]`. Four admin empties crash (`_admin_390_empty`, `_admin_analytics_390_empty`, `_admin_leads_390_empty`, `_admin_leads_staging_390_empty`), Placements shows `$NaN`, and Revenue's empty is byte-identical to its error. The real empty states of six routes were never captured, so "four states" is unproven there. | Have the empty fixture answer per RPC with a zero-shaped payload, e.g. a map of RPC name → empty body. |
| AD5 | P2 | admin data routes | `src/pages/admin/DailyBriefing.tsx:319-325` (same pattern in `PlacementPipeline.tsx:103-161`, `AdminRevenue.tsx:104-116`) | A payload of the wrong shape passes the `!data` guard and throws during render, escaping to the global `AppErrorBoundary`. The admin shell and nav disappear rather than the panel's own error state showing. | Add a shape guard (or a route-level error boundary inside `AdminLayout`). |
| AD6 | P2 | `/admin/leads`, `/admin/leads/staging` | `src/pages/admin/AdminLeads.tsx:578-602`; `AdminLeadsStaging.tsx:758` | The `<td>`s set no size and inherit 16px, while every other admin table is `text-sm` (`EmployerList.tsx:72`). | Add `text-sm` to the row or the cells. |
| AD7 | P2 | admin errors | `src/pages/admin/EmployerList.tsx:62`, `SeekerList.tsx:59`, `AdminDocumentsQueue.tsx:442`, `:604` (and the Jobs, Placements and Skills lists) | Error headings are full instructions ("Failed to load employers. Refresh the page or check your connection.") followed by a body and a Try again that repeat them. Other admin pages use "We couldn't load …". | Use one pattern, "We could not load employers", with the button carrying the action. |
| AD8 | P2 | `/admin/jobs` | `src/pages/admin/JobsManagement.tsx:69` | The Jobs page subtitle is "Select an employer to open their profile." It is accurate (rows open the employer) but it reads as the wrong page. | "Open a job to see its employer." |
| AD9 | P2 | admin jobs, placements, revenue | `JobsManagement.tsx:67`, `PlacementPipeline.tsx:130`, `AdminRevenue.tsx:133` | The eyebrow says "Jobs & Revenue" while the sidebar group says "Jobs and revenue". | Match the sidebar. |
| AD10 | P2 | `/admin/leads` capture | `src/components/admin/PasteCapture.tsx:190` | The drag-active fill is `rgba(74,124,47,0.06)`, the retired v1 moss green and an untokened colour. The design gate cannot see `rgba`. | Use `var(--color-brand-50)`. |

**Detector false positive (not counted):** `AdminDocumentsQueue.tsx:421` `[border-accent-on-rounded]`. It is a tab underline on `rounded-t-8`, which is correct.

### Shared

| id | sev | surface | file:line | finding | fix |
|---|---|---|---|---|---|
| SH3 | P2 | all | 273 `text-[Npx]` literals across 75 files (e.g. `src/components/ui/MyApplicationsSidebar.tsx` 13, `MatchBreakdown.tsx` 10, `ExpandableCardTabs.tsx` 8) | Most equal a ramp step (13 → `text-label`, 11 → `text-micro`), so the design gate passes them. They still bypass the tokens the Phase 5.2 note says replaced them. | Migrate per the `index.css:239-245` table, then ratchet. |
| SH4 | P2 | crash page | `src/components/layout/AppErrorBoundary.tsx:36-48` | The h1 is `font-display text-2xl font-medium` (the display face at 500 and 24px), and the colours are inline styles with a raw `rgba(220,38,38,0.1)` fallback. | `text-display-m font-black text-brand-900`; `bg-danger-bg`. |
| SH5 | P1 | every page, signed in | `src/components/shell/ShellNav.tsx:120-155` | The avatar user menu closes only on a click of the invisible scrim (`:132`). It has no Escape handler (`useMenu`'s Escape at `:53` covers the Menu panel only), focus is not returned, and tabbing past "Sign out" leaves it open over the page. The legacy `Nav.tsx:105` had Escape; the v3.0 shell lost it. | Reuse `useMenu()` for the user menu, or add the same Escape handler, return focus and close on blur. |
| SH6 | P2 | seeker docs, auth, admin | `src/components/ui/DocumentUploader.tsx:243` ("Drag and drop, or click to select"); `src/pages/auth/ForgotPassword.tsx:86`, `src/pages/auth/VerifyEmail.tsx:174`, `:179` ("Click the link"); `src/pages/admin/AdminRevenue.tsx:135`; `src/components/admin/PasteCapture.tsx:199` | Mouse-only verbs. Seekers are mostly on phones. | Use "Choose a file, or drop it here" and "Open the link"; neutral verbs elsewhere. |

**Not traced to source (screenshot-only, unverified, not counted):**
- **Seekers table NAME column** shows the email twice (`_admin_seekers_1440`). This is probably the no-name fallback with a fixture that has no name.
- **Training-demand panel** stacks 24 chips one per row at 390, about 1,400px of scroll, and its disabled "Send" is pale (`_dashboard_seeker_390`, `_dashboard_employer_390`).
- **"Basic verified" trust pill** is a light-blue tint (`_dashboard_employer_verification_*`); I did not check it against the tokens.
- **"Under Review"** appears in the Title Case analytics funnel (`_admin_analytics_*`); its source label is not traced.
- **Stepper connector lengths** are uneven (`_jobs_new_1440`, `_onboarding_employer_1440`).
- **Two loading skeletons are inset** differently from their cards (`_admin_documents_390_loading`, `_admin_revenue_390_loading`).
- **Seeker home 1440** content widths are covered by S14.
- **Empty and error states drop the h1** on some routes but not others (`seeker_390_error`, `seeker_profile_390_error`, `employer_390_error`, `employer_verification_390_error`).

**Rejected screenshot claims (checked and wrong):**
- **"$200—800 uses an em dash".** `Pricing.tsx:47` uses an en dash.
- **"The salary range uses an em dash".** `FilterSidebar.tsx:239` uses an en dash.
- **"Forgot password? is under 44px".** `Login.tsx:179` is `min-h-11`.
- **"Daily briefing lacks Back to app".** This is intentional (`AdminSidebar.tsx:107`).

**Full-page artefact (not counted):** on long 1440 pages the sidebar background ends at about 900px (`_admin_1440`, `_jobs_new_1440`, `_dashboard_seeker_1440`). Both sidebars are `sticky` with viewport height (`src/components/layout/Sidebar.tsx:39`, `AdminSidebar.tsx:184`), so a live viewport is correct; the full-page screenshot is not.

---

## Patterns

1. **Parameters crossing a surface boundary are not registered at the receiver.** `sector` (M3), Home `q` into the hero box (S7) all fail this way. There is also a dead `couples` key in `ActiveFilterPills.tsx:22`, `:26`: nothing writes `?couples=` because "Couples welcome" is an `accommodation_type` value (`FilterSidebar.tsx:42`), so it is harmless. F-17 fixed the same class of bug for `q`. A test asserting `PILL_LABEL_MAP` keys ⊆ `FILTER_KEYS` ⊇ every `searchParams.get` key in JobSearch would hold the line.
2. **Counts drawn from the wrong source** (S2, S3, AD2): page length used as a total, and zeros shown during error or loading.
3. **Gates that cannot see a case** (P0-2 bare `rounded`, AD10 `rgba`, P0-1 `font-semibold`, AD4 the harness's empty state). Each one passes while the defect ships.

## Positive findings

- **No hard rule is broken in the rendered captures** (the code-level breaches are P0-1 to P0-4):
  - the ground is cream;
  - straw appears only on seeker panels and role doors, never on Find work or Post a job;
  - there are no black shadows;
  - no 900 weight appears under 28px;
  - no door radius appears in the portals.
- **No numeric score reaches a worker.** This is code-verified on every seeker render path.
- **Reduced motion:** every `_reduced` shot matches its pair; no content is hidden at opacity 0.
- **Admin rows** are keyboard-reachable through `RowOpenButton` on all 7 drill-down tables.
- **Focus:** no `outline-none` without a painting replacement; the remaining uses all carry a ring or a `focus-within` outline.
- **State coverage** on the seeker Applications, Saved, Saved searches and Documents routes, and on the employer dashboard and verification, is distinct and honest.

## Recommended actions

0. **[P0] `/impeccable typeset` + `/impeccable adapt` + `/impeccable animate`:** P0-1 (weights), P0-4 (targets), P0-3 (motion), P0-2 (radius, with the gate fix first).
1. **[P1] `/impeccable harden`:** M2, M3, S1, S2, S3, AD2, and AD4 (the harness first, then re-capture to prove the six admin empties).
2. **[P1] `/impeccable adapt`:** AD1, AD3.
3. **[P1] `/impeccable clarify`:** M1, S5, E1 (copy and contrast); SH5 (user-menu keyboard) with S4.
4. **[P1] `/impeccable audit`:** S4 (tab semantics).
5. **[P2] `/impeccable typeset`:** M10, SH3, E2, S10, S11, SH4.
6. **[P2] `/impeccable polish`:** the rest, after the operator rules on M5 and M6 against concept C.
