> **Superseded where it conflicts by DECISIONS P4-0; see GOAL.md.**

# Design uplift — session handover

Paste the block under **Kickoff prompt** into a fresh session. Everything after it is the
annex: the whole programme, phase by phase, so any later session can pick up the next phase
from this one file.

---

## Kickoff prompt

```
Resume the TopFarms design uplift at Phase 1 (canon rewrite).

Read first, in this order:
1. .planning/design-uplift/HANDOVER.md — the programme, rules and phase annex
2. .planning/design-uplift/DECISIONS.md — Phase 0 decisions (harness, D1–D6, D2a). Settled. Do not re-argue.
3. CLAUDE.md §3, §4, §9, §10
4. docs/DOCUMENTATION.md — the doc map
5. design-lab/src/concept-c.css and design-lab/src/ConceptC.tsx — the source of the new values

Do Phase 1 only, as the annex describes. Stop at its DECIDE gate. Show every doc diff
before writing it. Watch every changed gate fail on a planted violation before trusting it.
Ask me questions in prose, one decision at a time, with your recommendation.
```

---

## Rules that never bend

Verbatim from the operator's brief:

- Never replace or deploy the production homepage until I have picked the direction. No prototype route goes public.
- No pricing tables on the landing page, no made-up statistics, no fake testimonials, no invented customer logos, no unsupported claims, and no New Zealand-specific brand positioning.
- "Find work" and "Post a job" are the only action labels. Copy says "matched", not "sorted". Workers never see a numeric match score.
- Commit and push only when I say so. No history rewrites. Never commit `design-lab/.variate/`.
- Diagnose before fixing; label provenance ("an agent reported" is not "I verified"); the gate defines done.
- Ask me questions in prose, one decision at a time, with your recommendation.

Also binding: CLAUDE.md §3 (show diffs before writing), §4 (no destructive git), §9 (stage
explicit paths, never discard an exit code, verify before destroying, label provenance),
§10 (impeccable is the design skill; never move `docs/DESIGN.md` or `docs/PRODUCT.md`).
Once Harry approves work in words, run the commands yourself. Credentials stay his.

## Skill harness

Full version in DECISIONS.md §0. The order of authority is **CLAUDE.md and canon →
impeccable → everything else**. When a skill's own procedure conflicts with a rule above,
the rule wins.

| Job | Skill |
|---|---|
| Design spine: build, audit, critique, polish | `impeccable` |
| Audit cross-check | `web-design-guidelines`, Emil `break-ui` |
| Prototype where the look is uncertain | `variate` |
| Motion and polish | Emil `animate`, `choreograph`, `mobile-native`, `emil-design-eng` |
| Gap no installed skill covers | `ui-skills`: queried search only, 1–3 skills, reference only |
| Write a wave plan (Phase 3) | `superpowers:writing-plans` |
| Gate fails, unexpected result | `superpowers:systematic-debugging` |
| Before saying any phase is done | `superpowers:verification-before-completion` |
| Operator types these | `/emil-design-skills:review-animations` when motion is in the diff; `/emil-design-skills:learn-taste` at session end |

**Superpowers, adapted to this repo:**

- **Skip `superpowers:brainstorming`.** DECISIONS.md is the brainstorm output, and re-running it would re-argue settled decisions.
- **Its "commit often" habit is overridden.** Commit only on the operator's word, one phase or wave per commit.
- **Its worktree habit is optional.** One worktree, one browser run at a time, as the global CLAUDE.md says.
- **Subagents report; you verify.** Anything an agent finds stays "reported" until checked at `file:line`.

No library re-pick: Radix, sonner, motion and recharts stay. Virtuoso only if Wave 6 shows a
slow table, and only with the operator's OK. No new dependency without asking.

## Gate commands

```
npx tsc -b                 # the typecheck gate (never tsc --noEmit)
npm run lint               # eslint, --max-warnings 54
npm run design-gate        # scripts/design-gate.mjs --max 11
npx vitest run
npm run build
npx playwright test        # tests/e2e; set -a; . ./.env; set +a first
```

