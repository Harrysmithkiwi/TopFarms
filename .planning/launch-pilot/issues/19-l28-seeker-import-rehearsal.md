---
status: ready-for-human
owner: 'C with O'
needed_by: 'Fri 8 Jan'
blocked_by: []
done_when: 'One pasted Facebook post lands with confidence > 0 and Terms present'
---

# L-28 · Seeker import rehearsal (E1)

Never run in prod (0 Facebook rows). First real use 15 Jan.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: lead-intake needs an admin session on prod, and Claude does not sign in with passwords on prod. Harry: Admin → Leads → paste one real seeker Facebook post; Claude then checks the `lead_staging` row (confidence > 0, Terms present) read-only.
