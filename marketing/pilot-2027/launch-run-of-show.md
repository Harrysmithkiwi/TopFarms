# Canterbury pilot: run-of-show, 12 to 30 January 2027

Status: draft for Harry. Serves L-21, L-22, L-23a, L-23b, L-26 (M1, `launch` skill).
Rulings come from `.planning/launch-pilot/map.md` (Q19 to Q25, Q30, Q31, Q52, Q55). This file reopens none of them.
Where the map is silent, the line says **to decide** and nothing more.

**Owners.** **O** = Harry. **C** = Claude.
- C never sends, posts or replies, and never writes prod data without Harry's go in chat.
- C drafts on request and runs read-only checks.
- O sends every email and DM, replies the same day (Q26), and clicks "Remove lead (STOP)" (Q39).

**Order of play (Q19, Q20).** Friendly farms post first (live by Thu 14 Jan). Seeker DMs start Fri 15 Jan. Cold employers start Tue 19 Jan.

**No names here.** The repo is public, so this file names no farm, group or lead, and no inbox address other than `hello@`.

## Two facts that shape the plan

1. **Employer emails go out by `mailto:`.** The "Send" on `/admin/leads` opens Harry's mail client (`src/pages/admin/AdminLeads.tsx:215`), and `lead-draft-email` never sends.
   - Q31 rules the sender: `hello@topfarms.co.nz` through Resend.
   - **To decide: the sending path for tranche 1.** One option is Harry's mail client sending as `hello@` through Resend SMTP; another is something else.
   - Two things depend on that answer: the DMARC check (gate 3) and where bounces show up. The Daily briefing's Resend panel only counts mail that Resend sends.
2. **Late joiners get no alert for jobs already posted (Q55).** A seeker who signs up on 15 January gets no alert for a friendly-farm job posted on the 14th.
   - Seekers find those jobs on `/jobs`.
   - So no DM or reply may promise an alert for jobs already up.

## Go/no-go before the first seeker DM (Thu 14 Jan, by 5pm)

Every row must be **go** before the first DM goes out on Fri 15 Jan. If any row is **no-go**, DMs wait; Harry decides the new date.

