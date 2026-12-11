// Email templates for send-followup-emails, lifted out of index.ts so the
// rendered HTML is testable under vitest (index.ts imports esm.sh URLs, which
// vitest cannot resolve). Pure apart from the APP_URL read, which the test stubs
// the way tests/notification-sends-once.test.ts stubs Deno for _shared/notify.ts.

import { escapeHtml } from '../_shared/email.ts'

const APP_URL = Deno.env.get('APP_URL') ?? 'https://topfarms.co.nz'

export function emailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TopFarms</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F2E8;font-family:DM Sans,-apple-system,Helvetica Neue,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F7F2E8;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 24px;font-size:16px;font-weight:600;color:#2D5016;letter-spacing:-0.01em;">TopFarms</p>
              ${content}
              <hr style="border:none;border-top:1px solid #EEE8DC;margin:32px 0 20px;">
              <p style="margin:0;font-size:12px;color:#9E8E78;line-height:1.5;">
                You received this email because you are using TopFarms.
                Questions? Reply to this email or visit <a href="${APP_URL}" style="color:#2D5016;">topfarms.co.nz</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function ctaButton(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:#2D5016;color:#ffffff;border-radius:8px;padding:16px 24px;text-decoration:none;font-weight:600;font-size:14px;line-height:1;">${escapeHtml(label)}</a>`
}

// Employer Day 7: friendly nudge
export function employerDay7Body(
  farmName: string,
  seekerName: string,
  jobTitle: string,
  jobId: string,
): string {
  const link = `${APP_URL}/dashboard/employer/jobs/${jobId}/applicants`
  const farm = escapeHtml(farmName)
  const seeker = escapeHtml(seekerName)
  const title = escapeHtml(jobTitle)
  return `
    <h2 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#1A1208;line-height:1.2;">How's it going with ${seeker}?</h2>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">Hi ${farm},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">
      You shortlisted <strong>${seeker}</strong> for your <strong>${title}</strong> position a week ago. How's it going?
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6B5D4A;line-height:1.5;">
      If you've made a hire, please confirm it in your dashboard — it helps us improve matches for you.
      If this didn't work out, you can decline the candidate from the same page.
    </p>
    <p style="margin:0 0 0;">
      ${ctaButton(link, 'View Applicants')}
    </p>
  `
}

// Employer Day 14: slightly more urgent
export function employerDay14Body(
  farmName: string,
  seekerName: string,
  jobTitle: string,
  jobId: string,
): string {
  const link = `${APP_URL}/dashboard/employer/jobs/${jobId}/applicants`
  const farm = escapeHtml(farmName)
  const seeker = escapeHtml(seekerName)
  const title = escapeHtml(jobTitle)
  return `
    <h2 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#1A1208;line-height:1.2;">Just checking in — have you filled this role?</h2>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">Hi ${farm},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">
      Two weeks have passed since you shortlisted <strong>${seeker}</strong> for your <strong>${title}</strong> position.
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6B5D4A;line-height:1.5;">
      If you've made a hire, confirming it in your dashboard takes just a moment — and keeps your account in good standing.
      Not the right fit? You can mark the candidate as declined so they can move on too.
    </p>
    <p style="margin:0 0 0;">
      ${ctaButton(link, 'View Applicants')}
    </p>
  `
}

// Seeker Day 7: good news / encouragement
// No seekerName: nothing this function fetches holds a person's name — the
// handler reads seeker_profiles(region, user_id) and seeker_contacts(email) —
// so the old "Great news, Seeker from Waikato!" used a placeholder label as a
// name (W7-followup-01). The employer bodies above still carry that label for a
// candidate the employer shortlisted; that wording is W7-followup-02, not this.
export function seekerDay7Body(farmName: string, jobTitle: string): string {
  const link = `${APP_URL}/dashboard/seeker/applications`
  const farm = escapeHtml(farmName)
  const title = escapeHtml(jobTitle)
  return `
    <h2 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#1A1208;line-height:1.2;">You were shortlisted by ${farm}!</h2>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">Great news!</p>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">
      <strong>${farm}</strong> has shortlisted you for their <strong>${title}</strong> position and received your contact details.
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6B5D4A;line-height:1.5;">
      If you haven't heard from them yet, hang tight — employers are often juggling multiple candidates.
      You can view the status of all your applications in your dashboard.
    </p>
    <p style="margin:0 0 0;">
      ${ctaButton(link, 'View My Applications')}
    </p>
  `
}

// Seeker Day 14: update prompt
export function seekerDay14Body(farmName: string, jobTitle: string): string {
  const link = `${APP_URL}/dashboard/seeker/applications`
  const farm = escapeHtml(farmName)
  const title = escapeHtml(jobTitle)
  return `
    <h2 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#1A1208;line-height:1.2;">Any updates on ${farm}?</h2>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">Hi there,</p>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">
      It's been two weeks since <strong>${farm}</strong> shortlisted you for their <strong>${title}</strong> position.
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6B5D4A;line-height:1.5;">
      We hope things went well! You can check the latest status of your application in your dashboard.
      If you've already started the role, congratulations — we'd love to hear how it's going.
    </p>
    <p style="margin:0 0 0;">
      ${ctaButton(link, 'View My Applications')}
    </p>
  `
}
