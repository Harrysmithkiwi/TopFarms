// Email templates for notify-job-filled, lifted out of index.ts so the rendered
// HTML is testable under vitest (index.ts imports esm.sh URLs, which vitest
// cannot resolve). Pure apart from the APP_URL read, which the test stubs the
// same way tests/notification-sends-once.test.ts stubs Deno for _shared/notify.ts.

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

// The greeting is neutral because nothing in this function's payload holds a
// person's name — the handler fetches seeker_profiles(user_id) and
// seeker_contacts(email) only — so the old "Hi Seeker from Waikato," used a
// placeholder label as a name (W7-job-filled-01). Name the seeker only once a
// real name is actually fetched.
export function jobFilledEmailBody(jobTitle: string, farmName: string): string {
  const jobSearchLink = `${APP_URL}/jobs`
  const title = escapeHtml(jobTitle)
  const farm = escapeHtml(farmName)
  return `
    <h2 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#1A1208;line-height:1.2;">
      ${farm} has filled their ${title} position
    </h2>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">Hi there,</p>
    <p style="margin:0 0 16px;font-size:14px;color:#1A1208;line-height:1.5;">
      We wanted to let you know that <strong>${farm}</strong> has filled their
      <strong>${title}</strong> position.
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6B5D4A;line-height:1.5;">
      Don't be discouraged — there are plenty of great farm roles still available.
      Keep your profile up to date and explore what's open right now.
    </p>
    <p style="margin:0 0 0;">
      ${ctaButton(jobSearchLink, 'Find work')}
    </p>
  `
}
