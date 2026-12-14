# NOW — where the work actually is

One screen. Written 2026-08-06 because state had spread across `STATE.md` (5 weeks stale),
four off-roadmap stream directories, session memory, and 66 git branches.

**Read this first, then the authority for whichever stream you're in.** If this file and a
stream doc disagree, the stream doc wins and this file is out of date — fix it.
**Which document is which: `docs/DOCUMENTATION.md`.** A document not listed there is history.

---

## 🧭 PILOT LAUNCH PLAN — 2026-12-13. Dated roadmap, L-01 and L-02 in PR.

**Latest (15 Dec): `.planning/launch-pilot/handoff-2026-12-15.md` and `report-2026-12-15.md`.** Then **read `.planning/launch-pilot/map.md`.** Destination: a six-week Canterbury pilot from about
19 January 2027 that produces one confirmed hire. Harry ruled on 52 questions (map § G-1 and
§ G-2); the design and pricing ones are also in `design-uplift/DECISIONS.md` § P5 and § P6. The
roadmap runs in five dated weeks: design and copy, backend changes over the holidays, prove the
loop on prod, ready the pilot, tranche 1 on 19 January. Tickets L-01 to L-26. Critical path
(audit 2026-12-13): L-17 → L-10 + L-13 → L-24 seeker alerts → L-05 → L-03 phone walks → L-21 → L-23.
**Audit 2026-12-13:** the verified work list is `.planning/launch-pilot/issues/audit-2026-12-13.md`. Q53–Q60 ruled (map G-3; Vercel stays on Hobby). Week-2 backend build starts now. **Waiting on Harry:** L-17 CI secrets, the farm names (L-21) and the group names (L-22).

PRs #94 (CI on Ubuntu 26.04, react-router patch) and #95 (GST on invoices, legacy document
URLs, three new sectors, F-07, Day 7) are merged and deployed; CI green on `5fa53e0`.

## 🎨 DESIGN UPLIFT v3.0 — 2026-12-12. LIVE IN PROD (pushed `9e74b8d`).

The whole app is on concept C (Satoshi, cream ground, straw seeker-side only, door radius): shared primitives, onboarding, seeker, employer, admin, email templates and a whole-app Phase 4 pass. One local commit per GOAL step (`a080537` → `0300c5e`); Wave 7 landed after Phase 4 because it waited on a question, and Phase 4 has a close-out commit. **Pushed 2026-12-12 as `9e74b8d`; Vercel production deploy succeeded and `/terms` reads 12 December 2026 live. Supabase Deploy redeployed every edge function on the same push, so the Wave 7 email templates are live.**

- **`BEFORE-FIRST-PUSH.md` is closed** (2026-12-12): every item is done or moved to `.planning/launch-pilot/map.md`.
- **Where each step stopped:** `.planning/_archive/2026-12-13/design-uplift/waves/<step>/handoff.md`; the run log is `.planning/_archive/2026-12-13/design-uplift/HANDOVER.md`; the retro is `waves/phase-4/retro.md`.
- **Gates now at zero:** design-gate `--max 0`, display-face floor 0/0/0, `transition-all` 0, `font-semibold` 0, off-scale and bare radii 0.
- **Harry's open decisions are all made** (DECISIONS § P5); the follow-on work is pilot-map tickets L-01 and L-08.

## 🟢 SESSION CLOSE — 2026-08-29. Seeker product shipped; launch gate is GREEN.

Nine commits, all pushed, all live on `www.topfarms.co.nz` (verified by loading the real
domain, not by trusting the deploy). Working tree clean. **Launch readiness 91/100 — 🟢
LAUNCH READY.** The 2026-08-25 block below is superseded on the score and on "the gap is
market": the engineering gap that mattered for a seeker-first launch was real, and is closed.

**1. The candidate product (`1e429a7` → `4f49baa`).** Return-to flow so apply/save/login
round-trips back to the job instead of a generic dashboard (`src/lib/returnTo.ts`, covers
OAuth + email round trips). Saved Jobs page (`/dashboard/seeker/saved`) — jobs were saveable
since Phase 9 with nowhere to see them. One nav source (`src/lib/seekerNav.ts`) killing a
three-way label drift, plus a mobile bottom nav (phones previously had NO route to Home,
Saved or Profile). Candidate Home rebuilt around "what do I do next": search card, For you /
Saved / Applied strip, one profile-strength formula. Design-critic gate run — 10 findings
fixed, two of them real bugs (waitlist false-positive on a failed count; undo-delete losing
the DELETE on early toast dismissal, latent in SavedSearches too).

**2. Journey audit, 12/12 scenarios (`776c827`).** Walked live on prod with temp accounts.
Two P1 dead-ends found and fixed: an employer with no profile row was trapped at `/jobs/new`
on an unrecoverable "please refresh"; a seeker with no profile got a *disabled* Apply button
whose guidance toast could never fire.

**3. Application lifecycle (`4576da3`, migration 107).** `application_events` (append-only,
client INSERT revoked), `applications.interview_accepted_at`, and `accept_interview()` —
ownership-validated, status-gated, idempotent. Interview accept was a toast with no write;
interview *decline* was worse, writing an employer-only edge that 097's trigger had been
rejecting since it shipped. Candidate timeline renders real events only. Proven on prod in a
rolled-back transaction (A1–A8) and end-to-end both sides.

**4. Acquisition fix (`018e9a6`) — the one that mattered most for Phase 1.** Seeker signup
existed ONLY in the footer; the header's only signup action was the employer's. And `/jobs`
is empty until employers arrive, so every one of ~200 seekers following "Find work" would
have landed on an empty board whose only CTA was *"post the first job free"*. Header now
carries `Create a profile` (green) beside `Post a job` (outlined); the empty board leads with
"create a profile and we'll match you the moment roles land".

### Where to pick up

**Launch sequencing, not code.** Phase 1 ~200 seekers, Phase 2 ~100 employers +48h.

- **One operator action before signups open:** Supabase Auth → enable **leaked-password
  protection (HIBP)**. It is OFF. Dashboard toggle, not a code change. Signup already enforces
  10-char letter+number, so this is defence in depth.
- **Security verified at the boundary**, not through the UI: anon blocked on every sensitive
  table; horizontal IDOR blocked both roles; seeker→`hired` self-promotion rejected by the 097
  trigger; cross-account `accept_interview` rejected. Data integrity: 0 orphans/dupes/invalid
  statuses.
- **P2, deliberately deferred:** seeker job alerts (blocked on the UEMA consent posture),
  interview *scheduling*, notification sends (`application_events` is the ready-made hook),
  payment/placement-fee flow (needs a real hire).
- **Not re-verified this session:** email-verification round trip (no test inbox; operator
  proved it 2026-08-21, routing is unit-tested).