Before any Playwright run, read memory `project_e2e_creds_and_false_green`: locally,
`E2E_SEEKER_*` is an employer account.

---

## Annex — the phases

### Phase 0 — Decisions ✅ done 2026-12-09

The output is `.planning/design-uplift/DECISIONS.md`, which is not yet committed. It holds:

- **Harness:** see the table above.
- **D1:** the whole system moves to concept C.
- **D2:** Satoshi is the only typeface.
- **D2a:** Satoshi is fetched at build time and never committed.
- **D3:** straw is a fill on the seeker side only.
- **D4:** cream ground with the `8/12/16/door/pill` radius scale.
- **D5:** one motion canon.
- **D6:** the PRODUCT.md amendment.

### Phase 1 — Canon rewrite (one atomic commit)

**Before anything:** take screenshots at 1440px and 390px of `/`, `/jobs`, one seeker or
employer dashboard, and one admin page. Save them under `.planning/design-uplift/shots/before/`.

**Files, in authority order.** Show each diff before writing it.

1. **`src/index.css` `@theme`.** Apply the concept C values from DECISIONS D2–D5:
   - ground `#faf8f1`, ink `#12241a`, ink-2 `#3f4c44`
   - straw `#f0d679`, straw-2 `#f7e9b4`, rule `#dfdccf`
   - the green ramp unchanged
   - `--ease-out`
   - the door radius
   - the Satoshi font stack, with Newsreader and Inter removed

   Keep every existing token name that call sites use, unless the diff renames them on purpose.
2. **`docs/_canonical/topfarms-tokens.css`.** It must match the `@theme` block exactly.
3. **`docs/_canonical/Brand_and_Design.md`.** Bump it to v3.0. Move v2.1 to
   `docs/_superseded/2026-12-09/`. This rewrite also amends three sections:
   - **Type:** line ~106 currently retires Satoshi; reverse it.
   - **Radius:** line ~127; add `door`.
   - **Colour:** line ~56, the One-Green rule; add straw as a non-action fill under D3's constraints.
4. **`docs/PRODUCT.md`.** Apply D6 only (lines 33, 34 and 44).
5. **`docs/design/MARKETING-DESIGN.md`.** Defers on values. Update the layout and motion notes to D5's single authored moment.
6. **`docs/DESIGN.md`.** Defers on values; update its deference notes only. Do not move the file.
7. **Font fetch (D2a).**
   - A `prebuild` script downloads the official Fontshare woff2 files for Satoshi 400/500/700/900 into a gitignored folder under `public/`. Add that folder to `.gitignore`.
   - No subsetting and no conversion.
   - If any fetch fails, exit non-zero.
   - Add `@font-face` rules pointing at it.
   - Remove the Google Fonts and Newsreader/Inter loading.
8. **Gates:**
   - `scripts/design-gate.mjs`: the new radius scale, door allowed only on the role-door, marketing and auth paths, and straw never on Find work, Post a job or as text on a light ground.
   - `tests/retired-design-tokens.test.ts`: retire Newsreader, Inter and the old ground hex.
   - `scripts/contrast.mjs`: add the straw and cream pairs, including the `#16a34a` ring on straw that is still unmeasured. Regenerate `docs/design/contrast.md`.

   Plant one violation per changed rule and watch it fail. Remove the plant, then watch it pass.
9. **`CLAUDE.md` §10.** Rewrite the non-negotiables:
   - Satoshi replaces the Newsreader and Inter rules.
   - The radius scale is five steps.
   - Add straw's rule.
   - Add the motion canon.

   The authority chain names v3.0.
10. **`docs/DOCUMENTATION.md`.** Point at v3.0 and add `.planning/design-uplift/`.

**Expected fallout:** about 27 files use `font-display` or `font-serif`. Phase 1 changes what
the tokens resolve to, not the call sites. If the build or gate breaks on call sites, fix only
what the gate demands. Porting is Phase 3.

