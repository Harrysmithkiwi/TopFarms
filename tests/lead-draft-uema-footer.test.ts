// Wave 7 P0 guard — W7-lead-draft-01 (and W7-lead-draft-02, same chokepoint).
//
// SYSTEM_PROMPT rule 11 calls the two UEMA 2007 lines non-negotiable, but nothing
// enforced them: templateDraft() — used whenever ANTHROPIC_API_KEY is unset or
// Claude fails — ended at "Harry", and the model's own output was stored without
// a check. Both paths now go through ensureFooter() on the final body.
//
// ensureFooter is a pure module so it is asserted directly. The wiring in
// index.ts is a source scan: vitest cannot import it (jose + supabase esm.sh URLs).

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ensureFooter } from '../supabase/functions/lead-draft-email/footer.ts'

const SENDER = 'Harry Smith · TopFarms · hello@topfarms.co.nz · topfarms.co.nz'
const OPT_OUT = 'Not interested? Reply "no thanks" and I won\'t contact you again.'
const LINES = [SENDER, OPT_OUT]

// The opt-out line sits in a single-quoted TS string, so its apostrophe is
// `won\'t` on disk. Unescape it so the assertion reads as the wording, not the
// source encoding — same intent as the seam-rejoin in outreach-uema-compliance.
const source = readFileSync(
  resolve(__dirname, '../supabase/functions/lead-draft-email/index.ts'),
  'utf8',
).replace(/\\'/g, "'")

describe('ensureFooter', () => {
  it('appends both lines when the draft omits them (the template fallback)', () => {
    const out = ensureFooter('Hi there,\n\nWorth a go?\n\nHarry', LINES)
    expect(out).toContain(SENDER)
    expect(out).toContain(OPT_OUT)
    expect(out.trimEnd().endsWith(OPT_OUT)).toBe(true)
    // Blank line between sign-off and footer, as docs/OUTREACH-EMAIL.md:35-39 sets it.
    expect(out).toContain(`Harry\n\n${SENDER}\n${OPT_OUT}`)
  })

  it('leaves a compliant draft untouched — no duplicate footer', () => {
    const compliant = `Worth a go?\n\nHarry\n${SENDER}\n${OPT_OUT}`
    expect(ensureFooter(compliant, LINES)).toBe(compliant)
  })

  it('adds back only the line the model dropped', () => {
    const half = `Worth a go?\n\nHarry\n${SENDER}`
    const out = ensureFooter(half, LINES)
    expect(out.split(SENDER)).toHaveLength(2)
    expect(out).toContain(OPT_OUT)
  })

  it('is idempotent', () => {
    const once = ensureFooter('Harry', LINES)
    expect(ensureFooter(once, LINES)).toBe(once)
  })
})

describe('lead-draft-email wiring', () => {
  it('holds the footer wording in one constant', () => {
    expect(source).toContain(SENDER)
    expect(source).toContain(OPT_OUT)
    expect(source).toMatch(/UEMA_FOOTER_LINES\s*=\s*\[/)
  })

  it('feeds that constant to the prompt instead of restating the lines', () => {
    expect(source).toMatch(/\$\{UEMA_FOOTER_LINES\[0\]\}/)
    expect(source).toMatch(/\$\{UEMA_FOOTER_LINES\[1\]\}/)
  })

  it('enforces the footer on the stored body, not just in the prompt', () => {
    expect(source).toMatch(/import \{ ensureFooter \} from '\.\/footer\.ts'/)
    expect(source).toMatch(/ensureFooter\(draft\.body, UEMA_FOOTER_LINES\)/)
  })
})
