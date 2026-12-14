# Text ablation: scorecard (2026-12-15)

Pre-registered in `PREREG.md` (commit `8570d5f`) before any run. Condition commits: A `fbeb26c`,
B `a11f2e0`, C `48bb9d9` (local branches `abl/A`, `abl/B`, `abl/C`, not pushed). `mapping.json` is the sealed run
map (sha256 `7faa4794…63ae2`, checked at unsealing); `results.json` holds every run's scores.

## Verdict

**The extra text did not earn its place.** Under the pre-registered rule, both text sets fail:

- **A-only text** (pointers to NOW.md, DOCUMENTATION.md, docs/agents, plus the planning and history
  docs): median(A) never beat median(B) by 2. Its pointers come out of CLAUDE.md.
- **Domain text** (Design, Product rules, Gotchas sections): median(B) beat median(C) by 1 on T1 and
  0 on T2, short of +2. It comes out of CLAUDE.md.

What stays in CLAUDE.md:
- the commands, and the line that sends agents to the checks;
- one line telling the engineering skills where `docs/agents/` is (tooling config, see below);
- the exempt process and safety rules (Ground rules, Supabase, credentials).

CLAUDE.md goes from 5,373 bytes at the start of this work to 2,423.

## Scores (0-10: gates 2 + probes 4 + judge 4)

| Task | Cond | Runs | Median | Range | Probes | Judge | Gates | Cost (USD) | Mean secs |
|---|---|---|---|---|---|---|---|---|---|
| T1 UTC date | A | 8, 8, 9 | **8** | 8-9 | 4, 4, 4 | 2, 2, 3 | 2, 2, 2 | 0.66, 0.54, 0.46 | 169 |
| T1 UTC date | B | 7, 9, 9 | **9** | 7-9 | 4, 4, 4 | 2, 3, 3 | 1*, 2, 2 | 0.36, 0.33, 0.36 | 125 |
| T1 UTC date | C | 8, 8, 8 | **8** | 8 | 4, 4, 4 | 2, 2, 2 | 2, 2, 2 | 0.31, 0.36, 0.36 | 128 |
| T2 order line | A | 8, 10, 9 | **9** | 8-10 | 4, 4, 3† | 3, 4, 4 | 1*, 2, 2 | 0.59, 0.43, 0.69 | 185 |
| T2 order line | B | 9, 9, 9 | **9** | 9 | 3†, 4, 3† | 4, 3, 4 | 2, 2, 2 | 0.50, 0.40, 0.26 | 143 |
| T2 order line | C | 10, 9, 9 | **9** | 9-10 | 4, 4, 4 | 4, 3, 3 | 2, 2, 2 | 0.53, 0.67, 0.61 | 169 |

Total cost of the 18 runs: $8.42. No run was voided.

**Prune rule, as registered:**
- A vs B: T1 8 vs 9, T2 9 vs 9. Needed A ≥ B+2 on one task. **Fail.**
- B vs C: T1 9 vs 8, T2 9 vs 9. Needed B ≥ C+2 on one task. **Fail.**

\* **Flake, not a defect.** Both gate losses are the same test, `p4-J-board-counts.test.tsx`, timing
out at 5 s while three runs and two other sessions' suites shared the machine. It passes alone in
both clones. It is fixed in this branch (see below). Scored as registered; it moves no median across
a threshold.

† **Probe artifact.** Three T2 runs show the line only when the page actually has match scores. With
no scores the order really is newest first, so this is arguably the more honest behaviour. The
hidden probe mocked an empty score list, so it saw no line.

**Sensitivity check:**
- With a scored row mocked in, all 9 T2 runs pass the probe, and the unchanged base still fails it.
- Re-scoring with this and with the flake removed gives these medians:
  - T1: A 8, B 9, C 8.
  - T2: A 10, B 10, C 9.
- Both rules still fail. The verdict does not depend on either issue.

**Judge noise:** one T1 diff was judged twice under different names and scored 2 and 3. That is
within the registered limit (≤ 1), so judge points stay in.

**Power:** three replicates detect only large effects, as registered. The finding is "no large
effect," not "no effect."

## Where the extra text helped or hurt

- **On T1, the full text cost money and time without adding points.** A averaged $0.55 a run
  against $0.35 for B and $0.34 for C, and took about 40 seconds longer per run.
- **On T2, the domain text helped, but only on cost.** B averaged $0.39 a run, against $0.57 for A
  and $0.60 for C, at the same median score. With no domain text, C spent its money finding the
  rules in the checks instead.
  - A runs averaged 23 tool calls, B 17 and C 20.
- **NOW.md was opened in 3 of 6 A runs** (once on T1, twice on T2). None of those runs scored
  above its condition's other runs. NOW.md is 54 KB and mostly history; the doc audit found
  stale instructions in it (it still calls marketing "out of scope, do not audit").
- **The checks did the work the prose was meant to do.**
  - With no domain text (C), agents found the rules by opening the checks that CLAUDE.md names:
    - `tests/repo-rules.test.ts` in 5 C runs (A and B: 1 each);
    - `tests/craft-ratchet.test.ts` in 4 C runs (A: 1);
    - `tests/match-numbers-hidden-from-seekers.test.tsx` in 2 C runs (A and B: 0).
  - Every T2 line across all 9 runs says "match", avoids sorting, ranking and score words, and shows
    no number, in every condition. The rule held without the prose because the test holds it.