- **Kept in prod deliberately:** a `CI Fixture Farm` employer profile for the CI test account.
  It fixes the a11y sweep, which had only ever reached `/jobs/new` through the bug `776c827`
  closed. Do not delete it.

Full launch scorecard artifact: https://claude.ai/code/artifact/eb18d420-36d8-4bd2-a7b4-21372fe0f11d
Journey audit artifact: https://claude.ai/code/artifact/c96e11d8-317c-4bd7-b3a8-6d7f30fedef5

---

## 🟢 SESSION CLOSE — 2026-08-25. Engineering is done. The gap is market, not code.

Everything below this block is still true. Three things changed today, all shipped to prod,
all pushed, working tree clean.

**1. Accessibility — the gate was pointed at the wrong screens.** Three remaining defects
fixed (four unnamed file inputs, not one — `getInputProps` had the same bug in four places).
Then the real fix: `tests/e2e/a11y.spec.ts` had been scanning a dashboard twice and a wizard
never, because the CI accounts are already onboarded and it *logged* the redirect instead of
failing on it. `tests/wizard-steps-a11y.test.tsx` now runs axe on **all 23 wizard steps** with
no account and no prod state, on every commit. Proven by checking out `8461cbe` and watching
it go red on three steps the browser sweep never reached.

**2. Design system v2.1 — SHIPPED.** `src/index.css` held **three token worlds**; it now holds
one. The v13 sand/lime/Archivo fork and the v14 marketing dictionary are both deleted.
`--font-display` resolved to **Inter** until today — that one line is why the app and the
landing page read as two products. Six gates hold it, each proven red first. Stylesheet
85.0KB → 69.0KB. Full record: `docs/design/AUDIT.md`, canon: `docs/_canonical/`.

**3. Documentation consolidated.** `.planning/` 424 → **59** live files (357 archived, nothing
deleted). `docs/` root 30 → 11. Six conflicting readiness scores → **one**: `LAUNCH.md` used
to open with 93/100 and correct itself to 53 four lines later. `PRE-LAUNCH-CHECKLIST.md` owns
the number now. Survey and plan: `docs/DOC-AUDIT-2026-08-25.md`.

### Where to pick up

**Not in the codebase.** The score is 72 with an engineering ceiling of ~81, and the remaining
points need a market. The live number is unchanged by any of today's work, and that is the
point: design consistency was cheap to lock and buys nothing on its own.

**The critical path is supply-first outreach**, unchanged since 2026-08-25 morning:
`lead_staging` holds **167 employer leads and 1 seeker**. The seeker lane is built — same
table, same admin screen, same RPCs — and empty. Contact ~200 seekers FIRST so an employer
arrives to a populated pool. Two things to settle before sending, both in
`.planning/prompts/NEXT-SLICE-PROMPT.md`: the **consent posture** under UEMA 2007 (a job ad
invites contact; a Facebook post saying "looking for dairy work" does not), and **where the
200 come from** (`docs/SEEKER-INSIGHTS.md` says NZ farming Facebook groups — manual capture or
in-group posting, not a scraper).

**Optional engineering, none of it blocking:** `--color-brand` and `--color-brand-hover` now
hold the same value and the repo's token names sit one position out of phase with the spec —
~154 renames for zero visual change, deliberately deferred. And 11 font-size literals remain
off the ramp, pinned in the design gate, waiting on the open 14px ruling.

---

## ✅ Phase 1 (the signup blocker) is CLOSED — 2026-08-21

The auth gate that capped the whole audit at 46/100 is proven shut-then-open on live prod.

- **Route live:** `/auth/confirm/:type/:tokenHash` returns 200 on `www.topfarms.co.nz`.
- **All FIVE templates carry `{{ .TokenHash }}` and none carry `{{ .ConfirmationURL }}`** —
  verified by reading the live auth config back, not by recalling the edit.
- ⚠ **`invite` was still broken** and nobody had noticed: it was the one template left on
  `{{ .ConfirmationURL }}`, unbranded, while the route already accepted `invite` as a valid
  type. Not reachable from the app — but a user invited from the Supabase dashboard would
  have hit the identical bug. Patched 2026-08-21.
- **Proven end to end on live prod** (recovery flow, which shares the fix): real send →
  Resend → Gmail in 3s → delivered link byte-identical in both the button href and the
  plain-text fallback, no `=` near the token → opened in a real browser → `verifyOtp`
  accepted → redirected to `/auth/reset` → **authenticated session established**
  (`aud: authenticated`, `amr: ["otp"]`, correct `sub`). Session purged, tab closed, no
  password set, account unchanged.

**Signup was walked end to end by the operator 2026-08-21 and it works** — employer signup,
delivered link, verification, employer dashboard. Phase 1 is closed on evidence, not on
inference.

