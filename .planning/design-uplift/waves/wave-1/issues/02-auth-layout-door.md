---
status: done
blocked_by: [01]
done_when: "npx vitest run tests/auth-layout.test.tsx tests/radius-scale.test.ts tests/display-face-floor.test.ts && npm run design-gate && npx tsc -b"
rows: [W1-login-01, W1-login-02, W1-login-03, W1-login-04, W1-login-05, W1-login-06, W1-login-07, W1-login-08, W1-login-09, W1-login-19, W1-login-20]
---

# 02: AuthLayout becomes concept C's door, continued

**What to build:** every auth screen shows a door panel (an `<aside>`) beside the form on
wide screens and as a strip above it on phones. It is cream with "The right people. The
right farm." when no role is known, straw for a seeker, deep green for an employer; with a
role it lists the real onboarding steps. The wordmark links home. The page title is 900.

**Blocked by:** 01.

- [ ] Optional `role` prop (`'seeker' | 'employer' | null`); `data-role` on the root; door data copies only `k`, `promise`, `next`, `after` from concept C's `DOOR` (`design-lab/src/signup-data.ts`); employer `next` keeps onboarding's Preview step.
- [ ] No "New Zealand", "NZ", region count, sector count or stat row; no stripe texture; no `text-brand-lite`; the logo full stop is `text-brand-accent` on every ground (canon `:156`).
- [ ] Wordmark: leaf + "TopFarms" + full stop, a `Link` to `/`, `aria-label="TopFarms home"`, min 44px tall.
- [ ] Door is `<aside aria-label=…>`; the promise is a `<p>`, so the page `<h1>` is the first heading. Title: `font-display text-3xl font-black tracking-[-0.03em]`.
- [ ] Focus: `v13-shell`/`v13-dark` removed; ink ring inside the straw door, white inside the green door; no `outline-none`.
- [ ] Door body uses `.motion-rise` with staggered delays, on mount only: a role change never re-keys it (no second rise); background colour transition 240ms.
- [ ] Below `md` the door is a short strip: wordmark, `k` line when a role is known, promise at `text-3xl`; "What you'll add next" hidden.
- [ ] New `tests/auth-layout.test.tsx`: complementary landmark, home link, no `/New Zealand|NZ /`, `h1` is the first heading, seeker/employer promise copy, no "16"/"5" stats.
- [ ] `tests/display-face-floor.test.ts` pins lowered by exactly the AuthLayout sites that now comply (count printed before and after).

## Comments
