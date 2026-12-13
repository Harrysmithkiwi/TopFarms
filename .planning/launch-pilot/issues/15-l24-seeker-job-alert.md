---
status: ready-for-agent
owner: 'C, schema + function'
needed_by: 'Wed 6 Jan'
blocked_by: [09, 10]
done_when: 'Tests: no consent → no email; Possible → no email; resumed job → nothing again; forged/old unsubscribe token refused. A real alert reaches the L-17 seeker in ticket 18'
---

# L-24 · Seeker job-alert email ⚑ critical path

Q48, Q55 (late signups are not told), A3. `sendOnceEmail` exists at `_shared/notify.ts:73`. New `alert-unsubscribe` function, `verify_jwt` off, signed per-seeker token.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments
