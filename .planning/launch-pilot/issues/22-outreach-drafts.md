# L-26 · Outreach drafts for Harry's approval

Drafted 2026-12-13 for ticket 22. Rulings: Q11, Q12, Q25, Q50, Q52, Q56. Nothing here has been
sent or written to the database.

## Before you approve: where these texts live

`lead_outreach_config` (one row, `id = 1`, last updated 2026-06-29) doesn't hold literal templates.
It holds a do-not list, a voice guide and worked examples, and only one thing reads it:
`draftReply()` in `supabase/functions/lead-intake/index.ts:687-830`. That function writes
Facebook messages **to employers** who posted with no contact details (Lane B). Three gaps follow
from that:

1. **The employer email ignores this table.** `supabase/functions/lead-draft-email/index.ts`
   has its own hard-coded prompt, and its forced footer still says
   `Reply "no thanks" and I won't contact you again` (`index.ts:30-33`, added by `ensureFooter`).
   Switching that line to STOP is a code change, plus `tests/outreach-uema-compliance.test.ts`.
   Saving the SQL below alone doesn't change any email.
2. **The live row bans money talk.** Rule 2 reads "Never mention money, price, or free in this
   first message". Q11 rules the opposite: "Free to list, you only pay if you hire through
   TopFarms". The SQL below replaces that rule.
3. **The Lane B prompt tells the model to vary the opt-out** and "never use a formal unsubscribe
   footer" (`lead-intake/index.ts:740-746`). A fixed STOP line contradicts that. A one-line code
   change is needed for Q12 to hold on Facebook drafts too.

Nothing drafts **seeker** DMs today (0 seeker leads ever staged). The seeker DM and follow-ups are
sent by hand from the text below.

## `ref` on the links

| Message | Link | Works today? |
|---|---|---|
| Employer email | `https://www.topfarms.co.nz/signup?role=employer&ref={lead8}` | Yes. `{lead8}` is the first 8 hex characters of the `lead_staging` id. `SignUp.tsx:67-76` accepts 8 hex or a full UUID |
| Seeker DM | `https://www.topfarms.co.nz/signup?role=seeker&ref=fb` | **Not yet.** `SignUp.tsx` drops anything that isn't hex, so `fb` is thrown away until L-14 ships (Q50, Q56) |

`www` is deliberate: the apex domain redirects.

## 1 · Employer email (first contact)

**Subject:** your {role} ad

> Hi {first name},
>
> Saw your ad for a {role} at {farm} in {district}.
>
> I'm Harry and I run TopFarms, a farm-jobs site for New Zealand. It matches workers to your job
> on experience, roster, housing and pay, so you hear from the ones who fit.
>
> It's free to list, and no card is needed. If you hire someone through TopFarms there's a one-off fee of $200–800 + GST,
> depending on the role. No hire, no fee.
>
> Post a job here: https://www.topfarms.co.nz/signup?role=employer&ref={lead8}
>
> Any questions, just reply.
>
> Harry
>
> Harry Smith · TopFarms · hello@topfarms.co.nz · topfarms.co.nz
> Reply STOP and we won't contact you again.

The fee line follows `src/pages/Pricing.tsx:47-55` and leaves out the manager rule (Q37 says the
"managers: $800" wording is wrong until L-08 lands). Reworded per lead, it stays one link, one
fee fact and one sign-off.

## 2 · Seeker Facebook DM (Q25: three lines, signed, STOP)

> Hi {first name}, saw your post about looking for {kind of work} around {place}.
> I'm Harry from TopFarms. It matches you to farms hiring near you, and it's free for workers.
> Find work here: https://www.topfarms.co.nz/signup?role=seeker&ref=fb
>
> Harry
> Reply STOP and we won't contact you again.

## 3 · Follow-up, once, after 5 working days (Q52)

Sent once if there's no reply, then never again. Same channel as the first message.

**Employer email** (reply in the same thread, so the subject stays):

> Hi {first name}, one last nudge on your {role} ad: free to list, you only pay if you hire through TopFarms. https://www.topfarms.co.nz/signup?role=employer&ref={lead8}
>
> Harry
>
> Harry Smith · TopFarms · hello@topfarms.co.nz · topfarms.co.nz
> Reply STOP and we won't contact you again.

