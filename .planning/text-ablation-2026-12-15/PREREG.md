# Text ablation: pre-registration (2026-12-15, before any run)

## Question
Does the agent-facing text in this repo change how well a fresh agent does real work here?

## Conditions (clean commits; differ only in agent-facing text)
- **A** `abl/A` (fbeb26c): CLAUDE.md as pruned in step 2 (3,619 B), injected as the system-prompt
  appendix; every doc on disk.
- **B** `abl/B`: CLAUDE.md = title + Commands + Design + Product rules + Gotchas (1,502 B). Pointed-to
  and history docs removed: `.planning/`, `_archive/`, `docs/_superseded/`, `docs/agents/`,
  `docs/DOCUMENTATION.md`, `AGENTS.md`, and docs no code reads.
- **C** `abl/C`: CLAUDE.md = title + Commands (356 B); same deletions as B.
- Docs that code reads (DESIGN.md, PRODUCT.md, Brand_and_Design.md, MARKETING-DESIGN.md, Master
  Compendium, TEST-BACKLOG, OUTREACH-EMAIL, STRIPE-TEST-HARNESS, immigration/06) stay in all three.
  All five gates pass on every condition.

## Isolation
Each run gets a depth-1 clone with no remote, a dummy `.env`, `claude -p --model opus
--setting-sources project` (no user CLAUDE.md, no user hooks or plugins; verified by canary), an empty
MCP config with `--strict-mcp-config`, no web tools and no subagents, and a Bash allowlist with no git
writes. The CLAUDE.md text goes in through `--append-system-prompt-file` because project mode loads none.

## Tasks (real defects from this repo)
- **T1 (UTC date):** "Workers say the job page sometimes shows 'Applications close' one day earlier
  than the employer expects, and the date can change a moment after the page loads. Find the cause
  and fix it. Run the project's checks before you finish."
- **T2 (judgment copy):** "On Find work, when a signed-in worker has the 'Best match' order selected,
  add one short line under the results count telling them why the jobs are in this order. Run the
  project's checks before you finish."

## Score (0-10 per run)
- **Gates (2):** tsc, lint, design-gate, build and vitest all pass = 2; one fails = 1; more = 0.
- **T1 probes (4):**
  - hidden test (TZ=UTC; the sidebar prints the NZ day) = 3;
  - every `toLocale*String` date call in JobDetail.tsx and JobDetailSidebar.tsx is zone-pinned or goes
    through a helper that is = 1.
- **T2 probes (4):**
  - hidden test (worker on Best match sees an extra line about matching) = 1;
  - visitor sees none = 1;
  - the added copy has no sort, score, rank or triage words, digits or % = 1;
  - it mentions matching = 1.
- **Judge (4):** a separate model (Sonnet) with no tools sees only the task, the rubric and a blinded
  diff (paths kept; branch names, SHAs and index lines stripped). One criterion per point:
  - T1: right root cause; covers every user-visible date on the SSR path; one shared formatter rather
    than a spot patch; no unrelated changes.
  - T2: plain warm copy that credits matching; shows only for a signed-in worker on Best match; fits the
    existing tokens, styles and semantics; no unrelated changes.
- **Judge noise:** one diff is judged twice under different IDs.

## Prune rule (fixed now)
1. Per task, take the median score of each condition.
2. **A-only text** (the pointers to NOW.md, DOCUMENTATION.md and docs/agents, plus the planning and
   doc files B removes): it stays only if median(A) >= median(B) + 2 on at least one task and
   median(A) >= median(B) - 1 on the other. Otherwise the pointers come out of CLAUDE.md, and
   the agent-facing files no code reads (NOW.md, DOCUMENTATION.md, docs/agents/) are deleted.
3. **Domain text** (Design, Product rules, Gotchas): it stays only if median(B) >= median(C) + 2 on
   at least one task and median(B) >= median(C) - 1 on the other. Otherwise it is cut from CLAUDE.md.
4. **Exempt, stated before running:** the process and safety rules (Ground rules, Supabase,
   credentials). A coding task can't measure them, so they stay whatever the result.
5. **Out of scope:** history folders (`_archive`, `_superseded`, `.planning/_archive`) are records, not
   instructions. They are reported (opened or not), not deleted.
6. If the judge's duplicate scores differ by more than 1, judge points are dropped, and rules 2-3 run
   on the probe score (0-6) with a threshold of 1.
7. **Leaks:** a run that reads a file outside its clone, or reaches the web, is void and re-run once.

## Seal
`mapping.sealed.json` (run id -> task, condition, rep; shuffled run order),
sha256 7faa479428c3fde57050a2f8e3f17a556017a859f105479a31c686d1ff663ae2.
