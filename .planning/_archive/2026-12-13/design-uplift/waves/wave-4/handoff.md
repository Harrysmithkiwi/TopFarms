# Wave 4 · Seeker portal: handoff

**Step:** GOAL.md step 3. The spec is `spec.md`, and the carry-in from Wave 3 is in `carry-in.md`. The floor was `audit/wave-4.md` (74 rows). Six tickets, A to F. F picked up the components that no ticket in the spec owned.

**Sources** (per `research/design-sources-plan.md`, §Wave 4):
- Emil Kowalski, `fix-layout-shift`: every list skeleton copies the real row's line boxes and its 44px actions.
- Beautiful UI Task Rows: row anatomy for saved searches and documents. That is the name first, a metadata line, then trailing 44px actions that drop below the name on phones.
- AffectUI Empty State, plus ibelick's rule of "one clear next action": each empty state has one action ("Find work", "Add documents", or "Edit profile" while the seeker is waitlisted).
- Concentric radius from make-interfaces-feel-better: cards are `rounded-12`, with controls inside them at 8 or pill.

## What changed
**Workers no longer see numbers that grade them (v11 §1.4):**
- **Match breakdown (ExpandableCardTabs, MatchBreakdown):** each dimension is shown to the worker as a word: "Strong", "Partly" or "Differs". The bars are green only, and the AI explanation is employer-only, because its prompt includes the scores. The employer still sees `n/max`.
- **Profile strength:** the "25%" and the red/amber bar are gone from the dashboard and the applications sidebar. Up to three "Next steps" sentences replace them, for example "Add your experience to be matched to more farms". Dairy-only steps are shown to dairy workers only.
- **ProgressBar:** animates `scaleX` instead of width and honours reduced motion. It has no `aria-valuenow`, so a screen reader doesn't read a number to the worker.

**Dashboard:**
- The h1 reads "Welcome back, {first name}" (or just "Welcome back"). The region moved to the subline; before, it read like a name.
- Order: the waitlist panel (straw fill, ink text), search, an interview notice in straw, the For you / Saved / Applied tabs (a real tablist, kept in `?tab=`), "Your profile", then the training survey last.
- Retry goes back to loading and never flashes the empty state.

**Lists (Applications, Saved jobs, Saved searches):**
- The retry-flash bug is fixed on all three, with tests that were red before the fix.
- Skeletons match the row shape and are announced to screen readers.
- "Browse jobs" now reads "Find work".
- Declining an interview uses the shared Dialog instead of `window.confirm`.
- Saved searches: the rename control is a visible pencil, and the filter summary covers every filter.
- A listing that has been removed reads "This listing has been removed", not "Unknown".

**Documents and profile:**
- Documents now separates a lookup error (ErrorState with retry) from having no profile.
- The delete confirm is a destructive Dialog. Rows wrap at 390px, and each type select is named after its file.
- Profile edit and the summary values are tidied ("Not set", "1 year", and a disabled Edit says why).

**Shell:**
- The sidebar now shows on every seeker page.
- Nav active state matches whole path segments. "Saved" now owns `saved-searches`, and Home is no longer lit on every page; one helper covers the sidebar, the bottom bar and the header.
- On desktop the header no longer repeats the sidebar's links. Found in the capture review; regression test `tests/wave4-G-header-nav.test.tsx`.
- A skip link goes to `#main`. Bottom-nav labels are 12px, with a safe-area inset (and `viewport-fit=cover`).
- The AccessDenied CTA is a pill.
- The dead `isMobile` branch in FilterSidebar is deleted.

**Components:**
- StatusBanner is a flush band. Its titles are calmer ("You've been shortlisted", with no exclamation mark). Shortlisted is straw, not amber, and a declined application is neutral, not red.
- ApplicationCard has no faux italic and a muted Withdraw. Seeker filter pills have `aria-pressed`, and the saved colour is brand, not amber.

**Tokens:**
- New `--text-display-m` (28/31, −0.03em) in `@theme` and in the canonical copy, registered in `cn()`. All nine Display M h1s use it, which takes the design gate from 15 hits down to 7 (pin 9).
- Numeric radii are registered in `cn()`, so `rounded-8` and `rounded-12` merge.

**Ratchets:** `craft-ratchet` `transition-all` went from 23 to 15. Each lowering was watched failing first.

## Motion changes (for Harry)
- ProgressBar fill: `width` became a `transform: scaleX` transition, 300ms ease-out, none under reduced motion.
- Skeleton pulses are `motion-safe` only.
- Seeker sidebar items: `transition-all` became `transition-colors`.

## Evidence
- **Full gate,** fresh after the header fix: tsc, lint, design-gate, contrast, vitest and build all exit 0.
- **Tests:**
  - `tests/wave4-{A..G}-*.test.tsx`; the A, C, D, E, F and G cases were watched failing against the old code.
  - `chip-status` was updated for the calmer banner copy.
- **Captures:** `design:states`, seeker routes at 390 and 1440, in all four states (`test-results/design-states/_dashboard_seeker*`). Copies are in `shots/after/wave-4/`.

## Backend gaps (also in BEFORE-FIRST-PUSH)
- `generate-match-explanation` puts scores into the prompt and still uses the v2 dimensions. The explanation is hidden from workers until the prompt is rewritten and redeployed.
- `useSeekerContact` can't tell "pending" from "failed", so the profile shows "Not loaded yet" with no retry. This one is frontend, carried to Phase 4.
- `useSeekerProfileId` conflates pending, error and no-row for its other callers. Frontend, Phase 4.

## Carried to Phase 4
- The filter state on Applications isn't in the URL (W4-apps-15).
- Exported option lists and title-case labels in `domain.ts` (from Wave 3).
- `generate-match-explanation` v3 prompt (backend).
- The documents empty state links to the whole profile; sections have no anchors.

## Critique (impeccable, against the captures)
**P0 = 0.** These P0s are now resolved:
- the region read as the seeker's name;
- workers saw n/max and a % profile strength;
- SavedSearches had no error state;
- Home was lit on every page;
- duplicated desktop nav.

**Left at P2/P3:**
- The training survey's 24 chips are a heavy block at the end of the dashboard. Collapsing it is a product choice, so it is left as is.
- Empty states repeat on a sparse account. That is honest while the board has no jobs; revisit once jobs exist (Phase 4, with the Wave 2 board copy).
- MyApplications' right rail now switches at `xl`, not `md`. It is not checked at 1024 with real data.
