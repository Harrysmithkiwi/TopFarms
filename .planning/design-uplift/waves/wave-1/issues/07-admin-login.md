---
status: done
blocked_by: [01, 04]
done_when: "npx vitest run tests/admin-login.test.tsx && npm run design-gate && npx tsc -b && node scripts/contrast.mjs"
rows: [W1-admin-01, W1-admin-02, W1-admin-05, W1-admin-06, W1-admin-07, W1-admin-09]
---

# 07: Admin login on canon

**What to build:** the admin sign-in carries the wordmark, a `<main>` landmark, a 900 title,
an AA error, underlined links, a plain error message, and a "forgot password" that comes
back to `/admin`.

**Blocked by:** 01, 04.

- [ ] Root `<main>`; wordmark (shared with AuthLayout); title `font-display text-3xl font-black tracking-[-0.03em]`.
- [ ] Error `bg-danger-bg text-danger-text-on-bg border-danger` via classes, not inline styles; message from `authErrors`.
- [ ] Links `text-brand underline`; forgot link passes `state={{ back: '/admin' }}`.
- [ ] No door radius (not an allowlisted path).
- [ ] Standalone links are `inline-flex min-h-11 items-center` (links inside a sentence exempt).

## Comments
