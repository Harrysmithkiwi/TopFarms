# Wave 1 (Auth) — handoff

**State:** all 8 tickets done. Full gate green fresh on 2026-12-10: `tsc -b` 0, lint 0 (45 warnings, cap 54, baseline 46),
design-gate 0, contrast 0 (0 text pairs failing), vitest 148 files / 1326 passed / 25 todo, build 0.
Committed locally, not pushed.

## Verified by the orchestrating session (not just agent-reported)
- Each ticket's `done_when` re-run fresh.
- Built app on :4173, Chrome, 1440 and 390, normal and reduced motion
  (`audit/shots/wave-1/after/`, `check-log.json`). Signed out, select-role and suspended redirect to /login, so they have no entries.
  - 0 console errors on every screen.
  - Reduced motion swaps `tf-rise` for `tf-fade`.
  - The screenshots were taken before the code-review fixes. The visual difference is negligible: one label colour and one transition list.
  - No "New Zealand" or "16 regions" copy in the rendered text.
  - At 390, the h1 and the first field sit above 844px.
- `/gstack-qa-only`, report-only, degraded: one scripted Playwright run, not the per-probe checkpoint protocol.
  `.gstack/qa-reports/run-20261210T021033Z/` (not committed). 9 charters, all PASS:
  - e2e locators resolve to exactly 1 element.
  - Doors flip aria-pressed and the panel ground: straw `rgb(240,214,121)`, green `rgb(20,83,45)`.
  - Empty submits are aria-invalid and described.
  - The meter scales 0.25 → 1.
  - Focus is an OUTLINE (not box-shadow) on every Tab stop. The ring is ink on straw, white on green, and ink on the seeker door.
  - Reset without a token: no "Link expired" at 1s; it shows at 8s.
  - Confirm, signed out:
    - `signup` and `email_change` offer their own resend.
    - `invite` offers no resend.
  - Admin with wrong credentials shows the mapped message.
- Display-face pins probed at 0: actual counts 4 / 8 / 29 equal the pins exactly, and the test went red at 0.
- Planted gate check: a hex literal planted in `VerifyEmail.tsx` made design-gate exit 2; with it removed, exit 0.
- Two-axis code review: Matt Pocock's standards review plus a spec review.
  - Fixed:
    - green text on the "Strong" password label (now `text-brand`)
    - Button and ErrorState dropped the colour transition (added back)
    - RoleDoors uses `useId`, and the sign-up role error is linked via `aria-describedby`
    - the login copy no longer promises a resend that /login does not offer
    - the contrast row label was false (the brand-on-brand-50 icon IS used)
    - the spec text now says `scale`, not `transform` (Tailwind v4)
  - Rejected:
    - "off-ramp" `text-3xl`, clamp and 14px labels, which the spec mandates (spec.md:238-253)

## Not verified
- E2E selector edits:
  - `tests/e2e/signup-flow.spec.ts` and `tests/e2e/prod-smoke.spec.ts` (`/^Seeker/`)
  - `tests/e2e/error-states.spec.ts`
  - Not run: Playwright's setup project deletes `.auth/`.
- Signed-in screens: select-role and suspended (signed in) were not captured. Signed out, they redirect to /login correctly. Confirm was probed signed out only (bad-link states); a valid link was not.
- Seeker sign-in: no seeker account exists, and seeding one is a prod write.
- `authErrors` prose patterns for rate limit, `same_password` and `weak_password` are from recall, not checked against a live GoTrue.
- The address GoTrue expects for an `email_change` resend (old or new) is unverified.

## Spec deviations (deliberate, recorded)
- Verify has no session-email fallback, though the spec says "or the session's". A session routes the page away before the resend UI renders, so the branch would be dead.
- `noValidate` on the Login, SignUp, ForgotPassword and Reset forms. Without it the browser's bubbles pre-empt the linked inline errors.
- The ink focus ring is on the idle seeker door too, not only the selected one, because a pointer can hover a focused door.
- Confirm has per-type submit labels ("Send a new email change link").
- Suspended's tab title reads "Checking your account" while loading.
- `authErrors` also maps `same_password` and `weak_password`. Reset would otherwise dead-end on the generic line.
- The Button transition names `scale`, not `transform`. Spec text corrected.

## Shared-primitive ripple (app-wide, only auth inspected in depth)
- Button (pill, bold, press scale), Input (white, 46px, 14px label) and ErrorState changed for every screen that uses them.
- Spot check, built app:
  - `/jobs` and `/for-employers` render with 0 page errors.
  - `/jobs` now mixes pill buttons (shared Button) with hand-rolled rounded-rectangle ones (hero "Search Jobs", empty-state "Create a profile").
  - Expected interim drift until Waves 2 and 4 port those screens. Portal screens were not inspected.

## Carried forward
- **Wave 2 (P2-1, NZ positioning):**
  - `usePageMeta` default title `'TopFarms — NZ Agricultural Jobs'` (`src/lib/usePageMeta.ts:3`), now mounted by 4 more screens
  - `src/root.tsx:43-58` site meta and og:description (SSR /signup still says New Zealand)
  - 13 other files
- **Sign-up toast:** still shows the raw GoTrue message (`SignUp.tsx:122`). `authErrors` needs sign-up cases before it is routed there.
- **Password letter rule** is ASCII-only, so macrons and non-Latin letters fail "needs a letter".
- **Admin login:** `onSubmit` has no catch and there is no `usePageMeta`. `ForgotPassword` reached from /admin still reads "Back to login", and the reset email always returns to /login.
- **Duplication for Phase D:**
  - the Google button, the "or" divider, and password show/hide (Login, SignUp, Reset, Admin)
  - the "Back to login" link, three times
  - the Link-as-Button class string in ResetPassword and ConfirmEmail. Needs a shared link-button, since `Button` has no `asChild`.
- **select-role-01** (confirm step): product decision, deferred.
- **Role phrase repeated:** the role phrase appears twice on sign-up (door card and side panel).
- **Selected employer door border:** 2.94:1 on brand-50. The check icon carries the state.
- **Reduced-motion spinners** freeze rather than fade (`index.css` global rule). Phase 4.
- **Comment weight:** comments run long and narrate history (`authErrors.ts`, the RoleDoors header, the ConfirmEmail `LINK_ERROR` docblock). Run a `pstack:comment-sicko` pass in Phase D.

## Motion in this diff (operator: run `/emil-design-skills:review-animations`)
- Press `scale(0.97)` on Button, ErrorState and RoleDoors. The transition names `scale`: Tailwind v4 sets the `scale` property.
- `.motion-rise`: 480ms `--ease-out` on the AuthLayout promise, once on mount. Reduced motion uses a 200ms opacity fade.
- Role door fill and border: 150ms.
- AuthLayout panel ground and colour: 240ms when the role changes.
- Promise and "what's next" stagger: `animationDelay` 80ms and 160ms.
- Password meter: `scaleX` with `origin-left`, 200ms, motion-safe.
