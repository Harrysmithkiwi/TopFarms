import { LegalLayout } from './LegalLayout'
import { usePageMeta } from '@/lib/usePageMeta'
import { PAGE_META } from '@/lib/siteMeta'

export function Terms() {
  usePageMeta(PAGE_META['/terms'].title, PAGE_META['/terms'].description)
  return (
    <LegalLayout title="Terms of service" updated="14 December 2026">
      <p>
        These terms govern your use of topfarms.co.nz ("TopFarms", "we", "us"). By creating an
        account or using the site you agree to these terms. If you are using TopFarms on behalf of a
        business, you confirm you are authorised to bind that business.
      </p>
      {/* B3: Harry fills every [BRACKETED] placeholder before this ships. */}
      <p>
        TopFarms is run by [ENTITY NAME] (NZBN [NZBN]), of [REGISTERED ADDRESS]. Our GST number
        is [GST NUMBER]. [ENTITY NAME] is the party you contract with under these terms, and the
        supplier named on every placement fee invoice.
      </p>

      <h2>1. What TopFarms is</h2>
      <p>
        TopFarms is a marketplace that connects agricultural employers with job seekers. We provide
        listing, search, matching, and application tools. We are <strong>not</strong> a recruitment
        agency, we are not a party to any employment agreement, and we do not guarantee that any
        role will be filled or any application will succeed.
      </p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must provide accurate information and keep your login details secure.</li>
        <li>You are responsible for activity on your account.</li>
        <li>You must be at least 16 years old to create an account.</li>
        <li>
          We may suspend or close accounts that breach these terms, post misleading content, or
          misuse the platform.
        </li>
      </ul>

      <h2>3. Employer obligations</h2>
      <ul>
        <li>
          Job listings must be genuine, lawful vacancies and comply with New Zealand employment and
          immigration law, including minimum wage and anti-discrimination requirements.
        </li>
        <li>
          Information in listings (pay, accommodation, conditions) must be accurate and not
          misleading.
        </li>
        <li>
          Candidate information received through TopFarms may be used only for recruitment for the
          listed role, consistent with our Privacy Policy.
        </li>
        <li>
          The placement fee is the employer's cost. An employer must not deduct it from a worker's
          pay, ask a worker to pay it, or recover it from a worker in any other way.
        </li>
      </ul>

      <h2>4. Job seeker obligations</h2>
      <ul>
        <li>
          Profile information, experience, qualifications, and documents you provide must be
          truthful and your own.
        </li>
        <li>Apply only to roles you genuinely intend to pursue.</li>
      </ul>

      {/* P3-4 ruled this section word for word. The draft is
          .planning/_archive/2026-12-13/design-uplift/waves/wave-2/legal-draft.md and tests/legal-pages.test.tsx
          holds it to the letter. Do not reword it without the operator.
          2026-12-14 pilot pass: the hourly line, "Confirming a hire" and the guarantee's first
          sentence are a DRAFT reword awaiting the operator's ruling (draft PR #110). */}
      <h2>5. Fees and payments</h2>
      <p>
        Posting job listings is free, with no limit on the number of listings. Creating an account
        and browsing is free for job seekers.
      </p>
      <p>
        Employers pay a one-off placement fee only when they hire through TopFarms. The fee is set
        by the salary band on the listing, as shown on our{' '}
        <a href="/pricing">
          pricing page
        </a>
        : $200 + GST for roles under $55,000, $400 + GST for $55,000 to $80,000, and $800 + GST for
        $80,000 and above. A role whose title includes manager, head, senior or supervisor moves up
        one band. A role paid by the hour is $200 + GST, before any move up a band for its
        title. All fees are in NZD and exclude GST, which is added
        to the invoice. The employer accepts the fee when they shortlist a candidate, which is when
        the candidate's contact details and CV are released. The fee is invoiced when the employer
        confirms the hire and is payable within 14 days. Invoices are issued and paid through
        Stripe.
      </p>
      <p>
        <strong>Confirming a hire.</strong> When a candidate accepts a job offer from an employer,
        the employer must confirm the hire on TopFarms within 7 days of the acceptance. The
        placement fee applies to any hire of a candidate introduced through TopFarms, for any
        role, made within 6 months of the candidate's contact details being released to the
        employer, whether or not the hire is confirmed on TopFarms. A candidate is introduced
        through TopFarms when the employer shortlists them.
      </p>
      <p>
        <strong>Replacement guarantee.</strong> Permanent and fixed-term placements include a
        replacement guarantee: 90 days for permanent roles and 30 days for fixed-term roles
        (listed as "Fixed term / contract"), counted from the day the person starts work. Casual
        and relief placements carry no guarantee. If the person hired leaves within that period, we will rematch and relist the role free of charge, and no placement fee
        is payable for the replacement. If no replacement is shortlisted within 60 days of the
        person leaving, the original placement fee becomes a credit against the employer's next
        placement fee. The guarantee does not give a cash refund, except where the law requires
        otherwise.
      </p>
      <p>The guarantee does not apply if:</p>
      <ul>
        <li>the placement fee invoice was not paid within 14 days;</li>
        <li>the role is made redundant, restructured or materially changed; or</li>
        <li>
          the employer ends the employment for reasons other than the person's performance or
          conduct.
        </li>
      </ul>

      <h2>6. Immigration</h2>
      <p>
        TopFarms does not give immigration advice. Visa details on a listing, such as an offer of
        sponsorship, come from the employer. The accredited employer check uses the register that
        Immigration New Zealand publishes. Neither tells you whether you or anyone else can get a
        visa. For advice about your own situation, see{' '}
        <a href="https://www.immigration.govt.nz">immigration.govt.nz</a> or a licensed immigration
        adviser (the register is at <a href="https://www.iaa.govt.nz">iaa.govt.nz</a>).
      </p>

      <h2>7. Content</h2>
      <p>
        You retain ownership of content you post but grant us a licence to host and display it for
        the purpose of operating the marketplace. We may remove content that is unlawful,
        misleading, or inappropriate.
      </p>

      <h2>8. Acceptable use</h2>
      <ul>
        <li>No scraping, bulk harvesting of profiles, or automated access without permission.</li>
        <li>
          No attempts to circumvent security, access other users' data, or disrupt the service.
        </li>
        <li>No spam, fraudulent listings, or off-platform fee solicitation from candidates.</li>
      </ul>

      <h2>9. Liability</h2>
      <p>
        TopFarms is provided "as is". To the maximum extent permitted by law, we exclude liability
        for indirect or consequential loss arising from use of the platform, and our total liability
        to you is limited to the fees you paid us in the 3 months before the event giving rise to
        the claim. Nothing in these terms limits rights you have under the Consumer Guarantees Act
        1993 or Fair Trading Act 1986 that cannot lawfully be excluded. If you use TopFarms in
        trade, the Consumer Guarantees Act does not apply.
      </p>

      <h2>10. Changes and termination</h2>
      <p>
        We may update these terms or change the service; material changes will be signposted on the
        site. You may close your account at any time by emailing{' '}
        <a href="mailto:hello@topfarms.co.nz">
          hello@topfarms.co.nz
        </a>
        .
      </p>

      <h2>11. Governing law</h2>
      <p>These terms are governed by New Zealand law, and NZ courts have jurisdiction.</p>

      <h2>Contact</h2>
      <p>
        [ENTITY NAME], trading as TopFarms, [REGISTERED ADDRESS].{' '}
        <a href="mailto:hello@topfarms.co.nz">hello@topfarms.co.nz</a>
      </p>
    </LegalLayout>
  )
}
