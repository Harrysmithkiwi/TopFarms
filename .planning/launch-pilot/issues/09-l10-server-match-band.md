---
status: ready-for-human
owner: 'C, schema'
needed_by: 'Wed 23 Dec'
blocked_by: []
done_when: 'A seeker''s network payload holds a band word and no number; the 80/60 cut-offs exist only in SQL; tests pass; L-17 seeker e2e green'
---

# L-10 · Match band computed on the server

**Plan (shown to Harry 2026-12-13, awaiting go):**
1. Additive migration: `get_my_match_bands(job_ids uuid[])`, `SECURITY DEFINER`, `TO authenticated`, returns for the caller's own seeker profile only: `job_id`, `band` (strong ≥80 / good ≥60 / possible), and one word per breakdown dimension, no points.
2. The five seeker readers call it: `SeekerDashboard.tsx:324`, `MyApplications.tsx:154`, `JobSearch.tsx:452` (also sorts by score at :472; sort by band), `JobDetail.tsx:352`, `SeekerStep7Complete.tsx:87`. `MatchBand` takes the word. Employer side unchanged.
3. After the deploy: drop the policy "match_scores: seekers view own scores" (Q43 revoke timing).

Prod today: seekers can SELECT `total_score` and `breakdown` on their own rows (policy checked in `pg_policy` 2026-12-13).

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Built on `feat/l10-server-match-band-wt` (f18d3fc+b824f45); five gates pass; not pushed, migration not applied. 109 additive (before merge), 110 revoke (after deploy). Explanation function no longer returns text. Worker bars now fill from the word. Waiting on Harry's go to push, apply the migration and merge.

- **2026-12-15 reconcile:** #100, migrations 109/110 applied. Left: the seeker e2e clause, which waits on ticket 02 (CI secrets).
