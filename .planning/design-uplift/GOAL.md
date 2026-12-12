# /goal — finish the TopFarms v3.0 design uplift in one run

This file is the brief. `/goal` takes only a completion condition of up to 4,000 characters, which a small evaluator checks against what the session prints. So start a **fresh** Claude Code session in `/Users/harrysmith/dev/topfarms`, in auto mode, and send this one message:

```
/goal Execute .planning/design-uplift/GOAL.md in full, in order, starting at its §0 and §0b (the design-sources report comes before any phase work). The goal is met only when your latest message shows all of these: (0) `ls .planning/design-uplift/research/design-sources-plan.md` exists and the waves' handoffs cite it; (1) `ls .planning/design-uplift/waves/*/handoff.md` listing handoffs for shared-components, wave-3, wave-4, wave-5, wave-6, wave-7 and phase-4; (2) the full gate `npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build` run fresh on the final commit, every exit code 0, shown; (3) the final whole-app impeccable audit summary showing P0 = 0; (4) `git log --oneline` showing one local commit per step and `git status --short` showing none of your files left uncommitted; (5) `.planning/design-uplift/BEFORE-FIRST-PUSH.md` exists, shown with `cat`. Never push, deploy, change the schema or RLS, rewrite history or add a dependency; if one of those is the only way forward, the goal is paused, not met: ask Harry one question and wait.
```

---

Finish the TopFarms v3.0 design uplift in one continuous run: the shared components, Waves 3 to 7, and Phase 4. You own the design end to end. Harry is a design novice and has handed it to you to do brilliantly. This is no longer a straight port to v3.0. Review every screen and component, then improve it: layout, hierarchy, states, motion, copy clarity, mobile feel and accessibility. Bring the design system and its documents along with you as you go.

## 0. Before anything else: record the new mandate (it changes the old rules)

The planning files were written for a narrower, stop-and-ask run. Your first commit records this mandate, so every later step (and any later session) reads it.

1. Add **P4-0 · One-run mandate (Harry, 2026-12-12)** to `.planning/design-uplift/DECISIONS.md`. Quote Harry: "Claude has complete free rein and ownership but must ensure it does a brilliant job", and "admin things like licences for photos and GST are irrelevant at this stage… the priority is to execute all the design uplift." List each rule it supersedes:
   - **RUN-BRIEF "stop and ask only when…" and HANDOVER "ask me one decision at a time":** superseded. Decide, write the ruling into DECISIONS.md with your reasoning, and keep going. The only stops are the hard stops in §3.
   - **CLAUDE.md §3 "show diffs before writing":** you show them by writing them into the wave's handoff file. You don't wait for approval.
   - **"Smallest change that passes; nothing outside the wave":** replaced by "the best design that passes". You may change shared components, tokens and canon when a screen needs it. Each such change goes canon-first (see §2).
   - **"One fresh session per wave":** this one session runs every wave, strictly in order. Wave handoff files still get written, so the run survives a context reset.
   - **"Commit only when Harry says so":** you commit locally at the end of each step below, one commit per step, staging explicit paths. **Never push.**
2. Add a pointer at the top of `RUN-BRIEF.md` and `HANDOVER.md`: "Superseded where it conflicts by DECISIONS P4-0; see GOAL.md."
3. Commit those three files only.

## 0b. Before the first phase: the design-sources report

1. Copy the current Machina design workflow from claude-os into this repo, replacing the older copy: `~/dev/claude-os/skills/design-workflow/SKILL.md` and everything in its `references/` folder go to `docs/design/design-reference/machinas-design-engineering-workflow/`. Add a one-line note at the top of the copied `SKILL.md` saying it is a snapshot dated 2026-12-12 and that claude-os holds the live version.
2. Review every UI/UX source in the copied `component-sources.md` and in Machina's list: Beautiful UI, BoardUI, Transitions.dev, Astryx (site and repo), Awwwards, mengto/skills, BeUI, RareUI, PaneloUI, AffectUI, Inspora, Uizze, shadcn blocks, aiforui.dev/polish, ibelick/skills, emilkowalski/skills and make-interfaces-feel-better. Follow the browsing protocol in `component-sources.md`: read the pages, a budget of 8 pages per source, fetching rather than squinting at screenshots. Use subagents for the reading. Install nothing.
3. Write `.planning/design-uplift/research/design-sources-plan.md`:
   - For each source: what it is actually good for (verified, not assumed), its licence for reuse, and whether it suits TopFarms (Radix, Tailwind v4, concept C).
   - Then **embed them by phase**: for shared components and each of Waves 3 to 7 and Phase 4, which sources to consult for which screen or pattern (for example, dashboards for the employer and admin portals, Transitions.dev for state changes, micro-interactions for onboarding), and which to skip.
   - Remember: sources are reference only. We build from `src/components/ui/`, reskin to our tokens, and run motion through the Emil skills.
4. Commit the copy and the report (one commit), and put a 10-line summary of the report in chat before starting the shared components.

## 1. Read first (do not restate them; follow them)

In this order:
1. `.planning/design-uplift/DECISIONS.md` (all of it, including P4-0).
2. `.planning/design-uplift/RUN-BRIEF.md`: the per-wave procedure and **Environment traps**. The traps still bind, except that a seeker test account now exists (P3-5, creds in `.env` as `E2E_SEEKER_*`).
3. `.planning/design-uplift/waves/wave-2/handoff.md`: where the last wave stopped, plus its carried items.
4. `CLAUDE.md` §9 and §10, and `docs/agents/skill-routing.md`.
5. `docs/_canonical/Brand_and_Design.md`, `src/index.css`, `docs/DESIGN.md` and `docs/PRODUCT.md`.
6. The audits `audit/wave-3.md` to `audit/wave-7.md`. They are a floor, not a ceiling. Verify each row at `file:line` before acting on it.
7. `~/dev/claude-os/skills/design-workflow/references/component-sources.md`: outside references, for ideas only. Our own components stay the build base.

## 2. How you work: canon first, then screens

For every improvement, ask: is this a one-screen fix, or does the system need to change?
- **System change** (token, type step, spacing rule, radius, motion curve, component variant, a new pattern): first update `Brand_and_Design.md` and `src/index.css` (plus `docs/DESIGN.md`/`PRODUCT.md` if they say otherwise). Then add a DECISIONS entry with your reasoning, a ratchet or test where a rule can be enforced, and only then the screens. Never move `docs/DESIGN.md` or `docs/PRODUCT.md`.
- **Screen fix:** build it with the existing tokens and components.
- **Front end vs back end.** The UI may need to differ from what the data model suggests, for usability. That's your call to make. Design to the data that exists, and keep props, routes, data calls and RLS assumptions working. Where a better experience needs data or an endpoint that doesn't exist, build the best version possible now, and log the gap in `waves/wave-N/handoff.md` under **Backend gaps**. Don't fake it.
- **Skills:** `impeccable` is the spine (build, critique, audit, polish), as CLAUDE.md §10 requires. Use Emil `animate`/`choreograph`/`emil-design-eng`/`mobile-native` where there is motion or mobile work, `break-ui` for worst-case data, and `web-design-guidelines` as the cross-check. Use `variate` locally only where the look is genuinely uncertain. Subagents report and you verify at `file:line`.

## 3. Hard stops: the only times you stop and ask Harry

- `git push`, any deploy, or redeploying edge or email functions.
- A database schema, migration or RLS change, or any prod data write other than using the app as the test accounts.
- Rewriting git history (including `ce2244b`: that question is still open, so leave it).
- A new npm dependency.
- A gate still red after `superpowers:systematic-debugging` has had a proper go.

At a hard stop, ask one question with your recommendation, then carry on with whatever doesn't depend on the answer.

## 4. Rules that still bind (product truth, not admin)

- "Find work" and "Post a job" are the only action labels. Say "matched", never "sorted". Workers never see a numeric match score.
- No invented statistics, testimonials, logos, example listings or people. Empty states are honest.
- No New Zealand-specific brand positioning (P2-1). The legal and data facts (NZD, regions, NZBN) stay.
- Every screen has its four states (loading, empty, error, success), keyboard focus that paints, 44px touch targets and `prefers-reduced-motion` handling.
- RUN-BRIEF's Environment traps. Above all: never run the Playwright setup project, run browser and vitest jobs through `~/.claude/bin/heavy`, and never commit `design-lab/`, `.variate/`, `.gstack/` or `public/fonts/satoshi/`.

## 5. Photos

Where a screen needs imagery, use crisp, real farm photos (people working, animals, land, machinery) from **free-licence sources only** (Unsplash, Pexels, CC0) as placeholders. Store web-sized WebP in `public/photos/`. Add a line per file to `PROVENANCE` saying "PLACEHOLDER", with the source URL and licence, so nothing new blocks a future push. Avoid recognisable faces in close-up. Leave the existing door photos as they are.

## 6. The trajectory, strictly in order, one checkout

For each step, follow RUN-BRIEF's **Per wave** procedure (spec, tickets, design review, build, check, wave end). The P4-0 changes above apply. Each step ends with the full gate green, then a local commit, then `waves/<step>/handoff.md`, then a HANDOVER status-log row. The step folders are `shared-components`, `wave-3` to `wave-7`, and `phase-4`.

1. **Shared components** (P3-3): Dialog, Pending (spinner show-delay 150–300ms, minimum 300–500ms) and Textarea primitives in `src/components/ui/`. Ratchets block new raw dialogs and `animate-spin`. Migrate the existing callers.
2. **Wave 3 · Onboarding** (seeker and employer). Drive seeker onboarding through the app on `localhost:4173` as the P3-5 test account. Save a storageState before onboarding, and save it again after.
3. **Wave 4 · Seeker portal.**
4. **Wave 5 · Employer portal.** Add "+ GST" to the fee screens (`JobStep7Confirm.tsx`, `HireConfirmModal.tsx`, `domain.ts:545-547`). It's one line each, and canon already says it.
5. **Wave 6 · Admin portal.** Virtuoso only if a table is measurably slow (that would be a new dependency, so it's a hard stop).
6. **Wave 7 · Email.** The six email functions, using the researched font stack (`research/email-font-fallback.md`). Build and test locally only. Redeploying is a hard stop, so list it for Harry.
7. **Phase 4 · Consistency and close:**
   - Run an `impeccable` audit over the whole app.
   - Re-pass Waves 1 and 2 under the wider mandate, and fix what falls short now that the later waves raised the bar.
   - Ratchet `design-gate --max` and the display-face floor down to the new actual values.
   - Fix the Wave 2 carried items: board copy that goes stale once jobs exist, and sector links that find nothing.
   - Update `.planning/NOW.md`.
   - Run a `/retro` and write `/emil-design-skills:learn-taste` rules from what you learned.
   - Do NOT archive `design-lab/`; list it for Harry.

## 7. Proof, every step

- Full gate, fresh, exit codes shown: `npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build`.
- `npm run design:states` captures for the step's routes. Open and look at each one; a pixel count is not a look.
- `impeccable` critique at P0 = 0 for the step's screens, and no ban-list hits (`design-workflow` phase 3).
- Every new or changed ratchet watched failing on a planted violation first.
- Motion changes listed in the handoff for Harry's `/emil-design-skills:review-animations`.

## 8. Done when (all true, checked by command)

- `waves/` has a `handoff.md` for shared components, Waves 3 to 7, and Phase 4.
- The full gate in §7 exits 0 on the final commit, and `git status` shows nothing staged or unstaged of yours.
- The final whole-app `impeccable` audit shows P0 = 0.
- `Brand_and_Design.md`, `src/index.css` and DECISIONS.md reflect every system change you made.
- `.planning/design-uplift/BEFORE-FIRST-PUSH.md` exists, listing everything Harry must settle before a push: door-photo licences and the 612px work-door frame, placeholder photos to replace, the `ce2244b` test-account details, the Terms/Privacy "Last updated" date, edge and email function redeploys, deleting the seeker test account, the `design-lab/` archive, and every Backend gap.
- Your closing message stands alone. It covers what changed, by area, with before/after screenshot paths, the commits, and the push list.
