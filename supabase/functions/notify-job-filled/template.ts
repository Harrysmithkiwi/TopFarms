// Email template for notify-job-filled, kept out of index.ts so the rendered HTML is
// testable under vitest (index.ts imports esm.sh URLs, which vitest cannot resolve).

import { appUrl, esc, note, para, renderEmail, standardFooter, type RenderedEmail } from '../_shared/email.ts'

// The greeting is neutral because nothing in this function's payload holds a person's
// name (W7-job-filled-01). Name the seeker only once a real name is actually fetched.
// Nulls get their own wording rather than fallback nouns spliced into a sentence, which
// produced "their a position position" (W7-job-filled-05).
export function jobFilledEmail(jobTitle: string | null, farmName: string | null): RenderedEmail {
  const role = jobTitle ? `the ${jobTitle} role` : 'a role'
  const who = farmName ?? 'The farm'
  const subject = jobTitle && farmName
    ? `${jobTitle} at ${farmName} has been filled`
    : 'A role you applied for has been filled'

  return renderEmail(subject, {
    preheader: `${who} has filled ${role} you applied for.`,
    heading: 'This role has been filled',
    // One statement of the news, not a heading that repeats the paragraph (W7-job-filled-04).
    body:
      para('Hi there,') +
      para(`<strong>${esc(who)}</strong> has filled ${jobTitle ? `the <strong>${esc(jobTitle)}</strong> role` : 'a role'} you applied for, so that application is now closed.`) +
      // No "plenty of great roles" (W7-job-filled-03): the board's size is not ours to promise.
      note('Your profile and your other applications are not affected. New roles appear as farms post them.'),
    cta: { href: `${appUrl()}/jobs`, label: 'Find work' },
    footer: standardFooter('You received this because you applied for a role on TopFarms.'),
  })
}

// ponytail: the pre-Wave-7 name, kept because tests/email-template-safety.test.ts imports it.
export const jobFilledEmailBody = (jobTitle: string | null, farmName: string | null): string =>
  jobFilledEmail(jobTitle, farmName).html
