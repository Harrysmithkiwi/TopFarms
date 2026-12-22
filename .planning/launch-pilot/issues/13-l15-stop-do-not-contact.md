---
status: done
owner: 'C, schema'
needed_by: 'Wed 30 Dec'
blocked_by: []
done_when: '"Remove lead (STOP)" deletes the lead row (also `lead_staging`), stores only a hash; `admin_audit_log` gets no `display_name`; the Facebook import and lead harvest skip a hashed address (a test each)'
---

# L-15 · STOP and the do-not-contact list

Q36, Q39, Q40, Q46, Q57, A5. Extends `lead_suppression` (087) and `_lead_intake()`. Today `admin_lead_suppress` keeps the row and a plaintext name|type key.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l15-stop-do-not-contact` (75c2fc9); five gates pass; not pushed, migration not applied. 114. admin_lead_stop RPC; keys hashed; 31 local PG17 assertions pass. A STOP on a shared recruiter email removes every lead on that address. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #105, migration 114 applied; admin_lead_stop exists; tests/lead-stop.test.tsx. `done_when` run 15 Dec: passed.