**Walking it immediately surfaced the NEXT gate, now also fixed** (`4446fa7`, PR #88):
employer onboarding **step 2 failed on every attempt**. `inz_accreditation_expires` is a
DATE column, Postgres rejects `''` with 22007, and because the step saves the whole form in
ONE upsert that single empty string failed EVERY field on it — which is why the symptom read
as a broken form rather than a broken field. Reachable without ever typing a date:
react-hook-form v7 keeps the value of a field that was mounted and then hidden, so toggling
INZ accreditation on and then off leaves `''` behind. The seeker form already had this guard;
the employer form never did.

**CI is green on `main` again** (`15e577b`, PR #89) — first time since 2026-08-19. It had been
red since the v12 landing landed, because three e2e assertions still described the old
homepage. None of them had found a product defect.

⚠ **Two things left open on purpose, both flagged rather than silently resolved:**
- The **numeric-tier invariant** (`listing_tier in (2,3)`) now has no mounted caller.
  `OpenRolesSection` still holds the fix but nothing renders it — `V12Roles` replaced it.
  Either it comes back or it is dead code. Product call.
- The onboarding **number fields** use `z.coerce.number()`, and `Number('')` is `0` — so an
  empty herd size or property size stores **0 rather than null**. No crash, wrong data.

## 2026-08-25 morning — supply-first sequencing (still the plan; its engineering half is DONE)

**SEQUENCING CORRECTED BY THE OPERATOR: supply first.** Contact ~200 JOB SEEKERS, get them
signed up, and only then approach employers — so an employer arrives to a populated pool
instead of posting into silence. Every earlier note in this file saying "send employer
tranche 1 first" is SUPERSEDED. The 9 employer drafts stay parked.

**The blocker for that is inventory, not code.** Measured on prod 2026-08-25:
`lead_staging` holds **167 employer leads pending and exactly 1 seeker**. The seeker lane
is BUILT (same table, discriminated by `structured->>'kind'`, own `AdminSeekerStaging`
screen, same dedupe and approval RPCs) — it is simply empty. Getting to ~200 seekers is a
harvesting + consent problem and it is the real critical path. Two operator decisions
first: the UEMA consent posture for individuals (an employer's ad invites contact; a
person posting "looking for dairy work" in a FB group has not), and where the 200 come
from (`docs/SEEKER-INSIGHTS.md` says NZ farming Facebook groups → manual capture or
in-group posting, not a scraper).

~~**Engineering left before launch — one slice:**~~ **DONE 2026-08-25**, see the session-close
block at the top. The three a11y defects are fixed (four unnamed file inputs, not one) and the
gate blind spot is closed — `tests/wizard-steps-a11y.test.tsx` runs axe on all 23 wizard steps
with no account and no prod state. `/jobs/new` joined the browser sweep, and an unpredicted
landing surface now FAILS instead of being logged. Nothing engineering-side is blocking.

**UAT closed 2026-08-25.** Employer and seeker journeys both walked end to end on live
prod, on an iPhone profile: signup → email → verification → onboarding → publish →
apply → match → password reset. Blank optional numbers store NULL not 0 on BOTH sides;
match scores blank salary 5/ experience 6 (neutral, the B3 bug); seeker never sees a
numeric score ("Strong match"); password reset proven by logging in with the new password.
All test data purged.

## ▶ 2026-08-24 (final) — minimal landing LIVE, illustrations deleted for good

`b73367d` is on prod and verified by rendering the live site. No illustration, no
photography, one audience fork (it used to be stated twice). **`PastoralScene.tsx` is
deleted and `tests/marketing-v12-port.test.tsx` fails if it or any import returns** — the
hand-drawn farm art was rejected twice and regenerated the second time only because the
file survived. Do not recreate it. Where a comp shows photography and none exists, ship a
clean ground and ASK; where it shows product UI, render real product UI small.

Strategy for launch + revenue: `.planning/PATH-TO-50K-MRR.md`. Next move is still not
code — it is sending tranche 1.

## ▶ 2026-08-24 (earlier) — the marketing surface moved to v14, one design world

The operator ruled the v12 landing had not landed and pinned a new comp ("TopFarms
landing page final draft.png"). The comp's palette IS the portal system (#16A34A, Inter,
near-white), so the retheme was done at TOKEN level in `src/index.css`: Home was rebuilt
(split hero with an honest product preview, single nav bar, no audience toggle, rich
footer), and ForEmployers / Pricing / legal came along free. Canon is now
`docs/design/MARKETING-DESIGN.md`; v12-DIRECTIVE carries a supersede banner; CLAUDE.md
§10 updated. One label per intent sitewide: "Find work" / "Post a job". Verified at
1440/768/390 via Playwright CLI. NOT PUSHED without the operator.

## ▶ START HERE — `.planning/PRE-LAUNCH-CHECKLIST.md`

**2026-08-24 — `legal/` is ported to v12. There is no public route left on v13.** That was
the last checklist item Claude could close alone; B5 is ticked with evidence. Everything
still open is either yours to walk (B1-B4, B6) or needs a real farmer (C, E).


**Session closed 2026-08-21.** Everything that can be engineered before a real farmer arrives
is done and on `main`. The next move is not code: it is **sending tranche 1**.

- **Drafts ready:** `.planning/outreach/TRANCHE-01-DRAFT.md` — 9 emails, UEMA-verified,
  nothing sent, nothing promoted to `leads` (promotion is the human approval gate).
- **Checklist:** `.planning/PRE-LAUNCH-CHECKLIST.md` — what must pass before the tranche,
  before taking money, and the six do-not-launch conditions.
- **Review artifact:** the 80→100 audit, the landing-concept read and the design-system gap
  analysis were published as an artifact 2026-08-21 (see `/artifacts`).

⚠ **The score is 72, not 80.** The tracker reached ~80 by summing per-phase deltas; the work
order's own rule is a re-walk of the eight dimensions with the same weights. Re-walked, it is
72. Engineering ceiling is ~81 — **19 of the remaining 28 points require a market**, not a
commit.

**Three decisions parked for the operator**, all recorded rather than inferred:
1. The design-system board mandates **photography**, and one sample is a smiling farmer with
   folded arms — which `PRODUCT.md` names as an anti-reference in those exact words. The app
   ships zero photos by a v12 decision made on rural-data grounds.
2. **Satoshi** would be a sixth font family and is not on Google Fonts. If adopted it should
   replace Inter in the portals, not join them.
3. The **`main` branch rule** — solo review is unsatisfiable, so every merge is logged as an
   `--admin` bypass.

---

## ✅ Pre-outreach hardening — 2026-08-21 (PR #93, merged)

**The ordering principle this session settled, and the reason it matters:** every remaining
engineering task is reversible; **sending to the list is not.** ~51 addresses, one clean shot.
So the test for what ships before tranche 1 is *does this change what a recipient
experiences?* — not which audit dimension it belongs to. That cut the plan differently from
its phase numbers, and three things moved ahead of Phase 3.

| | |
|---|---|
| `cebc1fd` | **Empty number boxes stored `0`, not null** — and 093 branches on `IS NULL` to mean "score neutrally". A blank seeker `min_salary` scored **8/8 against every job**; a blank job `salary_max` scored **0/8 against every seeker**; blank `years_experience` read as a rank beginner. Silent: no crash, no Sentry event, no failing test — only bad matches, which is the product. Invisible today because there is no real data. One shared `optionalNumber()`; 13 tests, 7 red when reverted |
| `7418d12` | **`Sentry.setUser`** (opaque id only, both entry points, cleared on sign-out, latched against the lazy chunk) — without it Phase 6 step 4 cannot be built. **`environment` now host-derived**: it was `import.meta.env.MODE`, which is `production` for every vite build *including preview deploys*. Plus the last 14 seeker-path `console.error` → `reportError` |
| `58c3d6b` | **Migration 104 — the advisor's one-liner was NOT applied.** See below; this is the session's most important negative result |
| `cea7e5f` | **`/for-employers` + `/pricing` ported to v12.** "See pricing" from the landing no longer drops the visitor into the old design mid-journey. Content byte-identical; browser-verified at 1440 and 390 in both audiences, 0 console errors; 20 tests |

⚠ **The `security_invoker` fix in the work order would have broken `/jobs` for every anonymous
visitor.** Probed on prod in rolled-back transactions rather than applied: the bare
`ALTER VIEW` raises **42501 permission denied** for anon, and the public jobs board reaches
employer data through `marketplace_employer_profiles!inner`, so it would have rendered **zero
rows** — on the exact surface outreach lands on. Cause: **059 §3 is only partly live** (the
`public marketplace read` policy does not exist; anon has no column grants; only the
`authenticated` grants survived). And the *full* 059 restore still regresses seekers —
`before=1 after=0` for an employer whose only job is `filled`, because under invoker rights
the view reads `jobs` as the caller and caller RLS is `status='active'`, so filling a job
drops the farm name from that seeker's own application history. Migration 104 records all of
it; **the advisor ERROR stays open by decision**, with three options for the operator.

**This is the third consecutive audit finding whose proposed fix was wrong-shaped** (Phase 2's
suppression insert, this, and the bounce premise). Constraint 6 is earning its keep.

---

## ✅ Phase 2 (deliverability) — bounce triage + draft guard, 2026-08-21

**The 11 bounces are ALL synthetic.** Enumerated from the full Resend send log (42 sends)
via the resend MCP, not the dashboard: `not_an_email@example.test` ×9 and
`probe-a@example.test` ×1 (2026-08-13/15 template probes), plus
`e2e-signup-…@topfarms.co.nz` ×1 (2026-08-21 E2E). **No real address has ever bounced,
because no real lead has ever been emailed.** The ~30% rate is a test artifact; the sending
reputation carries no real damage. Proven by SQL: 0 rows in `leads`/`lead_staging` carry any
bounced address; `lead_suppression` is 0 rows and correctly so.

⚠ **The work order's Phase 2 step 2 was wrong as written** (constraint 6 vindicated):
`lead_suppression` is keyed on `_lead_suppression_key(name, type)` — farm identity, not
email. Inserting bounced *addresses* would create rows nothing ever matches. Nothing was
inserted; the reconciliation against Resend's own suppression list (1 entry, the fake E2E
address — theirs, correctly) found nothing to move in either direction.

**The drafting gap is closed:** `lead-draft-email` now refuses `status = 'dead'` leads and
any lead whose region-less 087 key is in `lead_suppression` (409). Guard proven to fail
when removed (4/4 test failures with the fix stashed) — `tests/lead-draft-suppression-guard.test.ts`.

**Warm-up plan (binding for Phase 6):** tranche 1 is 10–15 sends max, then HOLD 24h and
re-read the Resend log before tranche 2. Any real hard bounce: leave it to Resend's
auto-suppression AND mark the lead dead (`admin_lead_suppress`) so it is never redrafted.
Auth email shares this sending reputation — outreach recklessness breaks signup for
everyone, which is why the tranche cap is not negotiable.

---

## ▶ Next session, start here — READ `.planning/prompts/_spent/UPLIFT-95-PROMPT.md`

**That file is the paste-ready work order: six phases + M3 from the 46/100 audit to
launch-ready, with gates, owners and the two operator decisions that block everything
(push the unpushed stack? can the concept art be re-exported at 2048px+?).**
`NEXT-SESSION-PROMPT.md` below remains authoritative for the landing-page detail Phase 5
references — it is superseded as the opener, not deleted.

## ▶ Superseded opener — `.planning/prompts/_spent/NEXT-SESSION-PROMPT.md`

**That file is the paste-ready restart prompt. Next session is the LANDING PAGE / MARKETING
UPLIFT.**

**Where it stands:** a v12 landing page is built, committed and **NOT PUSHED** (`8d3a3dd`).
Layout, type, routes, copy and a11y are all verified correct. **The artwork is wrong and the
operator rejected it** — their concept HTML specified real photographs and the build
substituted flat vector SVG, so it matches neither the reference PNG nor the HTML. The fix is
already in the repo: `docs/design/design-reference/Farm photos/` holds real NZ farm
photography the operator curated, which is also what PRODUCT.md Design Principle 2 asked for.
Only one asset (1900px) is wide enough for a full-bleed hero — the hero treatment is an
operator decision, not a solo one.

**Still the blocker, unrelated to design:** nobody can complete signup. Verification emails
deliver a corrupted link that fails 100% of the time — quoted-printable decoded twice, so
`token=3D46b4…` becomes `tokenF…`. Deterministic, and it hits password reset and magic link
too. Full diagnosis and the recommended path-based fix are in the restart prompt.

Also shipped 2026-08-19/20 and live in prod: the onboarding grant fix (migration `103`), the
Anthropic SDK pin, 27 error sites moved to `reportError`, the capture-drawer clipboard fix,
the lead staleness badge, and three auth/a11y defects found walking signup on live prod.

---

## ▶ D4 + SearchHero entry — 2026-08-19

**D4 (INZ register verification) is DONE at Stage 1, and Stages 2–3 are CLOSED, not deferred.**
Stage 0 opened the register in a browser: it **is** keyed on NZBN and **does** publish an expiry,
and **INZ's terms of use forbid scripted access** — "standard web browsers only, unless we agree
otherwise". Evidence: `docs/immigration/06-inz-register-verification.md`. So there is no Edge
Function and there never will be without an agreement with MBIE (or an OIA request for the list
as a dataset — recorded in `06` §6 with its staleness cost). Migration `101` ships the manual
version: an admin sees the claim beside the NZBN on `/admin/documents`, opens the register
themselves, and presses one of two buttons.

**Three operator decisions were taken and are now load-bearing** — do not quietly reverse them:

1. **A refusal clears the claim and nothing else.** Jobs are untouched, the stated expiry
   survives. Four of the five reasons a check fails are innocent (opted-out publication, a
   mistyped digit in 13, a trading-name mismatch, a lapsed date).
2. **Accreditation stays an attribute, never a trust-ladder rung** (F-11), and **the
   seeker-facing badge is deliberately NOT built yet** — nothing renders `accredited_employer`
   to a seeker today, so a "verified" flag would be a column with no reader. It lands in the
   same commit as the badge, and the `/jobs` filter copy changes once more then.
3. **Not chargeable.** The paid work is helping a farm *get* accredited (`02-legal-line.md`), not
   looking one up.

**Also shipped:** `<SearchHero />` on `/jobs` was mounted with **no props at all** — search box,
region dropdown and all five pills inert (F-17 family), plus a fifth region vocabulary that
matched nothing in the database. Wired, region rebuilt from `NZ_REGIONS`, pills rebuilt from
`ROLE_TYPES`.

**Still open from the D4 lane:** the automated email to an employer whose claim was cleared is
deliberately not built — the admin screen shows the cleared claim with its date; write the email
by hand until that is tedious. And the seeker-facing badge above.

**Audit F-19 is CLOSED (migration `102`, deployed 2026-08-19).** There was no delivery record
anywhere, so every sender decided from derived state. The one that mattered was
**`notify-job-filled`**, not the match alert: `handle_job_filled` fires whenever a job's status
*becomes* `filled` and the function emails **every unresolved applicant**, so fill → reopen →
fill emailed all of them twice. `notification_sends` + claim-by-insert; the unique index is
PARTIAL on `failed_at IS NULL` so a failure can be retried without deleting the evidence.
`send-followup-emails` and `send-document-status-email` were left alone — both already hold a
record, and re-sending the second is the documented operator retry path.

**⚠ The `.env` Anthropic key is still dead** (probed 2026-08-19: 400, credit too low), so
`scripts/seeker-extraction-check.ts` cannot run. **But the EDGE secret is a separate question and
was working**: 24 rows staged 2026-08-17 21:12 UTC at avg confidence 0.86, and across all 127
`lead_staging` rows there are **zero** at confidence 0 and zero with a Claude failure. The
`lead-harvest` cron runs 02:00 UTC daily and re-answers it for free.

**⚠ New, and it changes what B4 is:** **no seeker row has ever been staged.** All 127
`lead_staging` rows are `type='employer'` (81 nzfarmingjobs, 24 trademe, 20 fb_manual_capture,
2 manual_paste). The seeker fork is coded and tested but has **never run in production** — so
pasting one post is a first run, not a regression check. Budget for it failing on something
other than credit.

---

## ▶ Previous entry — updated 2026-08-17 (evening)

**2026-08-18: the next batch is written up as a paste-ready work order —
`.planning/prompts/_spent/NEXT-BATCH-PROMPT.md` (Phases B→C→D→E). Phase A, sending the first outreach batch, is
DEFERRED by operator decision; M3 is not the goal of that batch.**

**⚠ BLOCKED, and it blocks B4: the Anthropic API key in `.env` returns 400 "Your credit balance
is too low".** So the B3 behaviour gate could not run — `scripts/seeker-extraction-check.ts`
replays the real prompt and schema against Haiku and needs credit. **Whether the Edge secret
`ANTHROPIC_API_KEY` is the same exhausted key is unknown.** It matters: `lead-intake` degrades
*honestly* but silently to `confidence 0` / `missing_fields ['all — unstructured (claude 400)']`,
so bulk-loading 100–200 seeker posts against a dead key stages 100–200 unusable rows that each
look staged. Last evidence of working structuring is **2026-08-11** (rows at confidence
0.88–0.95). **Before B4: top up credit, then paste ONE post and check the drawer shows Terms and
a confidence above 0.** Two minutes, and it decides whether the whole batch is worth pasting.

**A full read-only DSA audit ran 2026-08-17 across 19 subsystems. Read
`.planning/DSA-AUDIT-2026-08-17.md` BEFORE picking anything up.** 27 verified defects, each
re-checked against the live database rather than taken from the reviewing agent.

**Then read `.planning/EMPLOYER-WALK-2026-08-17.md`.** The employer flow was driven end to end
on live prod that evening — fresh signup, email confirmation, all 8 onboarding steps, the whole
verification ladder. It corrects the audit in two places and found two defects the audit missed.
Where the two documents disagree, **the walk wins** — it is empirical.

### Closed on 2026-08-17 — do not pick these up again

- **F-11 identity rungs — `163cc29`, migration 086 (applied, verified in `pg_proc`).** The audit
  and 085 both had the cause wrong. The payload was never the problem: the **upsert form** was.
  PostgREST puts the conflict keys in `ON CONFLICT … DO UPDATE SET` and Postgres checks UPDATE
  privilege at *plan* time, while `authenticated` holds INSERT-only on `employer_id`/`method` —
  so `nzbn` AND `document` returned 42501 on the **first** submit, not just a resubmit. Proven on
  prod: identical payload, plain INSERT 201 vs upsert 42501. 085's claim that `DocumentUpload`
  "already worked" was false. Now on `employer_submit_verification()`, `status` hard-coded to
  `'pending'` so the queue still rules. Also fixes a stale verdict — a *rejected* employer
  resubmitting used to keep `status='rejected'` on brand-new evidence.
- **F-12 + F-12b — `e65a5a1`.** F-12b was the real blocker and is **not** in the audit: a
  confirmed employer was signed in and stranded on "Check your inbox", because supabase-js
  consumes the URL hash at module init and fires `SIGNED_IN` before `VerifyEmail` mounts. The
  handler never ran, so F-12's `?? 'seeker'` was never even reached — which is why the audit's
  predicted "Access Denied" is not what actually happens. Reproduced twice, once on wiped storage.

### F-11 IS NOW FULLY CLOSED — proven on prod, 2026-08-17

**An employer reached `Fully Verified` on live prod.** First time in the project's history; the
ladder had never been climbable past its first rung. Every rung is now earnable:

  email       `employer_sync_self_verifications` mirrors `auth.users.email_confirmed_at`
  identity    `employer_submit_verification` (086) — nzbn OR document, admin-reviewed
  farm photo  `employer_record_farm_photo` — self-verifying by operator decision

**Phone was dropped from the ladder rather than enabling Twilio** (`9b4256f`, operator decision).
It was unearnable — phone auth is disabled project-wide and `updateUser({ phone })` returns
500 `"Unable to get SMS provider"` — and it was the wrong signal: an NZBN is a government
registry number, a confirmed mobile proves someone held a phone for thirty seconds. The ladder
is now `basic` = email, `verified` = email + identity, `fully_verified` = + farm photo. The
Phone card is removed too; `PhoneVerification` and the RPC's phone branch are kept, so restoring
it is a revert once Twilio exists. **Do not re-add phone to the ladder without that decision
being reversed** — `tests/trust-ladder.test.ts` will fail 4 if you do.

Also closed: the **Facebook button is deleted** from `/signup` and `/login` (`aa2f2d5`) — the
provider was never enabled (`authorize?provider=facebook` → 400) so it had never worked, and
`signInWithOAuth` is now typed to the single literal `'google'` to stop it returning. And a
**rejected verification now shows an "Action needed" badge** — before, all three chip branches
were false for `rejected`, so the card looked untouched while silently needing the employer to act.

### Also closed 2026-08-17 — the pre-outreach security + compliance pass

Four findings, sequenced deliberately around the fact that **prod still holds zero real
users and zero jobs**, which is the cheapest possible moment for all of them.

- **F-21 — `9c03d3f`, migration 087.** The opt-out control. Applied at **0 leads contacted**,
  so the compliance gap cost nothing; from the first send it would have. Also fixed the half
  an RPC alone would not: suppression keyed on `name|region|type` while `region` is null ~1 row
  in 11, so an opt-out silently stopped holding on re-harvest. Separate
  `_lead_suppression_key(name, type)`; dedupe keeps its region-bearing fingerprint.
- **F-01 — `c69eb52`, migration 088.** Suspension now gates. **Read the commit before touching
  this:** the one-line fix the audit describes would have been a *security regression*.
  `get_user_role` returning NULL is fine for all 22 policies (they use `=`, fail closed) but
  `_admin_gate` used `!= 'admin'`, and `NULL != 'admin'` is NULL, which does not fire an `IF`.
  Shipping the predicate alone would have opened the admin gate to **any authenticated user
  with no `user_roles` row**. Both functions must stay in one migration.
- **F-02 — `8badbfa`, migration 089.** 38 employer columns were readable by any seeker. The
  audit's prescribed fix would have taken the marketplace dark — the view is
  `security_invoker=true`, so dropping the base policy returns zero rows to anon and every
  logged-in seeker. The view now stands on its own `WHERE` at owner rights instead.
- **F-22 — `08fcc6f`.** Role filters. The forked list also invented four roles that do not
  exist and omitted four that do, so a case-mapping layer would still have been wrong.

**Two of the four audit fix-shapes were wrong in ways that would have caused an incident.**
Treat the audit's "Fix" column as a hypothesis, not a spec — verify against live catalogs first.

**Prod is now clean:** the three `+e2e-emp-0817*` test accounts and the Kowhai Downs profile
with its fabricated NZBN are deleted. 4 users remain — `admin@`, `+ci-seeker`, `+ci-employer`,
`+uat16aug`. **Both CI accounts survive**, so `E2E_REQUIRED_ROLES` stays green. 0 employer
profiles, 0 verifications, 0 jobs. The first real employer will genuinely be the first row.

### Still blocking

1. **M3 — one real listing.** Unchanged since 2026-08-07 and now the *only* thing gating
   launch. **Outreach has not actually been sent**: 104 staged, 2 promoted, **0 contacted**.
   Everything downstream waits on this single event — the payment path (never run in prod),
   the match alert (never fired), M4's cold-start check, §4 payment verification, S2's positive
   read, and v2.1 Phases 24–26 (explicitly gated on "real ag-employer liquidity").
2. **PEND-01** — Stripe test→live swap, needs a real $0.50 charge and refund. Blocks
   `/gsd:complete-milestone v2.0`. Also downstream of a listing.

**Best single code slice: F-01** — add `AND is_active` to `get_user_role`. One predicate, one
function body, no policy DDL, and suspension starts working across ~30 policies and 51 RPCs at
once. Nothing else in the register has that ratio.

**Three sequencing constraints that will bite if ignored:**
- F-15 and F-20 both rewrite the same four trigger functions in 072 — **one migration or the
  second silently reverts the first.**
- F-04 depends on F-03's trigger existing.
- F-05 before F-06 — idempotency is what makes the retry F-06's constraint assumes safe.

**Test data left in prod, yours to purge:** two employer accounts
(`admin.topfarms+e2e-emp-0817@gmail.com` and `…-0817b@gmail.com`), one complete
`employer_profiles` row (Kowhai Downs Station), and its `employer_verifications` rows carrying a
fabricated NZBN and `https://example.test/…` URLs. Nothing was deleted.

**Both write connectors are back.** The claude.ai Supabase connector applied 086 and recorded
`20260816223150`; `vercel whoami`/`ls` work and never needed `vercel login`. The 2026-08-17
morning note claiming both had lapsed is stale.

---

## Previous entry — 2026-08-16

`main` = `b93a9c5`, tree clean, CI green on all of today's commits.

**OUTREACH TO REAL JOB SEEKERS AND EMPLOYERS BEGINS 2026-08-17.** From that point the signup
flow has real strangers in it and must be trusted, not assumed. The seeker signup + profile flow
was driven end to end on live prod 2026-08-16 and verified field-by-field against the database.
**The employer signup → onboarding → post-a-job flow has NOT been re-driven since today's
changes** — that is the largest untested path going into outreach, and employers are half the
audience being contacted.

**Sentry is LIVE** (project `topfarms-web`, EU region, errors only). One gap remains and it is
not code: **post one real job listing.** It unblocks the payment path (never run in prod), the
employer experience, and it is the live test of the match alert. Guide:
`.planning/_archive/go-live/OPERATOR-GUIDES.md`.

**Deploy-trust caveat, 2026-08-16.** A push to `main` (`b93a9c5`) passed CI and produced NO
git-sourced Vercel deployment — verified via the API: every other push that day has
`source='git'` within a minute, that one has only my later `source='cli'` deploy. The Git link
itself is intact and correct (`github`, `Harrysmithkiwi/TopFarms`, `productionBranch: main`,
credential present, no `commandForIgnoringBuildStep`), and other projects were sitting `Queued`
in the same window, so this reads as a dropped or delayed platform event rather than a broken
connection. **Do not treat "pushed to main" as "live" — verify the deploy.** Cheapest check:
`curl` the API deployments list and confirm a `source='git'` entry exists for your SHA.

Engineering work that is unblocked, in order:

1. **Nothing is blocking launch that is mine to fix.** The one remaining gap is an operator act —
   post a listing. Step-by-step guide in `.planning/_archive/go-live/OPERATOR-GUIDES.md`.
2. **When the first listing exists, verify the match alert end to end.** The path has never
   fired: prod has zero jobs and is never seeded. Confirm the email lands at
   `admin.topfarms@gmail.com`, then confirm `match_scores` rows match what it listed.
3. **Also unblocked by that first listing:** M4's cold-start check, §4 payment verification,
   and S2's positive read (the `seeker_documents` employer policy returns 200 but has never
   returned an actual row — recheck at the first real application).
