// The one ending every lead-draft-email draft carries (UEMA 2007 ss 10-11, and
// the 2026-12 rulings G1 STOP opt-out and G2 one attributed signup link).
//
// The prompt asks the model for the body only, but a prompt is a request, not a
// guarantee. finishDraft() strips any footer, sign-off or link the body already
// has (the model's, a pre-ruling "no thanks" draft, an admin edit) and appends
// the ending below. Pure TS (no Deno or remote imports): it runs in the edge
// function, in the admin page, and under vitest.

export const SIGNUP_URL = 'https://www.topfarms.co.nz/signup?role=employer&ref=email'
export const SIGN_OFF = 'Harry, TopFarms'
// No bare domain here: mail clients auto-link it, and the ruling is one link.
export const SENDER_LINE = 'Harry Smith · TopFarms · hello@topfarms.co.nz'
export const STOP_LINE = "If it's not for you, reply STOP and I won't message again."

const URL_ONLY = /^\s*(?:https?:\/\/\S+|(?:www\.)?topfarms\.co\.nz\S*)\s*$/i
// A TopFarms URL inside a sentence reads as the name; the @ lookbehind spares hello@.
const INLINE_URL =
  /(?:https?:\/\/|(?<![@\w./]))(?:www\.)?topfarms\.co\.nz(?:\/\S*?)?(?=[.,;:!?)]?(?:\s|$))/gi
// Any other site's URL goes entirely (e.g. the ad source from the lead summary).
const OTHER_URL = /\s*\(?https?:\/\/\S+?\)?(?=[.,;:!?]?(?:\s|$))/gi
// Footer-shaped lines only: a paragraph that merely mentions "no thanks" stays.
const FOOTER_LINE = (line: string) => {
  const t = line.trim()
  return t === STOP_LINE || t.startsWith('Harry Smith ·') || t.startsWith('Not interested?')
}
const SIGN_OFF_LINE = /^[\s—–-]*Harry(?:,\s*TopFarms)?[.,!]?\s*$/i

/** Body in, sendable email out. Idempotent. */
export function finishDraft(body: string): string {
  const lines = body
    .split('\n')
    .filter((line) => !URL_ONLY.test(line) && !FOOTER_LINE(line))
    .map((line) => line.replace(INLINE_URL, 'TopFarms').replace(OTHER_URL, ''))
  while (lines.length && (lines[lines.length - 1].trim() === '' || SIGN_OFF_LINE.test(lines[lines.length - 1]))) {
    lines.pop()
  }
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n')
  return `${text}\n\n${SIGNUP_URL}\n\n${SIGN_OFF}\n${SENDER_LINE}\n${STOP_LINE}`
}
