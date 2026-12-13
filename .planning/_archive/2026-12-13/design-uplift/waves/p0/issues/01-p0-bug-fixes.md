---
status: done
done_when: "npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build"
rows: [W6-shell-01, W6-employers-01, W6-seekers-01, W6-jobs-01, W6-leads-seekers-03, W5-dashboard-01, W5-dashboard-02, W5-applicants-01, W5-applicants-02, W5-applicants-03, W5-applicants-04, W5-applicants-05, W3-emp-step5-01, W5-post-job-steps-01, W3-employer-onboarding-01, W5-modals-01, W2-jobs-01, W4-match-01, W4-search-01, W3-seeker-step7-01, W3-seeker-step7-02, W7-shell-07, W7-job-filled-01, W7-job-filled-02, W7-followup-01, W7-lead-draft-01, W7-lead-draft-02]
---

# P0 bug fixes, pulled ahead of Waves 2–7 (Harry, 2026-12-11: "you can do p0 fixed first")

Four commits, each cherry-pickable onto `origin/main` (checked in a throwaway worktree):
- `cfc2383` admin keyboard
- `d1e3d95` employer
- `acf0534` seeker
- `dd794b5` email

Every row was reproduced at its cited line before it was fixed, and had a red test before it went green.
Full gate fresh, 2026-12-11:
- tsc 0
- lint 0 (45 warnings)
- design-gate 0
- contrast 0
- vitest 155 files / 1374 tests
- build 0

## Held for Harry (not changed)
- **W2-legal-01:** Terms §5 says listings are priced and their fees non-refundable, which contradicts free listings (pricing v3). This is legal wording.
- **W2-pricing-01:** the "15 to 20 percent … over $10,000" agency statistic. Source it, or cut it.

## Not live
- `main` is ahead of `origin/main` and nothing is pushed.
- The email fixes also need the six edge functions redeployed.

## Left over (not P0)
- The score numbers are still in the seeker payload (W3-seeker-step7-05).
- The tab's v2 maxima table (W4-match-02).
- Three lead pages still open rows by mouse only (`AdminLeadsOutreach.tsx:301`, `AdminLeadsStaging.tsx:689`, `AdminLeads.tsx:540`); they can adopt `RowOpenButton`.
- The employer-side "Seeker from …" label (W7-followup-02).

## Comments
