# L-27 · Qualifying the tranche-1 employer leads

Ticket: `.planning/launch-pilot/issues/23-l27-tranche1-list.md`. Rulings: Q11, Q19, Q21, Q22, Q23, Q31, Q37, Q39, Q46, Q52, Q53 in `.planning/launch-pilot/map.md`. Approved email: `.planning/launch-pilot/issues/22-outreach-drafts.md` § 1. Binding: `STRATEGY.md`. Nothing here reopens a ruling.

## The list stays local

The tranche-1 list names small businesses and people. **It stays on Harry's machine and is never committed** (the repo is public). The working file is `.planning/launch-pilot/issues/23-tranche1-candidates.md`, which is untracked; keep it that way. This checklist is the only part that goes in the repo. Never paste a farm name, person's name, email or ad link into a commit, PR, issue or this file.

## Target

10 to 15 Canterbury employer leads, each passing every Q21 check below, listed for Harry's approval by **Fri 15 Jan**. Pick after **20 Dec** so "advertised in the last 30 days" still holds on the send date (~19 Jan). The 2026-12-13 dry run found 0 that would hold, so start fresh.

Source 2 to 3 times as many candidates as you need; most will fail.

## Q21, as ruled

> Canterbury, direct farm not recruiter, has an email, advertised in the last 30 days, owner-operator first. Batches of 5.

## Pass checklist (every box, for every lead)

