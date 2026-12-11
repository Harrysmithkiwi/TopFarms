# Legal copy draft: Terms §5, Privacy and the pricing guarantee (W2-legal-01, W2-legal-02, W2-legal-07, W2-pricing-01)

**Status:** ruled (DECISIONS P3-4). Wave 2 applies it; nothing on the live pages has changed yet.
**Source of truth for the facts:** `src/pages/Pricing.tsx:27-66` and its FAQ (pricing v3), as amended by P3-4.
**To confirm (Harry):** that TopFarms is GST-registered. The "+ GST" wording below assumes it is.

## Terms of Service: replace §5 (`src/pages/legal/Terms.tsx:61-69`)

**Current:** "Posting standard listings is priced per listing… listing fees are non-refundable once a listing is published."

**Proposed:**

> **5. Fees and payments**
>
> Posting job listings is free, with no limit on the number of listings. Creating an account and browsing is free for job seekers.
>
> Employers pay a one-off placement fee only when they hire through TopFarms. The fee is set by the salary band on the listing, as shown on our pricing page: $200 + GST for roles under $55,000, $400 + GST for $55,000 to $80,000, and $800 + GST for $80,000 and above and for manager roles. All fees are in NZD and exclude GST, which is added to the invoice. The employer accepts the fee when they shortlist a candidate, which is when the candidate's contact details and CV are released. The fee is invoiced when the employer confirms the hire and is payable within 14 days. Invoices are issued and paid through Stripe.
>
> **Replacement guarantee.** Every placement fee includes a replacement guarantee: 90 days for permanent roles and 30 days for fixed-term roles (listed as "Fixed term / contract"). Casual and relief roles carry no guarantee. If the person hired leaves within that period, we will rematch and relist the role free of charge, and no placement fee is payable for the replacement. If no replacement is shortlisted within 60 days of the person leaving, the original placement fee becomes a credit against the employer's next placement fee. The guarantee does not give a cash refund, except where the law requires otherwise.
>
> The guarantee does not apply if:
> - the placement fee invoice was not paid within 14 days;
> - the role is made redundant, restructured or materially changed; or
> - the employer ends the employment for reasons other than the person's performance or conduct.

## Privacy Policy: two lines

`Privacy.tsx:34` **current:** "payments for job listings are processed by Stripe."
**Proposed:** "**Payment information** — placement fee invoices are issued and paid through Stripe. We do not store your full card details; Stripe provides us a payment record."

`Privacy.tsx:51` **current:** "To process listing payments and send service emails…"
**Proposed:** "To invoice placement fees and send service emails (verification, notifications)."

## Both legal pages

"Last updated" moves to the date these go live (W2-legal-07).

## Pricing page (Wave 2, ruled P3-3 and P3-4)

**"+ GST" next to every fee figure:** the tier cards (`Pricing.tsx:43`, `:48-50`), the fee FAQ (`:76`), the recruiter FAQ (`:88`) and the meta description. `Pricing.tsx:166` notes "$200-800" is the longest price string, so the card width must be checked with "+ GST" added. The Commerce Commission requires a price to include GST or say clearly that it does not.

**Guarantee FAQ** (`Pricing.tsx:80`), proposed:
"Every placement fee includes a replacement guarantee. On permanent roles it runs 90 days, the same window as the trial period in your employment agreement. On fixed term roles it runs 30 days. If they leave inside that window we rematch the role and relist it free, and you pay no placement fee for the replacement. If we have not found you a replacement to shortlist within 60 days, your fee becomes a credit against your next placement. The guarantee does not apply if the invoice was not paid within 14 days, if the role is made redundant, restructured or materially changed, or if you end the employment for reasons other than performance or conduct. Casual and relief work carries no guarantee, because the window would outlive most of those jobs."

**Recruiter comparison FAQ** (`Pricing.tsx:88`), proposed (statistic removed, P3-3):
"Ours is a fixed fee of $200 to $800 + GST, published on this page before anyone applies, with a guarantee attached."

The FAQ's "no subscriptions, no contracts" answer stays as it is.
