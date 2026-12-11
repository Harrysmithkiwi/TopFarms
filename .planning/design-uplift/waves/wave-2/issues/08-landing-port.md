---
status: done
blocked_by: [07]
done_when: "npx tsc -b && npm run lint && npm run design-gate && node scripts/contrast.mjs && npx vitest run && npm run build all exit 0; Home renders concept C with no invented content"
rows: [W2-home-01, W2-home-02, W2-home-03, W2-home-04, W2-home-07, W2-home-08, W2-home-09, W2-home-10, W2-home-11, W2-home-13]
---

# 08: Landing page port to concept C (blocked)

**What to build:** the homepage as concept C (P3-3): two role doors (work on straw, hire on green, door radius, photographs), the search, the example board, steps, sectors, close.

**Blocked by:** 07, and an operator decision.

**Why blocked:** the door photographs in `design-lab/public/photos/` are unlicensed placeholders (`design-lab/REPORT.md` §12: two are 612px stock comps), and `Brand_and_Design.md` §Imagery says the photography spec (source, licence, crop, alt) is owed before the doors are ported. Committing them puts unlicensed images into history that cannot be rewritten; porting without them substitutes pinned imagery. Concept C's example board also carries invented farms and pay, which the "no invented content" rule must judge. None of this is settled in DECISIONS.md.

## Comments

- 2026-12-11, orchestrator: **unblocked by P3-6.** Harry: "We have the licenses for the photos so just keep going". The photos are committed as WebP crops in `public/photos/doors/` with a `PROVENANCE` file. Invented content is dropped under the run-brief rule.

## Build (from P3-3 + P3-6)

Replace `src/pages/Home.tsx`'s v12 sections with concept C (`design-lab/src/ConceptC.tsx` + `concept-c.css`, the `.v9` "gate and board, distilled" variant). Keep `PublicShell` (its header and footer are already v3.0).

- **Hero:** keep it as built.
  - h1 "The right people. The right farm." and the lede.
  - Below 700px, a one-line "Looking for staff? Post a job".
  - Two doors at `rounded-door`:
    - Work door: straw, ink text, with the search inside (role/keyword + sector → `/jobs`), the "board is new" note and "Create a profile".
    - Hire door: brand-900, white text, three ticks, "Post a job" and "How hiring works".
  - Photos from `/photos/doors/*.webp`. The work door is the LCP (`fetchPriority="high"`, width and height set, hidden at 700px and below). The hire door uses `loading="lazy"` with a srcSet at 960/1900.
  - Alt text follows `research/door-photography.md` §4: what is happening and where, with no claim about the person.
- **Board → real listings.** Use concept C's board material and the sector chips, with the rows fed by `V12Roles`'s live query and all four of its states.
  - Drop the "Example" rows, the "made-up listings" note and the general-job-site comparison figure. All three are invented content (P3-6 §2).
  - If no rows are active, show the honest empty state.
- **Steps:** both lanes plus the meet step, as built.
- **Match: dropped.** Its farm and its person are invented.
- **Sectors, Good to know and Close:** as built.
- **Canon:**
  - Every button is a pill via `Button`/`buttonClasses`/`Btn`.
  - No hex outside `index.css`.
  - Straw rules apply, with an ink focus ring on straw.
  - Headings at 900 are ≥28px; anything under 28px is 700.
  - Inputs are ≥16px.
  - The only motion is the hero rise (`.motion-rise`, staggered).
  - Action labels are "Find work" and "Post a job" only (plus the existing "Create a profile").
  - No NZ-specific copy.
  - No numeric scores.
- Remove the now-unused v12 sections and their tests if nothing else imports them. That covers the hero preview board ("Strong match") and the split cards ("12 applicants", "3 shortlisted, 2 interviewing").

- 2026-12-11, orchestrator: done. Full gate 0, QA and break-ui on Home re-run by the orchestrator; close-panel links padded to 44px. See `handoff.md` §Ticket 08.