4. **Both of these are now DONE — do not pick them up again.** The `ChipSelector` / `Select`
   a11y pass shipped on 2026-08-11 (`dac7e06`, findings 4 + 5 closed at the primitives), and
   the shed-type wart shipped 2026-08-14 (below). What remains from that gap analysis is §6
   polish only: the `406` on a brand-new employer's first load, `color-contrast` serious on
   step 8, `landmark-unique` moderate on every step, and the step-8 `h2` scale drift.

**Shipped 2026-08-16:**

- **Seekers could not edit their profile at all.** `/onboarding/seeker` hard-redirects once
  `onboarding_complete` is true, and three "Edit Profile" affordances — the persistent sidebar
  item, the dashboard link, the completion screen — all pointed at it, so every one was a no-op.
  The redirect's own comment anticipated a `/profile` route that was never built. Now
  `/dashboard/seeker/profile`: section list, Edit per section, form expands in place. It reuses
  the six onboarding step components (new `submitLabel` prop) rather than reimplementing their
  forms, so the Phase 5.6 prefill guards are not duplicated. Employers were never affected —
  `EmployerOnboarding` has no `navigate()` at all. `36d1d2e`.
- **Contact details are their own section.** Name and phone were already editable — inside step
  1, under the heading "Farm type & region", where nobody would look. Split into a "Your
  details" section, first, summarised with the name and phone themselves. State + prefill guard
  extracted to `useSeekerContact`, inputs to `SeekerContactFields`. **No confirmation step on
  name/phone, deliberately** — 2FA guards logging in; once a session exists a second factor on a
  field edit adds friction without stopping the attack. Email (the login identity) is still not
  editable; when it lands it must use Supabase's confirm flow with Secure email change ON.
  `38d696e`.
