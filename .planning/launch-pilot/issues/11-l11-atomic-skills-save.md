---
status: done
owner: 'C, schema'
needed_by: 'Wed 30 Dec'
blocked_by: []
done_when: 'One RPC in one transaction; a test that fails halfway leaves the old skills intact'
---

# L-11 · Atomic skills save

Today: delete-then-insert at `SeekerStep4Skills.tsx:84-104` (Q15).

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l11-atomic-skills-save` (e779eb9); five gates pass; not pushed, migration not applied. 112. Proved on throwaway local PG17: a failed save leaves old skills intact. Same bug exists in JobStep3Skills (follow-up). Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #103, migration 112 applied; save_my_seeker_skills exists. `done_when` run 15 Dec: passed.
