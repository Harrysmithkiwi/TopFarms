# Wave 3 audit: Onboarding

**Wave:** 3, onboarding. **Date:** 2026-12-09. **Canon:** `src/index.css` and `Brand_and_Design.md` v3.0, together with DECISIONS D1–D6.

**Screens**
- `employer-onboarding` was **captured** at 1440 and 390 (`shots/wave-3/`), with no console errors per `capture-log.json`.
  - The capture shows **Step 8 (Complete)**, not Step 1. The CI fixture farm has already finished onboarding, and the wizard resumes at `min(onboarding_step, 7)`.
  - The only rendered surfaces audited are therefore the wizard chrome (header, `StepIndicator`, card) and `Step8Complete`.
- **Uncaptured, audited from code only:**
  - Employer Steps 1–7: they need form progression on production.
  - All of `SeekerOnboarding` and SeekerSteps 1–7: no seeker session exists.
- Severity on uncaptured rows is predicted from the code, not observed.

**Skills run (findings only; no edits, git commands, servers or browser)**
1. `impeccable`: `context.mjs` loaded PRODUCT.md. `docs/DESIGN.md` §3, §5 and the No-Subtitle Rule were read separately. Its `reference/critique.md` was not loaded.
   - **audit:** the bundled `detect.mjs` ran on `src/pages/onboarding` plus StepIndicator, Button, Toggle, Checkbox and ChipSelector. Input, Select, InfoBox, DocumentUploader and SkillsPicker were not scanned. It returned 8 hits, all `design-system-font-size`, and its exit code was not captured.
   - The two `text-[10px]` hits are kept (W3-shared-02). The six `text-[16px]` hits (`Step8Complete.tsx:65`, `:142`; `SeekerStep7Complete.tsx:124`, `:163`, `:272`, `:279`) are **false positives**: the detector reads DESIGN.md §3's stale Inter ramp (15/17), while v3.0 Body is 16/24.
   - **critique:** run by hand. Assessment A was formed before the detector ran.
2. `web-design-guidelines`: the bundled rule set (commit 434b7f9), applied to every file in the wave.
3. `emil-design-skills:break-ui`: Phase 1 (surface map) and Phase 2 (worst case per value), by reading the code only. No fixture, toggle or route was built. Its `CATALOG.md` was not loaded; worst cases come from the skill's failure-signature table.
4. `gstack-design-review`: Phases 1–6, against the two PNGs only.
   - Skipped: the clean-tree check, Aside/browser setup, design setup, the telemetry and learnings writes, the report directory and baseline JSON, and Phases 7–8.
   - Only rows drawn from the PNGs carry this tag.

**Shared components:**
- Read in full: `Button`, `StepIndicator`, `ChipSelector`, `Toggle`, `Checkbox`, `InfoBox`, `MatchBand`, `useWizard`.
- Grepped, not read: `Input`, `Select`, `Tag`, `SeekerContactFields`, `SkillsPicker`, `DocumentUploader`.
- Concept C (`design-lab/src/concept-c.css`) was read for button values only.

**Coverage from the existing a11y test** (`tests/wizard-steps-a11y.test.tsx`)
- It runs axe on every step with default props and Supabase reads that return empty.
- `color-contrast` is disabled (`:147`).
- It never renders the wizard chrome or `StepIndicator`, any toggled-on branch, or SeekerStep7's loaded-matches list.
- Rows below that sit in those gaps are not duplicates of what the test proves.

**gstack Phase 1 first impression (1440)**
- The page says "done, go post". The eye goes to the 24px "complete!" heading, then the green CTA, then the dark-green preview header.
- One word: *unfinished*. The headline says complete, two of three checklist items are empty, and the preview says "Complete your profile".
- **Trunk test: PARTIAL (4/6).**
  - Passes: the brand is clear; options and the stepper are present.
  - Fails: the page name ("Set up your farm profile") contradicts the state, and there is no search.
- **Scores:** Design C. AI-slop B: one template tell, the icon-in-a-coloured-tile success badge.
- **Goodwill:** 70, then −10 for the contradictory state = **60**. The Edit Profile loop was found in code, not the PNGs, so it is not counted here.

---


> **Verification status (orchestrator, 2026-12-09).** Every row was written by an audit subagent and is **reported**. Rows marked **verified** were opened at the cited `file:line` by the orchestrator and hold. The rest are verified at `file:line` when Phase 3's `/to-spec` promotes them into a ticket; a row that fails that check is struck from the spec, not built.

