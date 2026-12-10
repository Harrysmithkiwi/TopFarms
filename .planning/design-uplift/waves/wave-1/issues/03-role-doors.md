---
status: done
blocked_by: [02]
done_when: "npx vitest run tests/select-role.test.tsx tests/signup-role-preselect.test.tsx tests/signup-toast-persistence.test.tsx tests/radius-scale.test.ts && npm run design-gate && npx tsc -b"
rows: [W1-signup-01, W1-signup-02, W1-signup-03, W1-signup-04, W1-signup-06, W1-signup-10, W1-signup-12, W1-select-role-02, W1-select-role-03, W1-select-role-04, W1-select-role-05, W1-select-role-06, W1-select-role-07, W1-forgot-03]
---

# 03: Role doors on sign-up and select-role

**What to build:** choosing a role shows two role doors. The seeker door selects in straw-2
with an ink border and ink focus ring; the employer door in `#E8F5EC` with a `#16A34A`
border. The choice continues the door panel on the left.

**Blocked by:** 02.

- [ ] `src/pages/auth/RoleDoors.tsx` (allowlisted for `rounded-door`): `role="group"` labelled by its prompt, two `aria-pressed` buttons, `rounded-door`, ink text, descriptors "I'm looking for staff" / "I'm looking for work", titles "Employer" / "Seeker", icons `aria-hidden`, no `transition-all`, no dead `text-left`, press scale under `motion-safe`.
- [ ] No "Find work" / "Post a job" text on or within 4 lines of a straw class (D3 gate); plant one and watch `npm run design-gate` fail, then remove it.
- [ ] SignUp uses it and passes `selectedRole` to `AuthLayout`.
- [ ] SelectRole uses it; a tap still commits at once (select-role-01 deferred); the tapped door shows "Saving…" and both are disabled; door panel shows the tapped role; `usePageMeta`; signed-out redirect carries `state.from`.
- [ ] Selected door also shows a check icon and a 2px border (hover shares its fill).
- [ ] SelectRole failure: inline `role="alert"`, doors re-enabled, panel back to no role; a test for it.
- [ ] Sign-up `<h1>` is "Create your account" for every role.
- [ ] Existing tests pass unchanged (accessible names keep "Seeker"/"Employer").

## Comments
