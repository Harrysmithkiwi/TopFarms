# Skill routing (TopFarms)

`dev-catalogue` and `design-workflow` read this file before they pick skills. Where this file
and a global skill disagree, this file wins; CLAUDE.md wins over both.

## Design work (any frontend surface)

- **`impeccable` is required** (CLAUDE.md §10). Other design skills feed into it; none replace it.
- **design-workflow Phase 1 is skipped.** The visual DNA is locked: v3.0, concept C
  (`docs/_canonical/Brand_and_Design.md`, tokens in `src/index.css`). Propose canon changes in
  DECISIONS.md; never re-extract a palette from a reference.
- **Phase 2 builds from our own components** (`src/components/ui/`, Radix, sonner, motion,
  recharts). No outside block libraries; an outside source is reference only.
- **Ban-list exceptions** (Machina ruling R3, pending Harry): the role line above the sign-up
  headline and the Lucide icon set are canon, not slop.
- **The landing page moves last and least.** The homepage direction is the operator's pick.
- **States proof:** `npm run design:states` (see `scripts/design-states.mjs` for the cut: every
  route at 1440 and 390; loading, error and empty only on routes that fetch). Long text goes
  through `break-ui` per component; reduced motion only where there is an authored moment.
- **Copy:** "Find work" and "Post a job" are the only action labels; "matched", not "sorted";
  workers never see a numeric match score.

## Gates (done = all green)

`npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build`.
Route vitest and browser runs through `~/.claude/bin/heavy`.

## Never

- `npx playwright test` with the setup project (it deletes `tests/e2e/.auth/`).
- Push, deploy edge functions, or commit `design-lab/`, `.variate/`, `.gstack/` or `public/fonts/satoshi/`.