- **Sentry was leaking the PII it claimed to scrub.** Found by firing a probe error at PROD and
  reading the envelope off the wire. `beforeSend` scrubbed `extra` and `contexts` only — the
  same email and phone travelled raw in the exception message (the issue *headline*), the console
  breadcrumb, and its nested arguments. ~59 `console.error` calls feed that path. Also raised the
  recursion cap 6 → 10: the old limit returned the remainder **unscrubbed**, failing open exactly
  at `breadcrumbs → data → arguments → object → string`. Re-probed after deploy: 0 raw email, 0
  raw phone, 12 redaction markers. `b93a9c5`.
- Also fixed: `nz_citizen` rendered as "Nz Citizen" in three places including `ApplicantPanel`,
  the employer-facing surface behind a paid placement (label maps existed and were bypassed); and
  `role_type_pref` was missing from the onboarding prefill while step 1 read it as a default, so
  leaving mid-onboarding cleared the seeker's chosen roles and the next upsert wrote that over
  the real value.
- Gate on each: `tsc -b` 0, lint 0 errors at the 54 pin, build 0, 696 tests. All three
  mutation-checked.

**Shipped 2026-08-14 (launch morning):**

- **Shed type is dairy-only.** It was required on every sector, so a Sheep & Beef, cropping or
  deer employer could not submit — and the same rule existed **twice**, in the job wizard AND
  in employer onboarding step 2. The onboarding one was the worse of the pair: it blocked
  profile completion at the front of the funnel, not just one listing. Both now gate on farm
  type; required only for dairy; hidden fields cleared on submit so a dairy prefill cannot ride
  onto a non-dairy job. The dairy path is byte-identical — this is a no-op for dairy employers.
  `compute_match_score` already handled it (`v_shed_applicable` false on an empty `shed_type`,
  dimension drops out of the denominator), so no DB change was needed.
