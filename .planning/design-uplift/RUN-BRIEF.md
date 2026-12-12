> **Superseded where it conflicts by DECISIONS P4-0; see GOAL.md.**

# Autonomous run brief — Phases 3 and 4 (operator, 2026-12-09)

Every wave session starts from this file plus the previous wave's `waves/wave-N/handoff.md`
(Wave 1: `audit/wave-1.md`). The authorisation itself is DECISIONS.md **P2-0**; rulings since
are P2-1 onward. This file is the procedure.

## Read first
1. `HANDOVER.md` (rules, gates, status log) · 2. `DECISIONS.md` (D1–D6, D2a, P1-*, P2-*;
settled) · 3. CLAUDE.md §3, §4, §9, §10 · 4. `docs/DOCUMENTATION.md` · 5.
`docs/_canonical/Brand_and_Design.md` + `src/index.css` · 6. `design-lab/src/concept-c.css`,
`ConceptC.tsx`, `SignUpC.tsx` (local only, never committed) · 7. `audit/wave-N.md` ·
8. `docs/agents/issue-tracker.md`.

## Stop and ask only when (P2-0)
Wave 2 reaches the homepage direction · a new dependency · a gate still red after
`/diagnosing-bugs` · a decision not in DECISIONS.md. Grilling discipline: you get the facts,
the operator decides; one question in prose with a recommendation. Closing messages stand
alone (Remote Control).

## Per wave
1. **Spec** (`/to-spec`, no interview): `audit/wave-N.md` + relevant DECISIONS + owed items →
   `waves/wave-N/spec.md`. Verify each audit row at `file:line` before it enters the spec; a
   row that fails is struck.
2. **Tickets** (`/to-tickets`): tracer bullets in `waves/wave-N/issues/NN-slug.md`,
   frontmatter `status`, `blocked_by`, `done_when` (the command that proves it). Blockers first.
3. **`/gstack-plan-design-review`** on spec + tickets before any code.
4. **Build:** `/implement` per ticket in a fresh `pstack:poteto-agent` subagent, blockers
   first; `/tdd` one red-green slice at a time (visual "red" = a failing design gate, test or
   contrast check); closes with `/code-review` (standards + spec). Tickets stage and commit
   nothing. You verify every diff yourself. Smallest change that passes; nothing outside the
   wave. Keep props, routes, data calls, RLS assumptions, the four states, the copy rules.
   Emil animate/choreograph/mobile-native only where the wave has motion or mobile work;
   `variate` only where the look is genuinely uncertain, local only.
5. **Check:** `/gstack-qa-only` on the wave's journeys, then
   `superpowers:verification-before-completion` with the full gate fresh: `npx tsc -b`,
   `npm run lint`, `npm run design-gate`, `node scripts/contrast.mjs`, `npx vitest run`,
   `npm run build`, the wave's Playwright journeys, keyboard-only pass (focus rings paint —
   Tailwind v4 trap), `prefers-reduced-motion`, no console errors. Watch every new or changed
   gate fail on a planted violation first. Red gate → `/diagnosing-bugs` (one command red on
   this exact problem before any fix; the fix ships with its regression check).
6. **Wave end:** commit the wave (explicit paths, never push), HANDOVER status-log row,
   `/emil-design-skills:learn-taste`, list motion changes for the operator's
   `/emil-design-skills:review-animations`, write `waves/wave-N/handoff.md` (`/handoff`,
   `/writing-for-agents` style), start the next wave's session from it plus this file.

Waves strictly in order 1 Auth → 2 Public → 3 Onboarding → 4 Seeker → 5 Employer → 6 Admin →
7 Email; never in parallel. Phase 4 after Wave 7: whole-app impeccable audit, ratchet
`design-gate --max` and the display-face-floor pins down, update `.planning/NOW.md`, `/retro`,
ask before archiving design-lab prototypes.

## Skills
Matt Pocock skills are user-only; locate with
`find ~/Library/Application\ Support/Claude -path '*skills/*/<name>/SKILL.md'` and follow as
written. Rules beat skills: `/implement`'s commit step is overridden.

## Environment traps
- Playwright: use `channel: 'chrome'` (pinned headless shell missing; ask before downloading).
  `set -a; . ./.env; set +a` first — but `.env` currently has NO `E2E_*` creds.
- **Never run `npx playwright test` with the setup project:** `auth.setup.ts` deletes
  `tests/e2e/.auth/` and there are no creds to rebuild it. Capture with a standalone
  `chromium.launch({channel:'chrome'})` script using the saved storage states (origin
  `http://localhost:4173`, `PORT=4173 npm start` after `npm run build`), and re-save state
  after use. A backup of the states is in the original session's scratchpad only.
- No seeker account or session exists (the `E2E_SEEKER_*` creds are an employer). Seeding one
  is a prod write: ask the operator.
- Employer/admin screenshots stay untracked; commit only public-page shots.
- Satoshi is fetched by predev/prebuild into gitignored `public/fonts/satoshi/`.
- Baseline at 79b01d9: tsc 0, lint 0 errors (46 warnings), design-gate 0 (`--max 11`),
  contrast 0, vitest 143 files / 1220 passed, build 0.
- Never commit `design-lab/`, `.variate/`, `public/fonts/satoshi/`.
