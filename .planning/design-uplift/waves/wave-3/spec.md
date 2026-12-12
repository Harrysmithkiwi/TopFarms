# Wave 3 · Onboarding — spec

**Inputs:** `audit/wave-3.md` (a floor), DECISIONS P4-0/P4-1, `research/design-sources-plan.md` §Wave 3
(Astryx Stepper, ibelick "errors next to the action", the aiforui polish order), the carried items
in `waves/wave-2/handoff.md` (R1: `PhoneVerification.tsx`/`NzbnVerification.tsx` `text-[13px]` on Input).

**Already closed by shared-components (P4-1):** W3-shared-01 (Button), -02/-03/-04 (StepIndicator),
-05 (Toggle), -06 (Checkbox), -08 (Input/Select fill and height), -09 (spinner timing, naming and
reduced motion; page loads still to become skeletons here), -13 (Select highlight), and every
textarea row (Step3Culture).

## What "brilliant" means for this wave
Onboarding is every user's first ten minutes. It should feel short, honest and sector-aware:
- **One question per idea.** Employer Step 1 (single farm type) and Step 2 (multi-select) ask the
  same fact twice: Step 1's choice seeds Step 2's list.
- **Sector-aware.** Dairy-only questions (calving, breed, shed, herd size, DairyNZ) appear only
  for dairy; the seeker's qualifications step is titled for every sector.
- **Nothing collected and dropped.** Phone (emp 5), partner name (seeker 5), and hidden-branch
  values (emp 4, seeker 5) are either saved or not asked. Where no column exists, the field goes
  and the gap is logged (Backend gaps).
- **Completion screens tell the truth.** A checklist that an honest "No" can tick, a headline that
  matches it, real names and labels, no raw slugs, a page title that changes to say it's done.
- **Wizard chrome:** page title at Display M (900, 28px), the new StepIndicator, a skeleton for the
  first load, Continue disabled while saving (double-submit guard in the wizard, once), a clear
  message when the session has expired.
- **Material:** retired moss `rgba(74,124,47,…)` out; amber success tiles out (brand-50 on the
  employer side, straw on the seeker side, per D3); `font-semibold` out of the wave's files;
  sentence case; `…`.

## Tickets
See `issues/`. Each verifies its audit rows at `file:line` first; a row that fails is struck.
