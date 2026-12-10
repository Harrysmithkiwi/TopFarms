---
status: done
blocked_by: [01, 02]
done_when: "npx vitest run tests/oauth-buttons.test.tsx tests/auth-errors.test.ts tests/forgot-password.test.tsx && npm run design-gate && npx tsc -b"
rows: [W1-login-10, W1-login-11, W1-login-12, W1-login-13, W1-login-14, W1-login-15, W1-login-16, W1-login-17, W1-login-18, W1-forgot-01, W1-forgot-02, W1-forgot-03, W1-forgot-04, W1-forgot-05, W1-admin-07]
---

# 04: Login and forgot-password on the shared primitives

**What to build:** login and forgot-password use the shared `Input` and `Button`; a failed
login shows a plain inline message with a next step; Google reads "Continue with Google"
and says "Connecting…" while it works.

**Blocked by:** 01, 02.

- [ ] `src/lib/authErrors.ts`: maps "Invalid login credentials", "Email not confirmed" and rate-limit messages to plain sentences; unknown → generic. `tests/auth-errors.test.ts`.
- [ ] Login: inline `role="alert"` error instead of the raw toast; shared `Input` (email `spellCheck={false}`, password toggle as `endAdornment` at `right-1`); submit is `Button` full width; Google button outline with hover/press, svg `aria-hidden`, label "Continue with Google" / "Connecting to Google…"; divider `bg-divider`; `…` not `...`.
- [ ] Forgot: same input/button; sent state `role="status"`; Mail icon `text-brand` (not accent: 2.94:1); address wraps (`break-words`); icons `aria-hidden`; `usePageMeta`; "Back to login" honours router state `{ back: '/admin' }`.
- [ ] `tests/oauth-buttons.test.tsx` label updated; new `tests/forgot-password.test.tsx` for the back target and status.
- [ ] Standalone links are `inline-flex min-h-11 items-center` (links inside a sentence exempt).

## Comments
