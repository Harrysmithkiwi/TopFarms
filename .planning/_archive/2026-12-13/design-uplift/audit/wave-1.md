# Wave 1 audit: Auth

- **Wave:** 1 (Auth). Audited 2026-12-09 against Brand_and_Design.md v3.0, DECISIONS D1–D6, concept C (`design-lab/src/SignUpC.tsx`, `signup-form.tsx`, `signup.css`, `concept-c.css`).
- **Screens:** login, signup, forgot-password, reset (`/auth/reset`), verify (`/auth/verify`), suspended, admin-login (`/admin`), select-role, confirm-email.
- **Captured:** all except the two below, at 1440 and 390 (`shots/wave-1/`). `capture-log.json` shows zero console errors on every capture.
- **Uncaptured, audited from code only:**
  - **select-role**: `/auth/select-role` redirects anonymous visitors to `/login` (`SelectRole.tsx:25`), so `select-role_*.png` shows the login screen.
  - **confirm-email** (`/auth/confirm/:type/:tokenHash`): not captured. Loading a real token would consume it, and a fake token only reaches the error branch.
  - **Other unrendered states:** the verify capture shows only "Check your inbox" and the reset capture shows only "Verifying reset link…". Their other states (link expired, set new password, role error, processing) are also audited from code.
- **Skills run:**
  1. **impeccable** `audit`. The detector `scripts/detect.mjs` was run over `src/pages/auth`, `AuthLayout.tsx` and `AdminLoginPage.tsx`: exit 0, **0 findings**. Every impeccable row below is manual judgment.
  2. **impeccable** `critique`. **DEGRADED: single context.** The critique procedure wants two isolated sub-agents. This audit was itself run by a scoped sub-agent, so A and B ran in sequence: the design review first, then the detector.
  3. **web-design-guidelines**, using the bundled ruleset snapshot.
  4. **Emil break-ui**, Phases 1–2, from code only. No toggle or fixture was built.
  5. **gstack-design-review**, Phases 1–6, from the PNGs only. Skipped: telemetry prompt, clean-tree check, browser setup, design setup, mechanical DOM scan, and Phases 7–11.
- **Shared code:** every auth route except admin renders through `src/components/layout/AuthLayout.tsx`. Each finding about that layout is filed once, under Login, and the other screens point to it.

---


> **Verification status (orchestrator, 2026-12-09).** Every row was written by an audit subagent and is **reported**. Rows marked **verified** were opened at the cited `file:line` by the orchestrator and hold. The rest are verified at `file:line` when Phase 3's `/to-spec` promotes them into a ticket; a row that fails that check is struck from the spec, not built.

