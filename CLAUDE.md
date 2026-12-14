# TopFarms

NZ farm-jobs marketplace.

**Read first:** `.planning/NOW.md` for where the work is. `docs/DOCUMENTATION.md` says which docs
are current; anything not listed there is history and lives in a dated `_archive` or `_superseded`
folder. `docs/agents/` tells the engineering skills where the issue tracker and labels are.

## Commands

```bash
npm run typecheck && npm run lint && npx vitest run && npm run design-gate && npm run build
npm run e2e
```

All five gates pass before anything goes to main. Rules a check can hold live in a check
(`tests/repo-rules.test.ts`, `tests/craft-ratchet.test.ts`, `scripts/design-gate.mjs`), not here.

## Ground rules

- **Harry says go in chat** before any push, deploy, merge, schema or RLS change, or prod data
  write. Once he has, run the commands yourself; don't hand him commands.
- **Never rewrite history** (`reset --hard`, `rebase`, `push --force`, `branch -D`, `clean -f`,
  `checkout --` over work) unless Harry typed it. If one seems needed, stop and say so.
- **Stage explicit paths**, never `git add -A`. **One phase per commit.**
- **Show the diff before writing** SQL, code or docs that change behaviour.
- **Diagnose before fixing.** Read the logs, form a hypothesis, then change code.
- **Gates define done, not care.** Don't discard exit codes. A claim carries `file:line` or
  command output, or it's marked unverified. Correct a wrong claim out loud.
- **Don't tick a requirement** until every gap in it is closed with evidence.

## Supabase

- Project ref `inlagtgpynemhipnqvty`. Check it before the first database call.
- **Writes:** the claude.ai Supabase connector (`apply_migration`) writes to prod and records the
  migration. Save the SQL in `supabase/migrations/` too. The project `.mcp.json` server stays
  `--read-only`.
- **Read the real schema** (`pg_catalog`) before writing SQL against it; never from memory.
- **Edge Function deploys:** `gh workflow run supabase-deploy.yml --ref <branch>`. Merging to main
  also deploys changed functions; Vercel deploys the app.
- **Additive migrations go in before the PR merges** (Vercel deploys on merge); revokes go in after.
- **Security lives in the data layer:** RLS, and `_admin_gate()` for admin RPCs. Client role
  checks are presentation only.
- After two identical auth failures, stop rotating credentials. Check `gh repo set-default --view`,
  list repo, environment and workflow secrets with `gh api`, and read how the workflow passes them.

## Design

Every frontend change goes through the `impeccable` skill. **Authority**, highest first:
`src/index.css` tokens → `docs/_canonical/Brand_and_Design.md` → `docs/DESIGN.md` (states, a11y)
→ `docs/design/MARKETING-DESIGN.md` (layout, voice). The last two defer on every token value.

- `#16A34A` is for icons and focus rings, never text. Straw is a seeker-side fill, never text.
- Status pills: semantic tint + its `*-text-on-bg`. `door` radius only on role doors and
  marketing/auth panels.
- The landing page moves last; if it disagrees with the tokens, flag it, don't change either.

**Product rules:**
- Employers see match scores; a worker never sees a score for themselves.
- "Find work" and "Post a job" are the only action labels. Copy says matching, never sorting,
  scoring or triage.
- Every screen that fetches or submits ships loading, empty, error and unauthorised states in the
  same commit. Accessibility findings count on every surface.
- Don't silence a design-hook finding without Harry saying so.

## Gotchas

- Prod is `www.topfarms.co.nz` (apex redirects); the Supabase redirect allowlist needs both hosts.
