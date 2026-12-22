---
status: done
owner: 'C, schema'
needed_by: 'Sat 2 Jan'
blocked_by: []
done_when: '`jobs.pay_unit` exists with a CHECK that `hour` implies `casual` (Q53); one `formatPay` replaces the 9 formatters; parity test compares results; JSON-LD `unitText: HOUR`; Pricing shows "hourly roles are $200"; gates pass'
---

# L-09 · Pay unit, `formatPay`, part-time label

Full done-when in the map's L-09 row. Finishes the hourly half of ticket 4.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l09-pay-unit` (0cf3a2b+d6bbe4e); five gates pass; not pushed, migration not applied. 115. 10 formatters replaced. Side effects: "Fixed term / contract" label; card shows $65k–80k/yr; hourly whole dollars $15–250. Conflicts with fix/l08-fee-copy in Pricing.tsx. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #107, migration 115 applied; CHECK pay_unit=year OR casual. `done_when` run 15 Dec: passed.
