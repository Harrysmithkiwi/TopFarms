---
status: ready-for-agent
owner: 'C, schema'
needed_by: 'Wed 30 Dec'
blocked_by: []
done_when: '"Remove lead (STOP)" deletes the lead row (also `lead_staging`), stores only a hash; `admin_audit_log` gets no `display_name`; the Facebook import and lead harvest skip a hashed address (a test each)'
---

# L-15 · STOP and the do-not-contact list

Q36, Q39, Q40, Q46, Q57, A5. Extends `lead_suppression` (087) and `_lead_intake()`. Today `admin_lead_suppress` keeps the row and a plaintext name|type key.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments
