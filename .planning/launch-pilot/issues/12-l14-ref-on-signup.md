---
status: ready-for-agent
owner: 'C, schema'
needed_by: 'Wed 30 Dec'
blocked_by: []
done_when: '`?ref=fb` stores `fb`; `?ref=junk` stores `other`; no ref stores NULL; a hex/UUID `ref` still attributes the lead (migration 082) — one test per case'
---

# L-14 · `ref` stored on signup

Q56: one param, two readings. `SignUp.tsx:72-77` reads `ref` as a lead id today.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments
