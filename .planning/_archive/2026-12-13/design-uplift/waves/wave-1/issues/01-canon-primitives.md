---
status: done
blocked_by: []
done_when: "npx tsc -b && npx vitest run tests/canonical-tokens.test.ts tests/radius-scale.test.ts tests/admin-login.test.tsx tests/suspended-page.test.tsx && npx vitest run && npm run design-gate"
rows: [W1-login-10, W1-login-13, W1-login-17, W1-suspended-01, W1-suspended-04, W1-admin-03, W1-admin-04, W1-admin-08, W1-confirm-01]
---

# 01: Shared Button, Input and ErrorState on canon; the rise moment

**What to build:** every screen that uses the shared primitives gets canon buttons (pill,
700, hover, press) and canon inputs (white, 1px, 46px), and the motion canon gains the one
authored moment auth pages use.

**Blocked by:** None (can start immediately).

- [ ] `Button`: `rounded-full`, `font-bold`, `transition-[color,background-color,border-color,scale] duration-150 ease-out`, `motion-safe:active:scale-[0.97]`. Variants, sizes and props unchanged.
- [ ] `Input`: `bg-surface`, 1px `border-border`, `min-h-11.5`, label `text-sm font-medium`, error text and required marker `text-danger-text-on-bg`, `pr-12` with an adornment. aria wiring unchanged.
- [ ] `ErrorState`: block button `rounded-full font-bold` with hover and press; both `font-semibold` → `font-bold`.
- [ ] `src/index.css`: `@keyframes tf-rise` (translateY 12px → 0, opacity 0 → 1) and `@keyframes tf-fade`; `.motion-rise { animation: tf-rise 480ms var(--ease-out) both }`; inside `prefers-reduced-motion: reduce`, `.motion-rise { animation: tf-fade 200ms linear both !important }`. Comments must not spell a Tailwind class literally (index.css:30).
- [ ] Full vitest green straight after (51 / 17 / 23 importing files).

## Comments
