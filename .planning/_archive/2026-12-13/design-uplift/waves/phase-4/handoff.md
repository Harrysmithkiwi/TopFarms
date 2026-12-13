# Phase 4 · Consistency and close: handoff

**Step:** GOAL.md step 7. Floor: `audit/phase-4.md`, the whole-app impeccable audit (P0 4, P1 14, P2 28 at the start). Three tickets (J board and Home, K portals and shell, L Waves 1–2 re-pass), plus my own P0 fixes and follow-ups.

**Sources** (per `research/design-sources-plan.md`, §Phase 4): impeccable `audit` with ibelick's evidence-first rule (every row carries `file:line`); the aiforui.dev polish order (P0 → P1 → P2); Emil `learn-taste` for the rules (proposed, see below); concept C remains the landing reference, and Awwwards was skipped.

## P0s: all four closed, each held by a check watched failing first
- **`font-semibold`, 50 sites → 0.** Now `font-bold`, the weight it actually rendered at. New ratchet "canon weights" in `tests/craft-ratchet.test.ts`.
- **Bare `rounded`, 8 → 0.** `tests/radius-scale.test.ts` gains a `BARE` pattern; the old regex only caught suffixed classes.
- **`transition-all`, 1 → 0.** SearchJobCard names its properties, keeps the fade under reduced motion, and its collapsed panel is `inert` (S1). Pin 1→0.
- **44px targets:** Save search, Show all regions, the saved-searches trigger, See the full breakdown, Resend code and the filter pills (J, K).

## Wave 2 carried items: closed
- **Stale board copy:** "Why is the board quiet?" shows only when the featured-roles fetch loaded and returned 0 (M1).
- **Sector links that found nothing:** `sector` is now a registered filter, with a pill, Clear all, saved-search support and an honest filtered-empty message. Every Home sector link sends a real `jobs.sector` value. Horticulture, viticulture and forestry route to `sector=other`, because the CHECK constraint has no such values (see Backend gaps).

## P1s closed
S2 (no "0 jobs found" over an error), S3 (counts use the total, not the page), S4 (card tabs are a real tablist), S5 (the seeker's real skills shown), E1 (AI summary at AA), AD1 (staging name no longer spills), AD2 (no fake zeros), AD3 (admin tables scroll inside a labelled region with edge cues), AD4 (capture fixture answers RPCs in their real shape, so empty states are true), SH5 (avatar menu: Escape, focus return, closes on blur). M2/M3 are above.

## Waves 1–2 re-pass (L)
- "Sign in" everywhere (it was "Log in", against "Sign out" since Wave 5). Also Nav, authErrors and the walk script (mine).
- "scored" → "matched" on For employers and Pricing.
- The For employers close leads with "Post a job".
- Every auth submit has its four states inline (`Button pending`, inline alerts).
- V12Kit's `Btn` is built on `buttonClasses()`.
- ForEmployers and Pricing heroes get the one authored rise.
- Terms: inline styles removed.

## Ratchets lowered to the real values
- design-gate `--max 9 → 0` (MatchCircle sizes now on the ramp).
- Display-face floor pins 2/6/21 → 0/0/0 (AppErrorBoundary h1 is Display M, weight 900).

## Follow-ups (mine)
- Saved-searches page summary shows the sector label.
- SearchHero is seeded from `?q=`.
- ProfileDrawer's suspend copy says "sign in".

## Deferred, with reasons
- SH3: 273 `text-[N]` literals across the repo. Design-gate only checks literals off the ramp; this is a sweep for its own commit.
- S8: the native sort `<select>` stays, as the better phone control.
- M5: the white bands on Home and For employers. Concept C itself uses them, so the canon's "cream on every surface" wording needs amending, not the pages. This is a canon decision for Harry; logged.
- V12Kit `Container` is 1120px against the canon's 1280. A landing value against canon, flagged per CLAUDE.md §10.
- DocumentUploader's "click to select" copy and SearchHero's "All Regions" are pinned by tests. Change the copy and its test together.
- SignUp's native terms checkbox: the Checkbox primitive has no `aria-invalid` and accepts only a string label.

## Backend gaps
- `jobs.sector` CHECK (migration 013) has no horticulture, viticulture or forestry value; `ROLE_TYPES` lacks orchard, vineyard and forestry roles.
- Earlier gaps from Waves 5–6 stand (see their handoffs).

## Critique (whole app, impeccable) · P0 = 0
Re-checked after the fixes: no P0 remains. The four P0 classes are now enforced by gates at zero. A fresh capture shows no crashing empty state, and no numeric match score on any seeker path (code-checked; the captured accounts have no matches). P1s still open: none from the audit list; S7 and S8 are partial (above). P2s not listed above are in `audit/phase-4.md`.

## Retro and taste rules
- `retro.md`: what went well and badly, and what to carry.
- `taste-rules-proposed.md`: five rules from Harry's own rulings. Per `learn-taste`, they are written to canon only once he approves.

## Motion
- Removed: SearchJobCard `transition-all`.
- Added: the hero rise on For employers and Pricing (`.motion-rise`, 0/50/90ms, the existing canon moment).

## Evidence
- Gate `p4`: tsc, lint, design-gate (`--max 0`), contrast, vitest and build all exit 0 (`GATE exit=0`).
- `design:states`: 136 shots, in `shots/after/phase-4/`.
- New tests: `p4-J-*` (3 files), `p4-K-*` (3), `p4-L-marketing-auth`, all watched failing on the old code.
