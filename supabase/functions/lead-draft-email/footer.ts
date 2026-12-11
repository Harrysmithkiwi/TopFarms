// UEMA 2007 footer enforcement for lead-draft-email (Wave 7, W7-lead-draft-01).
//
// SYSTEM_PROMPT rule 11 calls the two footer lines non-negotiable, but a prompt
// is a request, not a guarantee: templateDraft() never carried them at all, and
// the model's output was stored without a check. This is the check. The lines
// themselves live in index.ts, beside the prompt that mandates them, so the
// existing tests/outreach-uema-compliance.test.ts source scan still sees them.
//
// Pure TS (no Deno or remote imports) so it unit-tests under vitest.

/**
 * Appends whichever mandated footer lines the draft is missing. Idempotent.
 *
 * A wholly absent footer gets the blank line that separates it from the sign-off
 * in docs/OUTREACH-EMAIL.md:35-39; a partly present one is just completed in
 * place. Presence is enforced, order is not — a draft that kept the opt-out and
 * dropped the identity line ends up with the two in reverse. Both are present,
 * which is what UEMA ss 10-11 require, so order stays a copy question.
 */
export function ensureFooter(body: string, lines: readonly string[]): string {
  const missing = lines.filter((line) => !body.includes(line))
  if (missing.length === 0) return body
  const separator = missing.length === lines.length ? '\n\n' : '\n'
  return `${body.trimEnd()}${separator}${missing.join('\n')}`
}
