# MARKETING-DESIGN.md: the public marketing pages

Scope: `Home`, `ForEmployers`, `Pricing`, `legal/`, `src/components/landing/`,
`src/components/shell/`.

**This file owns layout, rhythm and voice only.** Every colour, type, radius, shadow and motion
value comes from `docs/_canonical/Brand_and_Design.md` (v3.0); `src/index.css` wins on any hex.
If this file and the canon disagree, the canon wins and this file is the bug.

Rewritten lean 2026-12-13. The pre-v3.0 version (Newsreader, Inter, the `fern-*` names) is in
git history and `docs/_superseded/`.

## Feel

Calm and trustworthy over clever: the audience is farmers and farm workers. Generous space,
hairline borders, one green used with intent.

- **No illustration.** Rejected twice; `tests/marketing-v12-port.test.tsx` fails if the old
  pastoral SVG returns.
- **Photography:** licensed placeholders ship for the pilot; owned photography replaces them after
  (DECISIONS P5). Never invent a substitute for a missing photo; raise it.
- **Product previews** are real UI at small scale in real tokens, never a screenshot or drawing.
  Rows are invented but NZ-plausible, never a real farm or lead. The whole preview is `aria-hidden`.

## Layout

- Container 1280 (the canon). Section rhythm `py-16` to `py-24`; hero top padding at most `pt-16`.
- Hero: copy, then the two role doors. One eyebrow per page at most.
- Full-width bands may be white; everything else sits on cream (canon rule 2).
- Nav: one bar, at most 72px. Logo left; "Sign in" and "Post a job" right. No audience toggle.
- Footer: brand column plus For job seekers / For employers / Company. Real routes only; the
  seeker signup lives here.
- 44px minimum touch targets. Every multi-column section declares its own mobile collapse.
  Check at 1440, 768 and 390.

## Voice and labels

- One label per intent: **"Find work"** → `/jobs`, **"Post a job"** → `/signup?role=employer`,
  **"Create a profile"** → `/signup?role=seeker`. "Hire staff", "Browse jobs" and "Join
  TopFarms" are retired (taste rule 1, ratcheted).
- Matches are words ("Strong match"), never numbers. The matching mechanic is underplayed in
  marketing and prominent in the portal (v11 §1.3, §1.4).
- Never disparage applicants (§1.5). Honest empty states. No fake counters, window chrome,
  version labels or invented precision.
- No em dashes in marketing copy; legal text is exempt.
- Every link is a real route. Fees always say "+ GST" (taste rule 4, ratcheted).

## Motion

The canon owns the values. Marketing and auth pages get **one authored moment: the hero rise**
(H1, lede, then the role doors; 480ms, staggered, `--ease-out`). Everything else is feedback
under 300ms. Reduced motion becomes a 200ms opacity fade. The portals have no entrance
choreography.
