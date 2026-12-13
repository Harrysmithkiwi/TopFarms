# Before the first push — Harry's list

> **CLOSED 2026-12-12. This file is history.** The uplift was pushed as `9e74b8d`, and PRs #94
> and #95 followed (`5fa53e0`). Every item below is either done or moved to
> `.planning/launch-pilot/map.md`:
>
> - **Done:** private data redacted before the push (verified: no pushed commit holds the test
>   account id/email or the admin screenshots); legal dates; Wave 7 function redeploys; P0
>   commits pushed; GST on invoices, legacy document URLs, the three sectors (migration 108),
>   F-07 grey chips and the Day 7 "Hi there," greeting (PR #95).
> - **Decided:** every item under "Decisions only Harry can make" (DECISIONS § P5).
> - **Moved to the pilot map:** test account replacement (L-17), `design-lab/` (L-20), placeholder
>   photos (out of scope until after the pilot), the remaining backend gaps (L-09..L-11, and Q15's
>   after-the-pilot list), the manager fee copy (L-08).

Nothing below blocks the design work, and none of it is code Claude may do alone (DECISIONS P4-0:
push, deploy, schema/RLS, history and credentials stay Harry's). Settle each one before `git push`,
because after a push the public repo's history is permanent.

## Licences and imagery
**Settled 2026-12-12:** Harry confirmed he holds licences for the door photographs (items 1-2).
1. **Door photographs** (`public/photos/doors/`). Confirm the licence *type* per frame. Paid stock
   (iStock, Adobe) may not sit in a public repo as a stand-alone file: it must leave git before the
   push and be fetched at build. Owed for each frame: photographer, source URL, licence reference
   (`public/photos/doors/PROVENANCE`).
2. **The 612px work-door frame** is stock-comp size, may be a preview rather than the licensed
   download, and upscales about 2x on retina. Replace it with the licensed full-size file. It also
   shows a recognisable face, against `research/door-photography.md` §2.
3. **Placeholder photos** added in this run: listed under "PLACEHOLDER" in
   `public/photos/PROVENANCE` (free-licence sources). Replace with owned photography when ready.

## Private data in the repo
**Done 2026-12-12:** unpushed history rewritten on Harry's word; the test account id/email and `shots/after/wave-6/`, `shots/after/phase-4/` are gone from every unpushed commit (backup tag `pre-redact-2026-12-12`, local only; delete after the push).
4. **`c03f535` and DECISIONS P3-5** publish the prod seeker test account's user id and login email.
   Redact before pushing. Rewriting history is your call (CLAUDE.md §4); a forward redaction commit
   still leaves it in `c03f535`.

## Legal
**Done:** set to 12 December 2026 (`71e01e3`); push today or move it again.
5. **Terms and Privacy "Last updated: 11 December 2026"** must equal the day you push the legal text.

## Deploys owed
6. **Edge and email functions:** redeploy the six functions changed in Wave 7, via
   `gh workflow run supabase-deploy.yml --ref <branch>`: notify-job-matches, notify-job-filled,
   send-document-status-email, send-followup-emails, create-placement-invoice and lead-draft-email
   (they share `_shared/email.ts` and `_shared/notify.ts`). Until then, prod sends the old templates.
7. **Earlier P0 commits** still unpushed (P3-1).

## Accounts
8. **Delete the seeker test account** (`E2E_SEEKER_*`, P3-5) once you no longer need it.

## Housekeeping
9. **`design-lab/`** (158 MB, untracked, photographs of unknown licence): archive or delete it.
   Claude did not touch it.

## Backend gaps (need a schema, RLS or function change)
Collected from every step's handoff; each was built as far as the existing data allows.
- **W3 · Employer phone:** no column on `employer_profiles`, and phone auth (an SMS provider) is off project-wide. Step 5 no longer asks for a phone number. To restore it, configure Twilio in Supabase Auth, then bring back the card and the PhoneVerification flow.
- **W3 · Seeker partner name:** `seeker_profiles` has no `partner_name` column. The field was removed from Step 5.
- **W3 · Skills save is not atomic:** it deletes then inserts `seeker_skills` from the client. Needs a replace RPC that runs in one transaction.
- **W3 · Skills by sector:** migration 034 dropped `skills.sector`. Filtering skills by farm type needs that dimension back. The `Skill.sector` type in `domain.ts` is stale.
- **W3 · Match score reaches the worker's browser:** Step 7 fetches `total_score` and shows only the band word. v11 §1.4 is met on screen but not on the wire. Compute the word on the server.
- **W5 · GST on the placement invoice:** every fee display now says "+ GST" (Pricing, onboarding Step 6, JobStep7Confirm, HireConfirmModal, PlacementFeeModal). But `supabase/functions/create-placement-invoice/index.ts` has no GST or tax line (grep finds none), so the Stripe invoice would charge the bare $200/$400/$800. Add GST (15%) to the invoice, through Stripe Tax or a tax line, and redeploy. Function change plus deploy, so it is yours.
- **W4 · Match explanation prompt includes scores:** `supabase/functions/generate-match-explanation` sends "Match score n/100" and per-dimension n/max, and still uses the v2 dimensions. The explanation is now hidden from workers (v11 §1.4). To show it to them again, rewrite the prompt for v3 with no numbers, then redeploy.
- **W5 · `mark_job_filled` takes no hire date:** the field was removed from MarkFilled. Add a column and parameter if the date matters.
- **W5 · No note column on `application_events`:** the status-transition note was removed from ApplicantPanel.
- **W5 · No pay unit on `jobs`:** an hourly or casual rate can't be entered. Step 4 refuses anything under 1,000 a year.
- **W5/W6 · Private bucket, public URL:** document uploads stored a full public URL in `employer_verifications.document_url`. `get-applicant-document-url` strips only a leading `employer-documents/` before `createSignedUrl`, so the admin's View most likely fails (with the audit row already written). New uploads now store the `employer-documents/<path>` key (DocumentUpload `toStorageKey`, W6). **Rows already saved** still hold URLs: either strip them up to `employer-documents/` in a one-off data fix, or make the edge function strip everything up to that segment and redeploy. Not checked against live rows (MCP unauthorised).
- **W5 · Verification storage leftovers:** replaced documents stay in storage, a gallery photo whose record failed returns on reload, and there is no photo delete.
- **W5 · Your call:** "Fully verified" now uses the green success pair, not brown. The new fee-modal button reads "Shortlist and see contact details". `src/components/stripe/PaymentForm.tsx` is dead code (delete it, or keep it?).
- **P4 · Sector links:** Home's Horticulture, Viticulture and Forestry links land on the board with a "Sector: Other" pill, because the `jobs.sector` CHECK (migration 013) and the post-a-job wizard have no such values. Adding them is a schema change, so it is yours.
- **P4 · Not run in a browser test:** `tests/e2e/auth.setup.ts` and `scripts/seeker-signup-walk.mjs` were edited for "Sign in" without being run (the setup project is off-limits). `tests/e2e/admin-gate.spec.ts:34` looks for "Founder Analytics", now "Founder analytics"; Playwright name matching ignores case unless `exact`, but that is reasoning, not a run. Run the e2e suite in CI before merging.
- **P4 · Committed screenshots hold live admin data:** `shots/after/wave-6/` and `shots/after/phase-4/` (committed locally in `8e2f267`, `9225665`) show real lead business names and your own email. If the repo or its history is ever shared, remove them before the first push; dropping them from history is a rewrite, so it's your call.
- _(later waves add below)_

## Decisions only Harry can make
- **Final audit F-07 · Required-skill chips.** On `JobDetail` and the post-a-job preview, required skills are tinted green. If "required" is a signal, keep the tint; if it is just a fact about the job, use the grey meta chip like every other attribute. Recommendation: grey, with the word "Required" carrying the meaning.
- **P4 · White bands vs "cream on every surface."** Concept C (`design-lab/`) uses full-width white bands on Home and For employers; the canon text says cream everywhere. Either the canon wording gets an exception for marketing bands, or the bands go cream. Pages unchanged.
- **P4 · Container width.** The landing `Container` is 1120px; the canon says 1280. A landing value against canon, flagged per CLAUDE.md §10; neither changed.
- **P4 · Taste rules.** Five candidates in `waves/phase-4/taste-rules-proposed.md` need your yes before they go into canon.
- **W7 · Day 7 seeker follow-up greeting.** The email now reads as a week-later check-in but still opens "Great news!", because `tests/email-template-safety.test.ts:101` pins that string and the permission classifier blocked changing the test. Recommendation: switch both the greeting and the assertion to "Hi there,".
- **Manager-role fee wording vs the fee code.** The Pricing page (and now onboarding Step 6) says "$80,000 and above, and manager roles: $800". But `calculatePlacementFee` in `src/types/domain.ts` moves a manager title up one band only, so a manager on an entry salary pays $400. Either the copy or the code is wrong. Neither was changed.
