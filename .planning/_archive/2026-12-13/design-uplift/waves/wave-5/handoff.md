# Wave 5 · Employer portal: handoff

**Step:** GOAL.md step 4. The spec is `spec.md`; `audit/wave-5.md` (105 rows) set the floor. Six tickets (A–F), plus five follow-ups I picked up from the reports.

**Sources** (per `research/design-sources-plan.md`, §Wave 5):
- shadcn `dashboard-01` section cards, for the KPI row: three figures in a `<dl>`, tabular and locale-formatted, shown only once a listing exists.
- BoardUI File Upload states, for FileDropzone: idle, drag, uploading, done, refused, failed. Every one is written in words, with no fake percentage.
- The AffectUI Billing preview, for layout only, on the fee modal: band, figure, "+ GST", and what the employer gets.
- PaneloUI and BoardUI pipeline layouts were weighed for the applicants page. The list/grid with status chips was kept: a kanban needs drag-and-drop, which would be a new dependency.

## What changed
**Money:**
- Every fee figure says "+ GST": the fee step (JobStep7Confirm), the shortlist fee modal and the hire modal. `domain.ts` records that the amounts exclude GST.
- The fee modal no longer shows an invented email ("j•••@gmail.com"). It now shows a shape-only mask, also in ApplicantPanel.
- The fee-acceptance button reads "Shortlist and see contact details".

**Dashboard (A):**
- The h1 is Display M and wraps long farm names.
- "Post a job" is the label in both places it appears. The KPI row is in a `<dl>`. The training card is last.
- The filters are `aria-pressed` buttons kept in `?tab=`, with an empty state for each filter.
- Archive uses a destructive Dialog. The pause, resume and duplicate buttons are busy-guarded.
- Retry re-enters loading, and the skeletons are announced.
- JobCard has a `busy` prop and uses contract labels. A listing past its end date now says "Past its end date", where it used to always say "Expired today".

**Applicants (B):**
- **Bug not in the audit:** retry and switching listings never went back to loading, so a switch briefly showed the previous listing's people. Fixed, with a test.
- Bulk shortlist is now a queue with one fee dialog per candidate. Ineligible candidates are skipped with a count, and Cancel stops the batch.
- A missing listing and someone else's listing give the same in-place message, so the page doesn't confirm the listing exists.
- CSV export is safe against formula injection and quotes every field.
- The listing selector shows real counts per listing.
- The sidebar now shows on this page. The rail moves at `lg`.
- Toolbar controls have names. The checkbox is no longer inside the toggle.

**Modals (C):**
- All four modals are on Dialog.
- MarkFilled: the hire-date field, which was collected and then dropped, is removed. Nothing is preselected, and retry refetches. Confirm waits for the applicant list, so an early click can no longer record an outside hire (a follow-up of mine, with a test).
- The rating stars in the hire modal meet 3:1.

**Verification (D):**
- FileDropzone is keyboard-operable through a real button. A refused file gets an inline alert naming the file and the allowed types. Storage and save failures are inline, in plain words. Storage keys are sanitised.
- VerificationBadge is a disclosure, or a `<span>` when it can't expand. Phone is gone, and "Fully verified" uses the success pair.
- The verification hub shows pending and rejected states. It has a skeleton, a no-profile next action, and an inline sync error.
- `useVerifications` now syncs the email rung itself. Before, the dashboard badge read "Unverified" until the employer opened the hub (W5-dashboard-21; follow-up of mine, test watched red). It also starts in loading.

**Post a job (E):**
- The chrome matches the Wave 3 wizard: a Display M h1 that follows the step, "Saving…" in the header, a double-submit guard, "Sign in again" when the session expires, and a skeleton.
- Editing a listing that isn't yours now shows "We could not find this listing". Before, it showed an empty form whose save updated zero rows.
- Hidden fields are cleared, and the salary bounds are 1,000 to 500,000.
- The step 6 Edit buttons are named, and step 8 offers "Hiring for another role?" with a "Post a job" button.
- LivePreviewSidebar shows an error with retry and gets the plural right.

**Shell (F + follow-ups):**
- The employer nav has Dashboard, Post a job and Verification in the sidebar, the header and the mobile menu.
- The applicant pages light Dashboard (`also`, in the shared `isNavItemActive`; test added).
- The avatar menu is a disclosure that Escape closes, and focus rings paint on the dark bar.
- "Sign out" is in sentence case everywhere, ShellNav included.
- SegmentedControl is a proper radio group with arrow keys.
- ApplicantDashboardSidebar and BulkActionsBar are brought onto canon (no `font-semibold`, no 11px uppercase labels, a 46px select).

**Ratchets:**
- `craft-ratchet` `transition-all` went from 15 to 4.
- The design gate is at 4 values against a pin of 9. The pin is lowered in Phase 4.

## Motion changes (for Harry)
- Nav: `transition-all` is now `transition-colors`.
- JobStep8 buttons became `buttonClasses` pills (press `scale(0.97)`).
- No new entrance motion; the portals keep none.

## Evidence
- **Full gate** on the Wave 5 tree, with Wave 7 held aside: tsc, lint, design-gate, contrast, vitest and build all exit 0.
- **Tests:** `tests/wave5-{A,B,C,D,E,F,G}-*.test.tsx`. Updated: `mark-job-filled-rpc` (Confirm waits for the list), `search-preview` (sentence-case copy), `shell` and `public-shell` ("Sign out").
- **Captures:** `design:states`; the employer routes are copied to `shots/after/wave-5/`.

## Backend gaps (also in BEFORE-FIRST-PUSH)
- `create-placement-invoice` charges the bare amount with no GST line, while every screen says "+ GST".
- `mark_job_filled` takes no hire date.
- `application_events` has no note column, so the transition note was removed.
- `jobs` has no pay-unit column, so an hourly or casual rate can't be entered.
- FileDropzone stores `getPublicUrl()` for the private `employer-documents` bucket, a URL that never resolves. The admin queue's handling of it is unverified.
- A replaced verification document stays in storage, and a gallery photo whose record failed comes back on reload. There is no photo delete.

## Carried to Phase 4
- JobCard's six actions wrap on phones; there is no menu primitive.
- MarkFilled still uses the "78pts" unit, pinned by a test.
- Tier labels are title case (`PLACEMENT_FEE_TIERS`).
- There is no unsaved-changes guard on post-a-job's Back.
- `STATUS_TAG_VARIANT` disagrees with the DESIGN.md pipeline table.
- `useVerifications` still swallows fetch errors (no error flag).
- `PaymentForm.tsx` is dead code; deleting it is Harry's call.
- Brand-accent on brand-900 (the nav full stop) is 2.76:1. That is canon, but under 3:1.

## Decisions for Harry
- "Fully verified" is now on the success pair, not the warn (brown) one.
- New fee-modal copy: "Shortlist and see contact details", plus its explainer.

## Critique (impeccable, against the captures)
**P0 = 0.** The P0s from the audit are all resolved:
- the job switcher went to a dead route;
- fields had no accessible names;
- a checkbox was nested inside a button;
- the archive overlay was hand-rolled;
- the fee badge was 1.99:1;
- the dropzone couldn't be used from the keyboard.

`design:states` caught `/dashboard/employer` at 1440 mid-auth, so it showed only a skeleton. A separate capture with a 3s settle renders correctly (`shots/after/wave-5/_dashboard_employer_1440.png`); it was timing, not a defect.

**Left at P2/P3:**
- The trust nudge uses an alert-circle icon, which reads as a warning for something that is only an invitation.
- The training survey is still a heavy block, the same note as Wave 4.
