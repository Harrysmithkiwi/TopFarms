---
status: done
blocked_by: [05]
done_when: "npx vitest run tests/reset-password.test.tsx tests/verify-email-routing.test.tsx tests/confirm-email-routing.test.tsx tests/suspended-page.test.tsx && npm run design-gate && npx tsc -b"
rows: [W1-reset-01, W1-reset-02, W1-reset-03, W1-reset-04, W1-reset-05, W1-verify-01, W1-verify-02, W1-verify-03, W1-verify-04, W1-verify-05, W1-confirm-02, W1-confirm-03, W1-confirm-04, W1-suspended-02, W1-suspended-03, W1-forgot-03]
---

# 06: Reset, verify, confirm and suspended: the behaviour fixes and states

**What to build:** reset uses sign-up's password policy and never flashes "Link expired" on
a slow valid link; verify names the address and resends without a session; confirm resends
the right kind of email; suspended sends a signed-out visitor to log in; every loading state
is announced.

**Blocked by:** 05.

- [ ] Red first, each in its own test: reset rejects a 9-character password; reset does not show "Link expired" while the session read is pending; verify resend works with `state.email` and no session; confirm `email_change` resends `email_change` and `invite` offers no resend.
- [ ] Reset: grace timer starts after `getSession()` resolves empty; `Loader2` in a `role="status"`; `…`; expired state has "Back to login"; shared Input/Button.
- [ ] Verify: names the address; email field when none is known; Mail icon `text-brand`; processing `role="status"`; icons `aria-hidden`.
- [ ] Confirm: `role="status"` on verifying; `spellCheck={false}`; shared Input/Button; icons `aria-hidden`.
- [ ] Suspended: loading → skeleton, no session → `/login`; `text-sm`.
- [ ] `usePageMeta` on Reset, Verify, Confirm, Suspended.
- [ ] Standalone links are `inline-flex min-h-11 items-center` (links inside a sentence exempt).

## Comments