- **`PostJob` live preview showed the farm *type* where the farm *name* belongs** — it read
  `employer_profiles.farm_type`, and `farm_name` was never fetched. Every employer posting a
  job saw "dairy" as their farm name.
- Gate: `tsc -b` 0, 673 tests, lint 0 errors at the 54 pin, build 0. `tests/shed-type-sector-gating.test.tsx`
  covers both forms and was mutation-checked in both directions.

**Shipped 2026-08-13, do not re-litigate:**

- **Operator match alert** — `cf3ebcd`, migration 084 (ledger `20260813120337`). Job goes
  `active` → `on_job_activated_notify_matches` → pg_net → `notify-job-matches` Edge Fn →
  emails the operator the ranked matched-seeker list. Seeker-facing sends stay MANUAL by
  design. Verified: trigger in `pg_catalog`, deploy green, no-secret probe → 403.
- **DMARC now collects** — `v=DMARC1; p=none; rua=mailto:dmarc@topfarms.co.nz` plus a
  Cloudflare Email Routing rule for `dmarc@`. `p=none` deliberately kept until reports are
  read. The trap that would have wasted weeks: `rua=` at a non-matching domain needs that
  domain's authorization record and Gmail publishes none, so `rua=mailto:…@gmail.com` is
  silently discarded by reporters.
