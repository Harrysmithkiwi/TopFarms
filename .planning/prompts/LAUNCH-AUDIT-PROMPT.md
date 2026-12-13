# Handover: find out what remains between now and the pilot launch

Paste everything below the line into a fresh Claude Code session in `~/dev/topfarms`.

---

/goal Produce one verified list of all the work left between today and the TopFarms MVP pilot launch
(tranche 1, around 19 January 2027). Every item has to be proven open, with evidence, and have an owner and a date.
Then put the decisions to me and update the map. Don't build anything in this session.

## Read first
1. `CLAUDE.md` (the rules) and `.planning/NOW.md`.
2. `.planning/launch-pilot/map.md`. **This is the plan.** It has 55 rulings (Q1–Q55), tickets L-01..L-26, a five-week dated
   roadmap, Harry's own list and three open questions (Q53–Q55).
3. `.planning/PRE-LAUNCH-CHECKLIST.md`. It owns the readiness score; no other doc restates it.
4. `docs/DOCUMENTATION.md`: the map of which docs are live. Anything not listed there is history.

## State on 2026-12-13 (check it again; don't trust it)
- **Done:** L-01 (PR #97), L-02, L-20 (`design-lab/` moved out of the repo), L-25 (label 14px, body 16px).
- **PR #99** (document sweep plus L-20 and L-25) is CLEAN and green. It merges when Harry says go. If it has
  merged, mark it in the map.
- **L-12 is already done in prod.** Migration 080 is applied; the `compute_match_score` ACL is postgres and service_role only.
  The map had it as week-2 work, which was a stale plan. Expect more of this: **check every open ticket against code and
  `pg_catalog` before calling it open.**
- **L-08 is half done.** "Casual and relief: no guarantee" is in Pricing, Step 6 and Terms. Still wrong:
  `src/pages/Pricing.tsx:55` says "managers: $800" (Q37 says manager, head, senior and supervisor titles move up one band),
  and the "$200 for hourly roles" line isn't there because hourly pay doesn't exist yet (L-09).
- **L-17:** the local seeker test account is a real seeker with a profile. The CI secrets `E2E_SEEKER_*` point at a
  seeker-role account with **no** profile, so CI's seeker e2e tests don't really test the seeker. Harry copies the local values into the two
  GitHub secrets, then Claude deletes the old account. Don't print the credentials.
- **Not built:** L-09 (`pay_unit`, `formatPay`), L-10 (match band computed on the server), L-11, L-13 (alert consent),
  L-14 (`ref` stored on signup), L-15 (STOP and the hashed do-not-contact list), L-24 (seeker job-alert email plus an `alert-unsubscribe`
  function; **critical path**).
- **Prod:** 0 active jobs, 0 applications, 2 seeker and 2 employer profiles (all test). 394 staged employer leads; nobody
  contacted.
- **Old open PRs:** #2, #3, #37, #38, #85 (June–July). Each needs a close-or-keep decision.
- **Harry's open items:** Q53 (does hourly pay let employers dodge the fee? Recommendation: a DB CHECK that only casual jobs can be hourly), Q54 (does a
  private repo on GitHub Free lose branch protection?), Q55 (do the first jobs alert anyone? Recommendation: accept that they don't), the HIBP leaked-password toggle
  (L-18), fee wording approval (L-08), the names of the 3–5 friendly farms and the Facebook groups (L-21, L-22), phone walks (L-03), Stripe
  test keys (L-07), reading Terms and Privacy end to end (L-19).
- **Out of this repo:** FarmGuard is taking up TopFarms' design system in its own session. That isn't a TopFarms launch item.

## What to do
1. **Audit, AFK.** Run this in parallel with subagents (Harry's global rule: use the machine's capacity). For every L-ticket and every unticked
   PRE-LAUNCH-CHECKLIST box (B, C, E, F), find the evidence: code (`file:line`), prod (`pg_catalog` or read-only SQL on
   project `inlagtgpynemhipnqvty`), CI (`gh run list`), or "not done". Also sweep for work the map is missing:
   - `npx tsc -b`, lint, vitest and design-gate on main;
   - Sentry and Vercel runtime errors;
   - the Supabase advisors (security and performance);
   - edge functions deployed but never fired in prod;
   - the `.planning/todos/` folder;
   - TODO/FIXME comments in `src/` and `supabase/functions/`.
2. **Write the list** as a new section of `map.md` (or a short `issues/audit-YYYY-MM-DD.md` that the map points to). Give one line per item:
   ticket, status with evidence, owner ([C], [O] or [M]), the date it's needed, and what blocks it. Correct the map wherever it is stale, and say each
   correction out loud.
3. **Re-check the critical path** (L-24 → L-03 → L-05 → L-21 → L-23) against the calendar. If the 19 January date no longer holds, say
   so with the reason.
4. **Ask Harry in prose, not a picker:** Q53–Q55, plus any new decisions the audit raises, each with a recommendation.
5. Call the advisor before treating the list as final. Commit the doc changes on a branch, and push or open a PR only when Harry says go.

## Rules
Harry says go in chat before any push, merge, deploy, schema/RLS change or prod data write. Never rewrite history. Stage
explicit paths; never `.gstack/`, `.codex/` or font files. Plain English, concise. Building starts in the next session through
`/to-spec` → `/to-tickets` → `/implement` per ticket (the ask-matt flow), starting with the week-2 backend tickets.
