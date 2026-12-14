---
status: ready-for-human
owner: 'C drafts, O approves'
needed_by: 'Fri 18 Dec'
blocked_by: []
done_when: 'Pricing, Step 6 and Terms say "manager, head, senior and supervisor roles move up one band"; `npx vitest run tests/pricing-parity.test.ts` and `npm run design-gate` pass; Harry approves the wording in chat'
---

# L-08 · Fee and guarantee copy

The manager rule is wrong in `Pricing.tsx:55`, `Step6Pricing.tsx:23`, `Terms.tsx:72-73` (Q37). The "hourly roles are $200" line lands with ticket 14 (L-09). Guarantee line is already in.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `fix/l08-fee-copy` (8ece29d): Pricing, Step 6 and Terms now say the title bump; tests updated; tsc, lint, design-gate and the 3 touched test files pass. Waiting on Harry to approve the wording.

- **2026-12-15 reconcile:** #106 merged the fee copy. Left: Harry approving the wording.