- **Site URL confirmed www** (probe 303s to `www.topfarms.co.nz`) — the apex sighting
  predated ticket 02's fix. Closed, stop re-checking it.
- **Cloudflare MCP authorized and working**, zone `35ef14676d0f1808b817d06358d98afa`.

---

## Shipped and live

`main` = `8351acf`, auto-deploys to prod at **www.topfarms.co.nz** (apex 308s to www; DNS at
Cloudflare, proxy OFF on the Vercel CNAMEs or SSL breaks).

Through GSD Phase 28 + 28b: the marketplace, admin portal, lead triage, and the
nzfarmingjobs harvest cron with its watchdog.

## ✅ M1 merge train COMPLETE — 2026-08-07/08. There are no in-flight branches.

All three merged in the mandated order, each gated and verified live before the next:
① `design/admin-gate` `888b175` → ③ `pricing/model-v3` `96eee62` →
④ `v13-stage3b-framework-mode` `f054b67` → docs `c2fdbcf`. **Prod now IS everything built.**

Framework mode confirmed live by the honest signal: `/jobs` serves **60KB of server-rendered
HTML**, not the old 1.4KB SPA shell. Pricing v3 correct in both audience lenses.

Then shipped on 2026-08-08 (`4db1cb9`, `f8ff9b4`, `b110f2f`, `8351acf`):
the §3 employer-onboarding gap analysis, the No-Subtitle Rule across all three portals, and
the three onboarding fixes that gated outreach.

