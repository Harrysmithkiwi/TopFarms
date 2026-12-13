---
status: done
blocked_by: [03, 04]
done_when: "npx vitest run tests/password-policy.test.ts tests/signup-toast-persistence.test.tsx tests/signup-role-preselect.test.tsx tests/oauth-buttons.test.tsx && npm run design-gate && npx tsc -b"
rows: [W1-signup-05, W1-signup-07, W1-signup-08, W1-signup-09, W1-signup-11, W1-signup-13, W1-signup-14, W1-verify-03]
---

# 05: Sign-up form, password policy and P2-1 copy

**What to build:** sign-up's form uses the shared primitives, enforces a 72-byte cap before
the server does, scores strength by the real policy, gives the terms box a 44px target,
and carries no New Zealand positioning.

**Blocked by:** 03, 04.

- [ ] `src/lib/passwordPolicy.ts`: one zod schema (10+, letter, number, ≤72 UTF-8 bytes) and the strength function. `tests/password-policy.test.ts` written red first for the 72-byte cap.
- [ ] Meter: length ≥10, letter, number, length ≥14; `transform: scaleX` with `origin-left`; label `aria-live="polite"`.
- [ ] Terms: 22px box inside a 44px label target; error linked; links say "(opens in a new tab)" to screen readers.
- [ ] Subtitle and meta without "New Zealand"; Google "Continue with Google"; submit stays "Create account".
- [ ] On success navigate to `/auth/verify` with `state: { email }`.
- [ ] `tests/e2e/signup-flow.spec.ts` role selector updated (cannot run: creates a prod user; unverified).

## Comments
