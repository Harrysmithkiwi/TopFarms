// Wave 7 — the shared email module (supabase/functions/_shared/email.ts).
//
// email.ts is pure TS (no Deno or esm.sh imports), so vitest imports it directly.
// The template modules read APP_URL through globalThis.Deno, stubbed here the way
// tests/email-template-safety.test.ts does.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ctaButton, emailShell, esc, htmlToText, renderEmail } from '../supabase/functions/_shared/email.ts'

let jobFilled: typeof import('../supabase/functions/notify-job-filled/template.ts')
let followup: typeof import('../supabase/functions/send-followup-emails/templates.ts')

beforeAll(async () => {
  vi.stubGlobal('Deno', { env: { get: () => undefined } })
  jobFilled = await import('../supabase/functions/notify-job-filled/template.ts')
  followup = await import('../supabase/functions/send-followup-emails/templates.ts')
})

const NAME = '<script>alert(1)</script>'

describe('esc()', () => {
  it('escapes < > & " and \'', () => {
    expect(esc(`<>&"'`)).toBe('&lt;&gt;&amp;&quot;&#39;')
  })
})

describe('emailShell', () => {
  const html = emailShell({
    preheader: NAME,
    heading: NAME,
    body: `<p>${esc(NAME)}</p>`,
    cta: { href: 'https://x.test/?a=1&b="2"', label: NAME },
    footer: 'f',
  })

  it('renders a name containing <script> escaped, everywhere it appears', () => {
    expect(html).not.toContain('<script>')
    expect(html.match(/&lt;script&gt;/g)?.length).toBeGreaterThanOrEqual(4) // title, preheader, h1, body, cta
  })

  it('escapes a URL in an attribute so it cannot break out', () => {
    expect(html).toContain('href="https://x.test/?a=1&amp;b=&quot;2&quot;"')
  })

  it('carries the research font stack, the mso override and only weights 400/700', () => {
    expect(html).toContain("-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif")
    expect(html).toContain('<!--[if gte mso 9]>')
    expect(html).not.toMatch(/@font-face|Satoshi|DM Sans/)
    const weights = new Set([...html.matchAll(/font-weight:(\d+)/g)].map((m) => m[1]))
    expect([...weights].sort()).toEqual(['400', '700'])
  })

  it('uses no retired v1 hex', () => {
    expect(html).not.toMatch(/#(F7F2E8|2D5016|1A1208|6B5D4A|9E8E78|EEE8DC)/i)
  })

  it('marks every layout table presentational', () => {
    const tables = html.match(/<table\b[^>]*>/g) ?? []
    expect(tables.length).toBeGreaterThan(0)
    for (const t of tables) expect(t).toContain('role="presentation"')
  })
})

describe('ctaButton', () => {
  it('is a 44px table-cell button, green fill, white 700 text', () => {
    const b = ctaButton('https://x.test', 'Find work')
    expect(b).toMatch(/<td[^>]*height="44"[^>]*bgcolor="#15803D"/)
    expect(b).toContain('line-height:44px')
    expect(b).toContain('color:#FFFFFF')
    expect(b).toContain('font-weight:700')
  })
})

describe('plain-text alternative', () => {
  it('decodes entities and keeps the CTA URL', () => {
    const { text } = renderEmail('s', {
      preheader: 'p',
      heading: 'Smith & Sons',
      body: `<p>${esc('Smith & Sons <x>')}</p>`,
      cta: { href: 'https://x.test/jobs', label: 'Find work' },
      footer: 'f',
    })
    expect(text).toContain('Smith & Sons <x>')
    expect(text).toContain('Find work: https://x.test/jobs')
    expect(text).not.toMatch(/&amp;|<p>/)
  })

  it('keeps a link target as text', () => {
    expect(htmlToText('<p>see <a href="https://x.test">site</a></p>')).toBe('see site (https://x.test)')
  })
})

describe('templates', () => {
  it('a seeker name/farm with <script> never renders live in any template', () => {
    const all = [
      jobFilled.jobFilledEmail(NAME, NAME),
      followup.employerDay7(NAME, NAME, 'j'),
      followup.employerDay14(NAME, NAME, 'j'),
      followup.seekerDay7(NAME, NAME),
      followup.seekerDay14(NAME, NAME),
    ]
    for (const e of all) {
      expect(e.html).not.toContain('<script>')
      expect(e.html).toContain('&lt;script&gt;')
      expect(e.text.length).toBeGreaterThan(0)
    }
  })

  it('null job title and farm never splice fallback nouns (W7-job-filled-05)', () => {
    const { html, subject } = jobFilled.jobFilledEmail(null, null)
    expect(html).not.toMatch(/a position position|The employer has filled their/)
    expect(subject).toBe('A role you applied for has been filled')
  })

  it('CTAs default to www, not the apex (W7-shell-17)', () => {
    expect(jobFilled.jobFilledEmail('a', 'b').html).toContain('href="https://www.topfarms.co.nz/jobs"')
  })
})