Only `feat/training-demand-form` (PR #87, S1) remains unmerged — separable, cannot block
launch, needs go-live ticket 05 placement sign-off.

`main` auto-deploys, so **nothing merges without deciding it can be in prod that minute.**

### Two habits this week earned the hard way

1. **Poll a CONTENT signal after a deploy, never `vercel ls` status.** A status-based wait
   returned early and produced a false "pricing is broken on prod" alarm that was purely a
   stale deploy mid-propagation. Use something only the new build serves.
2. **A fresh-context verifier briefed to REFUTE pays for itself.** One found the same nested
   `<main>` defect on `/jobs/:id` that the `/jobs` fix had missed, plus two holes in a guard
   I had just written. It also disproved two of my own findings.

## Blocked on a human, not on code — **launch 2026-08-14, 6 days out**

**These two gate M3, and M3 is now the long pole.** Outreach → signups → listings takes days
that cannot be compressed, and nothing downstream starts without them:

1. **Go-live ticket 01 — the inventory ruling.** How many listings by launch day, and which of
   the 62 staged leads to push. **Outreach cannot start without this.** Highest-leverage
   decision on the board.
2. **Go-live ticket 02 — the Supabase redirect allowlist.** A dashboard toggle, ~5 minutes.
   Until it flips, the first real employer who fumbles a password hits a dead reset link.

Then:

3. **PEND-01 — Stripe test→live swap.** 9-item checklist in `DECISIONS-PENDING.md`. Blocks
   `/gsd:complete-milestone v2.0`. Needs a real $0.50 charge and refund.
4. **Legal review**, and **ticket 04** UAT-account purge — the `+ci-seeker`/`+ci-employer`
   accounts must SURVIVE or CI goes red (`E2E_REQUIRED_ROLES` fails rather than skips).
5. **The 16px ramp decision** (below, under Open rulings).

**Resolved, do not reopen:** the match-score display argument. §1.4 is implemented and now
covered by `tests/match-breakdown-ui.test.tsx` — `MatchBreakdown`'s `audience` prop defaults
to `'worker'` so a forgetful call site gets the safe one, and workers see a band **word**, never
a numeral. Mutation-checked. The fabricated blurred `78` teaser is gone.

## Open rulings

- **CLOSED 2026-12-12 (DECISIONS P5):** the v3.0 canon ramp declares 14px (Body S, Label) and 16px (Body), so neither is off-ramp any more. History below.
  **Two sizes ship in the gated portals that are not on the `DESIGN.md` ramp — 14px AND 16px.**
  The ramp is `48 / 36 / 24 / 20 / 17 / 15 / 13 / 12 / 11`; neither value appears on it.
  Measured 2026-08-17, marketing surfaces excluded (`Home`, `ForEmployers`, `Pricing`,
  `legal/`, `components/landing/` are settled and out of scope, §10):

  | size | gated-portal usage | where |
  |---|---|---|
  | **14px** | **47 uses across 26 files** | card titles, modal headings, admin table headers — almost all `font-semibold` |
  | **16px** | **20 uses across 14 files** | modal titles, stat values, banner titles, sidebar headings |

  **14px was recorded as 16px's ruling by mistake and is the bigger of the two.** It surfaced
  again 2026-08-17 as an impeccable hook finding on `EmployerVerification.tsx:74/335/387`,
  where it was waved off as "the open 16px ruling" three times before anyone checked the ramp.
  It is not the same value. Both lines blame to `2574fe9`, a `prettier --write` format-only
  commit from 2026-06-10 — this is old, shipped, systemic drift, not a recent slip.

  **One decision covers both, ~67 usages.** Either add 14/600 and 16/600 to the ramp (zero
  visual change, recommended — the doc is wrong, not the code) or normalise to the existing
  15px and 17px steps (40 files of churn for 1–2px). Not launch-blocking — M5 polish.

  **No impeccable waiver has been run and none should be** without the operator saying so: a
  waiver is a change to the gate's shape (`CLAUDE.md` §10). Expect the hook to keep flagging
  these on any file you touch in the portals; that is the gate working, not a false positive.
- **`ProtectedRoute`** — one guard, 24 routes, all three portals. Decides where admin-gate
  Phase B starts. Detail in `.planning/_archive/admin-design-gate/STATE.md` § Open rulings.
- **Employer-onboarding leftovers**, from `M1-EMPLOYER-ONBOARDING-GAP-ANALYSIS.md`: a `406`
  fires on every brand-new employer's first screen; `color-contrast` serious on wizard step 8.
  Filed, neither launch-blocking. **The a11y half of this bullet is CLOSED** — `ChipSelector`
  and `Select` both carry `aria-required` / `aria-invalid` / `aria-describedby` as of `dac7e06`
  (2026-08-11). The stale wording here is what aimed a whole session at finished work on launch
  morning; the gap-analysis doc had it right and this file did not.
- **`compute_match_score` grant** — `SECURITY DEFINER`, takes an arbitrary `seeker_id`, granted
  to `authenticated`, no `auth.uid()` check, and nothing in `src/` calls it. One-line `REVOKE`.
  Deliberately not applied mid-merge-train; safe to do now. Detail in go-live map § M4.

## Streams and their authorities

| Stream | Authority | State |
|---|---|---|
| GSD roadmap | `.planning/ROADMAP.md` | v2.2 current; Phase 28 closed; 24–26 sales-gated |
| **Pilot launch (from ~2027-01-19)** | `.planning/launch-pilot/map.md` (wayfinder) | **THE current map** — G-1 rulings closed, L-01..L-23 open |
| **Go-live (launch 2026-08-14)** | `.planning/_archive/go-live/map.md` (wayfinder) | Archived; superseded by the pilot map |
| Design gate — decisions | `.planning/_archive/design-gate/map.md` (wayfinder) | 11 tickets, all closed — feeds go-live M5 |
| Design gate — admin **execution** | `.planning/_archive/admin-design-gate/STATE.md` + `docs/_superseded/2026-08-25/prompts/ADMIN-DESIGN-PROMPT.md` | Gate A + B met for `AdminTable`; C–D open |
| Gated-portal design canon | `docs/DESIGN.md` (+ `docs/PRODUCT.md`) | `src/index.css` wins on any hex. **`impeccable` is THE frontend design skill** (CLAUDE.md §10) |
| Public marketing canon | `docs/design/v11-DIRECTIVE.md` | **Settled. Out of scope. Do not audit.** |
| Pricing v3 | directive 1.19 | **Live in prod**, verified both audience lenses |
| Leads | `.planning/leads-triage/` | Phase 1 + Leads v2 in prod; A4 draft step pending operator config |
| Immigration | `docs/immigration/` | **Parked until post-launch** |

Two design systems ship here on purpose (`CLAUDE.md` §10). Applying one to the other's surface
is the failure mode that rule exists to prevent.

## Milestones

- **v1.0 MVP** ✅ 2026-03-17 · **v1.1 SPEC compliance** ✅ 2026-03-23
- **v2.0 Launch Readiness** — all phase work done; close blocked on PEND-01 only
- **v2.1 Match + Train + Retain** — Phase 23 done; 24–26 gated on first sales
- **v2.2 Lead Acquisition & Admin Ops** — current; Phase 28 closed
- **Off-roadmap, operator-directed:** leads triage, lead harvest, v13 design port, pricing v3,
  admin design gate. Deliberately outside GSD, same as `.planning/leads-triage/` always was.

## Branch hygiene — 66 branches, 55 are dead

`git branch -vv` shows 55 branches at **0 ahead of `main`** and 100–540 behind. All merged or
abandoned; they are pure noise when finding the live ones.

Eight more are ahead but far behind and probably abandoned — `remediation/stage-2` (11 ahead /
173 behind), `docs/gtm-funnel-spec` (5/173), `feat/landing-refresh` (3/278),
`design/landing-refresh` (2/171), `hotfix/truth-pass` (1/173), `hotfix/truth-pass-2` (1/172),
`feat/design-system-screens` (1/277), `docs/phase-5-handoff` (1/10). **Check each before
deleting** — an "ahead" count means commits that exist nowhere else.

Not deleted. `git branch -D` needs explicit operator instruction in chat (`CLAUDE.md` §4, and
§8 records what happened the last time a reset ran unasked).

## Retracted

**"Email confirmation is broken in prod" (raised and withdrawn 2026-08-07).** Replaying the
real confirmation tokens read straight from `auth.users` confirmed both accounts first try and
issued valid sessions. **Signup confirmation works.** The failure was entirely in how the
Gmail connector rendered the link: quoted-printable was double-decoded, so `=54` became `T` and
`=89` became a replacement character, eating the first two hex digits of a 56-character token.
Recorded here rather than deleted, because "we thought signup was broken" is worth being able
to trace.

Still true and still unfixed, though smaller than it looked: `/auth/v1/verify` ignores
`redirect_to` and falls back to the apex Site URL while prod serves `www`
([[project_supabase_redirect_www]]). Open redirects are correctly refused.
