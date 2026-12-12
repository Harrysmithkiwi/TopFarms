# Shared components: handoff

**Step:** GOAL.md step 1, shared primitives and ratchets. Decisions: DECISIONS P4-1.
**Sources** (per `research/design-sources-plan.md`, §Shared components):
- Radix Dialog, already installed, as the overlay engine.
- Emil Kowalski's rules for timing: the 200ms/150ms asymmetry, scale from 0.97 rather than 0, and the spinner's delay-then-minimum hold.
- ibelick's ui-skills for the counted-textarea pattern.
- make-interfaces-feel-better for the 44px hit areas from a pseudo-element and for naming the properties a transition animates.
- shadcn/ui for the shape of the Dialog/Sheet API.

These are all MIT-licensed; nothing was copied verbatim and no dependency was added.

## What changed
**New primitives** in `src/components/ui/`:
- **`Dialog`** — `tone="destructive"` gives the `alertdialog` role and blocks outside-click dismissal. Comes with `DialogClose`.
- **`Sheet`** — slides in from the left or right.
- **`Pending`** and **`Spinner`** — nothing shows before 200ms; once shown, it stays for at least 400ms. The live region is always mounted.
- **`Textarea`** — label, error, helper text and an announced counter.
- **`Button`** gains `pending`. Its `sm` size keeps a 44px height below `md`.

**Form controls brought to v3.0:**
- `Toggle`: a 24×44 track, and the off state has a visible border.
- `Checkbox`: a 22px square box, no longer reading as a radio button.
- `Select`: white fill, 46px tall, and a highlight you can see.
- `StepIndicator`: a `<nav>` with an `<ol>`, `aria-current` on the current step, and a "Step N of M" line on mobile.

**Callers migrated:**

| Migrated | Count | Where |
|---|---|---|
| Hand-rolled modals → `Dialog` / `Sheet` | 12 files | SaveSearch, ReplaceOldest, PlacementFee, HireConfirm, MarkFilled, the archive confirm on EmployerDashboard, ApplicantDashboard, MyApplications, JobSearch filters, the JobDetail apply dialog, DrawerShell, the AdminSidebar mobile nav |
| `animate-spin` sites → `Pending` / `Spinner` | 20 files | — |
| Raw `<textarea>` → `Textarea` | 11 files | — |

**Copy, unit and accessibility fixes made while migrating:**
- `HireConfirmModal` reads "{fee} NZD + GST" (a GOAL.md Wave 5 item, done early).
- Each modal's busy label ("Releasing...", "Processing...", and so on) is now its button's `pending` state.
- Sentence case throughout.
- 10 textareas that had only a placeholder now have an accessible name.

**Docs:**
- `Brand_and_Design.md` gains component entries and a new "Craft" section.
- The prose in `docs/DESIGN.md` is reconciled to v3.0. Its frontmatter weights changed from 600 to 700, because Satoshi has no 600; its sizes are unchanged and still feed the gate.
- `PRODUCT.md` principle 1 now names Satoshi instead of Inter.

## Ratchets, each watched failing first
- **`tests/shared-primitives-ratchet.test.ts`:**
  - no raw `role="dialog"`, `aria-modal` or Radix dialog import outside `ui/Dialog`
  - no `animate-spin`
  - no raw `<textarea>` outside `ui/Textarea`

  All three went red on the real sites before the migration and are green after it.
- **`tests/pending.test.tsx`:** went red on a deliberately planted bug, then green once it was removed.
- **`craft-ratchet`:** the `transition-all` pin dropped from 28 to 26.

## Motion changes for Harry (review-animations)

| Element | In | Out | Movement | Reduced motion |
|---|---|---|---|---|
| Dialog | 200ms | 150ms | scale 0.97→1, ease-out | 200ms fade |
| Scrim | 200ms | 150ms | fade | fade |
| Sheet | 240ms | 180ms | slide on X | 200ms fade |
| Toggle thumb | 150ms | — | transform and colour | — |
| Spinner | — | — | 800ms linear rotation | 1600ms opacity pulse |

## Open judgement calls
- The three mobile bottom sheets (applicant list, my applications, job filters) are now right-side, full-width sheets, because `Sheet` has no bottom edge. Adding one is Phase 4 polish if you want the old look back.
- `FilterSidebar` keeps an `isMobile` branch that nothing calls any more. Delete it in Wave 4.
- Spinners that sit inline next to text (upload rows, resend) appear at once. Only `Pending` regions use the 200ms delay.

## Backend gaps
None in this step.

## Verification
- Full gate, run fresh: tsc 0 · lint 0 (45 warnings, under the cap of 54) · design-gate 0 · contrast 0 (0 failing pairs) · vitest 0 · build 0.
- `npm run design:states`: 106 shots, 0 failures. Shots looked at: the loading spinner, the jobs board, and the Filters sheet at 390px (`shots/after/jobs-filter-sheet_390.png`).
- Critique: P0 = 0. One P2: the Filters sheet's header inset (16px) and body inset (24px) differ. Wave 4 fixes it in `FilterSidebar`.
