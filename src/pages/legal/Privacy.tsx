import { LegalLayout } from './LegalLayout'
import { usePageMeta } from '@/lib/usePageMeta'

export function Privacy() {
  usePageMeta(
    'Privacy policy — TopFarms',
    'How TopFarms collects, uses, and protects your personal information under the New Zealand Privacy Act 2020.',
  )
  return (
    <LegalLayout title="Privacy policy" updated="14 December 2026">
      {/* B3 and P2: Harry fills every [BRACKETED] placeholder before this ships. */}
      <p>
        TopFarms ("we", "us") is run by [ENTITY NAME] (NZBN [NZBN]), of [REGISTERED ADDRESS], and
        operates topfarms.co.nz, a recruitment marketplace connecting
        agricultural employers and job seekers in New Zealand. This policy explains how we collect,
        use, store, and share your personal information, and your rights under the Privacy Act 2020.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Account details</strong> — email address, password (stored as a secure hash), and
          your chosen role (employer or job seeker).
        </li>
        <li>
          <strong>Profile information you provide</strong> — for job seekers: name, contact details,
          region, work experience, skills, qualifications, licences, availability, preferences, and
          documents you upload (e.g. CVs, certificates). For employers: farm/business name, region,
          farm type and operational details, and verification documents.
        </li>
        <li>
          <strong>Activity on the platform</strong> — job listings, applications, saved jobs and
          searches, messages sent through the platform, and match preferences.
        </li>
        <li>
          <strong>Payment information</strong> — placement fee invoices are issued and paid through
          Stripe. We do not store your full card details; Stripe provides us a payment record.
        </li>
        <li>
          <strong>Technical information</strong> — standard log data such as IP address, browser
          type, and pages visited, used to keep the service secure and reliable. When something
          breaks, an error report goes to Sentry with the page and the technical details of the
          error.
        </li>
      </ul>

      <h2>Information we collect from somewhere other than you</h2>
      <p>
        To find farms that are hiring and people who are looking for farm work, we collect some
        details from places other than this site. [ENTITY NAME] holds this information.
      </p>
      <ul>
        <li>
          <strong>Farms and businesses advertising a job</strong>: we read job ads that are
          published on job sites and on Facebook. From an ad we keep the business
          name, the contact name, email address and phone number the ad gives, the region, the ad
          text and a link to it. We use these to tell you about TopFarms and offer to list the job.
        </li>
        <li>
          <strong>People who post in Facebook farm-jobs groups</strong>: if you post in a group
          that you are looking for farm work, we may save your name, a link to your Facebook
          profile, the text of your post and the group it was in. We use these to tell you about
          TopFarms and to match you to farm jobs.
        </li>
      </ul>
      <p>
        We also keep a record of what we sent you and when. We tell you who we are and where we
        got your details in the first message we send you. If you reply STOP, or ask us in any
        other way, we delete your details. We keep only scrambled codes made from those details
        (for example your email address, profile link or post), so that we never contact you
        again.
      </p>

      <h2>How we use your information</h2>
      <ul>
        <li>To operate your account and provide the matching, search, and application features.</li>
        <li>
          To share relevant profile information between the two sides of the marketplace — e.g.
          showing an employer the profile of a seeker who applies to their listing.
        </li>
        <li>To verify employer and seeker documents where verification features are used.</li>
        <li>To invoice placement fees and send service emails (verification, notifications).</li>
        <li>
          To email job seekers when a new job matches them, but only if they have ticked "Email me
          when a new job matches me". The box starts unticked. Every alert has a link to stop
          them, and you can untick the box in your profile at any time.
        </li>
        <li>To improve the platform, prevent abuse, and meet our legal obligations.</li>
      </ul>
      <p>
        We do <strong>not</strong> sell your personal information.
      </p>

      <h2>Who we share it with</h2>
      <ul>
        <li>
          <strong>Other users, as part of the service</strong> — applying to a job shares your
          profile with that employer; posting a job displays your farm profile to seekers.
        </li>
        <li>
          <strong>Service providers</strong>, who handle information for us and only for our
          purposes:
          <ul>
            <li>Supabase: our database, sign-in and file storage, hosted in Seoul, South Korea.</li>
            <li>Vercel: hosts the website.</li>
            <li>Stripe: issues placement fee invoices and takes payment.</li>
            <li>Resend: sends our emails.</li>
            <li>Cloudflare: routes email sent to our @topfarms.co.nz addresses.</li>
            <li>Sentry: receives error reports when something on the site breaks.</li>
            <li>Firecrawl: reads public job ads for us.</li>
            <li>
              Anthropic: its AI writes the candidate summaries and match explanations employers
              see. It also pulls the details out of the job ads and posts we collect, and drafts
              our first message to a farm. We send it only the profile, job or post text each
              task needs.
            </li>
          </ul>
        </li>
        <li>
          <strong>When required by law</strong> — if we must disclose information to comply with a
          legal obligation.
        </li>
      </ul>

      <p>
        Our data is stored in South Korea, and most of these providers are based in the United
        States, so your information leaves New Zealand. We use providers that protect it to a
        standard comparable to the Privacy Act 2020.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your information while your account is active. If you ask us to delete your account,
        we remove your profile, your applications and every document you uploaded — including the
        stored files themselves, not just the database records — except where we are required to
        retain records (e.g. payment records for tax purposes).
      </p>
      <p>Some things we delete without being asked:</p>
      <ul>
        <li>
          <strong>Identity documents</strong> — a passport or ID scan is deleted as soon as we have
          made a verification decision. We keep the decision and who made it; we do not keep the
          document.
        </li>
        <li>
          <strong>Employer prospect records</strong> — business contact details we gather for
          outreach are deleted after 90 days if we never contacted you, and after 12 months if we
          did (we keep that record to show what we sent and when, as required for electronic
          messaging).
        </li>
        <li>
          <strong>Job seekers we found in Facebook groups</strong>: we keep your details until you
          ask us to delete them, or until we no longer need them to match you.
        </li>
      </ul>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit, passwords are hashed, and database access is restricted with
        row-level security. No system is perfectly secure — if we become aware of a privacy breach
        that causes or is likely to cause serious harm, we will notify affected users and the Office
        of the Privacy Commissioner as required.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the Privacy Act 2020 you may request access to, or correction of, the personal
        information we hold about you. You can edit most information directly in your profile. For
        anything else, including account deletion, email{' '}
        <a href="mailto:hello@topfarms.co.nz">
          hello@topfarms.co.nz
        </a>
        . Our privacy officer is [PRIVACY OFFICER NAME], who deals with every privacy request. If
        you are not satisfied with our response, you may complain to the Office of the Privacy
        Commissioner (privacy.org.nz).
      </p>

      <h2>Cookies</h2>
      <p>
        We use only the cookies and browser storage necessary to keep you signed in and operate the
        site. We do not use third-party advertising cookies.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this policy as the platform evolves. Material changes will be signposted on
        the site. Continued use after a change means you accept the updated policy.
      </p>

      <h2>Contact</h2>
      <p>
        [PRIVACY OFFICER NAME], privacy officer, [ENTITY NAME], [REGISTERED ADDRESS].{' '}
        <a href="mailto:hello@topfarms.co.nz">hello@topfarms.co.nz</a>
      </p>
    </LegalLayout>
  )
}
