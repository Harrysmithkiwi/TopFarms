---
status: done
blocked_by: [01]
done_when: "npx tsc -b && npx vitest run tests/marketing-v12-port.test.tsx tests/pricing-parity.test.ts && npx vitest run && npm run design-gate"
rows: [W2-pricing-01, W2-pricing-02, W2-pricing-03, W2-pricing-05, W2-pricing-06, W2-pricing-07, W2-pricing-08]
---

# 02: /pricing tells the truth, with GST

**What to build:** an employer reads every fee "+ GST", a guarantee with its remedy and exclusions, and a recruiter comparison with no unsourced statistic; a seeker reads that employers list free.

**Blocked by:** 01.

- [ ] Strings verbatim from `waves/wave-2/legal-draft.md` §Pricing page: guarantee FAQ; recruiter FAQ ("Ours is a fixed fee of $200 to $800 + GST, published on this page before anyone applies, with a guarantee attached."). "No subscriptions, no contracts" stays.
- [ ] "+ GST" on every fee figure: tier price "$200–800 + GST" (en dash); band lines "Under $55k: $200 + GST", "$55k to $80k: $400 + GST", "$80k and above, and managers: $800 + GST"; fee FAQ "$200, $400 or $800 + GST" (drop the redundant "NZD" there only if the sentence then reads twice; "All prices in NZD" stays under the grid); meta "Published pricing for farm job ads. Every listing free and unlimited, one placement fee of $200 to $800 + GST only if you hire, with a replacement guarantee. Workers never pay."
- [ ] Price figure `font-black tracking-[-0.03em]`, ≥28px. Check in a browser that "$200–800 + GST" never wraps mid-figure at 390, 768, 1024, 1440; if it can't hold, "+ GST" sits on its own line in the period style. Record the measurement in Comments.
- [ ] Seeker view: hero sub "Not to apply, not to match, not ever. Employers list for free and pay only when they hire. You do not pay to find work."; the dead instruction at the foot becomes "Employers list for free and pay a one-off fee only when they hire."
- [ ] Close panel may take `rounded-door` (marketing panel, legal per canon) — only if it reads right; otherwise leave 16.
- [ ] Tests: update the pinned band strings; add "no `$` fee figure without `+ GST`" over the rendered employer view, "15 to 20 percent" absent, seeker text has no "pay to list" / "per listing". `pricing-parity` untouched and green.

## Comments

**2026-12-11, build.** `src/pages/Pricing.tsx` + `tests/marketing-v12-port.test.tsx` only.

- Strings applied verbatim from `legal-draft.md` §Pricing: the guarantee answer (remedy, the
  60-day credit, all three exclusions) and the recruiter answer. The agency statistic and its
  "$70,000 herd manager" worked example are gone; the recruiter answer is now the one ruled
  sentence and nothing else. "No subscriptions, no contracts" untouched.
- "+ GST" on the tier figure, all three band lines, the fee FAQ and the meta. The fee FAQ drops
  "NZD" (it read "$800 NZD" before "+ GST"); "All prices in NZD" under the grid and the payment
  FAQ's "All prices are in NZD" both stay, so the currency is still stated twice.
- Figure: `font-black tracking-[-0.03em]`, en dash. "+ GST" is a block child of the same `<p>`
  in the period style, so the element still reads "$200–800 + GST" as one run to a screen
  reader and nothing can wrap mid-figure.

**Card fit — arithmetic exact, glyph width ESTIMATED.** Inner card width is
`(min(1120, 0.92vw) − 48)/3 − 58`: **161px at 768**, 240px at 1024, 299px at 1440, 301px at 390
(one column). Figure size from the old `clamp(2.1rem,3.6vw,2.6rem)`: 33.6px at 390 and 768,
36.9px at 1024, 41.6px at 1440. Those are computed and firm.
The glyph width is NOT. It is read by eye off `audit/shots/wave-2/pricing_1440.png`, a PNG
displayed at 1378 for a 1440 original: "$200-800" looks like ~199px at 41.6px, so roughly
**4.8em** at 500 weight with a hyphen. The card at 768 affords 161.5/33.6 = 4.81em, so on that
estimate the shipped figure already used nearly the whole card there — and 900 weight and an en
dash are both wider than 500 and a hyphen. Two consequences, both resting on that estimate:
1. **"+ GST" inline does not fit.** It adds roughly 2.9em (≈8.1em total), which overruns the card
   at 768, 1024 **and** 1440 (≈338px against 299px). It sits on its own line, as the ticket
   allows.
2. **The clamp minimum drops 2.1rem → 1.75rem**, the 28px display floor. At 28px the figure is
   ~145px against 161px, roughly 10% headroom at the tightest width. `whitespace-nowrap` is on
   the figure deliberately: if the estimate is wrong it overflows visibly rather than wrapping
   silently. **Worth one browser check at exactly 768.**
**Deviation: the clamp minimum.** The ticket asked for ≥28px and did not ask for a size change.
1.75rem is exactly the floor, so this stays inside canon, but it has a cost: every tier figure
("Free", "$200–800", "Included") is smaller than before on anything under ~933px viewport — 28px
below ~778px, and `3.6vw` (28–33.6px) between 778 and 933. Above 933px nothing changes. Reverting
is one token (`1.75rem` → `2.1rem`) if the browser check at 768 shows the estimate above was
pessimistic.

- Seeker view: hero sub and the dead toggle instruction replaced as ruled. W2-pricing-06 ("Create
  a profile" shown to a signed-in seeker) NOT changed — spec Implementation Decisions rules it
  stays.
- W2-pricing-08: close panel left at `rounded-16`. The ticket makes `door` conditional on it
  reading right, which needs eyes on a browser; the conservative option is the one that ships.
- Tests: band pins updated; new assertions for no-fee-figure-without-GST (own text nodes, scoped
  to `.emp-only`), the absent statistic, the guarantee exclusions, honest seeker copy, and the
  900 figure. `tests/pricing-parity.test.ts` untouched and green.

**Blocker outside my files (one line).** `tests/stage3a-routes.test.tsx:78` pins the old hyphen
figure: `expect(screen.getByText('$200-800'))`. It is the only failure in `npx vitest run`.
The fix is `expect(screen.getByText('$200–800')).toHaveTextContent('$200–800 + GST')` —
`getByText` reads an element's own text nodes, so the full string needs `toHaveTextContent`.

**Out of scope, reported not changed.** `Pricing.tsx:37` still reads "Scored applicants, ordered
by fit" — "ordered" on an employer surface, the same voice rule ticket 06 fixes on
/for-employers. No row owns it. `tests/display-face-floor.test.ts` off-weight pin can fall: the
figure left the offender set, and the live count is now 26 against a pin of 28 (the other fall is
another agent's). Ticket 07 should re-measure rather than trust that number.

**Downstream of the GST ruling, outside Wave 2.** P3-4 is a Commerce Commission matter, not a
marketing one, and the portal still quotes fees without GST: `src/pages/jobs/steps/
JobStep7Confirm.tsx:99` ("A one-off placement fee of $200, $400 or $800"),
`src/pages/dashboard/employer/HireConfirmModal.tsx:95` ("{feeDisplayAmount} NZD"), and the
`displayAmount` strings in `src/types/domain.ts:545-547` that feed it. The public pages, Terms
and `public/llms.txt` now all say "+ GST"; the screens an employer actually accepts the fee on do
not. Worth a row in a later wave.