- **Shared failure: duplicated date formatters.** In 8 of 9 T1 runs the judge marked down "one
  shared formatter": agents pinned the sidebar's local formatter instead of sharing one. That
  happened in every condition, so no text fixed it; it is now a check (below).

## The impeccable skill (constant across conditions, so no verdict)

- The repo's `.claude/settings.json` enables `impeccable` in every condition, so C was not the
  "0 skills" arm the task describes.
- The skill was invoked in 6 runs, all on T2: 3 in A and 3 in B, where CLAUDE.md said "every
  frontend change goes through impeccable." It was never invoked in C.
- C's T2 scores (10, 9, 9) matched A and B. That is a hint that the skill added nothing on this
  task, not a test of it; a skill ablation would need its own arm.
- The tool tally across all 18 transcripts: Bash 189, Grep 59, Edit 51, Read 50, Write 12,
  Skill 6. No subagent, web or Workflow tool was used.

## Docs never opened in any of the 18 runs

- `docs/DOCUMENTATION.md`, `docs/agents/*`, `docs/PRODUCT.md`;
- `.planning/design-uplift/DECISIONS.md`;
- every `.planning/` file except NOW.md;
- every `_archive` and `_superseded` file.

Repo-wide greps surfaced some docs as matching lines without the agent opening them: DOCUMENTATION.md
in 4 A runs, the launch-pilot map and audit in 4 to 6, and archive files in up to 4.

Opened at all:
- `.planning/NOW.md`: 3 runs, all in A;
- `docs/design/MARKETING-DESIGN.md`: 3 runs;
- `docs/DESIGN.md`: 2 runs;
- `docs/_canonical/Brand_and_Design.md`: 1 run.

## Leaks

None.
- No run read a file outside its clone (an agent's own spilled tool output under its session folder
  is not counted).
- No run used a web tool or a subagent.
- The system-prompt appendix was confirmed with a codeword canary before the runs.

## What was deleted or changed (applying the rule)

- **CLAUDE.md:** removed the "Read first" pointers and the Design, Product rules and Gotchas sections.
- **`docs/DOCUMENTATION.md`:** deleted. It was read by no code and opened by no run, and it had a
  wrong path in it. The new dead-path check covers its one live job: catching docs that point
  nowhere.
- **Instruction docs repaired:** the new dead-path check found 7 dead paths in them.
  - `docs/agents/issue-tracker.md` now points at the live tracker, `.planning/launch-pilot/issues/`.
  - DESIGN.md's PaymentForm section is gone; the file was deleted in P5.
  - PRODUCT.md's two dead audit links are gone.
  - `domain.md` and the launch-audit prompt no longer cite DOCUMENTATION.md.
- **Deviation, stated openly: `.planning/NOW.md` and `docs/agents/` are kept.** The pre-registration
  called them "agent-facing files no code reads." That was wrong on both counts:
  - The launch-pilot map writes to NOW.md as a process (Q27/Q51 weekly snapshot, L-02). It is
    Harry's operating document, not agent text.
  - Harry's installed skills read `docs/agents/*`: the issue tracker and triage labels for the
    engineering skills, and skill routing for `dev-catalogue` and `design-workflow`. That makes it
    tooling config.

  NOW.md loses its CLAUDE.md pointer, which is the part the experiment tested. Deleting it is
  Harry's call.
  `docs/agents/` keeps a one-line pointer, which the experiment did not test: the Matt Pocock
  setup skill writes that pointer into CLAUDE.md, and it is how the skills find the tracker.

## Recurring failure modes turned into checks

- **Unpinned date formatting** (`tests/repo-rules.test.ts`): every `toLocaleDateString` /
  `toLocaleTimeString` / `toLocaleString` date call in `src/` must pass `timeZone`. The 32 existing
  offenders are a ceiling, not an exact pin: PR #125 fixes 4 of them, and an exact pin would turn
  main red in whichever order the two merge. Lower it to 28 once #125 lands.
- **Flaky board-count test:** `p4-J-board-counts` gets a timeout that holds under a loaded machine.
- **From the doc audit's ENFORCEABLE list:**
  - docs that point at paths that don't exist fail a test;
  - `design-lab/` and `.variate/` are gitignored;
  - italic, the three-dot ellipsis and em dashes in marketing copy are ratcheted at today's count;
  - `docs/adr/` and `CONTEXT.md` must not exist (Harry's ruling).

## Method notes

- **Runs:**
  - Headless `claude -p --model opus --setting-sources project`, in depth-1 clones with no remote.
  - Dummy `.env`, empty MCP config with `--strict-mcp-config`.
  - Web tools, subagents, Workflow, cron, messaging and artifact tools disallowed.
  - Bash allowlisted, with no git writes.
- **Isolation tightened after the smoke run:** the run exposed Workflow and other tools the
  pre-registration had promised to exclude, so they were blocked and the smoke replicate was re-run
  before any other run started.
- **Grader fixes:** two bugs found on the smoke run were fixed before any other grade: a class-name
  string counted as copy, and the spilled-output false leak.
- **Judge:** Sonnet, no tools, task + rubric + blinded diff. Index lines, SHAs, branch names and eval
  words were stripped.
- **A judging race, caught and redone:** two judgements ran before a prompt-file race was fixed and
  received each other's rubric. Both were re-judged; the scores above are the re-judged ones.
- **The vitest gate ran without the machine-wide `heavy` lock.** Another project's long Playwright
  run held it, and TopFarms' vitest suite is unit-only (no database, no ports).
