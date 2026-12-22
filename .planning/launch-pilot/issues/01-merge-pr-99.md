---
status: done
owner: 'O says go, C merges'
needed_by: 'Tue 15 Dec'
blocked_by: []
done_when: '`gh pr view 99 --json state` is MERGED; prod `--text-label` is 14px'
---

# Merge PR #99 (docs sweep, L-20, L-25)

PR #99 is green and mergeable. L-25 is not in prod until it merges.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- **2026-12-15 reconcile:** #99 merged 13 Dec; src/index.css --text-label 14px. `done_when` run 15 Dec: passed.
