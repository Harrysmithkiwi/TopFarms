import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The Content-Security-Policy ships REPORT-ONLY first (vercel.json). These assertions keep the
// hosts the app really talks to in the policy, so promoting it to enforcing cannot silently
// break sign-in (Supabase) or payments (Stripe). Promotion steps: docs/RUNBOOK.md and the
// commit that added the header.

type Header = { key: string; value: string }
const vercel = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf-8')) as {
  headers: { source: string; headers: Header[] }[]
}
const all = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []
const csp = all.find((h) => h.key === 'Content-Security-Policy-Report-Only')?.value ?? ''

/** directive name -> its sources */
const directives = new Map(
  csp
    .split(';')
    .map((d) => d.trim().split(/\s+/))
    .filter((parts) => parts[0])
    .map(([name, ...sources]) => [name, sources] as const),
)

describe('Content-Security-Policy (report-only)', () => {
  it('is sent on every route, in report-only mode', () => {
    expect(csp).not.toBe('')
    // Enforcing is a deliberate later step; flipping it here must be a reviewed change.
    expect(all.some((h) => h.key === 'Content-Security-Policy')).toBe(false)
  })

  it('allows the Supabase project over https and its realtime socket', () => {
    const connect = directives.get('connect-src') ?? []
    expect(connect).toContain('https://inlagtgpynemhipnqvty.supabase.co')
    expect(connect).toContain('wss://inlagtgpynemhipnqvty.supabase.co')
  })

  it('allows Stripe.js and its frames', () => {
    expect(directives.get('script-src')).toContain('https://js.stripe.com')
    expect(directives.get('frame-src')).toContain('https://js.stripe.com')
    expect(directives.get('connect-src')).toContain('https://api.stripe.com')
  })

  it('allows the Sentry ingest host and reports violations to it', () => {
    expect(directives.get('connect-src')).toContain('https://*.ingest.de.sentry.io')
    expect(directives.get('report-uri')?.[0]).toMatch(/^https:\/\/o\d+\.ingest\.de\.sentry\.io\/api\/\d+\/security\//)
  })

  it('keeps fonts self-hosted and blocks plugins and framing', () => {
    expect(directives.get('font-src')).toEqual(["'self'"])
    expect(directives.get('object-src')).toEqual(["'none'"])
    expect(directives.get('frame-ancestors')).toEqual(["'none'"])
  })
})
