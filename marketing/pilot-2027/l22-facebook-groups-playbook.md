# L-22 · Working the farm-jobs Facebook groups

Ticket: `.planning/launch-pilot/issues/27-l22-seeker-saving.md`. Rulings: Q12, Q19, Q24, Q25, Q26, Q32, Q36, Q39, Q40, Q46, Q52 in `.planning/launch-pilot/map.md`. This playbook does not reopen any of them.
Approved texts: `.planning/launch-pilot/issues/22-outreach-drafts.md`. Binding: `STRATEGY.md`.

The repo is public. Group names, people's names, profile links and post text never go in it. This file uses `{group}` and the other placeholders only.

## What this is for

Seekers come first (Q19). Harry and contributors save job-seeker posts from 3 to 5 Canterbury or South Island farm-jobs groups into the Facebook collection "TopFarms People", about 20 posts a day (Q24). Harry sends each saved person the approved three-line DM by hand (Q25). The aim is 100 to 200 seekers signed up before employers arrive.

These groups belong to other people. We are guests who read and message one person at a time. We don't run campaigns in them.

## Dates

| When | What |
|---|---|
| By Fri 8 Jan | L-28 rehearsal done: one seeker post pasted into Admin → Leads lands with confidence above 0 and Terms present. L-22 is blocked until then |
| Tue 12 Jan | Harry names the 3 to 5 groups (kept locally, never in the repo) |
| From 12 Jan | Saving starts, about 20 posts a day |
| Fri 15 Jan | First seeker DMs go out |
| ~19 Jan | Employer outreach starts (friendly farms first, cold employers 48h after seekers) |

## Before the first DM: things that are not live yet

Check each one on 14 Jan. If any is still open, tell Harry before sending.

- [ ] **`ref=fb` is stored.** Today `SignUp.tsx` drops any `ref` that isn't hex, so `fb` is lost until L-14 ships (Q50, Q56). Sending before L-14 works but loses attribution.
- [ ] **STOP removal works (L-15).** The "Remove lead (STOP)" button that deletes the row and keeps only a hash is built on a branch but not applied. Until it ships, a STOP can't be actioned as Q36 and Q40 require.
- [ ] **The import checks the do-not-contact list** (Q46, part of L-15).
- [ ] **STOP wording.** Q12 says "reply STOP and I won't message again". The approved DM says "Reply STOP and we won't contact you again." **Harry decides** which one; use only that one.

## Roles

| Who | Does |
|---|---|
| Contributors | Read groups, save qualifying posts to "TopFarms People". Nothing else |
| Harry | Pastes saved posts into Admin → Leads, sends every DM and follow-up from his own account, reads replies the same day (Q26), actions every STOP |

The DM says "I'm Harry", so it has to come from Harry's account. A contributor sending it from their own profile would misname the sender (vision: every message names its sender). **Harry to confirm** this split.

## Step 1 · Read each group's rules

Do this once per `{group}`, before saving anything from it, and again if the rules change.

1. Read the "About" section and every pinned post or rules post.
2. Note, in the local group sheet (never in the repo):
   - Does it allow business or recruiter accounts to contact members?
   - Does it ban unsolicited DMs or "promotion"?
   - Does it say posts must be NZ only, or job seekers only?
3. Put the group into one of three:
   - **Fine:** no rule against messaging members about work. Save and DM.
   - **Ask first:** rules ban promotion or business contact, or are unclear. Harry asks an admin (below) before anyone DMs from it. Saving can wait too.
   - **Skip:** rules ban contacting members, or an admin says no. Don't save from it. Pick another group.

## Step 2 · Asking an admin (recommended practice, not a ruling)

Ask when a group is "Ask first". Harry asks, once, by message to one admin. Keep it short and honest:

> Hi {admin first name}, I'm Harry and I run TopFarms, a New Zealand farm-jobs site that's free for workers. Some people in {group} post that they're looking for farm work. Would you be OK with me sending them a short private message about it? I won't post in the group. Happy to go with whatever you say.
>
> Harry

- A yes: note the date in the local sheet. Still never post in the group.
- A no, or no answer after 5 working days: treat the group as Skip.
- Never ask to post an ad, a link or a pinned post in the group. Never offer the admin anything in return.

**Harry approves** this admin text before first use; it is not one of the L-26 approved texts.

## Step 3 · What to save into "TopFarms People"

Save a post when **all** of these hold:

- [ ] It's a person looking for work for themselves (or a couple looking together).
- [ ] The work is on a farm, orchard, vineyard, forest or marine farm in New Zealand: farm assistant, relief milking, calf rearing, herd manager, 2IC, shepherd, stock work, tractor or machinery on farm, seasonal picking or pruning.
- [ ] They are in New Zealand now, or name a New Zealand place they want to work.
- [ ] It's recent. Recommended: posted in the last 14 days.
- [ ] They're not already in the collection (check before saving).

Skip, and don't save:

| Skip | Why |
|---|---|
| Employer posts ("farm assistant wanted") | Not seekers. Never repost them as listings. A contributor can tell Harry the group had one; employer leads go through the email lane |
| Recruiters and agencies, for workers or for jobs | No agency listings; not our seeker |
| Anyone outside New Zealand looking to come here, with no NZ place named | New Zealand only, and visa work is parked |
| Rural carriers, trades that only serve farms | Out of scope |
| The same person under a second handle, or the same post shared to another group | Save once. If you can't tell, save neither and tell Harry |
| "Found something, thanks" in the post or comments | They're sorted |
| Anyone who says they're at school or looks under 18 | Skip and tell Harry |
| Anyone who writes "no DMs" or "comment only" | Respect it |

