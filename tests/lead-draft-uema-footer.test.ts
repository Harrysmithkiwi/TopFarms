// lead-draft-email footer guard: UEMA 2007 (W7-lead-draft-01/02) plus the
// 2026-12 rulings G1 (STOP opt-out) and G2 (one attributed signup link).
//
// The model is asked for the body only; finishDraft() strips whatever footer,
// sign-off or link it wrote anyway and appends the one true ending. Pure module,
// so it is asserted directly. The wiring in index.ts is a source scan: vitest
// cannot import it (jose + supabase esm.sh URLs).

import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  finishDraft,
  SIGNUP_URL,
  SIGN_OFF,
  STOP_LINE,
  SENDER_LINE,
} from '../supabase/functions/lead-draft-email/footer.ts'

const LINK = 'https://www.topfarms.co.nz/signup?role=employer&ref=email'
const STOP = "If it's not for you, reply STOP and I won't message again."
const SENDER = 'Harry Smith · TopFarms · hello@topfarms.co.nz'
const ENDING = `\n\n${LINK}\n\nHarry, TopFarms\n${SENDER}\n${STOP}`
const OLD_OPT_OUT = 'Not interested? Reply "no thanks" and I won\'t contact you again.'
const OLD_SENDER = 'Harry Smith · TopFarms · hello@topfarms.co.nz · topfarms.co.nz'

const links = (s: string) => s.match(/https?:\/\/\S+|(?<![@\w.])(?:www\.)?topfarms\.co\.nz\b/g) ?? []

const source = readFileSync(
  resolve(__dirname, '../supabase/functions/lead-draft-email/index.ts'),
  'utf8',
)

describe('the ruled wording', () => {
  it('uses the exact link, STOP line, sender and sign-off', () => {
    expect(SIGNUP_URL).toBe(LINK)
    expect(STOP_LINE).toBe(STOP)
    expect(SENDER_LINE).toBe(SENDER)
    expect(SIGN_OFF).toBe('Harry, TopFarms')
  })
})

describe('finishDraft', () => {
  it('ends a bare body with link, sign-off, sender and STOP', () => {
    expect(finishDraft('Hi Logan,\n\nWorth a look?')).toBe(`Hi Logan,\n\nWorth a look?${ENDING}`)
  })

  it('carries exactly one link, and the sender line is not a second one', () => {
    expect(links(finishDraft('Hi,\n\nWorth a look?'))).toEqual([LINK])
  })

  it('replaces the old "no thanks" footer rather than adding a second opt-out', () => {
    const out = finishDraft(`Worth a look?\n\nHarry\n\n${OLD_SENDER}\n${OLD_OPT_OUT}`)
    expect(out).toBe(`Worth a look?${ENDING}`)
    expect(out).not.toMatch(/no thanks/i)
  })

  it('turns a bare "Harry" sign-off into "Harry, TopFarms", once', () => {
    const out = finishDraft('Worth a look?\n\nHarry')
    expect(out).toBe(`Worth a look?${ENDING}`)
    expect(out.match(/^Harry\b.*$/gm)).toEqual(['Harry, TopFarms', SENDER])
  })

  it('drops any link the model wrote, so only the attributed one survives', () => {
    const body = [
      'Hi,',
      '',
      'List it free at https://topfarms.co.nz/jobs or topfarms.co.nz.',
      LINK,
      'https://www.topfarms.co.nz/signup?role=employer&ref=fb',
      '',
      'Harry',
    ].join('\n')
    const out = finishDraft(body)
    expect(links(out)).toEqual([LINK])
    expect(out).toContain('List it free at TopFarms or TopFarms.')
  })

  it('keeps a paragraph that only mentions "no thanks" or STOP mid-sentence', () => {
    const para = "No thanks needed, just reply if you're keen. Or reply STOP, no hard feelings."
    expect(finishDraft(`Hi,\n\n${para}`)).toContain(para)
  })

  it('drops links to other sites too, so the signup link is the only one', () => {
    const out = finishDraft('Saw your ad (https://www.trademe.co.nz/a/123) this week.')
    expect(links(out)).toEqual([LINK])
    expect(out).toContain('Saw your ad this week.')
  })

  it('keeps the contact address intact', () => {
    expect(finishDraft('Email me at hello@topfarms.co.nz.')).toContain('hello@topfarms.co.nz.')
  })

  it('is idempotent', () => {
    const once = finishDraft('Hi,\n\nWorth a look?\n\nHarry')
    expect(finishDraft(once)).toBe(once)
  })
})

describe('lead-draft-email wiring', () => {
  it('feeds the footer constants to the prompt instead of restating them', () => {
    expect(source).toMatch(/\$\{SIGN_OFF\}/)
    expect(source).toMatch(/\$\{STOP_LINE\}/)
    expect(source).not.toMatch(/no thanks/i)
  })

  it('tells the model to write no link and no footer', () => {
    expect(source).toMatch(/[Nn]o links?, no URLs?/)
  })

  it('carries the outreach doctrine', () => {
    expect(source).toContain('Free to list, you only pay if you hire through TopFarms')
    expect(source).toMatch(/post(s)? the job (them|your)selves/)
    expect(source).not.toMatch(/put it up on TopFarms too/)
  })

  it('finishes the stored body, not just the prompt', () => {
    expect(source).toMatch(/import \{[^}]*finishDraft[^}]*\} from '\.\/footer\.ts'/)
    expect(source).toMatch(/finishDraft\(draft\.body\)/)
  })
})

describe('admin draft view', () => {
  const admin = readFileSync(resolve(__dirname, '../src/components/admin/DraftOutreach.tsx'), 'utf8')

  it('finishes drafts stored before the ruling, and on copy', () => {
    expect(admin).toMatch(/finishDraft\(lead\.drafted_email\.body\)/)
    expect(admin).toMatch(/finishDraft\(draft\.body\)/)
  })
})
