# Next TopFarms coordinator session: paste this as the first message

You are the single TopFarms coordinator. Read `.planning/NOW.md`, then
`.planning/design-uplift/BEFORE-FIRST-PUSH.md` and `.planning/design-uplift/HANDOVER.md`.

## Where things stand (2026-12-12)
- The v3.0 design uplift (GOAL.md) is complete and committed on local `main`, ending `410e350`.
  Gate green on that commit (tsc, lint, design-gate 0, contrast 0, vitest 201 files, build).
  Final independent audit: P0 0, P1 2, P2 13 (`audit/final.md`).
- **Nothing is pushed.** Local `main` is 28 ahead / 4 behind `origin/main`. The 4 behind are the
  P0 fixes already in local history under new hashes (`git cherry -v main origin/main` shows all `-`),
  so reconcile with `git merge -s ours origin/main` (a merge, not a rewrite) before pushing.
- The repo is PUBLIC and Vercel deploys `main` to prod. Pushing `main` = shipping the uplift live.

## Before the push (Harry decides each)
1. `ce2244b` (unpushed) records the prod seeker test account's user id and email. Pushing makes it
   permanent and public. Options: redact by rewriting the unpushed commits (Harry must say so), or accept.
2. `shots/after/wave-6/` and `shots/after/phase-4/` show real lead names and Harry's email. Same choice.
3. Door photo licences (BEFORE-FIRST-PUSH §1-3).
4. Legal "Last updated" date must equal push day.
5. After the push: redeploy the six Wave 7 email functions via
   `gh workflow run supabase-deploy.yml --ref main`.

## Open decisions (list in BEFORE-FIRST-PUSH "Decisions only Harry can make")
Day 7 greeting, required-skill chip colour (F-07), white bands, 1120 vs 1280 container,
five taste rules, manager fee copy vs code. Plus the backend gaps (GST on invoice, document URLs,
sectors) which need schema or function changes.

## Rules
CLAUDE.md applies. Never push, deploy, rewrite history or change schema/RLS without Harry saying so
in chat. Never commit `design-lab/`, `.gstack/`, `.codex/` or font files. Stage explicit paths.