## Login (`/login`, `src/pages/auth/Login.tsx` + `AuthLayout.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-login-01 | The brand panel positions the product as NZ-specific: the heading reads "New Zealand's agriculture job marketplace", the body says "across all 16 regions", and a stat says "NZ regions covered". This breaks the no-NZ-specific-brand-positioning rule. It shows on every auth screen except admin. | `src/components/layout/AuthLayout.tsx:40`, `:43`, `:52` | impeccable-critique, gstack-design-review | P0 | verified |
| W1-login-02 | The "16 / 5 / Free" stat row is a big-number-with-tiny-label template (an AI-slop judgment tell). "5 Farm sectors" has no source in the file; the code comment only says these replaced fabricated stats. It needs either a source or removal under the unsupported-claims rule. | `src/components/layout/AuthLayout.tsx:49-62` | gstack-design-review, impeccable-critique | P1 | reported |
| W1-login-03 | The stats and the desktop logo's full stop are set in `text-brand-lite` (#86efac), a lime-green outside the v3.0 ramp, which says "one green hue, four tonal steps… no lime". The lockup's full stop should be `--color-brand-accent`. | `src/components/layout/AuthLayout.tsx:34`, `:51`, `:55`, `:59` | impeccable-audit | P1 | reported |
| W1-login-04 | The panel display heading is `font-serif` (now Satoshi) at weight 500 with −0.02em tracking. v3.0 display is 900 at −0.03em. The comment above it still describes Newsreader. | `src/components/layout/AuthLayout.tsx:39`, comment `:15-21` | impeccable-audit | P1 | reported |
| W1-login-05 | The page title h1 is 24px at weight 500. v3.0 sets app and auth page titles as display: 900, never under 28px (Display M is 28/31). Every auth title renders like body text, so the form has no typographic anchor. | `src/components/layout/AuthLayout.tsx:85` | impeccable-audit, impeccable-critique, gstack-design-review | P1 | reported |
| W1-login-06 | Concept C's look is not applied. The panel is a static `brand-900` slab with a stripe texture. There is no door continuation (straw for seeker, green for employer), no promise line, no "what you'll add next" list, and no authored entrance, where `SignUpC` has a 240ms door colour change. | `src/components/layout/AuthLayout.tsx:27-63` | impeccable-critique | P1 | reported |
| W1-login-07 | Below md the brand panel is `hidden`. At 390 the auth screens are a bare cream page with a wordmark, and nothing ties them to the door the user came through. Concept C keeps a short door strip on mobile (`.su1-door` at max-width 900px). | `src/components/layout/AuthLayout.tsx:27` | gstack-design-review, impeccable-critique | P1 | reported |
| W1-login-08 | Trunk test fails on both wordmarks: they are plain `<span>`s, so no auth screen links back to the home page. The only exits are in-form links. Concept C's `Logo` takes `href={L.home}`. | `src/components/layout/AuthLayout.tsx:33`, `:72` | gstack-design-review | P1 | reported |
| W1-login-09 | The auth focus ring is the `v13-shell` override: a 3px ink outline (white on the panel). v3.0 specifies a 2px `#15803D` ring at 2px offset, with ink only on straw. | `src/components/layout/AuthLayout.tsx:25`, `src/index.css:309-315` | impeccable-audit | P1 | reported |
| W1-login-10 | The primary "Log in" button has no hover state (spec: hover `#14532D`) and no press `scale(0.97)`. The Google button has neither hover nor active either. Its `transition-opacity` only animates `disabled`. | `src/pages/auth/Login.tsx:202`, `:96` | web-design-guidelines, impeccable-audit | P1 | reported |
| W1-login-11 | Field errors are not programmatically linked: no `aria-invalid`, no `aria-describedby`, and no id on the error `<p>`. A screen reader hears the field but not why it failed. The shared `Input` primitive already does this, and these hand-rolled inputs skip it. | `src/pages/auth/Login.tsx:137-151`, `:172-195` | web-design-guidelines, impeccable-audit | P1 | reported |
| W1-login-12 | The password toggle is 44px wide at `right-3`, so it covers 12–56px from the input's right edge, but the input reserves only `pr-10` (40px). The last ~16px of a long password or passphrase sits under the eye icon. | `src/pages/auth/Login.tsx:178`, `:185` | break-ui | P2 | reported |
| W1-login-13 | Inputs are `py-2.5 text-sm` with a 1px border, about 42px tall. Spec inputs are 46px and the touch floor is 44. | `src/pages/auth/Login.tsx:143`, `:178` | impeccable-audit, gstack-design-review | P2 | reported |
| W1-login-14 | Login failures show the raw Supabase message (e.g. "Invalid login credentials") in a transient toast, with no inline error by the form and no next step. | `src/pages/auth/Login.tsx:74` | web-design-guidelines, gstack-design-review | P2 | reported |
| W1-login-15 | The Google button gives no loading feedback. Only `disabled` flips during `oauthLoading`, and the label stays "Sign in with Google". The page also says "Log in" while the Google button says "Sign in". | `src/pages/auth/Login.tsx:95`, `:116` | web-design-guidelines | P2 | reported |
| W1-login-16 | Several text details miss the guidelines: the loading label uses `...` rather than `…`, email inputs lack `spellCheck={false}`, and the Google SVG has no `aria-hidden`. | `src/pages/auth/Login.tsx:204`, `:137`, `:98` | web-design-guidelines | P3 | reported |
| W1-login-17 | The submit button is `font-semibold`. No 600 face is loaded, so it renders 700. That matches the spec by accident and is part of the owed 369-site item. | `src/pages/auth/Login.tsx:202` | impeccable-audit | P3 | reported |
| W1-login-18 | The "or" rules use `bg-border` (#E5E8E2, 1.16:1 on cream). Spec dividers are `--color-divider`. | `src/pages/auth/Login.tsx:122`, `:126` | impeccable-audit | P3 | reported |
| W1-login-19 | The panel's `repeating-linear-gradient` stripe texture is a polish-level slop tell, and concept C has no texture. | `src/components/layout/AuthLayout.tsx:30` | gstack-design-review | P3 | reported |
| W1-login-20 | The panel `<h2>` comes before the page `<h1>` in DOM order and sits outside any landmark, because the panel is a `div`, not an `aside`. | `src/components/layout/AuthLayout.tsx:27`, `:39` | web-design-guidelines | P2 | reported |
| W1-login-21 | `tabular-nums` is set on the whole shell, so running prose gets monospaced figures ("all 16 regions" renders visibly wide at 1440). | `src/components/layout/AuthLayout.tsx:25` | gstack-design-review | P3 | reported |

## Sign up (`/signup`, `src/pages/auth/SignUp.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-signup-01 | The selected Seeker role is `bg-brand-50` + `border-brand-900`. v3.0 and D3 make the selected role in sign-up `#F7E9B4` (straw-2) with an ink border. This is the one place canon requires straw in this wave, and it is missing. | `src/pages/auth/SignUp.tsx:266-269` | impeccable-audit, impeccable-critique | P1 | verified |
| W1-signup-02 | The selected-role label is `text-brand-hover` (#15803D) on `bg-brand-50` (#E8F5EC). By my calculation that is 4.46:1 (unverified by `scripts/contrast.mjs`), which fails AA for 14px/700 text. The same pair is used for both role cards. | `src/pages/auth/SignUp.tsx:247`, `:280` | impeccable-audit | P1 | reported |
| W1-signup-03 | Selected Employer uses a `border-brand-900` border. Spec's selected state is `#E8F5EC` fill with a `#16A34A` border. | `src/pages/auth/SignUp.tsx:235` | impeccable-audit | P2 | reported |
| W1-signup-04 | The role cards describe the roles as "Post farm jobs" and "Find farm work", near-misses of the only two sanctioned action labels, "Post a job" and "Find work". Concept C uses "Post a job" and "Create a profile". | `src/pages/auth/SignUp.tsx:255`, `:288` | impeccable-critique | P1 | reported |
| W1-signup-05 | The subtitle and meta description position the product as NZ-specific: "New Zealand's agricultural job marketplace" and "…jobs in New Zealand". | `src/pages/auth/SignUp.tsx:174`, `:65` | impeccable-critique | P0 | reported |
| W1-signup-06 | The 1440 capture is mostly empty (the form is hidden until a role is chosen), and the chosen role never changes the panel. Concept C's door-continued pattern (role colour, promise, next steps) is the intended fix, and `?role=` already exists. | `src/pages/auth/SignUp.tsx:303`, `src/components/layout/AuthLayout.tsx:27-63` | impeccable-critique, gstack-design-review | P1 | reported |
| W1-signup-07 | The terms checkbox is the native ~13px box with `mt-0.5`, well under the 44×44 target. It is a primary-path control for mobile seekers. | `src/pages/auth/SignUp.tsx:384-389` | web-design-guidelines, gstack-design-review | P1 | reported |
| W1-signup-08 | The password policy has no max length. Supabase/bcrypt caps passwords at 72 bytes, so a long passphrase fails server-side with a raw toast. | `src/pages/auth/SignUp.tsx:20-24` | break-ui | P2 | reported |
| W1-signup-09 | The strength meter scores uppercase letters, which the schema does not require. It animates `width` via `transition-all` (a layout property), and the strength label has no `aria-live`. | `src/pages/auth/SignUp.tsx:44`, `:371`, `:375` | break-ui, web-design-guidelines | P2 | reported |
| W1-signup-10 | The role cards use `transition-all`, and `text-left` contradicts their centred content (a dead class). | `src/pages/auth/SignUp.tsx:233`, `:266` | web-design-guidelines | P3 | reported |
| W1-signup-11 | The Google button on the sign-up page reads "Sign in with Google". | `src/pages/auth/SignUp.tsx:203` | web-design-guidelines, impeccable-critique | P2 | reported |
| W1-signup-12 | The role-card icons (`Building2`, `User`) have no `aria-hidden`. | `src/pages/auth/SignUp.tsx:239`, `:272` | web-design-guidelines | P3 | reported |
| W1-signup-13 | The same unlinked-error, button-state and input-height defects as Login: no `aria-invalid`/`aria-describedby`, no hover or press state on submit, inputs about 42px, and loading text with `...`. | `src/pages/auth/SignUp.tsx:313-327`, `:339-362`, `:424`, `:426`, `:219` | web-design-guidelines, impeccable-audit | P1 | reported |
| W1-signup-14 | The Terms and Privacy links open a new tab with no warning to the user. | `src/pages/auth/SignUp.tsx:397`, `:407` | web-design-guidelines | P3 | reported |

## Forgot password (`/forgot-password`, `src/pages/auth/ForgotPassword.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-forgot-01 | The "Check your email" Mail icon is `text-warn-text-on-bg` (#92400E, amber-brown) inside a `bg-brand-50` green circle. That mixes semantic families and reintroduces brown, which No-Brown bans. | `src/pages/auth/ForgotPassword.tsx:56-58` | impeccable-audit, gstack-design-review | P1 | reported |
| W1-forgot-02 | A realistic long email (e.g. `bartholomew.fitzgerald@northwind-industries-holdings.example.com`) is rendered inline in centred text with no `overflow-wrap`. At 390 the column is 342px, so the address runs past the edge. | `src/pages/auth/ForgotPassword.tsx:65-67` | break-ui | P2 | reported |
| W1-forgot-03 | There is no `usePageMeta`, so the document title stays whatever the previous route set (WCAG 2.4.2). The same applies to Reset, Verify, Suspended, SelectRole and ConfirmEmail. | `src/pages/auth/ForgotPassword.tsx:18` | web-design-guidelines | P2 | reported |
| W1-forgot-04 | This screen repeats Login's defects: an unlinked error, no hover or press on submit, `Sending...` with three dots, no `spellCheck={false}`, and the decorative `ArrowLeft`/`Mail` icons lack `aria-hidden`. | `src/pages/auth/ForgotPassword.tsx:106-115`, `:122`, `:124`, `:79`, `:58` | web-design-guidelines | P2 | reported |
| W1-forgot-05 | The sent state's confirmation is a static swap with no `role="status"` or `aria-live`, so assistive tech is not told the request succeeded. | `src/pages/auth/ForgotPassword.tsx:49-52` | web-design-guidelines | P2 | reported |

## Reset password (`/auth/reset`, `src/pages/auth/ResetPassword.tsx`)

Captured state: "Verifying reset link…" only. The expired and set-new-password states are audited from code.

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-reset-01 | The reset form accepts `min(8)` with no letter or number rule, while sign-up enforces `min(10)` with a letter and a number (TF-010). A reset lets a user set a weaker password than sign-up allows. | `src/pages/auth/ResetPassword.tsx:15` vs `src/pages/auth/SignUp.tsx:20-24` | break-ui | P1 | reported |
| W1-reset-02 | The 5s timeout fires "Link expired" on a slow rural connection even when the link is valid. It flips back when the event arrives (`:90-94`), but the user sees a false error first. | `src/pages/auth/ResetPassword.tsx:73-81` | break-ui | P2 | reported |
| W1-reset-03 | The loading spinner has no `role="status"` or `aria-live`, and its title and label use `...`. Under reduced motion the global rule freezes `animate-spin` at 0.01ms, leaving a static broken ring rather than D5's 200ms fade. | `src/pages/auth/ResetPassword.tsx:144-151`, `src/index.css:343-351` | web-design-guidelines, impeccable-audit | P2 | reported |
| W1-reset-04 | The expired-link `AlertCircle` lacks `aria-hidden`, and the expired state has no way back to login. | `src/pages/auth/ResetPassword.tsx:122`, `:116-137` | web-design-guidelines | P3 | reported |
| W1-reset-05 | The new-password form repeats the Login input and button defects: unlinked errors, no hover or press, about 42px inputs, and `Updating password...` with three dots. | `src/pages/auth/ResetPassword.tsx:170-193`, `:205-228`, `:235-237` | web-design-guidelines, impeccable-audit | P2 | reported |

## Verify email (`/auth/verify`, `src/pages/auth/VerifyEmail.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-verify-01 | "Resend verification email" needs a session (`getSession()` → `session.user.email`). After an email sign-up with confirmation required, Supabase returns no session, so on the main path the button always toasts "Unable to resend. Please try signing up again." ConfirmEmail's resend form (which asks for the email) is the working pattern. | `src/pages/auth/VerifyEmail.tsx:108-117` | break-ui | P1 | verified |
| W1-verify-02 | The Mail icon is amber-brown on a green circle, the same as W1-forgot-01. | `src/pages/auth/VerifyEmail.tsx:157-159` | impeccable-audit, gstack-design-review | P1 | reported |
| W1-verify-03 | The page says "your email address" without naming it, so the user cannot spot a typo. The address is known at sign-up (`SignUp.tsx:150`) but is not passed through. | `src/pages/auth/VerifyEmail.tsx:166` | impeccable-critique | P2 | reported |
| W1-verify-04 | The processing state (`Loader2`) has no `role="status"`. Its title and label use `...`, and the RefreshCw and Loader2 icons lack `aria-hidden`. | `src/pages/auth/VerifyEmail.tsx:140-146`, `:181` | web-design-guidelines | P2 | reported |
| W1-verify-05 | The resend button has no hover or press state. | `src/pages/auth/VerifyEmail.tsx:179` | web-design-guidelines | P3 | reported |

## Suspended (`/suspended`, `src/pages/auth/Suspended.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-suspended-01 | "Sign out" uses the shared `Button`, which is `rounded-8`, `font-medium` (500) and 15px. Buttons are pill and 700 in v3.0. On screen it is the only square, short, non-full-width button in the auth flow. | `src/components/ui/Button.tsx:35`, `:20-22`, `src/pages/auth/Suspended.tsx:52` | impeccable-audit, gstack-design-review | P1 | reported |
| W1-suspended-02 | There is no unauthorised or anonymous state. The page renders "Account suspended" and a Sign out button to any visitor, including signed-out and active users (the capture was anonymous). | `src/pages/auth/Suspended.tsx:21-57` | impeccable-audit | P2 | reported |
| W1-suspended-03 | Body copy is `text-base` (16px) here while every other auth screen uses `text-sm` (14px). Content is inconsistent across the flow. | `src/pages/auth/Suspended.tsx:41` | gstack-design-review | P3 | reported |
| W1-suspended-04 | `Button` has no press `scale(0.97)` and uses `transition-colors` with no `--ease-out`. | `src/components/ui/Button.tsx:35` | impeccable-audit | P2 | reported |

## Admin login (`/admin` signed out, `src/pages/admin/AdminLoginPage.tsx`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-admin-01 | The sign-in error is `var(--color-danger)` (#DC2626) text on `var(--color-danger-bg)` (#FEE2E2). By my calculation that is about 3.96:1 (unverified by `scripts/contrast.mjs`). It breaks the canon rule "never set the lighter fill value as text on its own background" and fails AA. It should be `--color-danger-text-on-bg`. | `src/pages/admin/AdminLoginPage.tsx:115-119` | impeccable-audit, web-design-guidelines | P0 | verified |
| W1-admin-02 | The heading is `font-display text-2xl font-medium` (24px at 500): the display face, under the 28px floor and off 900. It is pinned in the display-face ratchet. | `src/pages/admin/AdminLoginPage.tsx:75-77` | impeccable-audit | P1 | reported |
| W1-admin-03 | Inputs come from the shared `Input`, which is `bg-surface-2` grey at 1.5px, while the other auth inputs are white at 1px. The spec contradicts itself: the token table says surface-2 is "inputs at rest", and Components says "white fill". **Flagged, not resolved.** | `src/components/ui/Input.tsx:30`; spec `docs/_canonical/Brand_and_Design.md` (surface-2 row vs Components › Inputs) | impeccable-audit, gstack-design-review | P1 | reported |
| W1-admin-04 | The submit is the `rounded-8`, 500-weight `Button`, not pill and 700 (same root as W1-suspended-01). | `src/components/ui/Button.tsx:35`, `src/pages/admin/AdminLoginPage.tsx:125` | impeccable-audit, gstack-design-review | P1 | reported |
| W1-admin-05 | There is no brand mark: the page has only an "ADMIN LOGIN" uppercase eyebrow over a heading, and no wordmark or logo. It reads as a generic form, and the root is a `div` with no `<main>` landmark. | `src/pages/admin/AdminLoginPage.tsx:66-81` | gstack-design-review, web-design-guidelines | P2 | reported |
| W1-admin-06 | The two links are told apart from body text by colour alone: no underline, and their parent is `text-muted` (WCAG 1.4.1). | `src/pages/admin/AdminLoginPage.tsx:134-139` | web-design-guidelines | P2 | reported |
| W1-admin-07 | "Forgot password?" leaves the admin context. `/forgot-password` uses the public panel and its "Back to login" goes to `/login`, not `/admin`. | `src/pages/admin/AdminLoginPage.tsx:134`, `src/pages/auth/ForgotPassword.tsx:128` | gstack-design-review | P3 | reported |
| W1-admin-08 | `Input` error text is `text-danger` (#DC2626) on cream, about 4.5:1 at 12px (borderline). The required asterisk is the same. The canon pair for text is `danger-text-on-bg`. | `src/components/ui/Input.tsx:68`, `:53` | impeccable-audit | P2 | reported |
| W1-admin-09 | The raw Supabase error is shown verbatim. | `src/pages/admin/AdminLoginPage.tsx:60` | web-design-guidelines | P3 | reported |

## Select role (`/auth/select-role`, `src/pages/auth/SelectRole.tsx`), UNCAPTURED, from code

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-select-role-01 | One tap on a role card calls `set_user_role` immediately. There is no selected state, no confirm, and no undo, so a misclick on mobile commits the account's role. | `src/pages/auth/SelectRole.tsx:66-69`, `:33-50` | break-ui, gstack-design-review | P1 | reported |
| W1-select-role-02 | There is no straw seeker card. Hover is green `brand-50`/`brand` on both cards, and D3 assigns the seeker role straw. | `src/pages/auth/SelectRole.tsx:70`, `:92` | impeccable-audit | P1 | reported |
| W1-select-role-03 | This screen repeats sign-up's copy drift: "Post farm jobs" and "Find farm work". | `src/pages/auth/SelectRole.tsx:82`, `:104` | impeccable-critique | P1 | reported |
| W1-select-role-04 | The prompt "I am joining as..." is a bare `<p>` that labels nothing. SignUp fixed this with a `role="group"` and `aria-labelledby` (`SignUp.tsx:226`), and SelectRole did not get the fix. | `src/pages/auth/SelectRole.tsx:61-64` | web-design-guidelines | P2 | reported |
| W1-select-role-05 | While submitting, both cards only dim. There is no spinner or label change, so on a slow connection nothing confirms the tap registered. | `src/pages/auth/SelectRole.tsx:69`, `:91` | web-design-guidelines, break-ui | P2 | reported |
| W1-select-role-06 | The cards use `transition-all`, and their icons lack `aria-hidden`. | `src/pages/auth/SelectRole.tsx:70`, `:72`, `:92`, `:94` | web-design-guidelines | P3 | reported |
| W1-select-role-07 | When there is no session, the page redirects to `/login` without `state.from`, so a signed-out user who arrives mid-OAuth loses the return target. Loading and authorised states are present. | `src/pages/auth/SelectRole.tsx:25` | impeccable-audit | P3 | reported |

## Confirm email (`/auth/confirm/:type/:tokenHash`, `src/pages/auth/ConfirmEmail.tsx`), UNCAPTURED, from code

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W1-confirm-01 | The role-error state uses `ErrorState`, whose "Try again" button is `rounded-8` at 500 weight rather than pill and 700. ErrorState's `font-semibold` message is the owed 600→700 item. | `src/components/ui/ErrorState.tsx:73`, `:65` | impeccable-audit | P1 | reported |
| W1-confirm-02 | The link-error resend always sends `type: 'signup'`. An expired `invite`, `magiclink` or `email_change` link offers "Send a new verification email", which sends the wrong kind of mail or errors. | `src/pages/auth/ConfirmEmail.tsx:127`, `:164`, `:174-198` | break-ui | P2 | reported |
| W1-confirm-03 | The verifying state has no `role="status"`. Its title and label use `...` (`Verifying your email...`, `Sending...`), the resend email input lacks `spellCheck={false}`, and the `RefreshCw`, `Loader2` and `AlertCircle` icons lack `aria-hidden`. | `src/pages/auth/ConfirmEmail.tsx:214-221`, `:196`, `:180`, `:195`, `:157` | web-design-guidelines | P2 | reported |
| W1-confirm-04 | The resend submit has no hover or press state, and its input is about 42px tall. | `src/pages/auth/ConfirmEmail.tsx:193`, `:187` | impeccable-audit | P3 | reported |

---

## Cross-screen themes

- **The layout is the whole wave.** Six of the nine screens are the same `AuthLayout` (NZ panel, lime stats, 500-weight titles, no home link, mobile panel hidden). Porting concept C's `su1` door into `AuthLayout` once fixes the largest share of rows.
- **NZ-specific positioning** appears on every panel screen and in the sign-up subtitle and meta (W1-login-01, W1-signup-05).
- **Straw is absent from the wave.** Neither sign-up nor select-role has the straw selected-role state that D3 and v3.0 require.
- **Two button shapes ship side by side:** pill on hand-rolled auth buttons, `rounded-8` and 500 weight on `Button` and `ErrorState`. No auth button has a hover-to-`#14532D` plus `scale(0.97)` pair.
- **Hand-rolled inputs and errors duplicate the shared `Input`.** They skip its `aria-invalid`/`aria-describedby`. Meanwhile `Input` itself is grey and 1.5px, against the auth inputs' white and 1px.
- **The display type rule (900, ≥28px) is met nowhere in the wave.** All titles are 24px at 500.
- **Loading states lack `role="status"`** and use `...` throughout. Reduced motion freezes the spinners rather than fading them.
- **The Mail icon is brown in a green circle** on both confirmation screens.
- **Password policy differs** between sign-up (10, letter and number) and reset (8, no rule).
- **Five screens never set a document title.**

## Owed items touched

- **Satoshi italic:** not used in this wave.
- **369 font-semibold sites render 700:** touched in Login `:202`, SignUp `:246`, `:279`, `:424`, SelectRole `:75`, `:97`, ErrorState `:65`, `:47`. Every auth button and role label relies on 600 synthesising to 700.
- **Global reduced-motion rule zeroes motion:** touched by the spinners (Reset `:147`, Verify `:142`, Confirm `:216`) and the sign-up strength bar (`:371`). `src/index.css:343-351`.
- **Buttons pill vs concept C 14–16px corners:** production auth buttons are already pill. Concept C's `.su-google` is 16px and inputs 14px (`design-lab/src/signup.css:52`, `:92`), and its role doors are 22px (`:227`), off the five-step scale. Flagged, not resolved.
- **`--color-border` on cream is 1.16:1:** touched by the "or" rules (W1-login-18) and the 1px input edges on cream-ground forms. The inputs themselves are white, which mitigates this.
- **Header uses a generic leaf mark (Wave 2):** the auth wordmarks have no leaf at all (`AuthLayout.tsx:33`, `:72`). The admin login has no mark.
- **Straw gate's label check is a heuristic:** this wave has no straw to gate. Once W1-signup-01 is fixed, the text on straw must be ink or `#14532D` and its focus ring ink, so the gate needs to see it.
- **PRODUCT.md principle 1 still says Inter**, and the `AuthLayout.tsx:15-21` comment still describes Newsreader and Inter.
- **Door photography spec:** not touched. The auth door continuation in concept C is a flat fill.
- **Email clients ignore web fonts (Wave 7):** not touched.
