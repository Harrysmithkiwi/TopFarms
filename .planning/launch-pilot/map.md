# Map: Pilot launch, Canterbury

Label: `wayfinder:map` · Charted 2026-12-12 · Grilled with Harry in three rounds, same day

## Destination

**A six-week pilot in Canterbury, starting around 19 January 2027, that produces at least one
hire confirmed through TopFarms.** Target scale: 100–200 seekers and 10–20 employers with live
listings. A paid placement fee is a bonus, not the bar.

The map is done when phases 1–4 below are closed and tranche 1 has gone out, so the pilot is
running. Measuring it is the pilot itself, not this map.

## Notes

- **This map carries execution.** Wayfinder maps normally stop at decisions. This one also tracks
  the work that has to land before 19 January, because the decisions are already made (G-1).
- **Where it sits.** `.planning/NOW.md` is the cross-stream index. `.planning/cold-start-campaign/map.md`
  still owns T-08 (the opt-out doc fix) and its fog; its decided tickets now point
  here. `.planning/PRE-LAUNCH-CHECKLIST.md` owns the readiness score; this map never states one.
- **Tickets live inline** until one is picked up, then get `issues/NN-<slug>.md`, the same
  convention as the cold-start map. Each names the command or evidence that proves it done.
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

## Decisions so far

- [G-1 · Charting grilling](#g-1--charting-grilling-closed-2026-12-12): 36 rulings on pilot
  scope, design, pricing, privacy, outreach and the backend gaps. The answers are in the ticket.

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

## Tickets

Open, in phase order. Phases 1–4 can run in parallel; phase 5 needs phase 1 green.

### Phase 0 · Close the design juncture
- **L-01 · Write the P5 design rulings into canon** [C]. Canon exception for white marketing bands;
  landing container to 1280; taste rules into canon with ratchets for rules 1, 2 and 4; re-measure
  14/16px under v3.0 then add them to the ramp; delete `PaymentForm.tsx`.
  *Done when:* `npm run design-gate` and `npx vitest run` pass with the new ratchets watched red first.
- **L-02 · Refresh NOW.md and BEFORE-FIRST-PUSH** [C] (**done 2026-12-12**). Mark GST, document URLs, sectors, F-07,
  Day 7 and the CI fix done. *Done when:* no open item in either file is already shipped.

### Phase 1 · Prove the whole loop on prod
- **L-03 · Employer, seeker and reset walks on a phone** [O]. PRE-LAUNCH-CHECKLIST B1, B2, B4.
- **L-04 · Match score sanity** [C, after L-03]. Checklist B3.
- **L-05 · First production runs** [C+O]. Document upload with the admin view (the URL fix),
  `notify-job-matches` to a real seeker, a job expiring at 30 days. Checklist E.
- **L-06 · Re-score readiness** [C, after L-03..L-05]. Checklist owns it; remove 91 from NOW.md
  and memory.

### Phase 2 · Money path
- **L-07 · Stripe test-mode dry run** [C, may need O for test keys]. Shortlist, hire, invoice
  with GST, paid. *Done when:* a test invoice shows the 15% GST line and `placements` has the row.
- **L-08 · Manager fee copy** [C, Harry approves wording]. Pricing, onboarding Step 6, Terms.

### Phase 3 · Backend changes before the pilot (schema, so each needs Harry's go)
- **L-09 · Casual and part-time** [C]. Seeker hours / employment type, job pay unit, Shepherd role.
- **L-10 · Match band computed on the server** [C].
- **L-11 · Atomic skills save** [C]. One RPC, one transaction.
- **L-12 · Revoke `compute_match_score` from `authenticated`** [C].
- **L-13 · Job-alert consent checkbox** [C]. Unticked, stored, honoured by `notify-job-matches`.
- **L-14 · `ref` stored on signup** [C].
- **L-15 · STOP removes the lead row** [C].

### Phase 4 · Settings, privacy and cleanup
- **L-16 · Make the repo private** [O]. Then watch Actions minutes for a week [C].
- **L-17 · Replace the seeker test account** [C with O]. Update the CI secrets; delete the old account.
- **L-18 · Leaked-password check (HIBP) on** [O]. Supabase Auth dashboard.
- **L-19 · Legal edits** [C drafts, O reads]. Fee wording, alert consent, retention wording, support line.
- **L-20 · Archive `design-lab/`** [O].

### Phase 5 · Start the pilot
- **L-21 · Friendly farms post** [O]. Needs the 3–5 farm names from Harry.
- **L-22 · Seeker saving starts** [O]. Needs the group names from Harry.
- **L-23 · DMARC check and tranche 1** [C then O]. 10–15 employer emails, hold 24h.

## Not yet specified

- How long seeker lead data is kept (Q32 deferred by Harry).
- The weekly snapshot's exact queries, once Founder analytics is checked against Q27.
- Follow-up sequence after first contact (cold-start fog, needs reply data).

## Out of scope

- Expanding past Canterbury: decided by the Q34 rule after six weeks, as a new effort.
- Employer phone, seeker partner name, hire date, event note, storage clean-up (Q15: after the pilot).
- Replacing placeholder photography (Q8: after the pilot).
- Live chat (Q35).
