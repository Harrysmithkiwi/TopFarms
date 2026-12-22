---
status: ready-for-human
owner: 'O turns on, C bumps zod'
needed_by: 'Sat 19 Dec'
blocked_by: []
done_when: 'GitHub shows Dependabot alerts and secret scanning on; `npm audit --audit-level=high` exits 0; gates pass'
---

# L-30 · Dependabot, secret scanning, zod

Harry: GitHub → Settings → Code security. Claude: bump `zod` past the high advisory in its own PR.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- **2026-12-15 reconcile:** Left: Harry turns on Dependabot and secret scanning; npm audit fix is on branch chore/deps-csp-runbook.