**Seeker DM:**

> Hi {first name}, one last nudge: TopFarms matches you to farms hiring near you, free for workers. https://www.topfarms.co.nz/signup?role=seeker&ref=fb
>
> Harry
> Reply STOP and we won't contact you again.

The identity line stays on the email follow-up because the Unsolicited Electronic Messages Act
needs it on every message. On Facebook the DM itself names Harry and TopFarms.

## Edit pass 2026-12-16 (copy-editing skill, light edit)

- Employer email, line 2: "what you actually need, like experience and visa" became "experience, roster, housing and pay". "Actually" was filler. The four factors are the ones the live site leads with, and opening on visas pointed at work the vision parks.
- Employer email, fee line: added "and no card is needed", which is the live pricing page's own risk reducer.
- Seeker DM and both follow-ups: unchanged. Q25 fixes the DM's three lines, and the follow-ups pass every sweep.
- The SQL template below carries the same two edits.

## Copy checks

- "Matches", never sorts, scores or triages.
- Action labels: "Post a job" (employer) and "Find work" (seeker) only.
- No em dashes; NZ spelling. The en dash in "$200–800" is the house style for ranges (`Pricing.tsx:11`).
- No claims about how many jobs or workers are on the site (prod has 0 active jobs).
- STOP wording follows the ticket brief ("we won't contact you again"). Q12 reads "I won't
  message again". Harry picks one; the SQL uses the brief's wording.

## SQL for approval (NOT run)

This saves the rulings into the one table that exists. It replaces the banned-money rule (index 1)
with Q11, adds the STOP rule, and adds the three approved texts to `template` as worked examples.
The guard on `do_not_rules->>1` makes it a no-op if the row has changed since 2026-12-13. Run it
only after Harry approves the texts. It doesn't touch the two code gaps above.

```sql
UPDATE public.lead_outreach_config
SET
  do_not_rules = (do_not_rules - 1)
    || jsonb_build_array(
      'Pricing, when mentioned, is exactly this and nothing more: free to list, you only pay if you hire through TopFarms, a one-off fee of $200–800 + GST depending on the role. Never invent other numbers.',
      'Every message ends with these two lines, verbatim, after the sign-off: "Harry" then "Reply STOP and we won''t contact you again." Never reword, soften or drop the STOP line.'
    ),
  template = template || $tf$

APPROVED TEXTS (L-26, 2026-12-13). Keep their facts, link and closing lines; vary the rest.

EMPLOYER EMAIL
Subject: your {role} ad
Hi {first name},
Saw your ad for a {role} at {farm} in {district}.
I'm Harry and I run TopFarms, a farm-jobs site for New Zealand. It matches workers to your job on experience, roster, housing and pay, so you hear from the ones who fit.
It's free to list, and no card is needed. If you hire someone through TopFarms there's a one-off fee of $200–800 + GST, depending on the role. No hire, no fee.
Post a job here: https://www.topfarms.co.nz/signup?role=employer&ref={lead8}
Any questions, just reply.
Harry
Harry Smith · TopFarms · hello@topfarms.co.nz · topfarms.co.nz
Reply STOP and we won't contact you again.

SEEKER FACEBOOK DM
Hi {first name}, saw your post about looking for {kind of work} around {place}.
I'm Harry from TopFarms. It matches you to farms hiring near you, and it's free for workers.
Find work here: https://www.topfarms.co.nz/signup?role=seeker&ref=fb
Harry
Reply STOP and we won't contact you again.

FOLLOW-UP (once, after 5 working days, then never again)
Employer: Hi {first name}, one last nudge on your {role} ad: free to list, you only pay if you hire through TopFarms. https://www.topfarms.co.nz/signup?role=employer&ref={lead8}
Seeker: Hi {first name}, one last nudge: TopFarms matches you to farms hiring near you, free for workers. https://www.topfarms.co.nz/signup?role=seeker&ref=fb
Each signed "Harry" and ending "Reply STOP and we won't contact you again."$tf$,
  updated_at = now()
WHERE id = 1
  AND do_not_rules->>1 LIKE 'Never mention money, price, or "free"%';
-- Expect: UPDATE 1. UPDATE 0 means the row changed since 2026-12-13; re-read it first.
```