Mark each check **pass**, **hold** (can't confirm yet) or **fail**, and note the source and the date you checked it. A lead goes on the list only when every box is pass.

| # | Check | Pass means | Source to note |
|---|---|---|---|
| 1 | **Canterbury** | The job is in a Canterbury district: Kaikōura, Hurunui, Waimakariri, Christchurch, Selwyn, Ashburton, Timaru, Mackenzie, Waimate, or the Canterbury part of Waitaki | The ad |
| 2 | **Direct farm, not a recruiter** | The advertiser is the farm, orchard, vineyard, forest or marine farm itself, or its manager hiring for it. Not an agency, labour hire firm or recruiter posting for a client | The ad, plus the farm's own site or listing if there is one |
| 3 | **Has an email** | An email address the farm published itself (in the ad or on its own site). Not a shared recruiter or job-board relay address. Not guessed | Where the address appears |
| 4 | **Advertised in the last 30 days** | The ad's posted date is within 30 days **of the planned send date**, not of today | The ad's date |
| 5 | **Owner-operator first** | Rank owner-operators above managers hiring for an owner, and both above corporate farm groups. Not a pass/fail; it sets order | The ad or site |
| 6 | **In scope** | A role worked on the farm (see Disqualifiers for what isn't) | The ad |
| 7 | **Not on do-not-contact** | The email (and farm) isn't on the do-not-contact list (Q46), hasn't replied STOP or "no thanks" before, and isn't in `lead_suppression` | Admin → Leads |
| 8 | **Not already contacted** | No TopFarms email has gone to this address before, and it isn't one of the 3 to 5 friendly farms (L-21, Q19) | Local list, admin |
| 9 | **Has a `lead_staging` row** | The lead exists in `lead_staging`, so it has an id for `{lead8}` | Admin → Leads |

### Disqualifiers (any one fails the lead)

- Recruiter, agency or labour hire, whoever the end client is.
- Outside Canterbury, or outside New Zealand.
- No email the farm published itself; contact form or phone only.
- Ad older than 30 days on the send date.
- A trade that only serves farms (rural carriers, vets' practices, stock agents, retail).
- Not a job: a lease, a sharemilking contract for sale, stock or gear for sale.
- On the do-not-contact list, or has said no before.
- Already one of the friendly farms.
- The same farm under two names or two addresses: keep one lead, the owner's address.
- The ad says "no agencies, no cold calls, no solicitations" or similar.

### Harry decides (open from the 2026-12-13 dry run)

Leave these leads on **hold** and list them separately until Harry rules:

1. **Contractors.** `STRATEGY.md` puts contractors who work on farms in scope, but whether they count as a "direct farm" for tranche 1 is open. Counting strictly gave only 4 real farms in the dry run.
2. **Full-time roles paid hourly.** Q53 allows hourly pay only on `casual` jobs. A permanent role advertised at an hourly rate may not post as advertised.
3. **Aquaculture.** In scope by `STRATEGY.md`; whether a Canterbury marine farm belongs in tranche 1 is open.

## Filling the approved email

Use `22-outreach-drafts.md` § 1 word for word. Change only the placeholders:

```
Subject: your {role} ad

Hi {first name},

Saw your ad for a {role} at {farm} in {district}.
...
Post a job here: https://www.topfarms.co.nz/signup?role=employer&ref={lead8}
```

| Placeholder | Take it from | Rule | If you can't fill it |
|---|---|---|---|
| `{first name}` | The ad's contact name, or the farm's own site | First name only, as they write it | Hold the lead |
| `{role}` | The ad's role title | As advertised, lower case mid-sentence ("farm assistant", "relief milker"). Don't upgrade or rename it | Hold |
| `{farm}` | The trading or farm name in the ad | As they write it. Never a person's surname alone | Hold |
| `{district}` | The ad's location | The district or nearest town named in the ad, from the Canterbury list above | Hold |
| `{lead8}` | The lead's `lead_staging` id | The first 8 hex characters of the id. Copy, don't type | Fail: no row, no send |

Take every field from the ad or the farm's own site. Never from a third party, a private profile or a guess. Never add a personal detail, a reason they might be hiring, or anything about the farm the ad didn't say.

The fee line stays as approved ("$200–800 + GST, depending on the role"). Don't add the manager band (Q37) or any other figure.

Read the filled email once aloud before it goes to Harry. If any line reads oddly with the real values, flag it; don't rewrite it.

## Before tranche 1 goes

- [ ] Harry has approved the final list (names stay local).
- [ ] DMARC passes for `hello@topfarms.co.nz` through Resend (L-23a, Q31).
- [ ] The email footer says STOP. Today `lead-draft-email` forces "Reply 'no thanks'" (`22-outreach-drafts.md`, gap 1); that is a code change, not done yet. **Harry decides** the STOP wording: Q12's "I won't message again" or the draft's "we won't contact you again".
- [ ] The "Remove lead (STOP)" button is live (L-15, built, not applied).
- [ ] Friendly farms (L-21) are live and seekers have been contacted at least 48h earlier (Q19).
- [ ] On the send date, re-check every lead's ad date (check 4) and that its `lead_staging` row still exists. The weekly purge deletes unsent rows over 90 days old; a 30-day lead is safe, but check anyway.

## Sending pace and stop rules (Q23, Q21)

| Step | Rule |
|---|---|
| Tranche 1 | 10 to 15 emails, in batches of 5 |
| Then | Hold **24 hours**. Read every bounce, reply and complaint |
| After the hold | Up to **25 a day** |
| Follow-up | One, after 5 working days with no reply, in the same thread, then never again (Q52) |
| **Stop everything** if | Bounces over **5%**, **any** spam complaint, or **two opt-outs in a day** |

Note the arithmetic: in a tranche of 10 to 15, one bounce is already over 5%. That's the ruled threshold, not a new one; it means tranche 1 has no room for a bad address, so check 3 matters.

When a stop rule trips, send nothing more and tell Harry the same day. Only Harry restarts.

Every STOP or "no thanks": Harry clicks "Remove lead (STOP)" the same day (Q39). Replies come to Harry, who answers personally the same day (Q26).

## What goes to Harry for approval

One local table, not committed:

```
| Order | Farm | District | Role | Ad date | Email source | Owner-op? | Checks 1-9 | Notes |
```

Plus a separate "on hold" table for the three open questions above, and a count of how many candidates failed and why (counts only can be shared in the repo).
