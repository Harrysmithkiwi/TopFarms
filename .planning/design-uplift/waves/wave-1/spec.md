---
status: ready-for-agent
wave: 1
area: Auth
source: .planning/design-uplift/audit/wave-1.md
---

# Wave 1 spec: Auth on v3.0 (concept C)

## Problem Statement

A person arriving to log in or sign up sees a v2-era screen. The panel sells TopFarms as a
New Zealand product (against P2-1 and the HANDOVER rules), quotes a "5 farm sectors" figure
with no source, uses a lime outside the green ramp, and vanishes below 768px, so a phone
user gets a bare cream page with a logo that goes nowhere. Page titles are 24px at 500, so
no form has a typographic anchor. Sign-up does not show the straw selected role that D3 and
v3.0 require, and its selected label measures 4.47:1, under AA. Buttons ship in two shapes.
Field errors are not linked to their fields. Five screens leave the previous page's title
in the tab.

Three behaviour bugs sit under the paint: "Resend verification email" fails on the main
sign-up path because it needs a session that email sign-up does not have; the reset form
accepts a weaker password than sign-up allows; and a valid reset link can show "Link
expired" for a moment on a slow connection.

## Solution

Port concept C's "door, continued" (`design-lab/src/SignUpC.tsx`, `signup.css`) into the one
shared `AuthLayout`:

- A door panel (`<aside>`) on the left on wide screens and as a strip on top on phones.
  It is cream with a promise line when no role is known, straw for a seeker, and deep green
  for an employer. Once a role is known it shows the promise, "What you'll add next" (the
  real onboarding steps) and what happens after.
- The wordmark links home.
- One authored moment: the door copy rises at 480ms, staggered. Under reduced motion it is
  a 200ms opacity fade (D5).
- The page title is Satoshi 900 at −0.03em.

Shared primitives move to canon: `Button` pill and 700 with a hover and a press;
`Input` white, 1px and 46px; `ErrorState` pill and 700. The auth forms use the shared
`Input` and `Button` instead of hand-rolled copies, so field errors are linked and every
button has hover and press states.

Role selection (sign-up and select-role) becomes two role doors with the door radius. The
seeker is selected in straw-2 with an ink border and an ink focus ring; the employer in
`#E8F5EC` with a `#16A34A` border. Choosing a role continues the door on the left.

## User Stories

1. As a seeker opening sign-up from a "Find work" link, I want the screen to carry the straw door I came through, so that I know I'm in the right place.
2. As an employer opening sign-up with `?role=employer`, I want the deep-green door and a list of what onboarding will ask, so that I know the cost before I start.
3. As anyone on a phone, I want the door as a short strip above the form, so that the screen isn't a bare form with a logo.
4. As anyone on an auth screen, I want the logo to take me home, so that I'm never trapped in a form.
5. As a screen-reader user, I want the page's `<h1>` to be the first heading and the door to be a labelled `complementary` landmark, so that the order makes sense.
6. As a keyboard user, I want a 2px green focus ring at 2px offset, ink on straw and white on deep green, so that I can see where I am on every ground.
7. As a reader, I want product copy without New Zealand-specific positioning or unsourced statistics (P2-1, HANDOVER rules).
8. As a seeker choosing a role, I want the selected seeker door in straw-2 with an ink border and text that passes AA, so that the selection reads without relying on a weak green.
9. As a person choosing a role, I want each door described in plain words ("I'm looking for work / staff"), not in near-miss action labels.
10. As a person picking a role on a slow connection, I want the door I tapped to say it is saving, so that I don't tap twice.
11. As a screen-reader user on select-role, I want the two doors grouped and labelled by the prompt, as on sign-up.
12. As anyone filling a field, I want an error that is announced with the field (`aria-invalid`, `aria-describedby`), so that I know why it failed.
13. As anyone typing a long password, I want the text to stay clear of the show/hide button.
14. As a phone user, I want 46px inputs and a terms checkbox with a 44px target.
15. As someone whose login fails, I want a plain inline message with a next step next to the form, not a raw Supabase string in a toast.
16. As anyone, I want "Continue with Google" on both pages and feedback while it connects.
17. As a person with a long passphrase, I want sign-up to tell me the 72-byte limit before the server rejects it.
18. As a person setting a password, I want the strength meter to score what the policy actually asks for, and to announce its label.
19. As someone resetting a password, I want the same policy as sign-up (10 characters, a letter and a number), so that a reset can't weaken my account.
20. As someone on a slow rural connection, I want a valid reset link never to flash "Link expired" while it is still being exchanged.
21. As someone whose reset link has expired, I want a way back to log in.
22. As someone who just signed up, I want the verify page to name the address I used, and the resend button to work without a session.
23. As someone with an expired invite, magic-link or email-change link, I want the page not to send me the wrong kind of email.
24. As a screen-reader user, I want loading screens announced (`role="status"`) and the "sent" confirmation announced.
25. As anyone, I want every auth screen to set its own document title.
26. As someone sent a reset link, I want a long address to wrap rather than run off a phone screen.
27. As a suspended user, I want the same pill button as the rest of the flow; as a signed-out visitor, I want `/suspended` to send me to log in instead of telling me I'm suspended.
28. As the admin, I want the admin login to carry the wordmark, a `<main>` landmark, a 900 title, an AA-passing error, underlined links and a "forgot password" that brings me back to `/admin`.
29. As a reduced-motion user, I want no transforms on press or entrance, and a 200ms opacity fade where the page has an authored moment.