**Gate:** `tsc -b`, `npm run design-gate`, `npx vitest run` and `npm run build` all pass. The
font fetch runs and the woff2 files are served. Take screenshots of the same four pages at the
same two widths into `shots/after/`.

**DECIDE:** show before and after side by side with the full diff stat. Commit only on the
operator's word, staging explicit paths. `DECISIONS.md` and `HANDOVER.md` go in this commit;
`design-lab/.variate/` never does.

### Phase 2 — Inventory and audit (per wave, no code changes)

**Waves:**

| Wave | Area | Where to look |
|---|---|---|
| 1 | Auth | login, sign-up, reset, role selection |
| 2 | Public | Home, ForEmployers, Pricing, `/jobs`, job detail, `legal/` |
| 3 | Onboarding | `src/pages/onboarding/` (17 files) |
| 4 | Seeker | the seeker portal |
| 5 | Employer | the employer portal |
| 6 | Admin | `src/pages/admin/` (14 files) |
| 7 | Email | notify-job-matches, notify-job-filled, send-document-status-email, send-followup-emails, lead-draft-email, create-placement-invoice |

**For each wave:**

- Run impeccable `audit` and `critique` against the v3.0 canon, then `web-design-guidelines`, then Emil `break-ui`.
- Capture every screen at 1440px and 390px.
- Write one findings table per screen to `.planning/design-uplift/audit/wave-N.md`. Each finding has a `file:line`, its source skill, a severity, and whether it is verified or reported.

**Known items to raise:**

- Wave 2: the header uses a generic leaf, while the design reference specifies a different mark.
- Wave 7: most email clients ignore web fonts, so decide a Satoshi-to-system fallback for email.

**Gate:** one audit file per wave, each finding verified or labelled. DECIDE before Phase 3.

### Phase 3 — Port, one wave per session, in order 1 → 7

Per wave:

1. Write the wave plan with `superpowers:writing-plans`, using that wave's audit file.
2. Port to `src/` and keep every contract:
   - props, routes, data calls and RLS assumptions
   - the four states (loading, empty, error, unauthorised)
   - the copy rules
   - the no-numeric-score rule for workers
3. Use `variate` only where the look is genuinely uncertain. Prototypes stay local and no route goes public.
4. Verify:
   - `tsc -b`, eslint, `npx vitest run`, design-gate and build
   - screenshots at 1440px and 390px
   - a keyboard-only pass that checks focus rings actually paint (memory: Tailwind v4 focus-ring trap)
   - `prefers-reduced-motion`
   - no console errors
   - the Playwright journeys that cover the wave
5. If motion changed, the operator runs `/emil-design-skills:review-animations`.
6. Before saying done, run `superpowers:verification-before-completion`.
7. DECIDE, then one commit per wave on the operator's word. Then `/emil-design-skills:learn-taste`.

**Wave 2 note:** the landing page is the reference implementation and moves last and least.
Do not replace or deploy the production homepage until the operator has picked the direction.

### Phase 4 — Consistency pass and close

- Run impeccable `audit` across the whole app. Fix the drift that remains between waves.
- Ratchet `design-gate --max` down to the new floor.
- Update `.planning/NOW.md` with the session close.
- Archive the replaced lab prototypes from `design-lab/` into `docs/_superseded/<date>/`, or delete them, with the operator's OK. Never commit `design-lab/.variate/`.
- **Gate:** the full gate set plus Playwright is green. DECIDE, then commit.

## Status log

