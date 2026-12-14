---
status: needs-info
owner: 'C, schema + function'
needed_by: 'Wed 6 Jan'
blocked_by: [09, 10]
done_when: 'Tests: no consent → no email; Possible → no email; resumed job → nothing again; forged/old unsubscribe token refused. A real alert reaches the L-17 seeker in ticket 18'
---

# L-24 · Seeker job-alert email ⚑ critical path

Q48, Q55 (late signups are not told), A3. `sendOnceEmail` exists at `_shared/notify.ts:73`. New `alert-unsubscribe` function, `verify_jwt` off, signed per-seeker token.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l24-seeker-job-alert (on L-10 + L-13)` (ee31a4d); five gates pass; not pushed, migration not applied. 116. Needs secret ALERT_UNSUBSCRIBE_SECRET. Rollout order: secret → 109, 111, 116 → deploy → publish a job. Only first activation alerts; failed sends not retried. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #102, migration 116 applied, alert-unsubscribe v9 live. Left: ALERT_UNSUBSCRIBE_SECRET (Harry) and a first real alert (0 jobs, 0 consents).
