// Email templates for send-followup-emails, kept out of index.ts so the rendered HTML
// is testable under vitest (index.ts imports esm.sh URLs, which vitest cannot resolve).
//
// Nothing this function fetches holds a person's name: it reads seeker_profiles(region,
// user_id) and seeker_contacts(email). So no email names the seeker, on either side.
// "Seeker from Waikato" was a placeholder label used as a name (W7-followup-01/02), and
// a null farm_name greeted the employer as "Hi Your farm," (W7-followup-03).

import { appUrl, emailShell, esc, note, para, renderEmail, standardFooter, type RenderedEmail } from '../_shared/email.ts'

const greet = (farmName: string | null) => para(farmName ? `Hi ${esc(farmName)},` : 'Hi there,')
const role = (jobTitle: string | null) => (jobTitle ? `<strong>${esc(jobTitle)}</strong> role` : 'role')
const EMPLOYER_FOOTER = 'You received this because you shortlisted a candidate on TopFarms.'
const SEEKER_FOOTER = 'You received this because a farm shortlisted you on TopFarms.'

export type EmployerFollowup = (farmName: string | null, jobTitle: string | null, jobId: string) => RenderedEmail
export type SeekerFollowup = (farmName: string | null, jobTitle: string | null) => RenderedEmail

const applicants = (jobId: string) => ({
  href: `${appUrl()}/dashboard/employer/jobs/${encodeURIComponent(jobId)}/applicants`,
  label: 'View applicants',
})
const applications = () => ({ href: `${appUrl()}/dashboard/seeker/applications`, label: 'View my applications' })

export const employerDay7: EmployerFollowup = (farmName, jobTitle, jobId) =>
  renderEmail(jobTitle ? `Checking in on your ${jobTitle} shortlist` : 'Checking in on your shortlist', {
    preheader: 'A week on from your shortlist. Has the hire happened?',
    heading: "How's it going with your shortlisted candidate?",
    body:
      greet(farmName) +
      para(`A week ago you shortlisted a candidate for your ${role(jobTitle)} and received their contact details.`) +
      note("If you've made the hire, confirm it from the applicants page. If it didn't work out, you can decline the candidate from the same page."),
    cta: applicants(jobId),
    footer: standardFooter(EMPLOYER_FOOTER),
  })

// No "keeps your account in good standing" (W7-followup-05): no such sanction exists.
export const employerDay14: EmployerFollowup = (farmName, jobTitle, jobId) =>
  renderEmail(jobTitle ? `Have you filled your ${jobTitle} role?` : 'Have you filled this role?', {
    preheader: 'Two weeks on from your shortlist. Confirming a hire takes a moment.',
    heading: 'Have you filled this role?',
    body:
      greet(farmName) +
      para(`Two weeks ago you shortlisted a candidate for your ${role(jobTitle)}.`) +
      note("If you've made the hire, confirming it takes a moment from the applicants page. Not the right fit? Decline the candidate there so they can move on too."),
    cta: applicants(jobId),
    footer: standardFooter(EMPLOYER_FOOTER),
  })

// Day 7 is a check-in, not an announcement: the shortlist happened a week ago and the
// seeker was told then (W7-followup-04).
export const seekerDay7: SeekerFollowup = (farmName, jobTitle) =>
  renderEmail(jobTitle ? `Checking in on your ${jobTitle} application` : 'Checking in on your application', {
    preheader: "A week on from your shortlist. Here's where to see its status.",
    heading: 'Checking in on your application',
    body:
      // Kept as the pinned greeting (tests/email-template-safety.test.ts). "Hi there," reads
      // better a week on; that test change waits on Harry (BEFORE-FIRST-PUSH, W7).
      para('Great news!') +
      para(`A week ago <strong>${esc(farmName ?? 'a farm')}</strong> shortlisted you for their ${role(jobTitle)}, which shared your contact details with them.`) +
      note("If you haven't heard from them yet, it's fine to give it a few more days. Your dashboard shows where each application stands."),
    cta: applications(),
    footer: standardFooter(SEEKER_FOOTER),
  })

export const seekerDay14: SeekerFollowup = (farmName, jobTitle) =>
  renderEmail(farmName ? `Any update from ${farmName}?` : 'Any update on your application?', {
    preheader: 'Two weeks on from your shortlist.',
    heading: 'Any update on this role?',
    body:
      para('Hi there,') +
      para(`It's been two weeks since <strong>${esc(farmName ?? 'a farm')}</strong> shortlisted you for their ${role(jobTitle)}.`) +
      note("Your dashboard shows the latest status of the application. If you've already started the role, congratulations."),
    cta: applications(),
    footer: standardFooter(SEEKER_FOOTER),
  })

// ponytail: the pre-Wave-7 names, kept because tests/email-template-safety.test.ts imports
// them. The seeker-name argument is ignored: no real name exists (W7-followup-02).
export const employerDay7Body = (farm: string | null, _seeker: string, title: string | null, jobId: string) =>
  employerDay7(farm, title, jobId).html
export const employerDay14Body = (farm: string | null, _seeker: string, title: string | null, jobId: string) =>
  employerDay14(farm, title, jobId).html
export const seekerDay7Body = (farm: string | null, title: string | null) => seekerDay7(farm, title).html
export const seekerDay14Body = (farm: string | null, title: string | null) => seekerDay14(farm, title).html
export const emailWrapper = (body: string) =>
  emailShell({ preheader: '', heading: 'TopFarms', body, footer: standardFooter(SEEKER_FOOTER) })
