# Map: Pilot launch, Canterbury

Label: `wayfinder:map` · Charted 2026-12-12 · Grilled with Harry in three rounds, same day; three more 2026-12-13; dated roadmap 2026-12-13

## Destination

**A six-week pilot in Canterbury, starting around 19 January 2027, that produces at least one
hire confirmed through TopFarms.** Target scale: 100–200 seekers and 10–20 employers with live
listings. A paid placement fee is a bonus, not the bar.

The map is done when weeks 1–4 of the roadmap below are closed and tranche 1 has gone out, so
the pilot is running. Measuring it is the pilot itself, not this map.

## Notes

- **This map carries execution.** Wayfinder maps normally stop at decisions. This one also tracks
  the work that has to land before 19 January, because the decisions are already made (G-1).
- **Where it sits.** `.planning/NOW.md` is the cross-stream index. `.planning/cold-start-campaign/map.md`
  still owns T-08 (the opt-out doc fix) and its fog; its decided tickets now point
  here. `.planning/PRE-LAUNCH-CHECKLIST.md` owns the readiness score; this map never states one.
- **Tickets are files** (since 2026-12-13): every open item is `issues/NN-<slug>.md`, numbered
  01–31 in critical-path order, with `status`, `owner`, `needed_by`, `blocked_by` and `done_when`
  in the frontmatter (`docs/agents/issue-tracker.md` conventions). The roadmap tables below are
  the plan; the files are the live state. **Frontier:** `ready-for-agent` tickets whose
  `blocked_by` are all `done`: `grep -l "status: ready-for-agent" issues/[0-9]*.md`.
- **Tags:** **[O]** only Harry · **[C]** Claude can do it · **[M]** needs real users.
- **Standing rules:** CLAUDE.md applies. Schema, RLS, prod data, push and deploy still need Harry
  in chat. Frontend work goes through `impeccable`. Questions to Harry in prose.

## Measured baseline: prod, 2026-12-12

| | |
|---|---|
| Seeker profiles · employer profiles | **2 · 2** (CI and test accounts) |
| Active jobs · applications | **0 · 0** |
| Staged leads | **394**, all employer, all pending, none contacted. 132 in the last 30 days, 29 of those in Canterbury. Newest 2026-12-11 |
| Seeker leads ever staged | **0** |

*Re-measured 2026-12-13:* 363 in `lead_staging` (all pending) + 2 in `leads`, not 394; the weekly 90-day purge ran that morning. 0 jobs have **ever** existed in prod. See the audit below.

## Decisions so far

