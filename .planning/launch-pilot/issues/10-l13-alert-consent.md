---
status: done
owner: 'C, schema'
needed_by: 'Wed 23 Dec'
blocked_by: []
done_when: '`seeker_profiles` has the consent column, default false (Q47); an unticked box at signup and in settings writes it; a test proves existing seekers read false'
---

# L-13 · Job-alert consent

Q29, Q47. Consent belongs to the `_shared` module that ticket 15 builds (A3).

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l13-alert-consent` (3c039c5); five gates pass; not pushed, migration not applied. 111. Box on onboarding step 6 (no profile row exists at account signup); toggle on the profile page. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #101, migration 111 applied; job_alert_consent default false. `done_when` run 15 Dec: passed.