## employer-onboarding (captured: wizard chrome + Step 8 Complete)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-employer-onboarding-01 | The CTA reads "Post Your First Job". "Post a job" is the only permitted label. | `src/pages/onboarding/steps/Step8Complete.tsx:111` | impeccable-critique, gstack-design-review | P0 | fixed d1e3d95 |
| W3-employer-onboarding-02 | "Edit Profile" never edits anything: a finished employer can only loop back to this screen (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:126`; `src/pages/onboarding/EmployerOnboarding.tsx:97`, `:113-115` | break-ui | P1 | reported |
| W3-employer-onboarding-03 | The success tile is amber `--color-warn-bg` (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:52-54` | impeccable-critique, gstack-design-review, break-ui | P1 | reported |
| W3-employer-onboarding-04 | The completion state contradicts itself (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:43`, `:63`, `:177` | gstack-design-review, break-ui, impeccable-critique | P1 | reported |
| W3-employer-onboarding-05 | Checklist done/not-done is conveyed only by a filled circle and colour (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:56`, `:77-97` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-employer-onboarding-06 | Double-submit skips a step (detail below). | `src/pages/onboarding/EmployerOnboarding.tsx:161-192`; `src/hooks/useWizard.ts:41-43` | break-ui | P1 | reported |
| W3-employer-onboarding-07 | The heading hierarchy is inverted (detail below). | `src/pages/onboarding/EmployerOnboarding.tsx:229-231`; `src/pages/onboarding/steps/Step8Complete.tsx:59-61` | impeccable-audit, gstack-design-review | P2 | reported |
| W3-employer-onboarding-08 | The page title "Set up your farm profile" stays over the completion screen and the 8/8 stepper. On a revisit it reads as if setup were still owed. | `src/pages/onboarding/EmployerOnboarding.tsx:233` | gstack-design-review | P2 | reported |
| W3-employer-onboarding-09 | The preview card breaks on realistic data (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:139-144`, `:149`, `:160`, `:177`; `supabase/migrations/001_initial_schema.sql:26` | break-ui | P2 | reported |
| W3-employer-onboarding-10 | Step 8 re-upserts the whole accumulated profile on every mount. If that save fails, the screen still says "complete!" with only a toast, and the PostJob gate then blocks. | `src/pages/onboarding/steps/Step8Complete.tsx:35-39`; `src/pages/onboarding/EmployerOnboarding.tsx:357` | break-ui | P2 | reported |
| W3-employer-onboarding-11 | The save and loading indicators are unannounced, and reduced motion freezes the spinners (detail below). | `src/pages/onboarding/EmployerOnboarding.tsx:213-216`, `:242-254`; `src/index.css:343-351` | web-design-guidelines, impeccable-audit | P2 | reported |
| W3-employer-onboarding-12 | An expired session makes Continue silently do nothing: `if (!session?.user) return`, with no message or redirect. | `src/pages/onboarding/EmployerOnboarding.tsx:162` | break-ui | P2 | reported |
| W3-employer-onboarding-13 | The copy is off voice (detail below). | `src/pages/onboarding/steps/Step8Complete.tsx:63`, `:66`, `:119`, `:130` | impeccable-critique | P3 | reported |
| W3-employer-onboarding-14 | Navigation is done with `<button onClick={navigate}>`, so there is no link semantics and no middle- or Cmd-click. | `src/pages/onboarding/steps/Step8Complete.tsx:109`, `:117`, `:125-131` | web-design-guidelines | P3 | reported |
| W3-employer-onboarding-15 | Two stale contrast comments still cite brand 3.30:1 vs brand-hover 5.02:1. Both tokens are now `#15803d`. | `src/pages/onboarding/EmployerOnboarding.tsx:244-246`; `src/pages/onboarding/steps/Step8Complete.tsx:121-124` | impeccable-audit | P3 | reported |

**Details**
- **-02, Edit Profile loop.** The button navigates to `/onboarding/employer`, the route it is already on. The loader never selects `onboarding_complete` and resumes at `min(onboarding_step, 7)`, which is Step 8 again. The seeker wizard does redirect a finished profile (`SeekerOnboarding.tsx:83`).
- **-03, amber success tile.** `--color-warn-bg` is a semantic warning tint used here for success.
  - No straw token is used, but the tile reads as straw on the employer side (D3 confines straw to the seeker side).
  - It has no `shrink-0`, so it renders as an oval in both PNGs.
- **-04, contradictory completion.**
  - The "Your farm profile is complete!" headline sits beside two of three checklist items unticked, and the preview reads "Complete your profile to see preview".
  - `!!value` marks `accommodation_available = false` (an answered "No") as not done, so a farm without housing can never tick it.
- **-05, checklist status.** Each status is a filled or empty circle: `bg-brand-hover` vs `bg-surface-2` on white, about 1.1:1 for the empty one. There is no text alternative. The `CheckCircle` icon has no `aria-hidden`.
- **-06, double-submit.** Continue stays enabled while `saving`, and `handleStepComplete` has no in-flight guard. A double-click runs two upserts and two `nextStep()` calls, so the user lands two steps ahead. This affects every employer step.
- **-07, inverted headings.** The h1 is 20px at weight 500 with `font-display`. The h2 is 24px at 500. Both are display-face sites under 28px and off 900 (pinned by the `display-face-floor` ratchet). Canon wants the page title as Display M, 28px at 900.
- **-09, preview card.**
  - `farm_types` chips print raw slugs (`sheep_beef`).
  - The farm name sits in a fixed `h-16` header with no clamp. A plausible "Johnson & Sons Family Trust Dairy Partnership No. 2" overflows upward, and the `farm_name` column has no length limit.
  - The `??` fallbacks treat `''` as present.
- **-11, indicators.**
  - "Saving..." uses three dots instead of `…` and has no `role=status` or `aria-live`.
  - The loading spinner has no accessible name.
  - The global reduced-motion rule sets durations to 0.01ms, so every spinner freezes as a static ring (owed item, D5).
- **-13, copy.** Title-case "Go to Dashboard" and "Edit Profile"; an exclamation mark in the headline; "start finding workers" where the house voice is "matched".

## Employer Step 1: Farm type (uncaptured, from code)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step1-01 | The selected fill is `bg-[rgba(74,124,47,0.06)]`, the retired v1 moss. `scripts/design-gate.mjs` checks hex only, so the gate passes it. Canon's selected state is `brand-50` with a `brand-accent` border; this uses a 2px `brand-hover` border. | `src/pages/onboarding/steps/Step1FarmType.tsx:122-123` | impeccable-audit | P1 | reported |
| W3-emp-step1-02 | The `role="radio"` buttons have no roving tabindex or arrow-key handling, so there are six tab stops. The ARIA radio pattern expects arrow keys. | `src/pages/onboarding/steps/Step1FarmType.tsx:113-118` | web-design-guidelines, impeccable-audit | P2 | reported |
| W3-emp-step1-03 | An `<h3>` sits inside `<button>`. That is invalid (buttons take phrasing content only), and it puts six headings into the outline. | `src/pages/onboarding/steps/Step1FarmType.tsx:133-138` | web-design-guidelines | P2 | reported |
| W3-emp-step1-04 | The validation error is not tied to the radiogroup (no `aria-describedby`) and is not announced. | `src/pages/onboarding/steps/Step1FarmType.tsx:169-171` | web-design-guidelines | P2 | reported |
| W3-emp-step1-05 | Farm type is asked here as a single choice, then again on Step 2 as a multi-select. That is two steps for one fact. | `src/pages/onboarding/steps/Step1FarmType.tsx:15`; `src/pages/onboarding/steps/Step2FarmDetails.tsx:142-151` | impeccable-critique | P2 | reported |
| W3-emp-step1-06 | `transition-all` (twice); the selection-tick SVG has no `aria-hidden`; arbitrary `text-[15px]` and `text-[12px]`; the h2 uses `font-semibold`. | `src/pages/onboarding/steps/Step1FarmType.tsx:89`, `:120`, `:134`, `:139`, `:147`, `:154` | web-design-guidelines, impeccable-audit | P3 | reported |

## Employer Step 2: Farm details (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step2-01 | The "ha" suffix is absolutely positioned at `bottom-2` with no right padding on the input. It overlaps a long typed value, and it drifts when an error or helper line renders. `Input` already has an `endAdornment` prop. | `src/pages/onboarding/steps/Step2FarmDetails.tsx:245-258` | break-ui | P2 | reported |
| W3-emp-step2-02 | The INZ helper paragraphs are not linked to the toggle or the date input (no `aria-describedby`). | `src/pages/onboarding/steps/Step2FarmDetails.tsx:277-280`, `:290-294` | web-design-guidelines | P2 | reported |
| W3-emp-step2-03 | The fields lack bounds (detail below). | `src/pages/onboarding/steps/Step2FarmDetails.tsx:23`, `:36-43`, `:171-177` | break-ui, web-design-guidelines | P2 | reported |
| W3-emp-step2-04 | This is one ungrouped column of 11 fields. Dairy-only fields are interleaved with generic ones, and there is no fieldset or sub-heading. | `src/pages/onboarding/steps/Step2FarmDetails.tsx:136-298` | impeccable-critique | P2 | reported |
| W3-emp-step2-05 | "Breed" is shown for every farm type, including cropping. | `src/pages/onboarding/steps/Step2FarmDetails.tsx:239-243` | impeccable-critique | P3 | reported |

**Detail for -03:** `farm_name` has no maximum in the schema or the column, and no `autocomplete="organization"`. The INZ expiry date accepts a past date; the refine only checks that a date is present.

## Employer Step 3: Culture (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step3-01 | The textarea errors and character counters are not associated with their fields (no `aria-describedby` or `aria-invalid`), and the counter is not live. | `src/pages/onboarding/steps/Step3Culture.tsx:74-96`, `:115-135` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-emp-step3-02 | The textareas use 13px text, which makes iOS zoom on focus (under 16px). | `src/pages/onboarding/steps/Step3Culture.tsx:76`, `:117` | web-design-guidelines | P2 | reported |
| W3-emp-step3-03 | "Calving system" is shown for every farm type, though it is a livestock concept. | `src/pages/onboarding/steps/Step3Culture.tsx:139-151` | impeccable-critique | P2 | reported |
| W3-emp-step3-04 | Placeholders end in "..." instead of `…`; "e.g.," here vs "e.g." elsewhere; the distance options ">30km" and ">50km" overlap. | `src/pages/onboarding/steps/Step3Culture.tsx:78`, `:119`, `:154`; `src/types/domain.ts:299-300` | web-design-guidelines, break-ui | P3 | reported |

## Employer Step 4: Work & accommodation (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step4-01 | Values in hidden branches are saved (detail below). | `src/pages/onboarding/steps/Step4Accommodation.tsx:88`, `:144`, `:191`, `:243` | break-ui | P1 | reported |
| W3-emp-step4-02 | In the toggle rows, the visible question and helper text are a `<p>`, not the switch's label. The switch carries a duplicate `ariaLabel`, the text is not clickable, and the helper is not `describedby`. The 34×18 switch is the only hit target (see W3-shared-05). | `src/pages/onboarding/steps/Step4Accommodation.tsx:129-142`, `:172-187`, `:228-241`, `:268-281` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-emp-step4-03 | The salary inputs have no thousands formatting or `inputMode="numeric"`. At 390 they sit in `grid-cols-2`, about 139px each. | `src/pages/onboarding/steps/Step4Accommodation.tsx:289-303` | break-ui, web-design-guidelines | P2 | reported |
| W3-emp-step4-04 | Two claims need a source under the "no unsupported claims" rule: "Many seekers relocate… often the deciding factor" and "the standard NZ reference". | `src/pages/onboarding/steps/Step4Accommodation.tsx:168`, `:307-308` | impeccable-critique | P3 | reported |
| W3-emp-step4-05 | The heading "Work & Accommodation" is title case and does not match the stepper's "Accommodation". | `src/pages/onboarding/steps/Step4Accommodation.tsx:91`; `src/pages/onboarding/EmployerOnboarding.tsx:24` | impeccable-critique | P3 | reported |

**Detail for -01:** turning couples, accommodation or vehicle off hides `partner_role`, `accommodation_type` / `accommodation_extras` and `vehicle_types`. `handleSubmit(onComplete)` still passes those values through, so a profile can save `accommodation_available = false` with an accommodation type. Step 2 already guards against this (`Step2FarmDetails.tsx:110-111`).

## Employer Step 5: Verification (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step5-01 | Three "Start now" buttons are no-ops (`onStart={() => {}}`) for NZBN, Documents and Farm Photos. They are dead controls presented as actions. | `src/pages/onboarding/steps/Step5Verification.tsx:124`, `:131`, `:138` | impeccable-critique, break-ui | P0 | fixed d1e3d95 |
| W3-emp-step5-02 | The phone number is collected and then dropped: it lives in local state only, and submit sends `{}`. | `src/pages/onboarding/steps/Step5Verification.tsx:72`, `:74-77`, `:107-113` | break-ui | P1 | reported |
| W3-emp-step5-03 | The retired moss `rgba(74,124,47,…)` is used for the verified card and the "Verified" pill. | `src/pages/onboarding/steps/Step5Verification.tsx:31`, `:46` | impeccable-audit | P1 | reported |
| W3-emp-step5-04 | The primary label "Continue — you can complete verification later" is about 330px at 15px. Beside Back inside a 294px card at 390, it wraps inside a fixed `h-11` button or overflows. | `src/pages/onboarding/steps/Step5Verification.tsx:150-158`; `src/components/ui/Button.tsx:21` | break-ui | P1 | reported |
| W3-emp-step5-05 | Email always shows "Verified" whatever the auth path. The claim "automatically verified at signup" needs a source under the "no unsupported claims" rule. | `src/pages/onboarding/steps/Step5Verification.tsx:91-96` | impeccable-critique | P2 | reported |
| W3-emp-step5-06 | "You can complete these later" is said three times: the subheading, an amber `warn-bg` panel used for neutral reassurance, and the button label. | `src/pages/onboarding/steps/Step5Verification.tsx:85-87`, `:142-148`, `:157` | impeccable-critique | P2 | reported |
| W3-emp-step5-07 | The tel input has no `autocomplete="tel"`; the `ml-14` indent narrows it on mobile. | `src/pages/onboarding/steps/Step5Verification.tsx:106-113` | web-design-guidelines | P3 | reported |

## Employer Step 6: Pricing (uncaptured)

This is not the landing page, so the pricing-table rule does not apply. The bands match `docs/design/v11-DIRECTIVE.md:512` ($200 / $400 / $800).

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step6-01 | Fees are set in `font-mono`. Canon reserves mono for IDs and code; numbers should be Satoshi `tabular-nums`. | `src/pages/onboarding/steps/Step6Pricing.tsx:62` | impeccable-audit | P2 | reported |
| W3-emp-step6-02 | Three tinted layers (a `brand-50` banner, a `surface-2` panel and a footnote) say "free" three times. | `src/pages/onboarding/steps/Step6Pricing.tsx:41`, `:46`, `:78` | impeccable-critique | P3 | reported |

## Employer Step 7: Preview (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-emp-step7-01 | "Review your profile" shows only a subset of the profile (detail below). | `src/pages/onboarding/steps/Step7Preview.tsx:104-196` | impeccable-critique, break-ui | P1 | reported |
| W3-emp-step7-02 | There are four identical "Edit" buttons with no distinguishing accessible name, 12px text and no minimum target (WCAG 2.4.6, 2.5.8). | `src/pages/onboarding/steps/Step7Preview.tsx:23-29` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-emp-step7-03 | Raw enum values render (detail below). | `src/pages/onboarding/steps/Step7Preview.tsx:70-73`, `:120`, `:176` | break-ui | P2 | reported |
| W3-emp-step7-04 | The `min-w-[140px]` label column leaves about 120px for values at 390. A `line-clamp-3` description has no way to read the rest. | `src/pages/onboarding/steps/Step7Preview.tsx:62`, `:151-159` | break-ui | P3 | reported |

**Details**
- **-01, subset.** It never shows `farm_types` (Step 2's required answer), INZ, Step 3's calving, town and distance, or any of Step 4's career, hiring, couples, vehicle, broadband or salary answers.
- **-03, raw enum values.** `FARM_TYPE_LABELS` covers 2 of 6 types, so "cropping" renders as a slug. Shed type is joined raw ("rotary, swing_over"), and accommodation type prints raw.

Step 8 is covered under `employer-onboarding` above.

## seeker-onboarding chrome (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-onboarding-04 | Double-submit, as on the employer side: `handleStepComplete` has no in-flight guard, and the Continue buttons on Steps 2, 3, 5 and 6 never disable while saving. A double-click runs two upserts and two `nextStep()` calls, so the user lands two steps ahead. | `src/pages/onboarding/SeekerOnboarding.tsx:149-188`; `src/pages/onboarding/steps/SeekerStep2Experience.tsx:155` | break-ui | P1 | reported |
| W3-seeker-onboarding-05 | An expired session makes Continue silently do nothing (`if (!session?.user) return`). | `src/pages/onboarding/SeekerOnboarding.tsx:150` | break-ui | P2 | reported |
| W3-seeker-onboarding-01 | The h1 has the same problem as the employer h1: `font-display`, 20px, weight 500. It should be Display M. | `src/pages/onboarding/SeekerOnboarding.tsx:223-227` | impeccable-audit | P2 | reported |
| W3-seeker-onboarding-02 | The "Saving..." indicator is unannounced and uses three dots; the loading spinner has no name. | `src/pages/onboarding/SeekerOnboarding.tsx:207-211`, `:255-263` | web-design-guidelines | P2 | reported |
| W3-seeker-onboarding-03 | "Save and finish later" uses an arbitrary `text-[13px]` where the `text-label` token exists. The escape hatch itself is good. | `src/pages/onboarding/SeekerOnboarding.tsx:246` | impeccable-audit | P3 | reported |

## Seeker Step 1: Farm type and region (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step1-01 | Submit is disabled until sector and region are set. The hint explains only the chips, so with chips picked and no region, Continue is dead with no reason given. | `src/pages/onboarding/steps/SeekerStep1FarmType.tsx:118-126`, `:163-170` | web-design-guidelines | P2 | reported |
| W3-seeker-step1-02 | Role chips sit in 2 columns, about 139px each at 390, so long role names wrap. `ROLE_TYPES` values were not read. | `src/pages/onboarding/steps/SeekerStep1FarmType.tsx:140-147` | break-ui | P3 | reported |

## Seeker Step 2: Experience (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step2-01 | The checkbox groups have no group name. The question is a `<p>`, not a fieldset/legend or `role=group`, so a screen reader hears "Rotary, checkbox" with no question. | `src/pages/onboarding/steps/SeekerStep2Experience.tsx:81-84`, `:116-119` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-seeker-step2-02 | The dairy-only questions (shed types, herd sizes) are shown to every sector, including cropping and deer. | `src/pages/onboarding/steps/SeekerStep2Experience.tsx:79-147` | impeccable-critique | P2 | reported |
| W3-seeker-step2-03 | The years placeholder "0" reads as an entered value. | `src/pages/onboarding/steps/SeekerStep2Experience.tsx:73` | web-design-guidelines | P3 | reported |

## Seeker Step 3: Qualifications (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step3-01 | The whole step is titled "DairyNZ qualification" for every sector. | `src/pages/onboarding/steps/SeekerStep3Qualifications.tsx:66-71` | impeccable-critique | P2 | reported |
| W3-seeker-step3-02 | The "Documents" heading and instructions render with no uploader and no loading state while `seekerProfileId` resolves. | `src/pages/onboarding/steps/SeekerStep3Qualifications.tsx:170-191` | break-ui | P2 | reported |
| W3-seeker-step3-03 | `DocumentUploader` has three problems (detail below). | `src/components/ui/DocumentUploader.tsx:138`, `:165`, `:198`, `:201` | break-ui, impeccable-audit, web-design-guidelines | P2 | reported |
| W3-seeker-step3-04 | The info SVG has no `aria-hidden`; the "DairyNZ Levels Overview" label is uppercase, tracked and 12px. | `src/pages/onboarding/steps/SeekerStep3Qualifications.tsx:94`, `:116` | web-design-guidelines | P3 | reported |

**Detail for -03:**
- Raw storage and DB error strings reach toasts.
- The retired moss `rgba(74,124,47,0.06)` is the drag-active fill.
- It uses `transition-all`.

## Seeker Step 4: Skills (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step4-01 | The save is not atomic: it deletes every `seeker_skills` row, then inserts. If the insert fails after the delete succeeds, the seeker's skills (20 match points) are lost. | `src/pages/onboarding/steps/SeekerStep4Skills.tsx:80-108` | break-ui | P1 | reported |
| W3-seeker-step4-02 | With no `seekerId`, the selected skills are silently discarded and the step advances. | `src/pages/onboarding/steps/SeekerStep4Skills.tsx:63-67` | break-ui | P2 | reported |
| W3-seeker-step4-03 | `sectorPref` is passed in but the component never destructures it, so the picker shows every sector's skills. | `src/pages/onboarding/SeekerOnboarding.tsx:307`; `src/pages/onboarding/steps/SeekerStep4Skills.tsx:20-23` | impeccable-critique | P2 | reported |
| W3-seeker-step4-04 | `SkillsPicker` group headings are h4 under the step's h2 (h3 is skipped) and 11px uppercase; the button reads "Saving...". | `src/components/ui/SkillsPicker.tsx:140`; `src/pages/onboarding/steps/SeekerStep4Skills.tsx:166` | web-design-guidelines | P3 | reported |

## Seeker Step 5: Life situation (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step5-01 | `partner_name` is collected and then dropped. The field renders, but `onSubmit` never includes it, and it always resets to `''`. | `src/pages/onboarding/steps/SeekerStep5LifeSituation.tsx:57`, `:70-78`, `:118-124` | break-ui | P1 | reported |
| W3-seeker-step5-02 | `housing_sub_options` is submitted even after "Need on-farm accommodation?" is turned off. | `src/pages/onboarding/steps/SeekerStep5LifeSituation.tsx:74`, `:147-164` | break-ui | P2 | reported |
| W3-seeker-step5-03 | There are 16 region chips in 2 columns; "Manawatū-Whanganui" wraps at 390. This is the highlight panel where straw would be legal; the step uses grey `surface-2` panels instead (D3 opportunity, not a violation). | `src/pages/onboarding/steps/SeekerStep5LifeSituation.tsx:99`, `:128`, `:180-187` | break-ui, impeccable-critique | P3 | reported |

## Seeker Step 6: Visa (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step6-01 | The info SVG has no `aria-hidden`; the default submit label "Complete Profile" is title case. | `src/pages/onboarding/steps/SeekerStep6Visa.tsx:28`, `:68` | web-design-guidelines | P3 | reported |

## Seeker Step 7: Complete (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-seeker-step7-01 | Matched jobs work by mouse only. Each is an `<li onClick>` with no role, `tabIndex` or key handler, so keyboard and switch users cannot open their matches. The axe test never renders this list, because its mock returns `[]`. | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:192-196` | web-design-guidelines, impeccable-audit | P0 | fixed acf0534 |
| W3-seeker-step7-02 | The action labels read "Browse Jobs" and "Browse all jobs". "Find work" is the only permitted label. | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:186`, `:232`, `:250` | impeccable-critique | P0 | fixed acf0534 |
| W3-seeker-step7-03 | The match poll has no error state (detail below). | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:41-45`, `:58-72` | break-ui | P1 | reported |
| W3-seeker-step7-04 | The success tile is amber `bg-warn-bg`, a semantic warning colour used for success. It has no `shrink-0`, so it squishes to an oval as in the employer capture. On the seeker side the sanctioned fill for a highlight is straw (D3). | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:113-116` | impeccable-critique, break-ui | P1 | reported |
| W3-seeker-step7-05 | `total_score` is fetched into the seeker's browser. Only `MatchBand`'s word is rendered, which complies with §1.4, but the number is in the payload. Flag for the orchestrator. | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:62`, `:197` | impeccable-critique | P2 | reported |
| W3-seeker-step7-06 | `MatchBand` paints "Good match" with the `warn` (amber) variant: a positive signal in a caution colour. | `src/components/ui/MatchBand.tsx:24` | impeccable-critique | P2 | reported |
| W3-seeker-step7-07 | The preview card is generic (detail below). | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:274`, `:281`, `:284`, `:297`, `:304-306` | break-ui | P2 | reported |
| W3-seeker-step7-08 | The "Qualifications complete" check is keyed on `dairynz_level`, so a non-dairy seeker can never tick it. | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:19` | break-ui, impeccable-critique | P2 | reported |
| W3-seeker-step7-09 | The h2 uses `font-display` at 24px and weight 500 (display-floor ratchet site). | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:119-121` | impeccable-audit | P2 | reported |
| W3-seeker-step7-10 | The salary range uses a hyphen, `toFixed` and no `Intl.NumberFormat` (55,500 renders as "$56k"). There are exclamation marks in "ready!" and "check back soon!". | `src/pages/onboarding/steps/SeekerStep7Complete.tsx:122`, `:179`, `:215-219` | web-design-guidelines, break-ui | P3 | reported |

**Details**
- **-03, no error state.** The query's `error` is never read, so a failing query reads as "calculating" for 30 seconds, then "check back soon". A null `seekerProfileId` leaves the spinner on forever, because `loading` starts `true` and the effect returns early.
- **-07, generic preview.** The avatar is "S" and the name "Seeker Profile" instead of the seeker's own. Sector chips are raw slugs. A seeker with 0 years sees "0+ years experience". `??` misses `''`.

## Shared wizard components (used by every step above)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W3-shared-01 | `Button` is off canon (detail below). It is visible on both CTAs in both PNGs. | `src/components/ui/Button.tsx:20-22`, `:35` | impeccable-audit, gstack-design-review | P1 | reported |
| W3-shared-02 | `StepIndicator` uses `text-[10px]` for numbers on mobile and for every label, below the 11px floor. The detector flagged both. | `src/components/ui/StepIndicator.tsx:33`, `:49` | impeccable-audit | P1 | reported |
| W3-shared-03 | `StepIndicator` carries no structure or step name (detail below). The 390 PNG shows eight anonymous dots. | `src/components/ui/StepIndicator.tsx:25-56` | impeccable-audit, web-design-guidelines, gstack-design-review | P1 | reported |
| W3-shared-04 | Future-step circles are `bg-surface-2` `#F3F5F0` on the cream ground `#FAF8F1`, about 1.05:1, failing non-text contrast. The doc comment still names the retired moss, fern and fog colours. | `src/components/ui/StepIndicator.tsx:16-19`, `:36` | impeccable-audit | P2 | reported |
| W3-shared-05 | The `Toggle` switch is too small and its off state is invisible (detail below). | `src/components/ui/Toggle.tsx:45`, `:48` | impeccable-audit, web-design-guidelines | P1 | reported |
| W3-shared-06 | `Checkbox` puts `rounded-8` on a 15px box, so it renders as a circle (a radio affordance) with a 15px target. | `src/components/ui/Checkbox.tsx:38` | impeccable-audit | P1 | reported |
| W3-shared-07 | `ChipSelector` drifts from the selected-state spec (detail below). | `src/components/ui/ChipSelector.tsx:133-135` | impeccable-audit | P2 | reported |
| W3-shared-08 | `Input` and `Select` have mobile-zoom and canon problems (detail below). | `src/components/ui/Input.tsx:30`; `src/components/ui/Select.tsx:71` | web-design-guidelines, impeccable-audit | P2 | reported |
| W3-shared-09 | Both wizards load behind a centred spinner. `docs/DESIGN.md` §5 Required states says "skeleton matching the settled layout's shape, never a centred spinner". The four spinners also have no `role=status` or name, and the global reduced-motion rule freezes them (owed D5 fades). | `src/pages/onboarding/EmployerOnboarding.tsx:215`; `src/pages/onboarding/SeekerOnboarding.tsx:209`; `src/pages/onboarding/steps/SeekerStep4Skills.tsx:133`; `src/pages/onboarding/steps/SeekerStep7Complete.tsx:170` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-shared-10 | There are 42 `font-semibold` sites across the wave's files, all rendering 700 (owed item), including every step h2 and every label. | e.g. `src/pages/onboarding/steps/Step2FarmDetails.tsx:131`, `src/components/ui/ChipSelector.tsx:85` | impeccable-audit | P2 | reported |
| W3-shared-13 | `Select` items pair `outline-none` with a `surface-2` highlight (`#F3F5F0` on the white menu, about 1.1:1). That highlight is the only keyboard-focus indicator for an option, so arrowing through regions or levels is effectively invisible. | `src/components/ui/Select.tsx:106-109` | web-design-guidelines, impeccable-audit | P1 | reported |
| W3-shared-11 | The retired moss `rgba(74,124,47,*)` appears at 4 sites, and the design gate misses it because it scans hex only. Gate scope, so no single line. | no line (gate scope; sites: `Step1FarmType.tsx:123`, `Step5Verification.tsx:31`, `:46`, `DocumentUploader.tsx:201`) | impeccable-audit | P2 | reported |
| W3-shared-12 | The a11y test has coverage gaps (detail below). | `tests/wizard-steps-a11y.test.tsx:85`, `:113-131`, `:147` | impeccable-audit | P2 | reported |

**Details**
- **-01, `Button`.** It uses `rounded-8` and `font-medium` (500), with heights of `h-11`/`md:h-10` and `md:h-9`. Canon is all pill, weight 700, lg 54 / md 44 / sm 36, with `scale(0.97)` on press. There is no press state.
- **-03, `StepIndicator`.**
  - It has no list semantics, no `aria-current="step"` and no "Step N of M" text.
  - The current and completed steps share `bg-brand-hover`.
  - Labels are hidden under `sm`, so the 390 view never names the current step.
- **-05, `Toggle`.**
  - The 34×18 switch is under the 24px minimum target (WCAG 2.5.8) and the canon 44px.
  - The off track is `bg-border` `#E5E8E2`: about 1.2:1 on white and about 1.1:1 on the `surface-2` rows in Steps 4 and 5. That fails WCAG 1.4.11, so the off state is effectively invisible.
- **-07, `ChipSelector`.** The selected border is `border-brand` `#15803D`; the canon selected state uses the `#16A34A` border. The unselected border `#E5E8E2` on white is about 1.2:1 (owed `--color-border` item). Chips are `rounded-8`; canon allows 8 for in-card chips, so that is noted, not flagged.
- **-08, `Input` and `Select`.**
  - 15px text triggers iOS focus zoom.
  - `min-h-[44px]` falls short of canon's 46px.
  - The fill is `bg-surface-2`. Canon contradicts itself here: the token table says `surface-2` for "inputs at rest", while Components says "white fill". Flagged, not resolved.
- **-12, a11y test gaps.**
  - Every step renders with default props, so toggles are off and conditional branches never mount.
  - Reads return `[]`, so SeekerStep7's matches list never renders.
  - It never renders the wizard chrome or `StepIndicator`.
  - Colour contrast is off.
  - W3-seeker-step7-01, W3-shared-03/05, W3-emp-step4-02 and W3-emp-step7-02 all sit outside what the test proves.

**What held up**
- Both routes are behind `ProtectedRoute` with a role (`src/legacyRoutes.tsx:347-352`).
- Load-error states use `ErrorState` with retry on both wizards.
- Skills prefill failure blocks the save to avoid data loss.
- `MatchBand` shows a word, never a number.
- Step 6 has no tier ladder.
- There is no straw anywhere on the employer side, and no `door` radius anywhere in the portal wizard.
- Cards use the 12/16 radii and cream ground correctly.
- Step 2 clears hidden dairy answers and the empty INZ date.
- The seeker escape hatch "Save and finish later" is well reasoned.

---

## Cross-screen themes

- **Forbidden action labels survive in both completion screens:** "Post Your First Job" and "Browse Jobs" / "Browse all jobs". Both are P0, and the completion screens are the wizard's exit, so every new user meets them.
- **Answers collected and then dropped, or saved when hidden:** phone (emp 5), partner name (seeker 5), and the hidden-branch values in emp 4 and seeker 5. The form tells the user something was kept when it was not.
- **Dead or looping controls:** three no-op "Start now" buttons, an "Edit Profile" that returns to the same page, and a mouse-only matches list.
- **Completion screens contradict themselves:** "complete!" beside empty checklist items, and checklist keys that some honest answers can never satisfy (accommodation "No", non-dairy qualifications).
- **Amber `warn-bg` is used as a success and highlight fill on both sides.** On the employer side it reads as straw. On the seeker side, straw is the sanctioned fill and is not used.
- **Shared primitives are off canon and drag every step with them:** `Button` (8px corners, weight 500), `Toggle` (34×18, invisible off track), `Checkbox` (round), and `StepIndicator` (10px text, no step name on mobile, no ARIA).
- **Dairy-first content shown to every sector:** calving, breed, shed and herd questions, the DairyNZ step, and the qualifications checklist.
- **Raw enum slugs leak into user-facing previews** (emp 7, emp 8, seeker 7). A single shared label lookup is missing.
- **The retired v1 moss `rgba(74,124,47,*)` survives at 4 sites** because the colour gate scans hex only.
- **The a11y suite proves default-prop renders only.** Branches, chrome and loaded states are unproven.

## Owed items touched

- **The 369 `font-semibold` sites that render 700:** 42 of them are in this wave (W3-shared-10).
- **The global reduced-motion rule zeroes all motion:** every wizard spinner freezes (W3-shared-09, W3-employer-onboarding-11).
- **Buttons pill in v3.0:** the shared `Button` is 8px and weight 500 (W3-shared-01). That matches neither canon (pill, 700) nor concept C (`concept-c.css:54`, 14px, 16px for lg, 700, `scale(0.97)`). Flagged, not resolved.
- **PRODUCT.md principle 1 still says the chrome is Inter.** `docs/DESIGN.md` §3 and §5 are stale the same way: Inter at 600, 8px buttons at 40/44px, `Surface 2` inputs at 44px. They defer to v3.0 on value, but the impeccable detector reads them, which produced the six false-positive font-size hits.
- **`--color-border` on cream is 1.16:1:** the same token is the Toggle off track, the ChipSelector edge and the input edge (W3-shared-05, W3-shared-07).
- **Straw gate is a heuristic:** no straw is used in this wave. The amber tiles are not caught by the gate and read as straw (W3-employer-onboarding-03, W3-seeker-step7-04).
- **Display-floor ratchet:** the 4 onboarding `font-display` sites are all under 28px and off 900 (W3-employer-onboarding-07, W3-seeker-onboarding-01, W3-seeker-step7-09).
- **Canon self-contradiction on input fill** (`surface-2` "at rest" vs "white fill"): flagged in W3-shared-08, not resolved.
