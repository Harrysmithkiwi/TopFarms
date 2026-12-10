---
status: done
blocked_by: [01, 02, 03, 04, 05, 06, 07]
done_when: "npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build"
rows: [W1-admin-03]
---

# 08: Ratchets, canon housekeeping and the full gate

**What to build:** the gates record the wave's gains and the canon stops contradicting
itself about inputs.

**Blocked by:** 01–07.

- [ ] `tests/display-face-floor.test.ts` pins at the new counts (printed before and after; only compliant sites still carrying `font-display`).
- [ ] `docs/_canonical/Brand_and_Design.md` surface-2 row: drop "inputs at rest" (D4 settles inputs as white).
- [ ] Stale comments in the wave files (Newsreader/Inter/Archivo, v13-shell) removed.
- [ ] `scripts/contrast.mjs`: add the pairs this wave uses (`brand` icon on `brand-50`, info; `brand-hover` on `brand-50`, info record of the 4.47 fail; `danger-text-on-bg` on `bg`, text) and regenerate `docs/design/contrast.md`.
- [ ] After screenshots at 390 and 1440 for every capturable screen and the three door states, into `audit/shots/wave-1/after/`; `<h1>` and first field above 844px at 390.
- [ ] Full gate green fresh.

## Comments