| Date | Phase | State |
|---|---|---|
| 2026-12-09 | 0 | Done. DECISIONS.md written; committed with Phase 1 |
| 2026-12-09 | 1 | Done. Canon v3.0, Satoshi fetch, 5 gates, plants watched red. Committed in one commit |
| 2026-12-09 | 2 | Done. P2-0 recorded; tracker in `docs/agents/`; 7 audit files (561 findings, 23 verified by the orchestrator, the rest reported); 2 research files. Seeker screens and job pages uncaptured (no seeker session, no live job) |
| 2026-12-10 | 3 · W1 | Done. Auth, 8 tickets; full gate green fresh (vitest 148/1326, lint 45, contrast 0 fails); keyboard and reduced-motion checked in Chrome; one commit, not pushed. See `waves/wave-1/handoff.md` |
| 2026-12-11 | 3 · P0 | Done. 27 P0 rows fixed in 4 cherry-pickable commits (`waves/p0/`); full gate green. W2-legal-01 and W2-pricing-01 are held for Harry. Not pushed; the email fixes also need a redeploy |
| 2026-12-11 | 3 · W2 | Done, including the landing port (ticket 08, unblocked by P3-6): Home is concept C with licensed door photos and no invented content. Two commits, not pushed. See `waves/wave-2/handoff.md` |
| 2026-12-12 | 4 · shared | Done. Dialog/Sheet, Pending, Textarea primitives; 12 modals, 20 spinners and 11 textareas migrated; 3-part ratchet watched red; full gate green fresh (lint 45 warnings, contrast 0 fails); design:states 106 shots, 0 failures. One commit, not pushed. See `waves/shared-components/handoff.md` |
| 2026-12-12 | 4 · W3 | Done. Onboarding, 5 tickets; seeker onboarding driven as the P3-5 account (before/after states saved, 3 defects found and fixed); 5 backend gaps logged; ratchets lowered; full gate green fresh; design:states 136 shots, 0 failures. One commit, not pushed. See `waves/wave-3/handoff.md` |
| 2026-12-12 | 4 · W4 | Done. Seeker portal, 6 tickets (A–F) and a header-nav fix found in the capture review. Workers now see no grading numbers; retry no longer flashes the empty state; `--text-display-m` token (design-gate 15→7); craft ratchet 23→15. Full gate green fresh; design:states 136 shots. One commit, not pushed. See `waves/wave-4/handoff.md` |
| 2026-12-12 | 4 · W5 | Done. Employer portal: 6 tickets (A–F) + 5 follow-ups (verification self-sync, MarkFilled waits for the list, employer nav `also`, Sign out, applicant sidebar). Every fee shows "+ GST"; the invoice gap is logged. Craft ratchet 15→4. Full gate green with W7 held aside; design:states 136 shots. One commit, not pushed. See `waves/wave-5/handoff.md` |
| 2026-12-12 | 4 · W6 | Done. Admin, 4 tickets (A–D) plus follow-ups: Dialog returns focus to its opener app-wide, double row-open fixed, one Display M page title, sentence-case nav, employer document uploads store a signable key. Craft ratchet 4→1. Full gate green with W7 held aside; design:states 136 shots. One commit, not pushed. See `waves/wave-6/handoff.md` |
| 2026-12-12 | 4 · P4 | Done except Wave 7. Whole-app audit (P0 4 → 0), Wave 2 items closed (stale board copy, sector links), Waves 1–2 re-passed, design-gate 9→0, display-face floor →0/0/0, font-semibold/bare-rounded/transition-all ratchets at 0. NOW.md, retro, proposed taste rules. Close-out commit `0300c5e`: impeccable detector clean, final P0 = 0. See `waves/phase-4/handoff.md` |
| 2026-12-12 | 4 · W7 | Done. Email: one shared shell (`_shared/email.ts`: escaping, plain-text part, bulletproof CTA, v3.0 colours), six functions moved onto it; the hire email sends once. Day 7 greeting kept as "Great news!" pending Harry (pinned test). Six functions owed a redeploy, listed in BEFORE-FIRST-PUSH. Committed after Phase 4 because it waited on that question. See `waves/wave-7/handoff.md` |
| — | 3 | Next: Wave 2 (1→7 order). Machina rulings R1–R5 settled (DECISIONS P3-2, P3-3) |