Target: about 20 saves a day across all contributors (Q24). Fewer good saves beat 20 thin ones.

## Step 4 · Paste before you DM

Harry pastes each saved post into Admin → Leads (the L-28 path). This runs the do-not-contact check (Q46, once L-15 ships). If the import rejects it or flags it as suppressed, don't DM. Remove it from the collection.

Seeker data is kept until the person asks for deletion or it's no longer needed to match them (Q32, Q36). A STOP counts as a deletion request.

## Step 5 · When to DM, and when not to

DM when the post passed Step 3, the paste passed Step 4, the group is "Fine" or an admin said yes, and they have never been messaged by TopFarms before.

Don't DM when:

- they've already had the DM or the follow-up from anyone at TopFarms;
- they replied STOP, or anything like "no thanks", "not interested", "leave me alone" (treat all of those as STOP);
- the group is "Ask first" with no answer, or "Skip";
- you'd have to mention something private to make the message make sense.

## Step 6 · Sending the Q25 DM by hand

Copy the approved text from `22-outreach-drafts.md` § 2, verbatim. Change only the placeholders:

> Hi {first name}, saw your post about looking for {kind of work} around {place}.
> I'm Harry from TopFarms. It matches you to farms hiring near you, and it's free for workers.
> Find work here: https://www.topfarms.co.nz/signup?role=seeker&ref=fb
>
> Harry
> Reply STOP and we won't contact you again.

(Last line per Harry's STOP-wording call above.)

Filling the placeholders:

| Placeholder | From | Rule |
|---|---|---|
| `{first name}` | The name on their post | First name only. If it's a handle with no clear name, use "Hi there" |
| `{kind of work}` | The work they named | Their words, plain: "relief milking", "a 2IC role", "calf rearing" |
| `{place}` | The place they named | A town, district or region they wrote. If none, "Canterbury" only if the group is Canterbury; otherwise drop "around {place}" |

Only work facts go in. **Never** mention family, children, partners, health, money trouble, visa status, a past job ending, or any other private reason they gave, even if it's in the post (vision: no reference to a stranger's private reason).

One message. No extra lines, no emoji, no second link, no attachments.

## Step 7 · The one follow-up (Q52)

After **5 working days** with no reply, send once, in the same DM thread, `22-outreach-drafts.md` § 3 verbatim:

> Hi {first name}, one last nudge: TopFarms matches you to farms hiring near you, free for workers. https://www.topfarms.co.nz/signup?role=seeker&ref=fb
>
> Harry
> Reply STOP and we won't contact you again.

Then never again, whatever happens. If they've signed up or replied in the meantime, don't send it.

## Step 8 · Replies and STOP

- Harry reads and answers replies himself, the same day (Q26). Claude drafts on request.
- **STOP** (or any clear "no"): Harry clicks "Remove lead (STOP)" in admin the same day (Q39). That deletes the lead and keeps only a hash of the profile URL on the do-not-contact list (Q40, Q46, L-15). Then remove them from the "TopFarms People" collection. Don't reply to argue or explain; one short "Done, sorry to bother you" is fine.
- A question about pay, a job, visas or anything else: answer only what's true today. Don't promise a job, a count of farms, or immigration help.

## Daily pace (recommended practice)

| Task | Pace |
|---|---|
| Saving | About 20 posts a day across all contributors (Q24, ruled) |
| Pasting | Same day as saving, by Harry |
| DMs | No more than the day's passed saves. Space them out, a few at a time, by hand |
| Follow-ups | Whichever DMs hit 5 working days that day |
| Replies and STOPs | Same day |

If Facebook warns about messaging, or limits Harry's account, stop all DMs that day and tell Harry. Don't try another account.

## Daily log (counts only)

Copy this into a local file, one block per day. **No names, handles, profile links, post text or group names.** Use local codes (`G1` to `G5`) that only the local group sheet maps to real groups. Filled logs stay local and are never committed.

```
Date:
Saved:            G1 _  G2 _  G3 _  G4 _  G5 _   Total _
Skipped:          employer _  recruiter _  non-NZ _  duplicate _  stale _  other _
Pasted:           _   Rejected by import _
DMs sent:         _
Follow-ups sent:  _
Replies:          _   Signups seen (ref=fb) _
STOPs actioned:   _
Admin asks:       sent _  yes _  no _
Notes (no personal data):
```

## Never

- Never claim a number: no count of jobs, farms, workers or signups, in a DM, a reply or a comment.
- Never post a job found elsewhere as a TopFarms listing, or link to one. Jobs found in groups are leads to contact, never listings.
- Never post or comment promoting TopFarms in a group without an admin's yes, and even then, not a pinned post or an ad.
- Never argue in a thread, reply to criticism publicly, or comment on other people's posts as TopFarms.
- Never DM from anyone's account but Harry's, or from a page or second account.
- Never send a second follow-up, or contact someone after a STOP.
- Never mention a private reason someone gave for looking for work.
- Never promise a job, a match, visa help or a timeframe.
- Never put a group name, person's name, profile link or post text in the repo.

## Open for Harry

1. STOP wording: Q12's "I won't message again" or the draft's "we won't contact you again".
2. Contributors save only, Harry sends every DM: confirm.
3. The admin-ask text in Step 2: approve or change.
4. Send before L-14 (loses `ref=fb`) and L-15 (no hashed STOP removal) ship, or wait.
5. The "Hi there" fallback when a post shows no clear first name: OK, or skip those posts.
