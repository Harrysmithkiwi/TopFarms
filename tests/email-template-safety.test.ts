// Wave 7 P0 guards — W7-shell-07, W7-job-filled-01, W7-job-filled-02, W7-followup-01.
//
// The audit's worst-case render carried a live `<img src=x>` and `<script>` through
// into mail sent from hello@, because no interpolated value in any email template
// was escaped. `farm_name` and job `title` are employer-controlled, so that is
// markup and phishing-link injection into seekers' inboxes.
//
// notify-job-filled and send-followup-emails keep their templates in a sibling
// module (template.ts / templates.ts) so the rendered HTML can be asserted here.
// index.ts itself cannot be imported: vitest cannot resolve its esm.sh URLs.
// The Deno stub + dynamic import follows tests/notification-sends-once.test.ts:70-75.
//
// send-document-status-email is checked by source scan instead. Its templates stay
// in index.ts because tests/send-document-status-email.test.ts:24 pins
// `function approvedTemplate` to that file, and that test is not mine to edit.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { escapeHtml } from '../supabase/functions/_shared/email.ts'

// Employer-controlled strings, as the audit fixtures render them.
const HOSTILE = '<script>alert(1)</script>"><img src=x onerror=alert(1)>'
const AMPERSAND = 'Smith & Sons'

let jobFilled: typeof import('../supabase/functions/notify-job-filled/template.ts')
let followup: typeof import('../supabase/functions/send-followup-emails/templates.ts')

beforeAll(async () => {
  vi.stubGlobal('Deno', { env: { get: () => undefined } })
  jobFilled = await import('../supabase/functions/notify-job-filled/template.ts')
  followup = await import('../supabase/functions/send-followup-emails/templates.ts')
})

// `onerror=` deliberately survives as inert text once the angle brackets are
// entities — what must not survive is a tag or an attribute break.
function expectInert(html: string) {
  expect(html).not.toContain(HOSTILE)
  expect(html).not.toContain('<script')
  expect(html).not.toContain('<img')
  expect(html).toContain('&lt;script&gt;')
  expect(html).toContain('&quot;&gt;')
}

describe('escapeHtml — the one shared helper (W7-shell-07)', () => {
  it('neutralises tags, quotes and ampersands', () => {
    expect(escapeHtml('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;')
    expect(escapeHtml("it's")).toBe('it&#39;s')
  })

  it('escapes an ampersand exactly once', () => {
    expect(escapeHtml(AMPERSAND)).toBe('Smith &amp; Sons')
    expect(escapeHtml(AMPERSAND)).not.toContain('&amp;amp;')
  })

  it('treats null and undefined as empty, never "null"', () => {
    expect(escapeHtml(null)).toBe('')
    expect(escapeHtml(undefined)).toBe('')
  })
})

describe('notify-job-filled body (W7-shell-07, W7-job-filled-01/02)', () => {
  it('escapes the employer-controlled farm name and job title', () => {
    expectInert(jobFilled.jobFilledEmailBody(HOSTILE, HOSTILE))
  })

  it('does not double-escape an ampersand in the farm name', () => {
    const html = jobFilled.jobFilledEmailBody('Herd Manager', AMPERSAND)
    expect(html).toContain('Smith &amp; Sons')
    expect(html).not.toContain('&amp;amp;')
  })

  it('greets neutrally — no placeholder label used as a name', () => {
    const html = jobFilled.jobFilledEmailBody('Herd Manager', 'Taylor Farms')
    expect(html).toContain('Hi there,')
    expect(html).not.toMatch(/Seeker from/)
    expect(html).not.toContain('Job seeker')
  })

  it('CTA reads "Find work", the only label for that intent', () => {
    const html = jobFilled.jobFilledEmailBody('Herd Manager', 'Taylor Farms')
    expect(html).toContain('>Find work</a>')
    expect(html).not.toMatch(/Browse Open Roles/)
  })
})

describe('send-followup-emails bodies (W7-shell-07, W7-followup-01)', () => {
  it('escapes every interpolated value in the employer bodies', () => {
    expectInert(followup.employerDay7Body(HOSTILE, HOSTILE, HOSTILE, 'job-1'))
    expectInert(followup.employerDay14Body(HOSTILE, HOSTILE, HOSTILE, 'job-1'))
  })

  it('escapes every interpolated value in the seeker bodies', () => {
    expectInert(followup.seekerDay7Body(HOSTILE, HOSTILE))
    expectInert(followup.seekerDay14Body(HOSTILE, HOSTILE))
  })

  it('greets the seeker neutrally on day 7 and day 14', () => {
    const day7 = followup.seekerDay7Body('Taylor Farms', 'Herd Manager')
    const day14 = followup.seekerDay14Body('Taylor Farms', 'Herd Manager')
    expect(day7).toContain('Great news!')
    expect(day14).toContain('Hi there,')
    for (const html of [day7, day14]) {
      expect(html).not.toMatch(/Seeker from/)
      expect(html).not.toContain('Your shortlisted candidate')
    }
  })

  it('leaves the wrapper and the CTA markup alone', () => {
    const html = followup.emailWrapper('<p>body</p>')
    expect(html).toContain('<p>body</p>')
    expect(html).toContain('<!DOCTYPE html>')
  })
})

describe('send-document-status-email templates (W7-shell-07, source scan)', () => {
  const source = readFileSync(
    resolve(__dirname, '../supabase/functions/send-document-status-email/index.ts'),
    'utf8',
  )

  it('interpolates no raw filename or rejection reason into HTML', () => {
    expect(source).not.toMatch(/\$\{filename\}/)
    expect(source).not.toMatch(/\$\{reason\}/)
  })

  it('uses the shared escape helper rather than a local copy', () => {
    expect(source).toMatch(/import \{ escapeHtml \} from '\.\.\/_shared\/email\.ts'/)
    expect(source).not.toMatch(/function escapeHtml/)
  })
})
