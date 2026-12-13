---
status: ready-for-human
owner: 'O copies secrets, C deletes old account'
needed_by: 'Fri 18 Dec'
blocked_by: []
done_when: '`gh secret list` shows `E2E_SEEKER_*` updated after 2026-12-13; the next `e2e` run passes the seeker specs; the old seeker-role account with no profile is gone from `auth.users` (prod write, Harry''s go)'
---

# L-17 · Real seeker in the CI secrets

Harry copies the local `E2E_SEEKER_EMAIL` and `E2E_SEEKER_PASSWORD` values into the two GitHub secrets. Never print them. Then Claude deletes the old account. Every seeker proof in week 2 needs this.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments
