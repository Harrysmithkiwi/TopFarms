---
status: ready-for-human
owner: 'C'
needed_by: 'Sat 19 Dec'
blocked_by: []
done_when: '`docs/PRODUCT.md:65` points at `docs/_canonical/Brand_and_Design.md`; the `.planning/todos/` file is closed'
---

# L-29 · Fix the PRODUCT.md pointer

One-line doc fix. Don't move PRODUCT.md (it switches the design hook off).

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `fix/l08-fee-copy` (b4e4b64). The `.planning/todos/` file is untracked; Harry decides whether to delete it. Merges with the L-08 PR.

- **2026-12-15 reconcile:** PRODUCT.md:65 half is done (#106). Left: close the `.planning/todos/` file (it exists locally only, untracked).
