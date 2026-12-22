---
status: done
owner: 'C, schema'
needed_by: 'Wed 30 Dec'
blocked_by: []
done_when: '`?ref=fb` stores `fb`; `?ref=junk` stores `other`; no ref stores NULL; a hex/UUID `ref` still attributes the lead (migration 082) — one test per case'
---

# L-14 · `ref` stored on signup

Q56: one param, two readings. `SignUp.tsx:72-77` reads `ref` as a lead id today.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l14-ref-on-signup` (167015f); five gates pass; not pushed, migration not applied. 113. Channel on user_roles.signup_channel via handle_new_user. Gap: Google sign-up drops ref (likely lead ref too) — needs a ruling. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #104, migration 113 applied; OAuth carries ref via SignUp -> SelectRole. `done_when` run 15 Dec: passed.
