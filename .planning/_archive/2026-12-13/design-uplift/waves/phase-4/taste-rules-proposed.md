# Taste rules: APPROVED 2026-12-12, now in canon

> Harry approved all five (DECISIONS P5). They live in `docs/_canonical/Brand_and_Design.md` § Voice; rules 1, 2 and 4 are held by `tests/craft-ratchet.test.ts`. This file is history.

Per Emil `learn-taste`: rules come only from Harry's own words, and are written only after he approves them. These are the candidates from this run and the corrections that came before it. Mechanical ones are already enforced as checks, so the rule text below just records the why.

| # | Rule (class level) | Source (Harry) | Already a check? |
|---|---|---|---|
| 1 | The only two action labels for those intents are "Find work" and "Post a job"; no synonyms on any surface, CTAs, emails or nav. | GOAL §4, standing ruling | Partly (`wave7-email`, `landing-page` tests); no sitewide grep |
| 2 | Copy says "matched", never "sorted", "scored", "ranked" or "triaged", on every audience surface. | Memory "Matched, not sorted"; P4-L replaced "scored" on ForEmployers | No: candidate grep ratchet over `src/` for `\b(sorted|scored|ranked)\b` in JSX text |
| 3 | A worker never sees a number for their own match; they see a word. Employers see the number. | v11 §1.4, GOAL §4 | Yes (`match-numbers-hidden-from-seekers`) |
| 4 | Every fee figure shown to an employer says "+ GST". | P4-0 (GST "irrelevant at this stage" for admin, but the figure must not mislead) | Partly (wave5 tests on three modals) |
| 5 | Ask Harry questions in prose, one at a time, never through a picker widget. | Memory "Prose over widget" | n/a (process) |

**Inferred and needing Harry's confirmation before writing:** none of the whys above is inferred; each quotes a ruling. Rows 1, 2 and 4 would become grep ratchets in `tests/craft-ratchet.test.ts` on approval.
