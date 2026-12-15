# TopFarms

NZ farm-jobs marketplace.

## Commands

```bash
npm run typecheck && npm run lint && npx vitest run && npm run design-gate && npm run build
npm run e2e
```

All five gates pass before anything goes to main. Product, design and copy rules live in checks,
not here: read `tests/repo-rules.test.ts`, `tests/craft-ratchet.test.ts` and
`scripts/design-gate.mjs` before changing UI or copy. A new rule becomes a check, not a line in
this file (`.planning/text-ablation-2026-12-15/SCORECARD.md` says why).

Engineering skills: `docs/agents/` says where the issue tracker and its labels are.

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
- Don't silence a design-hook finding without Harry saying so.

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
