# Wave 3 · Onboarding: handoff

**Step:** GOAL.md step 2. The spec is `spec.md` and the tickets are in `issues/01`–`05`; the audit (`audit/wave-3.md`) set the floor.

**Sources** (per `research/design-sources-plan.md`, §Wave 3):
- Astryx's Stepper, for StepIndicator's anatomy: done/current/future steps, `aria-current`, and the "Step N of M" line on mobile.
- ibelick's rule that errors sit next to the action (the reason a disabled Continue is disabled; upload errors inline, not as toasts).
- The polish order from aiforui: states first, then copy, then material.
- Emil Kowalski's rules for timing (Pending), plus his mobile-native rule that inputs are 16px below md.

## What changed
**Wizard chrome (both wizards):**
- The h1 is Display M (900, 28px). It says the profile is ready on the last step, and "Edit your farm profile" when a finished profile is reopened.
- The document title follows the h1.
- A double-submit guard sits on the save.
- "Saving…" sits in the header row, so the form no longer jumps.
- An expired session shows "Sign in again" instead of failing silently.
- The first load shows a skeleton in the shape of the wizard.
- The stepper labels are in sentence case. The seeker's step 1 is now "About you", because it starts with contact details.

**Employer "Edit profile" loop fixed.** A finished profile now opens on the preview, and the page reloads on navigation. Previously the button did nothing.

**Employer steps:**
- Step 1: the farm-type cards are a roving-tabindex radiogroup (arrow keys, Home/End).
- Step 2:
  - It no longer asks for the farm type again; it is seeded from Step 1.
  - Dairy-only questions appear only for dairy farms, and hidden answers are cleared to `null` / `[]`.
  - Fieldsets and units ("ha", "$").
  - The INZ expiry must not be in the past.
  - Fixed a bug where accreditation was never prefilled.
- Step 3: calving is dairy-only.
- Step 4:
  - Values in hidden branches are cleared.
  - Toggles carry linked descriptions, using the new `Toggle description` prop.
  - Salary has a `$` adornment, using the new `Input startAdornment` prop.
  - Two unsourced claims are removed.
- Step 5: the phone card is removed (see Backend gaps). Moss is now brand-50.
- Step 6: fees come from `PLACEMENT_FEE_TIERS`, with "+ GST".
- Step 7:
  - Every answer goes through `labelFrom`, so no raw slugs.
  - The answers it used to omit are now shown.
  - Edit buttons are named and 44px.
- Step 8:
  - The success tile is brand-50.
  - The checklist counts an honest "No" as answered, and the headline matches the checklist.
  - The calls to action are links.

**Seeker steps:**
- Step 1: selected chips are straw, and a disabled Continue states its reason.
- Steps 2 and 3:
  - Dairy questions (shed, herd, DairyNZ) are dairy-only, and are cleared rather than left stale.
  - Step 3 is titled for every sector.
  - The documents panel has loading and error states, with a retry.
- `DocumentUploader`: errors are inline alerts tied to their control, with no raw storage text and 44px controls.
- Step 4: the button uses `pending`.
- Step 5: the partner name is removed (see Backend gaps), and housing sub-options are cleared.
- Step 7:
  - An error state with a retry.
  - The success tile is straw.
  - It greets the seeker by their real first name or by no name, never a placeholder.
  - Intl salary, label chips, and real links with focus rings.
  - The card heading no longer repeats the page h1.
- `MatchBand`: "Good" is green, not amber. Words only; the worker never sees a number.

**R1 carry:** `PhoneVerification` and `NzbnVerification` no longer override `Input`'s text size.

**Ratchets lowered to the measured counts:**
- `transition-all`: 26 → 23
- display face below the 28px floor: 4 → 2
- arbitrary display sizes: 8 → 6
- display face off weight 900: 25 → 21

**Tooling:**
- `scripts/design-states.mjs` now captures the six seeker portal routes (136 shots).
- `.gstack/tmp/login-state.mjs` saves a role's login through the real /login page. It is ignored by git and never uses the Playwright setup project.

## Seeker onboarding, driven as the P3-5 test account
- Saved before: `tests/e2e/.auth/seeker-before.json`. Saved after: `seeker-after.json`, now also `seeker.json` (all ignored by git).
- Walked through all 7 steps on `localhost:4173` with `.gstack/tmp/drive-seeker.mjs` (dairy, Northland, Farm hand). No page errors.
- The drive found three defects, all fixed in this commit:
  - the h1 and the card's h2 both read "Your profile is ready";
  - "Save and finish later" showed on the completion step;
  - the stepper labels were in title case.
- Screenshots: `shots/after/wave-3/seeker-step*_{390,1440}.png`.
- Employer side, before: `audit/shots/wave-3/employer-onboarding_{390,1440}.png`. After: `shots/after/wave-3/employer-onboarding-preview_{390,1440}.png`.

## Verification
- Full gate, run fresh: tsc 0 · lint 0 (45 warnings) · design-gate 0 · contrast 0 (0 failing pairs) · vitest 0 · build 0.
- New tests: `tests/wave3-0{1..5}-*.test.tsx`, 9 files. Each was watched failing against the old code, per the agents' reports; I re-ran the shared ones.
- `npm run design:states`: 136 shots, 0 failures. Shots looked at: the employer preview, the seeker steps and the seeker dashboard.
- Critique of the onboarding surfaces: P0 = 0. Left at P2/P3:
  - Step 7 Preview copies four option lists from Steps 2 and 4. Export them in Phase 4.
  - `domain.ts` option labels are still title case ("Sheep & Beef", "Year Round"). Fix in Phase 4.
  - Long role names wrap in two columns (W3-seeker-step1-02).

## Motion changes for Harry
- None new this wave.
- Step 1's roving focus moves without animation.
- The wizard skeleton uses the existing `Shimmer`, which becomes a fade under reduced motion.

## Backend gaps (copied to BEFORE-FIRST-PUSH)
- **Employer phone:** no column, and phone auth is off. Step 5 no longer asks.
- **Seeker partner name:** no column. Removed from Step 5.
- **Skills save:** a non-atomic delete-then-insert. Needs a replace RPC.
- **Skills by sector:** `skills.sector` was dropped in migration 034, so the Step 4 filter can't be built.
- **Step 7:** `total_score` reaches the seeker's browser. Compute the band word on the server.

## For Harry to decide
- **Manager-role fee wording vs `calculatePlacementFee`** (in BEFORE-FIRST-PUSH, "Decisions").
- **Finished employers who edit one step** rewrite `onboarding_step` lower. `onboarding_complete` stays true and every gate reads that flag, so nothing breaks; noted only.
