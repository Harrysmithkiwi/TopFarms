---
status: ready-for-human
owner: 'C drafts, O approves'
needed_by: 'Tue 12 Jan'
blocked_by: []
done_when: 'Employer email, seeker DM and one-line follow-up, each with a STOP line and signed Harry, saved in `lead_outreach_config`'
---

# L-26 · Outreach templates final

Today the templates say "no thanks", not STOP. Q11, Q12, Q25, Q52.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Drafts in `22-outreach-drafts.md` (UPDATE written, not run). Found: `lead_outreach_config` is prompt material, not templates; the employer email footer is hard-coded "no thanks" in `lead-draft-email/index.ts:30-33` (+ `tests/outreach-uema-compliance.test.ts`); the FB prompt says vary the opt-out (`lead-intake/index.ts:740-746`); live rule 2 bans pricing, against Q11. So STOP needs a small code change in both functions, not only the SQL. Harry picks STOP wording: "we won't contact you again" or Q12 "I won't message again".
