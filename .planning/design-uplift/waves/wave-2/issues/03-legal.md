---
status: done
blocked_by: [01]
done_when: "npx tsc -b && npx vitest run tests/legal-pages.test.tsx && npx vitest run && npm run design-gate && node scripts/contrast.mjs"
rows: [W2-legal-01, W2-legal-02, W2-legal-03, W2-legal-04, W2-legal-05, W2-legal-07]
---

# 03: Terms §5 and Privacy match pricing v3

**What to build:** the Terms and Privacy policy describe free listings and a placement fee invoiced through Stripe, exactly as ruled in P3-4.

**Blocked by:** 01.

- [ ] Terms §5 replaced verbatim with `legal-draft.md` §Terms (three paragraphs + the exclusions list). Keep the `/pricing` link on "pricing page".
- [ ] Privacy two lines verbatim (`Privacy.tsx:34`, `:51`).
- [ ] "Last updated" → "11 December 2026" on both. Titles sentence case: "Privacy policy", "Terms of service" (h1 and `usePageMeta` title).
- [ ] Terms meta drops "the New Zealand agricultural recruitment marketplace" ("The terms that govern use of TopFarms."). Privacy meta unchanged (Privacy Act is a fact). No other legal body text changes.
- [ ] `LegalLayout`: h1 via `Display` (900 now); h2s `font-bold` (700, under the floor), no `font-serif`; body `text-text`, "Last updated" `text-text-muted`; no alpha ink.
- [ ] New `tests/legal-pages.test.tsx`: §5 sentences present, "listing fees are non-refundable" and "listing payments" absent, both Privacy lines present, dates.

## Comments

**2026-12-11, built.** Terms §5, the two Privacy lines, both titles and both dates now match
`legal-draft.md`. Changed: `src/pages/legal/Terms.tsx`, `src/pages/legal/Privacy.tsx`,
`src/pages/legal/LegalLayout.tsx`, new `tests/legal-pages.test.tsx` (12 tests). The nine ruled
strings in the test were copied from the draft, and a check confirmed all nine appear in the
test source character for character, so the draft stays the source of truth.

Gates: `npx tsc -b` 0, `npx vitest run tests/legal-pages.test.tsx` 0 (12 passed),
`npm run design-gate` 0 (11 against pin 11), `node scripts/contrast.mjs` 0 (0 text pairs
failing). `npx vitest run` is RED at exit 1, and `done_when` stops there.

**The full-suite failure needs routing.** 159 of 160 files pass. The one failure is
`tests/stage3a-routes.test.tsx:78`, which expects `$200-800` with a hyphen while
`src/pages/Pricing.tsx:47` now reads `$200–800` with an en dash. Both files are modified in the
working tree and neither is this ticket's. The spec's testing decisions name
`marketing-v12-port` as the pricing-pin owner, so this second pin in `stage3a-routes` may have
been missed. Two identical runs gave the same single failure. `tests/legal-pages.test.tsx` passed
in both.

Carried for the wave, none of it this ticket's files:

- `tests/display-face-floor.test.ts` off-weight is now 27 against a pin of 28. Dropping
  `font-serif` from the legal h2s took `LegalLayout` out of the display-site set, so the pin can
  fall to 27 when whoever owns that file next touches it.
- "11 December 2026" is a literal in both pages and must match the day the wave is pushed.
- `tests/stage3a-routes.test.tsx:55` passes "Privacy Policy" to `LegalLayout` as a fixture prop.
  It pins nothing on the page and still passes, so it was left alone.
- `Terms.tsx` §3 still reads "consistent with our Privacy Policy", and `SignUp.tsx` lines 312
  and 322 still read "Terms of Service" and "Privacy Policy". Both are body text outside this
  ticket's scope.
- `text-text` and `text-text-muted` on `bg` are already in `contrast.mjs` at 15.28 and 8.49, so
  the swap off alpha ink rests on a measured pair.
- `[&_p]:text-text/85` was deleted rather than retokenised. It duplicated the ink the wrapper
  already sets, and no rule in `src/index.css` colours a bare `p`, so the paragraphs inherit
  `text-text`.
- The six row checkboxes above are left unticked for the wave owner.