- [G-1 · Charting grilling](#g-1--charting-grilling-closed-2026-12-12): 36 rulings on pilot
  scope, design, pricing, privacy, outreach and the backend gaps. The answers are in the ticket.
- [G-2 · Follow-up grilling](#g-2--follow-up-grilling-closed-2026-12-13): 16 more rulings, Q37–Q52.
  Fee wording follows the code, hourly pay and the $200 band, STOP and a do-not-contact list,
  and a new ticket: seeker job-alert emails (L-24).
- [G-3 · Audit rulings](#g-3--audit-rulings-closed-2026-12-13): Q53–Q60. Hourly only on casual,
  repo private after week 2, one `ref` param, STOP deletes and hashes. Vercel stays on Hobby.
- [Audit 2026-12-13](issues/audit-2026-12-13.md): the verified list, now split into tickets 01–31.

## G-1 · Charting grilling (CLOSED 2026-12-12)

Harry agreed every recommendation except Q32, where he chose to keep seeker data indefinitely.
Design and pricing rulings are also written to `.planning/design-uplift/DECISIONS.md` § P5,
because that log governs the design system.

| # | Question | Ruling |
|---|---|---|
| Q1 | What is the pilot | 100–200 seekers, 10–20 employers with live listings, 6 weeks. Passes on one confirmed hire |
| Q2 | Where | Canterbury dairy first; the board stays open nationally |
| Q3–Q8 | Design | See DECISIONS P5 |
| Q9 | Public repo | Make it private; replace the seeker test account. *Correction after the grilling:* the pre-push redaction worked, so no pushed commit holds the screenshots or the test account details. What is public is the licensed stock door photos in `public/photos/doors/`, which still justifies going private |
| Q10 | Manager fee | Copy follows code: "manager roles move up one band" |
| Q11 | Employer outreach doctrine (cold-start T-01) | "Free to list, you only pay if you hire through TopFarms"; they post the job themselves; one link, signed Harry, a reply welcome |
| Q12 | DMs and UEMA (cold-start T-02) | DMs are covered. Every DM carries who is sending and "reply STOP and I won't message again" |
| Q13 | Casual and part-time (cold-start T-06c) | Before the pilot: seeker hours / employment type, an hourly pay unit on jobs, a Shepherd role |
| Q14 | Seeker match score on the wire | Before the pilot: compute the band word on the server |
| Q15 | Other backend gaps | Atomic skills save before the pilot; phone, partner name, hire date, event note and storage clean-up after |
| Q16 | `compute_match_score` grant | Revoke it |
| Q17 | Stripe | Test-mode dry run on a preview before the pilot |
| Q18 | Readiness score | The checklist owns it. Re-score after phase 1; remove 91 everywhere else |
| Q19 | Empty board | 3–5 Canterbury farms Harry knows post first, then seekers, then cold employers 48h later |
| Q20 | Start date | Phases 1–4 done by mid-January; outreach starts around 19 January 2027 |
| Q21 | Batch one (cold-start T-03) | Canterbury, direct farm not recruiter, has an email, advertised in the last 30 days, owner-operator first. Batches of 5 |
| Q22 | Channel (cold-start T-04) | Employers by email, seekers by Facebook DM |
| Q23 | Pace | Tranche 1 of 10–15, hold 24h, then 25 a day. Stop on bounces over 5%, any spam complaint, or two opt-outs in a day |
| Q24 | Seeker source (cold-start T-06b) | Harry and contributors save from 3–5 Canterbury / South Island farm-jobs groups into "TopFarms People", 20 posts a day |
| Q25 | Seeker DM (cold-start T-06a) | Three lines (their post, "TopFarms matches you to farms hiring near you, free for workers", the link), signed Harry, STOP line. Lands on `/signup?role=seeker&ref=fb`; `ref` is stored on the profile |
| Q26 | Replies | Harry personally, same day. Claude drafts on request |
| Q27 | Tracking | Founder analytics page plus a weekly five-line snapshot in NOW.md: signups each side, live jobs, applications, shortlists, hires |
| Q28 | Recording | This map, DECISIONS P5, cold-start closures, DOCUMENTATION listing |
| Q29 | Job-alert consent | Unticked signup checkbox "Email me when a job matches"; unsubscribe link in every alert |
| Q30 | Fee for the friendly farms | Normal fee, stated up front; waive only for a farm that objects |
| Q31 | Sender | `hello@topfarms.co.nz` through Resend, signed "Harry, TopFarms"; check DMARC passes before tranche 1 |
| Q32 | Seeker data from Facebook | **Kept indefinitely for now** (Harry's choice; retention to be set later) |
| Q33 | Legal read-through | Claude drafts the edits; Harry reads Terms and Privacy end to end before 19 January |
| Q34 | After six weeks | ≥1 hire and ≥20 applications: expand to Waikato. Applications but no hire: interview 5 farms first. Under 5 live jobs: change the outreach, not the product |
| Q35 | Support | "Questions? hello@topfarms.co.nz" in the footer and every email |
| Q36 | Privacy wording for indefinite retention | "Until you ask us to delete it, or until we no longer need it to match you." A STOP reply counts as a deletion request and removes the lead row |

## G-2 · Follow-up grilling (CLOSED 2026-12-13)

Three more rounds after the first PRs went up. Harry agreed every recommendation. Two
findings from checking the code changed the tickets: most of L-09 had already shipped (the
Shepherd role, the casual contract type), and seekers have no job-alert email at all, so
the Q29 consent box had nothing to switch on.

| # | Question | Ruling |
|---|---|---|
| Q37 | Manager fee wording | Copy follows code (`domain.ts:588-609`): manager, head, senior and supervisor titles move up one band. Pricing says "managers: $800" today, which is wrong for a $50k Herd Manager |
| Q38 | What is left of L-09 | Relabel `casual` to "Casual, relief or part-time" (no new value). Add a pay unit to jobs (per year or per hour) |
| Q39 | How STOP is actioned | An admin "Remove lead (STOP)" button. Harry clicks it when he reads a STOP, by email or DM |
| Q40 | What survives a STOP | Only a hash of the email or profile URL, kept on a do-not-contact list |
| Q41 | Type sizes | `docs/DESIGN.md` fixed to canon (body 16, label 14); `--text-label` 13 → 14px, checked at 390 and 1440 |
| Q42 | `design-lab/` | Moved out of the repo to `~/dev/topfarms-design-lab/` |
| Q43 | Schema approval | One go for every Phase 3 ticket. One branch, one migration and one PR each, verified in `pg_catalog`; Harry still says go at each merge. *Timing corrected after review:* Vercel deploys main on merge, so an additive migration (new column or RPC) is applied just **before** its PR merges, and a revoke just **after** the deploy. Otherwise prod runs code against a column that isn't there yet |
| Q44 | Fee for hourly jobs | Always the $200 band; the title bump still applies. Both pricing files change together |
| Q45 | Match score for hourly jobs | Treated as pay not stated, the same as a job with no salary |
| Q46 | Who the do-not-contact list covers | Seeker and employer leads. Checked by the Facebook import and by lead harvest |
| Q47 | Existing seekers and alerts | Off until they tick the box |
| Q48 | Seeker job alerts | Build them (new ticket L-24): one email per new job matching at Strong or Good, consent required, band word only, never a number, one-click unsubscribe |
| Q49 | Guarantee for casual hires | Pricing adds "Casual and relief: no guarantee" |
| Q50 | `ref` values | `fb`, `email`, `friend`; anything else is stored as `other` |
| Q51 | Weekly snapshot | On request: Harry says "snapshot", Claude runs five read-only queries and adds five lines to NOW.md |
| Q52 | Follow-up | One follow-up after 5 working days, one line, then never again. Email and Facebook DM alike |

**Architecture review, same day (Harry agreed all six):** A1 build one pay formatter inside L-09 ·
A2 the fee parity test checks results, the Pricing page reads the constants, Terms stays hand-written ·
A3 alert consent and unsubscribe live in `_shared` · A4 band thresholds only in L-10's SQL · A5 L-15
extends `lead_suppression` · A6 nothing else before the pilot. Report: `architecture-review-20261213-1104.html`
(temp file, not in the repo).

## Verified work list (audit 2026-12-13)

**`issues/audit-2026-12-13.md` is the verified list of what is left**: every open ticket and
checklist box with evidence, owner, date and blocker; 17 corrections to this map; the critical path
re-dated; new tickets L-27 (tranche-1 list), L-28 (seeker import rehearsal), L-29 (PRODUCT.md
pointer), L-30 (repo security), L-31 (error visibility). Where it and the tables below disagree,
the audit wins until the tables are updated.

**19 January holds**, now Q53–Q60 are ruled (G-3), if L-17 is done by Fri 18 Dec and Harry can say
go on the schema PRs over the holidays. Roadmap weeks run Tue–Sat.

## Roadmap

Five weeks, from 15 December 2026 to tranche 1 on 19 January 2027. Each ticket names what proves it
done. A ticket isn't done until that proof exists; ticking the box doesn't count.

**Critical path** (re-ordered by the 2026-12-13 audit): L-17 (CI seeker) → L-10 + L-13 → L-24 (seeker alerts) → L-05 (first
real alert) → L-03 (phone walks on the finished build) → L-21 (friendly farms post) → L-23 (tranche 1). If L-24 slips past 9 January, tranche 1 slips with it.

**Harry's own list**, with the week each is needed:

| By | What | Ticket |
|---|---|---|
| ~~19 Dec~~ | ~~Merge #96 and #97~~ **done 2026-12-13**. Merge #99 (L-25 is not in prod until it does) | |
| 19 Dec | Put the new seeker test account's details in the CI secrets (I create the account) | L-17 |
| 22 Dec–2 Jan | Say go on each Phase 3 PR as it turns green, about eight over the holidays | L-09..L-15, L-24 |
| ~~19 Dec~~ | ~~Answer the open questions~~ **done 2026-12-13 (G-3)** | Q53–Q60 |
| after Q54 | Make the repo private (GitHub settings) | L-16 |
| 19 Dec | Turn on the leaked-password check (Supabase → Auth) | L-18 |
| 19 Dec | Approve the fee and guarantee wording | L-08 |
| 9 Jan | Phone walks: employer, seeker, password reset | L-03 |
| 9 Jan | Stripe test keys, if the preview lacks them | L-07 |
| 12 Jan | Send me the 3–5 friendly farm names and the Facebook group names | L-21, L-22 |
| 16 Jan | Read Terms and Privacy end to end | L-19 |

### Week 1 · 15–19 Dec · Close the design juncture and write the copy

| Ticket | Who | Done when |
|---|---|---|
| **L-01 · P5 design rulings into canon** — **done, PR #97 merged 2026-12-13** | C | PR #97 merged |
| **L-02 · NOW.md and BEFORE-FIRST-PUSH** | C | **Done 2026-12-12** |
| **L-25 · Type sizes to canon** (Q41) — **done 2026-12-13, PR #99** | C | DESIGN.md says 16/14; `--text-label` is 14px; design-gate, `tests/canonical-tokens.test.ts` and vitest pass; screenshots at 390 and 1440 show no wrapped labels |
| **L-20 · Move `design-lab/`** (Q42) — **done 2026-12-13** | C | The folder is at `~/dev/topfarms-design-lab/`, and `git status` no longer lists it |
| **L-08 · Fee and guarantee copy** (Q37, Q44, Q49). *Audit: the manager rule is wrong in three files (`Pricing.tsx:55`, `Step6Pricing.tsx:23`, `Terms.tsx:72-73`), not one; the guarantee line is in* | C, then Harry approves | Pricing, onboarding Step 6 and the FAQ say: the bands, "manager, head, senior and supervisor roles move up one band", "hourly roles are $200", "Casual and relief: no guarantee". The craft ratchet rule 4 (GST) passes |
| **L-19 · Legal drafts** (Q29, Q33, Q35, Q36, Q37) | C drafts | Terms and Privacy carry the fee wording, alert consent, retention wording and the support line. Harry's read-through is in week 4 |
| **L-17 · Replace the seeker test account** (moved up from week 3). *2026-12-13: the fault is in CI, not local. The local account is a real seeker with a profile; the CI secrets point at a seeker-role account with no profile. Remaining: Harry copies the local values into the two GitHub secrets, then Claude deletes the old account* | C with O | A real seeker account with a seeker profile in the CI secrets; the old employer-shaped one deleted; local and CI run the same suite. It comes first because every seeker-side proof in week 2 passes without testing anything if the seeker account is an employer |
| **L-16 · Repo private** (after Q54) | O, then C | GitHub shows Private. `gh api repos/Harrysmithkiwi/TopFarms/branches/main/protection` still returns the `quality` and `e2e` checks. Claude watches Actions minutes for a week |
| **L-18 · Leaked-password check** | O | Supabase Auth shows it on |

### Week 2 · 22 Dec–2 Jan · Backend changes (schema, approved by Q43)

One migration, one PR each, checked against `pg_catalog`. Additive migrations go in just before
the merge, revokes just after the deploy (Q43). The only thing Harry does is say go at each merge.

| Ticket | Done when |
|---|---|
| **L-12 · Revoke `compute_match_score`** (Q16). **Already done: migration 080; prod ACL checked 2026-12-13 is postgres and service_role only.** Still owed: confirm pages render a band | `has_function_privilege('authenticated', …)` is false. No client code calls it directly (grep 2026-12-13), and every RPC that wraps it is `SECURITY DEFINER` (checked in `pg_proc`). Seeker and employer pages still render a band |
| **L-10 · Match band computed on the server** (Q14, A4) | The seeker's payload has a band word and no numeric score (checked in the network tab). The 80/60 thresholds live only in that SQL function; `MatchBand` and `MatchCircle` render the word they're given, and L-24 reuses it |
| **L-11 · Atomic skills save** (Q15) | One RPC in one transaction; a test that fails halfway leaves the old skills intact |
| **L-14 · `ref` stored on signup** (Q25, Q50) | `/signup?role=seeker&ref=fb` writes `fb`; `?ref=junk` writes `other`; no ref writes NULL |
| **L-09 · Pay unit and the part-time label** (Q38, Q44, Q45, A1, A2) | First, one `formatPay(min, max, unit, style)` module replaces the 9 local salary formatters (audit list) (they disagree today: "pa", "/yr", "per year", none). `tests/pricing-parity.test.ts` is rewritten to compare results over a table of inputs (hourly, title bumps), not source text. Pricing reads the bands from the constants; Terms stays hand-written. Then: jobs have `pay_unit` (`year` or `hour`). The job form, card and detail show "$28–32/hr". Both pricing files return the $200 band for hourly jobs (`tests/pricing-parity.test.ts` covers it). Match score v3 treats hourly pay as not stated. The label reads "Casual, relief or part-time". Every salary reader is handled: the `/jobs` salary filter and sort, saved searches (`savedSearch.ts`), the applicant dashboard, and the JobPosting JSON-LD in `routes/job-detail.tsx` (`unitText: HOUR`). No hourly "28" ever reads as $28 a year. The Q53 check is in: a job with `pay_unit = hour` must be `casual` |
| **L-15 · STOP and the do-not-contact list** (Q36, Q39, Q40, Q46, A5) | Smaller than first planned: `lead_suppression` (migration 087) and the single `_lead_intake()` path already exist. L-15 adds a hashed email / Facebook profile URL as an extra key (today's keys are employer name+type and a fingerprint of the post text, so a seeker who posts again slips through), plus the admin "Remove lead (STOP)" button that deletes the row and stores only the hash; the Facebook import and lead harvest both skip a hashed address (a test proves each) |
| **L-13 · Job-alert consent** (Q29, Q47) | An unticked box at seeker signup and in settings, stored on the profile; existing seekers are false |
| **L-24 · Seeker job-alert email** (Q48, A3), *critical path* | Consent, the signed unsubscribe and the send-once guard are one module in `supabase/functions/_shared`, so later seeker emails reuse them. A new active job emails each consenting seeker it matches at Strong or Good, once (`sendOnceEmail`). The email shows the band word, no number, and a one-click unsubscribe: a new `alert-unsubscribe` function (`verify_jwt` off) takes a signed per-seeker token and sets consent false without signing in. A forged or old token is refused. Tests: no consent means no email; a Possible match means no email; a resumed job sends nothing again; a bad token is refused. Per Q55, a seeker who signs up after a job went live is not told about it |

### Week 3 · 5–9 Jan · Prove the whole loop on prod

| Ticket | Who | Done when |
|---|---|---|
| **L-03 · Phone walks** | O | Employer, seeker and reset walks done on a phone against prod; every defect filed. PRE-LAUNCH-CHECKLIST B1, B2, B4 |
| **L-04 · Match score sanity** | C | Checklist B3: a test job against the test seeker gives the band that the score rules predict |
| **L-05 · First production runs** | C+O | A document upload opens in the admin view; L-24 delivers a real alert to the seeker test account from L-17; a job expires at 30 days. *Audit: no job can age 30 days by 9 Jan; prove it by running the cron's `UPDATE` on a back-dated test row inside a rolled-back transaction (Harry's go)*. Checklist E |
| **L-07 · Stripe test-mode dry run** (Q17) | C, O for keys | On a preview: shortlist, hire, invoice, paid. The test invoice shows the 15% GST line and `placements` has the row |

### Week 4 · 12–16 Jan · Ready the pilot

| Ticket | Who | Done when |
|---|---|---|
| **L-06 · Re-score readiness** | C | PRE-LAUNCH-CHECKLIST re-scored; "91" removed from NOW.md and memory |
| **L-19 · Legal read-through** | O | Harry has read Terms and Privacy and the edits are live |
| **L-26 · Outreach templates final** (Q11, Q12, Q25, Q52) | C drafts, O approves | Employer email, seeker DM and the one-line follow-up, each with the STOP line and signed Harry, saved in `lead_outreach_config` |
| **L-21 · Friendly farms post** (Q19, Q30) | O | 3–5 Canterbury jobs live by 14 January, with the normal fee stated up front |
| **L-22 · Seeker saving starts** (Q24) | O | Posts saved into "TopFarms People" from the named groups, about 20 a day; the first seeker DMs go out 15 January |
| **L-23a · DMARC check** (Q31) | C | A test send from `hello@` shows `dmarc=pass` in the headers |

### Week 5 · 19 Jan · Tranche 1

| Ticket | Who | Done when |
|---|---|---|
| **L-23b · Tranche 1** (Q21, Q23) | O | 10–15 Canterbury employer emails sent. Hold 24h, then 25 a day. Stop on bounces over 5%, any spam complaint, or two opt-outs in a day |

The map is done here. Weekly snapshots (Q51) and the six-week Q34 decision are the pilot itself.

## G-3 · Audit rulings (CLOSED 2026-12-13)

Harry agreed every recommendation except Q60.

| # | Question | Ruling |
|---|---|---|
| Q53 | Hourly pay dodging the fee | Hourly pay only on `casual` jobs, enforced by a database check. Goes in L-09 |
| Q54 | Private repo on GitHub Free | Stay public until week 2's PRs merge, then go private on GitHub Pro so `quality` and `e2e` stay required (L-16) |
| Q55 | First jobs alert nobody | Accepted. Alerts are for jobs posted after a seeker joins; no signup digest |
| Q56 | `ref` already means a lead id | One `ref` param: a hex or UUID keeps today's lead attribution; `fb`, `email`, `friend` are channels; anything else is `other`. Goes in L-14 |
| Q57 | STOP keeps the name | L-15 hashes the suppression key, drops `display_name` from the audit entry, deletes the lead row, and covers `lead_staging` |
| Q58 | When week 2 starts | Next session, a week early |
| Q59 | Old PRs #2, #3, #37, #38, #85 | Close all five; branches stay |
| Q60 | Vercel Hobby is non-commercial only | **Declined: stay on Hobby.** Harry's call. Accepted risk: Vercel's Terms allow it to pause a Hobby project used commercially. Revisit if Vercel flags the project or limits are hit |

## Not yet specified

- How long seeker lead data is kept (Q32, deferred by Harry).

## Out of scope

- Expanding past Canterbury: decided by the Q34 rule after six weeks, as a new effort.
- Employer phone, seeker partner name, hire date, event note, storage clean-up (Q15: after the pilot).
- Replacing placeholder photography (Q8: after the pilot).
- Live chat (Q35).
- A separate `part_time` contract value and seeker hourly minimums (Q38, Q45: revisit if relief workers are a large share).
- Automatic STOP parsing of inbound mail (Q39).
- From the 2026-12-13 architecture review (A6), until after the pilot: moving `send-followup-emails` and `send-document-status-email` onto `sendOnceEmail`; the Deno region list in `_shared/leadGeo.ts`; the scattered sector and farm-type lists; the earlier repo-architecture audit's phases 2 and 3.