| # | Check | Ticket | Who | How to verify |
|---|---|---|---|---|
| 1 | 3 to 5 friendly-farm jobs live | L-21 | O posts, C checks | O opens `/jobs` on a phone and sees each job, with its roster, house and pay showing. C counts active Canterbury jobs read-only. O confirms each farm was told the normal fee up front (Q30) |
| 2 | Seeker alerts proven | L-24, L-05 | C, O go | A real alert has reached the L-17 test seeker's inbox: band word, no number. Its one-click unsubscribe sets consent false (C checks the profile read-only). L-24 is merged and its migration applied |
| 3 | DMARC pass | L-23a | C, O sends | Done 13 Dec for a Resend send. **To decide** (fact 1): if tranche 1 goes out another way, O sends one test on that exact path to a Gmail address, and "Show original" must read `dmarc=pass`. Needed by Tue 19 Jan, not for DMs |
| 4 | Templates saved | L-26 | C drafts, O approves | Three templates are saved in `lead_outreach_config`: employer email, seeker DM, one-line follow-up. That save is a prod write and needs O's go. Then C generates one fresh employer draft and one fresh DM draft and reads them. Each must carry the STOP line and be signed Harry. The STOP wording itself is Harry's pick: **to decide** |
| 5 | STOP path works | L-15 | O clicks, C checks | O makes one test lead (a prod write, with O's go) and clicks "Remove lead (STOP)". C confirms read-only: the row is gone from `leads` and `lead_staging`, only a hash sits in `lead_suppression`, and the audit entry has no name |
| 6 | Ref attribution works | L-14 | O signs up, C checks | O signs up a test seeker through `/signup?role=seeker&ref=fb`, and C reads `signup_channel` = `fb`. `?ref=junk` must store `other`, and a lead id must still attribute. Google sign-up dropping `ref` is an open gap: **to decide** whether DMs go out before it is fixed |

**Also gates DMs (map dates):** the L-28 import rehearsal is done, so a pasted post lands with confidence above 0 and Terms present. L-22 has the first saved posts in "TopFarms People".

**Also gates tranche 1 on Tue 19 Jan:**
- L-27: the list of 10 to 15 leads is approved by O.
- L-19: Terms and Privacy are read and live (by 16 Jan).
- L-31: O can read Sentry, or C has read access.
- L-03: the phone walks are done.
- Gate 3 is go.
- L-23b is blocked on every earlier ticket.

## Stop rules (Q23)

Stop on any one of these:
- bounces over 5%;
- any spam complaint;
- two opt-outs in one day.

**Heads-up:** in a tranche of 10 to 15 emails, a single bounce is already over 5%.

**To decide:**
- the 5% denominator: per day, or across everything sent so far;
- whether the rules also cover seeker DMs;
- what lets sends resume.

**When a rule fires:**
1. O stops sending at once. No more emails or DMs today, and no queued drafts either.
2. O actions every STOP or "remove me" with "Remove lead (STOP)" the same day (Q39). STOP counts as a deletion request (Q36).
3. O tells C which rule fired. C reads, read-only:
   - the bounce reasons (bad address, blocked, or full mailbox);
   - the Resend panel or dashboard, if the mail went through Resend;
   - which leads were affected.

   C reports what it finds, without suggesting new copy unless O asks.
4. A bounced address is not emailed again. **To decide:** whether it is marked or removed.
5. A spam complaint: O re-reads the template against Q11 and the STOP line before anything else.
6. Restarting is O's call. **To decide:** the restart criteria.

## Follow-ups (Q52)

- One follow-up, one line, 5 working days after the first message, then never again. This applies to email and DM alike.
- No follow-up to anyone who replied, said STOP, or bounced.
- Dates in this window:
  - DMs from Fri 15 Jan get their follow-up Fri 22 Jan;
  - tranche 1 (Tue 19) Tue 26;
  - Wed 20 sends Wed 27;
  - Thu 21 sends Thu 28;
  - Fri 22 sends Fri 29.
- C can list who is due each morning, read-only, on request.

## Daily 10-minute check (O, each morning from 15 Jan)

| Min | Where | Look for |
|---|---|---|
| 2 | `hello@` inbox | Replies (answer today, Q26), STOPs, bounce notices, complaints |
| 2 | Facebook Messenger | DM replies and STOPs. Any STOP goes to "Remove lead (STOP)" today |
| 1 | `/admin` Daily briefing | Signups each side, the Resend delivery panel ("unavailable" means check the Resend dashboard) |
| 1 | `/admin/leads` and `/admin/leads/outreach` | What went out yesterday and what is marked sent. Who is due a follow-up today |
| 1 | `/admin/analytics` | Signups, applications and shortlists since yesterday |
| 1 | `/jobs` on a phone | Friendly-farm jobs still live and reading right |
| 1 | Sentry (L-31) | New errors on signup, apply or alerts |
| 1 | Tally | Yesterday's bounces, complaints and opt-outs against the stop rules. Go or stop for today |

Signups by `ref`: on request, C runs a read-only count by `signup_channel`. Q51's weekly snapshot runs when O says "snapshot".

## Day by day

Weekdays come from the tickets and `cal 1 2027`. **To decide:** whether DMs or the 25 a day run on weekends.

### Week 4: ready the pilot

**Tue 12 Jan**
- O sends C the 3 to 5 friendly-farm names and the Facebook group names (L-21, L-22). They stay out of the repo.
- O approves the three templates; C saves them once O says go (L-26).
- C drafts the friendly-farm note on request, using the employer one-pager (fee bands + GST, the guarantee, Q30).

**Wed 13 Jan**
- O asks the friendly farms to post. O states the normal fee to each up front and waives it only for a farm that objects (Q30).
- O starts saving seeker posts into "TopFarms People", about 20 a day (Q24).
- C checks each saved row read-only (confidence, Terms present).
- C runs go/no-go rows 2, 5 and 6 with O.

**Thu 14 Jan: go/no-go day**
- Friendly-farm jobs live by end of day (L-21).
- C runs rows 1 and 4.
- O reads the table and says go or no-go for DMs in chat.
- C re-scores readiness (L-06) on request.

**Fri 15 Jan: first seeker DMs**
- O sends seeker DMs from the saved posts, each in the Q25 shape:
  - three lines: their post, "TopFarms matches you to farms hiring near you, free for workers", and the link `/signup?role=seeker&ref=fb`;
  - signed Harry;
  - the STOP line.
- O marks each one sent in `/admin/leads/outreach`.
- No more than the day's saved posts. **To decide:** a daily DM cap beyond the 20 saved a day.
- L-27 list due; L-31 Sentry access due.

**Sat 16 Jan**
- O reads Terms and Privacy end to end (L-19), and C confirms the edits are live.
- DMs today: **to decide**.

**Sun 17 to Mon 18 Jan**
- Daily check only, plus same-day replies.
- O approves the tranche-1 list (10 to 15 leads, Q21).
- O confirms gate 3 on the real sending path.
- C confirms the qualifying leads still advertised in the last 30 days (read-only).

### Week 5: tranche 1

**Tue 19 Jan: tranche 1**
- Morning: O runs the daily check, then a final go in chat.
- O sends 10 to 15 Canterbury employer emails from `/admin/leads` (Q23).
  - Each is drafted by `lead-draft-email` and checked by O for the STOP line and the Q11 line: "Free to list, you only pay if you hire through TopFarms".
  - Each links to `/signup?role=employer&ref=<lead>` and is signed "Harry, TopFarms".
- Seeker DMs carry on.
- The 24h hold starts at the last send.

**Wed 20 Jan**
- Morning: O checks tranche 1 against the stop rules.
- If the hold is clear, O sends up to 25 employer emails today.
- Clear means no complaint, no bounce, and fewer than two opt-outs. **To decide:** whether one bounce in tranche 1 counts as a fire (see heads-up).

**Thu 21 Jan**
- Daily check, then up to 25 emails if no rule fired, then DMs.
- C drafts replies on request.

**Fri 22 Jan**
- Daily check, up to 25 emails, DMs.
- O sends the one-line follow-up to the 15 Jan DMs that got no reply.
- When the qualifying list runs out: **to decide** (wait for new leads, or loosen Q21; the map does not say).

**Sat 23 to Mon 25 Jan**
- Daily check and replies.
- Sending on these days: **to decide**. Any DMs sent Mon 18 Jan are due their follow-up Mon 25.

**Tue 26 Jan**
- Daily check, up to 25 emails, DMs.
- O sends the follow-up to tranche 1 (19 Jan) non-replies, and to 19 Jan DMs.
- O asks C for the weekly snapshot (Q51) if wanted.

**Wed 27 Jan**
- Daily check, up to 25 emails, DMs.
- O sends follow-ups for the 20 Jan emails and 20 Jan DMs.

**Thu 28 Jan**
- Daily check, sends, DMs.
- O sends follow-ups for the 21 Jan sends.

**Fri 29 Jan**
- Daily check, sends, DMs.
- O sends follow-ups for the 22 Jan sends.

**Sat 30 Jan**
- Daily check and replies.
- C drafts on request a one-page review of the first two weeks for O: sent, replies, STOPs, bounces, signups by `ref`, live jobs, applications.
- Nothing changes because of it without O.
- The six-week Q34 decision is not due yet.

## What not to do in launch week (and to 30 January)

- **No announcement posts:** no "we're live", no group posts promoting TopFarms, no social, no blog, no Product Hunt or startup directories. DMs answer a seeker's own post; they are not posts.
- **No counts:** no number of jobs, farms, workers or signups in any DM, email, reply or page. A small true number stays off (vision).
- **No press:** no rural press, radio or newsletter pitch until a confirmed hire (M3).
- **No paid anything:** no ads, boosted posts or paid tools.
- **Nothing that oversells:**
  - no testimonials or farm names, and no claim that a farm "uses TopFarms" without its consent;
  - no promise of alerts for jobs already up (Q55);
  - no second follow-up;
  - no message to anyone on the do-not-contact list;
  - no recruiter or agency leads (Q21).
- **No sending by Claude.** C drafts; O sends.

## Go/no-go list (Thu 14 Jan, before the first DM on Fri 15 Jan)

1. Friendly-farm jobs live (3 to 5, normal fee stated): `/jobs` on a phone, plus C's read-only count.
2. Alerts proven: a real alert in the test seeker's inbox, band word only, and the unsubscribe flips consent.
3. DMARC pass: `dmarc=pass` in the headers of a test send on the real tranche-1 path (sending path to decide; needed by 19 Jan).
4. Templates saved: in `lead_outreach_config`, and a freshly generated email and DM both carry the STOP line and Harry's name (STOP wording to decide).
5. STOP path works: "Remove lead (STOP)" on a test lead leaves no row, only a hash, and no name in the audit entry.
6. Ref attribution works: a `?ref=fb` test signup stores `fb`, junk stores `other`, and a lead id still attributes (the Google sign-up gap is to decide).
