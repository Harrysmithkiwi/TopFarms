---
status: done
blocked_by: [01]
done_when: "npx tsc -b && npx vitest run tests/marketing-v12-port.test.tsx && npx vitest run && npm run design-gate"
rows: [W2-for-employers-01, W2-for-employers-02, W2-for-employers-03, W2-for-employers-04, W2-for-employers-05, W2-for-employers-06]
---

# 06: /for-employers on canon

**What to build:** an employer reads the page on cream, with a real secondary button, no empty slab, and copy that says "matched", not "ordered".

**Blocked by:** 01.

- [ ] Hero and bands on cream/white (no `surface-2`); "See pricing" secondary has a visible shape (from 01's `onScene`/`outline` change — verify, don't re-style).
- [ ] Close panel: remove the empty `bg-brand-50` half; one panel, may take `rounded-door`.
- [ ] Step and card titles `font-bold`; step numerals no longer inside an `IconPlate` tile (plain numeral above the title, `font-black`, tabular).
- [ ] Copy: "Not a one-off ranking at close: applicants are matched as they apply." ; "Documents already verified" → "Verified documents shown" (title matches the hedge in the body).
- [ ] `marketing-v12-port` assertions updated only for the copy changed here.

## Comments

**2026-12-11, build.** `src/pages/ForEmployers.tsx` + `tests/marketing-v12-port.test.tsx` only.

- **Ground: verified, not changed.** `grep -n "surface-2" src/pages/ForEmployers.tsx` returns
  nothing — the page never carried `surface-2`; the audit row described the pre-ticket-01 shell.
  The hero and the "What a listing includes" band are white (`bg-surface` = `#ffffff`), the
  sequence band inherits the shell's cream, and `PublicShell.tsx:26` now paints `bg-bg`. White
  bands are allowed by the spec, so nothing moved. No test added: it could not go red.
- **"See pricing": verified, not re-styled.** `V12Kit.tsx:74` resolves `onScene` to white on
  `border-border-strong`, so the secondary has a shape on white and on cream. Ticket 01's change,
  confirmed by reading the skin line.
- **Close panel:** the second grid cell was an empty `aria-hidden` block that stacked into a
  ~13rem blank slab at 390. The grid is gone; one panel, left-aligned, heading capped at 34ch so
  it does not run the full 1120px. Radius left at `rounded-16`: the ticket makes `door`
  conditional on it reading right, and that needs a browser.
- **Steps:** the numeral is out of the icon plate — a plain `28px / font-black / tabular-nums`
  numeral in `text-brand` above the title (4.72:1 on cream, in `contrast.mjs`). Only the step
  numerals left the plate; the four listing-includes cards keep theirs, since those hold real
  icons. All seven step and card titles are now `font-bold`.
- **Copy, verbatim from the ticket.** "Not a one-off ranking at close: applicants are matched as
  they apply." and "Documents already verified" → "Verified documents shown".
  **Flagging a tension:** the sentence keeps the word "ranking", and the house rule is "matched",
  never sorted/ordered/ranked. It is negated ("not a one-off ranking"), the ticket gives it
  verbatim, so it shipped as written — but it is the operator's call, and the test pins the
  sentence, so a reword is one line in both files.
- Tests: the changed titles, the matched sentence, the numeral's shape, the 700 titles, and no
  empty decorative half. Nothing else in the suite was touched.

**Accessibility finding, filed not fixed (CLAUDE.md §10, by dimension not by route).** The close
panel's "See pricing" is a `TextLink`, `text-brand` #15803D at 15px, on `bg-brand-50` #E8F5EC.
`scripts/contrast.mjs` itself records that pair at **4.47:1** with the note "green text on
brand-50 is 4.47, under 4.5, so no text there". It is pre-existing (the panel was brand-50
before this ticket) and the gate cannot see it: its scan matches a raw colour and a tint on the
SAME line, and these are two elements. No row owns it. The in-file fix is `Btn variant="outline"`
in place of the `TextLink`, or ink for the link; both are restyles this ticket did not ask for,
so neither shipped.
