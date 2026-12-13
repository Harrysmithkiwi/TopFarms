---
status: done
blocked_by: [01]
done_when: "npx tsc -b && npx vitest run tests/job-detail-canon.test.tsx tests/job-detail-sidebar-nulls.test.tsx tests/match-numbers-hidden-from-seekers.test.tsx && npx vitest run && npm run design-gate"
rows: [W2-job-detail-01, W2-job-detail-02, W2-job-detail-03, W2-job-detail-05, W2-job-detail-06, W2-job-detail-07, W2-job-detail-08, W2-job-detail-09, W2-job-detail-10]
---

# 05: Job detail on canon

**What to build:** a visitor or seeker on a job sees pill actions with canon labels, a 900 title, a sticky bar that wraps on a phone, honest copy feedback and stable salary formatting.

**Blocked by:** 01 (needs `buttonClasses`).

- [ ] Every button and button-styled link in `JobDetail.tsx` uses `Button` / `buttonClasses` (pill); no `transition-all` left in the file.
- [ ] Labels: "Browse Jobs" → "Find work"; "Log In" → "Sign in"; "Sign Up Free"/"Sign up free" → "Create a profile"; "Apply Now" → "Apply" (the "Applied" state stays).
- [ ] h1s (job title, not-found, draft) `font-black tracking-[-0.03em]`, ≥28px.
- [ ] Sticky visitor bar: wraps below `sm` (text above, buttons in a row), page bottom padding covers its real height.
- [ ] Breadcrumb current item truncates (`min-w-0 truncate`).
- [ ] Clipboard: `await navigator.clipboard.writeText(...)` in try/catch; success toast only on resolve, an error toast on reject. Both call sites.
- [ ] Salary `toLocaleString('en-NZ')`; `formatDate` pins `timeZone: 'Pacific/Auckland'`.
- [ ] Dialog scrim `bg-text/40` (ink tint, not black); apply textarea `text-base md:text-sm`.
- [ ] New `tests/job-detail-canon.test.tsx` with a fixture job: labels, rejected clipboard shows no "Link copied", salary formatted en-NZ. Existing job-detail and match-number tests stay green.
- [ ] Not in this ticket: W2-job-detail-04 (orchestrator reads `pg_policies`), -11 (carried).

## Comments

### 2026-12-11 — built

Goal: a visitor or seeker on a job sees canon pill actions, canon labels, a 900 title and
copy feedback that is true. Done, plus the orchestrator's extra scope (the breadcrumb bar
pinning behind the new sticky header).

Changed: `src/pages/jobs/JobDetail.tsx`, `src/components/ui/Breadcrumb.tsx`, new
`tests/job-detail-canon.test.tsx` (8 tests), `tests/craft-ratchet.test.ts` (pin 32 → 28,
measured), `tests/apply-and-onboarding-labels.test.tsx` (its four `/apply now/i` queries →
`'Apply'`).

**Sticky offsets use `--header-h`, not a literal.** The ticket-04 agent added
`:root { --header-h: 61px }` to `src/index.css` while this was in flight, so the breadcrumb
bar is `sticky top-[var(--header-h)]`. `index.css` was not edited here.

**Deviation — JobDetail.tsx:981 did NOT already clear it.** The handoff said the sidebar's
`sticky top-20` was fine. It was fine against the header alone: the header occupies 0–61px
and the breadcrumb bar then pins at 61–105px, so an 80px offset tucked the sidebar card 25px
under the breadcrumb. Raised to `top-[calc(var(--header-h)+60px)]` (121px: 61 + the bar's
44px + 16px of air). Arithmetic, not browser-verified.

**Deviation — page bottom padding.** `pb-24` (96px) covered the unwrapped bar. Wrapped below
`sm` the visitor bar is ~109px with one line of the sentence and ~129px with two, so the
visitor branch is `pb-36 sm:pb-24`. Seeker and employer keep `pb-24` (their bar is one
77px row). Arithmetic, not browser-verified — worth a look at 390px.

**Deviation — textarea size.** Ticket says `text-base md:text-sm`; spec §Inputs says
`md:text-[15px]`. Followed the ticket.

**Deviation — the "Applied" pill changed colour.** It was a grey `surface-2` slab; routed
through `Button` it is now the primary green at `disabled:opacity-50`. That is the system's
one disabled treatment, but it is a visible change the ticket did not ask for. Flag if the
grey was wanted.

Notes on the build:
- One `copyLink()` for both share sites rather than a guard at each: the breadcrumb's and
  the sidebar's handlers were the same four lines, and only one was named in the symptom.
- The salary test makes the ambient locale group with a dot. Under Node both
  `toLocaleString()` and `toLocaleString('en-NZ')` print `65,000`, so a plain text
  assertion would have been green before the fix.
- A source pin holds both sticky offsets, because jsdom computes no sticky offset. Its
  regex caught the class name in an explanatory comment of mine first; the comment was
  reworded rather than the gate loosened.
- `Find work` on the not-found branch was already correct at HEAD, so that assertion could
  not be watched red. It renders the branch (a malformed id, TF-008) rather than pinning the
  breadcrumb, which was the vacuous first draft.
- Untouched: `design-gate.mjs`'s `--max 11` pin. It read 11 before and after the button
  work and 9 afterwards, so the drop is not this ticket's; it is a ceiling and a shared file
  mid-wave either way.
- **Not browser-verified**, per the orchestrator's no-dev-server instruction: the wrapped
  visitor bar at 390px, the two sticky offsets, the breadcrumb truncation, and that
  Tailwind emits `pb-36`. All four are invisible in jsdom.

Gates, each run unpiped with its own exit code: `npx tsc -b` 0 · `npm run design-gate` 0
(9 of 11) · `node scripts/contrast.mjs` 0 (0 text pairs failing) · the three vitest files
`done_when` names 14/14, and those plus `apply-and-onboarding-labels` and `craft-ratchet`
22/22.

**`done_when` as a whole exits 1,** at its bare `npx vitest run` link: `tests/stage3a-routes.test.tsx
> employer view carries the fee table`. That is `src/pages/Pricing.tsx`, modified in the
working tree by another agent and never touched here. The full suite was run four times
across this build — 12 → 10 → 3 → 1 failures, all of them in the Pricing and ForEmployers
tests throughout, converging as that agent lands. `npm run design-gate`, the link after it,
exits 0 when run on its own.