## Disposition of the 74 audit rows

Each row was opened at its `file:line` by the Wave 1 session on 2026-12-09. **Build** means
it enters a ticket. **Struck** means the row failed verification. **Deferred** means it
holds but needs a decision outside this wave. The evidence column records what the file
says now.

### Login and AuthLayout

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-login-01 | build | `AuthLayout.tsx:40` "New Zealand's agriculture job marketplace", `:43` "all 16 regions", `:52` "NZ regions covered" | 02 |
| W1-login-02 | build (remove) | `:49-62` stat row; no source for "5 Farm sectors" in the file. The door replaces the row | 02 |
| W1-login-03 | build, partly flagged | `:51,55,59` `text-brand-lite` go with the stat row. `:34` full stop: `--color-brand-lite` is a live `@theme` token (`index.css:107`) documented for dark panels, and index.css outranks the doc. Canon `Brand_and_Design.md:156` settles it: the full stop is `brand-accent` on every ground (a logotype, contrast-exempt), and the rules say "no lime" (`:39`). `brand-lite` leaves the auth surface (plan design review, 2026-12-09) | 02 |
| W1-login-04 | build | `:39` `font-serif … font-medium tracking-[-.02em]`; comment `:15-21` describes Newsreader | 02 |
| W1-login-05 | build | `:85` `text-2xl font-medium`. Title becomes `font-display text-3xl font-black` (30px). `index.css:246` maps 28 → `3xl` and 28 is not in the design-gate ramp; the 2px gap from Display M (28/31) is flagged, not tokenised | 02 |
| W1-login-06 | build | `:27-63` static slab, no door continuation | 02 |
| W1-login-07 | build | `:27` `hidden … md:flex` | 02 |
| W1-login-08 | build | `:33`, `:72` wordmarks are `<span>` | 02 |
| W1-login-09 | build | `:25` `v13-shell`; `index.css:309-312` 3px ink ring | 02 |
| W1-login-10 | build | `Login.tsx:202` `transition-opacity`, no hover; `:96` no hover or active | 01, 04 |
| W1-login-11 | build | `Login.tsx:137-151`, `:172-195` no `aria-invalid`/`aria-describedby` | 04 |
| W1-login-12 | build | `Login.tsx:185` toggle `min-w-11 right-3` vs input `pr-10` `:178` | 04 |
| W1-login-13 | build | `Login.tsx:143`, `:178` `py-2.5 text-sm` 1px | 01, 04 |
| W1-login-14 | build | `Login.tsx:74` `toast.error(result.error.message)` | 04 |
| W1-login-15 | build | `Login.tsx:95` only `disabled`; `:116` "Sign in with Google" | 04 |
| W1-login-16 | build | `:204` `Logging in...`; `:137` no `spellCheck`; `:98` svg no `aria-hidden` | 04 |
| W1-login-17 | build | `:202` `font-semibold` | 04 |
| W1-login-18 | build | `:122`, `:126` `bg-border` | 04 |
| W1-login-19 | build (remove) | `AuthLayout.tsx:30` stripe gradient | 02 |
| W1-login-20 | build | `:27` panel is a `div`; `:39` `<h2>` precedes the `<h1>` | 02 |
| W1-login-21 | **struck** | `index.css:337` sets `tabular-nums` on `body`, so the shell class at `:25` is redundant and removing it changes nothing. Prose-wide tabular figures is an app-wide question → Phase 4 | — |

