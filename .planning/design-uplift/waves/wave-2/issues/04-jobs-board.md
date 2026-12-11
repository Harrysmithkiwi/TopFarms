---
status: done
blocked_by: [01]
done_when: "npx tsc -b && npx vitest run tests/jobs-board-canon.test.tsx && npx vitest run && npm run design-gate"
rows: [W2-jobs-02, W2-jobs-03, W2-jobs-04, W2-jobs-05, W2-jobs-06, W2-jobs-07, W2-jobs-08, W2-jobs-09, W2-jobs-10, W2-jobs-11]
---

# 04: /jobs on canon, honest when empty

**What to build:** a seeker on the board — empty, as prod is — sees a canon hero, pill actions, 16px inputs on a phone, and an empty state that promises nothing manual.

**Blocked by:** 01 (needs `buttonClasses`).

- [ ] `SearchHero`: h1 `font-black tracking-[-0.03em]` ≥28px; radial glow removed; submit is `Button` labelled "Find work"; placeholder "Search jobs, roles, farms…" (ellipsis); quick-filter pills `min-h-11`; input `text-base md:text-[15px]`.
- [ ] Shared `Input` and `Select` primitives: `text-base md:text-[15px]` on the control (R1). Sort `<select>` in JobSearch likewise and `min-h-11`.
- [ ] JobSearch: mobile heading "Farm jobs"; Filters trigger via `buttonClasses` (outline, pill); sort option "Best match" (value unchanged); filter rail headings sentence case (find where they are defined; one source).
- [ ] Empty state (true-empty): body "New farm roles are posted as employers join. Create a profile so employers can find you when they do."; primary "Create a profile" via `buttonClasses`; employer line "Hiring instead? Post a job" (link text "Post a job"). Filtered-empty unchanged except copy case.
- [ ] Four states unchanged in behaviour (loading, error, filtered-empty, true-empty, loaded).
- [ ] New `tests/jobs-board-canon.test.tsx` (render SearchHero and the empty state): submit labelled "Find work" and `rounded-full`; empty copy; no "the moment they land"; "Post a job" link.

## Comments

**2026-12-11 — built.** All six rows done.

Exit codes, each run at the end:

| command | exit |
|---|---|
| `npx tsc -b` | 0 |
| `npx vitest run tests/jobs-board-canon.test.tsx` | 0 (14 tests) |
| `npm run design-gate` | 0 (9 findings, pin 11) |
| `node scripts/contrast.mjs` | 0 (0 text pairs failing) |
| the `done_when` chain, literally | **1** |
| `npx vitest run` | 1 |
| `npm run lint` | **1** |

The `done_when` chain is red on its third step only: `tests/stage3a-routes.test.tsx` "employer
view carries the fee table" expects `$200-800`, which ticket 05 is changing to `$200–800 + GST`.
`src/pages/Pricing.tsx` is mid-edit in this checkout — the same full run went 10 → 7 → 1
failures across three passes with no change from here. Nothing in this ticket's files is red.

`npm run lint` is red on **one error, and it belongs to ticket 01**:
`src/components/ui/Button.tsx:27` — `react-refresh/only-export-components`, because
`buttonClasses` is a non-component export sitting beside `Button`. Verified as new: HEAD's
Button.tsx exports only `Button`. 45 warnings, under the `--max-warnings 54` pin, and the two
in this ticket's files are pre-existing (`set-state-in-effect` on JobSearch's fetchJobs effect).
Cheapest fix is one `// eslint-disable-next-line react-refresh/only-export-components` above the
export, which keeps the single source for the class string; the alternative is a separate module.

Files changed: `src/components/ui/SearchHero.tsx`, `src/components/ui/Input.tsx`,
`src/components/ui/Select.tsx`, `src/components/ui/FilterSidebar.tsx`,
`src/pages/jobs/JobSearch.tsx`, `src/index.css`, new `tests/jobs-board-canon.test.tsx`,
`tests/search-preview.test.tsx` and `tests/e2e/seeker-browse-jobs.spec.ts` (both pinned
"Search Jobs"). Nothing staged, nothing committed.

**Extra scope, the sticky-header collision.** One source: `--header-h: 61px` on `:root` in
`src/index.css`, OUTSIDE `@theme`. It cannot go inside — `tests/canonical-tokens.test.ts`
requires `docs/_canonical/topfarms-tokens.css` to mirror the `@theme` declarations exactly, and
that file is not this ticket's; 61px is also a layout constant, not a brand token. Read by
JobSearch's mobile Filters row (`top-[var(--header-h)]`) and FilterSidebar's desktop rail
(`top-[calc(var(--header-h)+1rem)]`, keeping the 1rem it had). 61px is ShellNav's 44px content
+ `py-2` + the 1px rule: **arithmetic, not browser-measured.**

**Deviation: the shared `Input` change reaches four other call sites, and R1 does not close on
them.** `Input` merges the caller's `className` last, so `cn('… text-base md:text-[15px] …',
'text-[13px]')` resolves to `text-[13px] md:text-[15px]` — tailwind-merge drops the base
`text-base` for the override but keeps the `md:` one (measured by running the real strings
through `cn()`). Those four fields therefore stay **13px below md, and move 13px → 15px at md
and up**:

- `src/pages/verification/PhoneVerification.tsx:140` and `:168`
- `src/pages/verification/NzbnVerification.tsx:140` and `:173`

So R1 (16px below md, no iOS zoom) does NOT reach the phone-number, OTP or NZBN fields, and
desktop moved 2px on them. The ticket's class string was kept as written rather than reworked
into `max-md:text-base`, which would have preserved md+ exactly but put an idiom used nowhere
else in the repo on a shared primitive. The real fix is the owner's: drop `className="text-[13px]"`
at those four sites — the override is itself the R1 defect this row exists to close.

**The design gate fell from 11 findings to 9** (SearchHero 28px → `text-3xl`, JobSearch 18px →
`text-lg`; both Tailwind steps the gate does not scan). The pin is `--max 11` in `package.json`,
shared and likely to fall further as other wave-2 tickets land, so it is left alone here rather
than raced on. Ratchet it to the true count once the wave is in.

**Accessibility finding, pre-existing, not fixed here.** `PublicShell` applies `v13-shell` but
not `v13-dark`, so `.v13-shell :focus-visible` paints an **ink** ring on the `brand-900` hero:
`#12241a` on `#14532d` is **1.79:1**, and the quick-filter pills carry no `focus-visible:outline-*`
of their own. The new `Button` and the search input override it with `outline-brand`, `#15803d`
on `#14532d` = **1.81:1**. Both fail the 3:1 non-text threshold, so keyboard focus is invisible
across the whole hero. Unchanged by this ticket (the old raw submit button had the same ink ring),
and the fix is either `v13-dark` on the hero or a white ring in `src/index.css` — shared canon
CSS this ticket was fenced off from. Ratios computed from the token hexes, not sampled.

**Owed in the browser** (jsdom proves none of it):
- The two sticky offsets at 390px and 1440px: does each element sit flush under the 61px header?
- The count-and-sort row at 390px for a signed-in seeker with filters active. "Save search", the
  saved-searches dropdown and a now-16px `<select>` share one `justify-between` row that does not
  wrap. Fits by character-width estimate, not measured.
- The hero search bar at 390px with the submit now a `Button` at `text-[15px]` rather than 14px.

**Copy deliberately left alone**, as the ticket names none of it: "All Regions" (the hero region
placeholder), "Most Recent" / "Salary: High to Low" / "Location: Nearest" (the other sort
options), "Job Filters" (the drawer's `sr-only` title). Filtered-empty was already sentence case,
so that line was a no-op.
