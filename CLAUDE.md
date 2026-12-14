# TopFarms

NZ farm-jobs marketplace. React Router 7 (framework mode) on Vercel, Supabase (Postgres, RLS,
Edge Functions), Stripe, Resend.

**Read first:** `.planning/NOW.md` for where the work is. `docs/DOCUMENTATION.md` says which docs
are current; anything not listed there is history and lives in a dated `_archive` or `_superseded`
folder. `docs/agents/` tells the engineering skills where the issue tracker and labels are.

## Commands

```bash
npx tsc -b              # typecheck; never trust tsc --noEmit (project references hide errors)
npm run lint
npx vitest run
npm run design-gate     # hex literals, type ramp, straw rule
npm run build
npm run e2e             # Playwright (lint allows at most 54 warnings; don't raise it)
```

All five pass before anything goes to main. Playwright doesn't read `.env`: run
`set -a; . ./.env; set +a` first.

## Where things live

- `src/routes.ts` holds the server-rendered routes; everything else is client-rendered from
  `src/legacyRoutes.tsx` through the `*` catch-all.
- `src/lib/` holds the shared modules. Reuse them before writing a page-local copy:
  `hire.ts` (shortlist, hire, fill), `seekerApplications.ts` (apply), `trust.ts` (trust ladder),
  `dates.ts` (NZ dates; SSR runs in UTC), `seekerMatches.ts` (worker match words).
- Email from a function goes only through `sendOnceEmail` in `supabase/functions/_shared/notify.ts`.
- Status rules are data: `application_status_transitions` (097) and `job_status_transitions`
  (124), enforced by triggers and pinned to the UI by tests. Add an edge there, not in code.
- No `CONTEXT.md` or ADRs, by Harry's ruling (`docs/agents/domain.md`); decisions go in
  `.planning/design-uplift/DECISIONS.md`.

## Ground rules

- **Harry says go in chat** before any push, deploy, merge, schema or RLS change, or prod data
  write. Once he has, run the commands yourself; don't hand him commands.
- **Never rewrite history** (`reset --hard`, `rebase`, `push --force`, `branch -D`, `clean -f`,
  `checkout --` over work) unless Harry typed it. If one seems needed, stop and say so.
  (2026-05-05: a reset destroyed a phase of planning; recovered from reflog in `70a6601`.)
- **Stage explicit paths**, never `git add -A`. Never commit `.gstack/`, `.codex/`
  or font files.
- **One phase per commit.**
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
- **`verify_jwt: true` functions:** trust the gateway. Decode the JWT payload for `sub`, check
  `aud === 'authenticated'`. Never call `auth.getUser(token)` on a service-role client; it rejects
  valid ES256 tokens. Reference: `supabase/functions/get-applicant-document-url/index.ts`.
- **Security lives in the data layer:** RLS, and `_admin_gate()` for admin RPCs. Client role
  checks are presentation only.

## Credential failures

After two identical auth failures, stop rotating. Check `gh repo set-default --view`, list repo,
environment and workflow secrets with `gh api`, and read how the workflow passes the value.

## Design

One design system, v3.0. Every frontend change goes through the `impeccable` skill (its hook is
in `.impeccable/`). **Don't move `docs/DESIGN.md` or `docs/PRODUCT.md`**: moving them switches the
design hook off without warning.

**Authority**, highest first: `src/index.css` tokens → `docs/_canonical/topfarms-tokens.css` (a
test keeps it identical) → `docs/_canonical/Brand_and_Design.md` (the spec) → `docs/DESIGN.md`
(states, a11y) → `docs/design/MARKETING-DESIGN.md` (layout, voice). The last two defer on every
colour, type, radius, shadow and motion value.

**Non-negotiables** (most are enforced by `design-gate` or a test):
- Greens: `#14532D` display/hover · `#15803D` fills, links, green text · `#16A34A` icons and
  focus rings only, never text · `#E8F5EC` tints.
- Straw `#F0D679` is a fill on the seeker side only: never on Find work or Post a job, never text.
- Cream `#FAF8F1` ground everywhere; full-width marketing bands may be white. Cards and inputs white.
- Radii `8 12 16 door pill`; `door` only on role doors and marketing/auth panels.
- Shadows tinted `rgba(11,31,16,*)`, never black.
- Satoshi only, self-hosted at build time. Never commit the font files.
- No hex outside `src/index.css`, except those named in `scripts/design-gate.mjs`.
- Status pills: semantic tint + its `*-text-on-bg`. Meta chips: `#F3F5F0` on `#3F4C44`.
- The landing page moves last; if it disagrees with the tokens, flag it, don't change either.

**Product rules:**
- Employers see match scores; a worker never sees a score for themselves.
- "Find work" and "Post a job" are the only action labels.
- Copy says matching, never sorting, scoring or triage.
- Every screen that fetches or submits ships loading, empty, error and unauthorised states in the
  same commit.
- Accessibility findings count on every surface.
- Don't silence a design-hook finding without Harry saying so.

## Gotchas

- A new git worktree has no `node_modules` or `.env`: symlink both from the main checkout
  (never commit them) or vitest fails on imports and `supabaseUrl is required`.

- Tailwind v4: `outline-none` + `focus-visible:outline-*` never paints. Keyboard-test focus rings.
- Custom `text-micro`/`text-label` are read as colours by tailwind-merge; register new size tokens in `cn()`.
- Prod is `www.topfarms.co.nz` (apex redirects); Supabase redirect allowlist needs both hosts.
- `npm run build` needs Supabase env vars for the sitemap step; without them it skips that step and still passes.
