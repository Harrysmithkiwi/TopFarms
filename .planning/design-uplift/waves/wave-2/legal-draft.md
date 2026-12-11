# Legal copy draft: Terms §5 and Privacy (W2-legal-01, W2-legal-02, W2-legal-07)

**Status:** draft for Harry's approval. Nothing on the live pages has changed.
**Source of truth for the facts:** `src/pages/Pricing.tsx:27-66` and its FAQ (pricing v3, live since 2026-08-07).
**Rule:** every sentence below restates something the pricing page already promises. Where the pricing page is silent, the draft asks instead of inventing.

## Terms of Service: replace §5 (`src/pages/legal/Terms.tsx:61-69`)

**Current:** "Posting standard listings is priced per listing… listing fees are non-refundable once a listing is published."

**Proposed:**

> **5. Fees and payments**
>
> Posting job listings is free, with no limit on the number of listings. Creating an account and browsing is free for job seekers.
>
> Employers pay a one-off placement fee only when they hire through TopFarms. The fee is set by the salary band on the listing, as shown on our pricing page: $200 for roles under $55,000, $400 for $55,000 to $80,000, and $800 for $80,000 and above and for manager roles. The employer accepts the fee when they shortlist a candidate, which is when the candidate's contact details and CV are released. The fee is invoiced when the employer confirms the hire and is payable within 14 days. Prices are in NZD. Invoices are issued and paid through Stripe.
>
> Every placement fee includes a replacement guarantee: 90 days for permanent roles and 30 days for fixed-term roles. If the person hired leaves within that period, we will rematch and relist the role free of charge, and no placement fee is payable for the replacement. Casual and relief roles carry no guarantee. The guarantee is a replacement, not a refund, except where the law requires otherwise.

## Privacy Policy: two lines

`Privacy.tsx:34` **current:** "payments for job listings are processed by Stripe."
**Proposed:** "**Payment information** — placement fee invoices are issued and paid through Stripe. We do not store your full card details; Stripe provides us a payment record."

`Privacy.tsx:51` **current:** "To process listing payments and send service emails…"
**Proposed:** "To invoice placement fees and send service emails (verification, notifications)."

## Both pages

"Last updated" moves to the date these go live (W2-legal-07).

## Questions only you can answer

1. **GST.** The old Terms said prices "include GST unless stated otherwise". The pricing page doesn't mention GST. Are $200/$400/$800 GST-inclusive or exclusive? The draft says neither until you rule.
2. **"Fixed-term".** The pricing page and this draft promise a 30-day guarantee on fixed-term roles, but listings only offer permanent, contract or casual (W2-pricing-04). Does "contract" mean fixed-term here? If so, the Terms should say "fixed-term (contract)".
3. **Refunds.** The draft says the guarantee replaces rather than refunds. Is that your intent, and does the "except where the law requires" carve-out cover what you need?

## Also in Wave 2 (ruled, P3-3): the pricing FAQ statistic

`Pricing.tsx:88` **current:** "A recruitment agency in New Zealand typically charges 15 to 20 percent of first-year salary. On a $70,000 herd manager that is over $10,000. Ours is $400…"
**Proposed:** "Ours is a fixed fee of $200 to $800, published on this page before anyone applies, with a guarantee attached."