### Sign up

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-signup-01 | build | `SignUp.tsx:266-269` `border-brand-900 bg-brand-50` | 03 |
| W1-signup-02 | build | `:247`, `:280` `text-brand-hover` on `bg-brand-50`: measured **4.47:1** (WCAG formula, node, this session). Label becomes ink | 03 |
| W1-signup-03 | build | `:235` `border-brand-900` | 03 |
| W1-signup-04 | build, reshaped | `:255` "Post farm jobs", `:288` "Find farm work". "Find work" on a straw door would break D3 (`design-gate.mjs:143`), so the sub-lines become descriptors: "I'm looking for staff" / "I'm looking for work" (concept C's `DOOR.k`) | 03 |
| W1-signup-05 | build | `:174` subtitle, `:65` meta "in New Zealand" | 05 |
| W1-signup-06 | build | `:303` form gated on role; panel ignores role | 02, 03 |
| W1-signup-07 | build | `:384-389` native box `mt-0.5` | 05 |
| W1-signup-08 | build (red test first) | `:20-24` no max | 05 |
| W1-signup-09 | build | `:44` uppercase scored; `:371` `transition-all` on width; `:375` no `aria-live` | 05 |
| W1-signup-10 | build | `:233`, `:266` `transition-all`, `text-left` with centred content | 03 |
| W1-signup-11 | build | `:203` "Sign in with Google" | 05 |
| W1-signup-12 | build | `:239`, `:272` icons without `aria-hidden` (lucide-react 0.487 sets none by default: `dist/esm/defaultAttributes.js` has no `aria-hidden`) | 03 |
| W1-signup-13 | build | `:313-327`, `:339-362`, `:424`, `:426` | 05 |
| W1-signup-14 | build | `:397`, `:407` `target="_blank"` with no warning | 05 |

### Forgot password

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-forgot-01 | build, reshaped | `ForgotPassword.tsx:58` `text-warn-text-on-bg` in `bg-brand-50`. The fix is `text-brand` (#15803D, 4.47:1 on `#E8F5EC`), **not** the accent: `#16A34A` on `#E8F5EC` measures 2.94:1, under the 3:1 non-text floor | 04 |
| W1-forgot-02 | build | `:65-67` inline address, no wrap | 04 |
| W1-forgot-03 | build | no `usePageMeta` in ForgotPassword, ResetPassword, VerifyEmail, Suspended, SelectRole, ConfirmEmail (read in full) | 04, 06, 03 |
| W1-forgot-04 | build | `:106-115`, `:122`, `:124`, `:79`, `:58` | 04 |
| W1-forgot-05 | build | `:49-52` static swap | 04 |

### Reset password

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-reset-01 | build (red test first) | `ResetPassword.tsx:15` `min(8)` vs `SignUp.tsx:20-24` | 06 |
| W1-reset-02 | build (red test first) | `:73-81` timer starts at mount, independent of the session read at `:59` | 06 |
| W1-reset-03 | build | `:144-151` no `role="status"`, `...`; `index.css:343-351` | 06 |
| W1-reset-04 | build | `:122` no `aria-hidden`; `:116-137` no way to login | 06 |
| W1-reset-05 | build | `:170-193`, `:205-228`, `:235-237` | 06 |

### Verify email

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-verify-01 | build (red test first) | `VerifyEmail.tsx:108-117` email only from `getSession()` | 06 (SignUp half in 05) |
| W1-verify-02 | build, reshaped | `:159` as forgot-01; icon becomes `text-brand` | 06 |
| W1-verify-03 | build | `:166` "your email address"; `SignUp.tsx:150` knows it | 05, 06 |
| W1-verify-04 | build | `:140-146`, `:181` | 06 |
| W1-verify-05 | build | `:179` | 06 |

### Suspended

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-suspended-01 | build | `Button.tsx:35` `rounded-8 font-medium`, `:20-22` | 01 |
| W1-suspended-02 | build | `Suspended.tsx:21-57` no session check | 06 |
| W1-suspended-03 | build | `:41` `text-base` | 06 |
| W1-suspended-04 | build | `Button.tsx:35` `transition-colors`, no press | 01 |

### Admin login

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-admin-01 | build | `AdminLoginPage.tsx:115-119` `color: var(--color-danger)` on danger-bg | 07 |
| W1-admin-02 | build | `:75-77` `font-display text-2xl font-medium` | 07 |
| W1-admin-03 | build | `Input.tsx:30` `bg-surface-2 … border-[1.5px]`. **Settled by D4** ("cards and inputs stay white"); the Brand doc's surface-2 row ("inputs at rest") is the stale side and is corrected | 01, 08 |
| W1-admin-04 | build | `Button.tsx:35` | 01 |
| W1-admin-05 | build | `:66-81` no mark, root `div` | 07 |
| W1-admin-06 | build | `:134-139` no underline | 07 |
| W1-admin-07 | build | `:134` → `/forgot-password`; `ForgotPassword.tsx:128` back to `/login` | 04, 07 |
| W1-admin-08 | build, reclassified P3 | `Input.tsx:68`, `:53` `text-danger`: measured **4.54:1** on cream, so it passes AA. A canon-pair row (text uses `danger-text-on-bg`), not a contrast failure | 01 |
| W1-admin-09 | build | `:60` raw message | 07 |

### Select role

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-select-role-01 | **deferred** (product decision) | `SelectRole.tsx:66-69` one tap commits. `tests/select-role.test.tsx:116-119` pins one tap → one RPC. Adding a confirm step changes the funnel; question for the operator in the handoff | — |
| W1-select-role-02 | build | `:70`, `:92` green hover on both | 03 |
| W1-select-role-03 | build | `:82`, `:104` | 03 |
| W1-select-role-04 | build | `:61-64` bare `<p>` | 03 |
| W1-select-role-05 | build | `:69`, `:91` dim only | 03 |
| W1-select-role-06 | build | `:70`, `:72`, `:92`, `:94` | 03 |
| W1-select-role-07 | build | `:25` `<Navigate to="/login" replace />` without `state` | 03 |

### Confirm email

| ID | Disposition | Evidence | Ticket |
|---|---|---|---|
| W1-confirm-01 | build | `ErrorState.tsx:73` `rounded-8 … font-medium`, `:65` `font-semibold` | 01 |
| W1-confirm-02 | build (red test first) | `ConfirmEmail.tsx:127` always `type: 'signup'`; `:164`, `:174-198` | 06 |
| W1-confirm-03 | build | `:214-221`, `:196`, `:180`, `:195`, `:157` | 06 |
| W1-confirm-04 | build | `:193`, `:187` | 06 |

Totals: 74 rows. 72 build (2 reshaped by measured contrast, 1 reshaped by D3, 1 partly
flagged), 1 struck (login-21), 1 deferred (select-role-01).

## Implementation Decisions

- **AuthLayout takes an optional role** (`'seeker' | 'employer' | null`, default null). The
  door's colour, promise and next steps come from one data table inside the layout, copied
  from concept C's `DOOR` and checked against the onboarding `STEP_LABELS`. Sign-up passes
  the selected role, select-role passes the role being saved, every other screen passes
  nothing.
- **Door copy, no role:** "The right people. The right farm." Seeker: "I'm looking for
  work" / "Build your profile now and apply the day a farm posts." Employer: "I'm looking
  for staff" / "Post the job free and meet people whose experience fits your farm." No
  statistics, no region count, no country.
- **Door shape:** full-bleed panel as in concept C (`.su1-door` has no radius). The door
  radius goes on the **role doors** (sign-up and select-role), which is where concept C puts
  it (`.su-gate-door`, 22px → `rounded-door`). Canon `:131` and D4 permit it on the panel;
  concept C does not use it there, so the panel stays full-bleed. Settled, not flagged.
- **Door data:** only concept C's `k`, `promise`, `next` and `after` are copied. Its `submit`
  and `other.label` strings ("Create a profile", "Post a job" as a switch) are not: they are
  near-miss or misused action labels. The employer list keeps onboarding's "Preview" step
  (`EmployerOnboarding.tsx:20-28`), which concept C dropped.
- **Titles:** "Create your account" on sign-up whatever the role; existing titles elsewhere.
- **Rise runs on mount only.** A role change does not re-key the door body: it swaps copy
  with no transform, and the background changes in 240ms. One authored moment per page.
- **Phone strip:** below `md` the door shows the wordmark, the `k` line (700, when a role is
  known) and the promise at `text-3xl` (30px, ≥28 floor). The `<h1>` and first field must sit
  above 844px at 390 wide (checked in the after screenshots).
- **Focus:** the auth shell drops `v13-shell`, so the global 2px `#15803D` ring at 2px
  offset applies. The straw door and the seeker role door set an ink ring; the green door
  sets white. No `outline-none` anywhere (the Tailwind v4 trap).
- **Type:** titles are `font-display text-3xl font-black tracking-[-0.03em]` (30px; Display M
  is 28/31, not in the gate ramp; `index.css:246` already rules 28 → `3xl`). The door promise
  is Display L, `clamp(30px, 3.6vw, 52px)` / 1.02 at 900. `font-display` stays on title lines
  so the display-face ratchet still sees them.
- **Motion:** one new keyframe pair in `index.css` (`rise`: 12px up + fade, 480ms
  `--ease-out`, staggered by an inline `animation-delay`), applied only to the door body.
  Under `prefers-reduced-motion` the class swaps to a 200ms opacity fade with `!important`
  and a class selector, which outranks the global `*` rule. Presses are
  `motion-safe:active:scale-[0.97]`, so reduced motion gets no transform. The global rule is
  untouched (Phase 4).
- **Shared Button:** `rounded-full`, `font-bold`, `transition-[color,background-color,border-color,scale]`
  `duration-150 ease-out`, `motion-safe:active:scale-[0.97]`. Sizes, variants and props
  unchanged. Pill is canon (`Brand_and_Design.md:149`, "all pill"); concept C's 14–16px
  corners lose to canon. Settled. Blast radius: 51 importing files.
- **Shared Input:** `bg-surface` (white, D4), 1px `border-border`, `min-h-11.5` (46px), label
  14px/500, error and required marker `text-danger-text-on-bg`. `pr-12` with an adornment.
  Blast radius: 17 files.
- **Shared ErrorState:** button pill and 700; message 700. Blast radius: 23 files.
- **Role doors** live in `src/pages/auth/RoleDoors.tsx`, the only path besides AuthLayout
  where `rounded-door` is legal (`tests/radius-scale.test.ts:72-73`). Seeker: white →
  hover `straw-2`; selected `bg-straw-2 border-text`, ink ring. Employer: white → hover
  `brand-50`; selected `bg-brand-50 border-brand-accent`. Text is ink on both. Hover and selected share
  a fill, so selected also shows a check icon and a 2px border.
- **Select-role failure:** an inline `role="alert"` beside the doors, both doors re-enabled,
  the door panel back to no role. Standalone links (forgot, back to login, the switch line,
  admin links) are `inline-flex min-h-11 items-center`; links inside a sentence are exempt. Accessible
  names keep "Seeker" / "Employer" (vitest and e2e select on them).
- **Password policy** moves to one module used by sign-up and reset: 10+ characters, a
  letter, a number, at most 72 bytes (UTF-8). The strength meter scores length ≥10, a
  letter, a number, length ≥14; animates `transform: scaleX`, not width; its label is
  `aria-live="polite"`.
- **Auth error copy:** one small map from known Supabase messages ("Invalid login
  credentials", "Email not confirmed", rate limit) to plain sentences with a next step;
  unknown messages fall back to a generic line. Login and admin login show it inline as
  `role="alert"`; sign-up keeps its persistent toast (pinned by
  `tests/signup-toast-persistence.test.tsx`).
- **Verify:** sign-up passes the email in router state. Verify names it, resends with it (or
  the session's), and when neither exists shows an email field, as ConfirmEmail does.
- **Reset timeout:** the 5s grace starts only after the session read resolves with no
  session; the read awaits supabase-js's URL exchange, so a slow valid link no longer flashes
  the error.
- **Confirm resend:** `signup`/`email` links resend `signup`; `email_change` resends
  `email_change`; `invite`/`magiclink` offer "Back to login" only (no `resend` type exists
  for them).
- **Suspended:** loading → skeleton; no session → `/login`; otherwise unchanged.
- **Admin login:** the forgot link carries router state `{ back: '/admin' }`, and
  ForgotPassword's "Back to login" honours it. Admin login does not use the door radius (not
  an allowlisted path).

## Testing Decisions

- A good test drives the page as a user does (roles, labels, text) and asserts what they
  see or what the page calls. No class-name assertions except the gates that exist for that.
- Prior art: `tests/oauth-buttons.test.tsx`, `tests/select-role.test.tsx`,
  `tests/verify-email-routing.test.tsx`, `tests/confirm-email-routing.test.tsx`,
  `tests/suspended-page.test.tsx`, `tests/admin-login.test.tsx`.
- New: `tests/auth-layout.test.tsx` (door landmark, home link, no "New Zealand", heading
  order, role copy) and `tests/password-policy.test.ts` (72-byte cap, reset parity).
- Behaviour bugs go red first: reset policy, reset timeout, verify resend without a session,
  confirm resend type, signup 72 bytes.
- Visual "red" is a gate: `npm run design-gate` (straw rule), `tests/radius-scale.test.ts`,
  `tests/display-face-floor.test.ts` (pins lowered only for sites that now comply and still
  carry `font-display`), `node scripts/contrast.mjs`.
- Deliberate test edits: `oauth-buttons.test.tsx` (Google label), `select-role.test.tsx`
  only if the accessible name moves, `suspended-page.test.tsx` mock unchanged (already has a
  session), and `tests/e2e/signup-flow.spec.ts`'s `/Seeker Find farm work/` selector
  (cannot be run here: it creates a prod user; marked unverified).

## Out of Scope

- select-role-01's confirm step (deferred to the operator).
- The global reduced-motion rule and app-wide `tabular-nums` on prose (Phase 4).
- `usePageMeta`'s default title "TopFarms — NZ Agricultural Jobs" (`src/lib/usePageMeta.ts:3`):
  outside Wave 1's paths, handed to Wave 2 under P2-1. It gets worse meanwhile: the hook
  restores that title on unmount, and Wave 1 adds the hook to six more screens.
- The logo mark (open operator question, Wave 2). Auth uses the shipped leaf lockup.
- ShellNav's wordmark weight and Button size steps (lg 54 / md 44 / sm 36).
- Door photography (Wave 2).

## Further Notes

Owed items touched: 600 → 700 on every Wave 1 site; D5's 200ms reduced-motion fade for the
one authored moment; no h3s exist in Wave 1; pill vs concept C corners settled by canon `:149`; door radius
on role doors, panel full-bleed (settled); straw selected role (D3) built.

## Plan design review (2026-12-09)

`/gstack-plan-design-review`, run non-interactively by a subagent before any code: 8/10
overall. Ten defects reported; all ten folded in above (door data subset, titles, Preview
step, rise on mount only, phone strip size, select-role error state, selected marker, 44px
standalone links, after screenshots, the usePageMeta note). Its canon findings also folded:
the logo full stop is `brand-accent`, and the pill and panel-radius "flags" were already
settled by canon `:149` and `:131`.
