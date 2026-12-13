---
status: done
blocked_by: [01, 02, 03, 04, 05, 06]
done_when: "npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build"
rows: []
---

# 07: Ratchets and gates hold the wave

**What to build:** the gates catch a regression of what this wave fixed.

**Blocked by:** 01–06.

- [ ] `craft-ratchet` `transition-all` pin lowered to the new count (measure; never raise).
- [ ] `display-face-floor` pins at the new counts.
- [ ] `contrast.mjs`: cream-ground pairs present (`text-muted`/`text-subtle` on `bg` as text; `border` on `bg` noted as non-text). Watch it fail on a planted bad pair, then remove the plant.
- [ ] `design-gate`: plant a hex literal in a wave file, watch exit non-zero, remove.
- [ ] Full gate fresh, every exit code recorded.

## Comments
- 2026-12-11 orchestrator: done. buttonClasses moved to `src/components/ui/buttonClasses.ts` (react-refresh lint error); SearchHero pills white focus ring; stage3a pricing pin → "$200–800 + GST"; Pricing "ordered by fit" → "Applicants matched to the job"; ForEmployers close "See pricing" → Btn outline (was 4.47:1 TextLink); SignUp legal links sentence case; design-gate --max 11→9; display-face-floor off-weight 28→26 (watched red at 25); craft-ratchet 32→28 (ticket 05). Planted hex → design-gate exit 2; planted text-muted #b0b0b0 → contrast exit 1; both clean → 0. Full gate: tsc 0, lint 0 (45 warnings), design-gate 0, contrast 0, vitest 160 files/1436 passed, build 0.
