import { z } from 'zod'

/**
 * The one password policy: 10 characters, a letter, a number, at most 72 UTF-8 bytes. Every
 * form that sets a password takes this schema and declares no rules of its own, which is the
 * whole reason the module exists. Sign-up asked for 10 characters with a letter and a number
 * while the reset form asked for 8 of anything, so a reset could weaken an account that
 * sign-up had protected (W1-reset-01).
 *
 * The rules are unchanged from the sign-up schema. "password123"-class strings still get
 * caught by Supabase leaked-password protection server-side.
 */
export const passwordPolicy = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .regex(/[a-zA-Z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number')
  // Supabase hashes with bcrypt, which takes at most 72 bytes, so GoTrue rejects a longer
  // password outright. Counted in bytes rather than characters on purpose: an accented or
  // emoji passphrase can be well under 72 characters and still over the limit, and a
  // character maximum would send it to the server to be refused there (W1-signup-08).
  .refine((v) => new TextEncoder().encode(v).length <= 72, {
    message:
      'Password must be 72 bytes or fewer. Accented characters and emoji each use more than one byte.',
  })

/**
 * The meter scores the policy, plus one bonus for length. The old one gave a point each for
 * an uppercase and a lowercase letter, neither of which the policy asks for, so "Password1"
 * read Strong while a long passphrase read Weak (W1-signup-09).
 */
const CHECKS: ReadonlyArray<(p: string) => boolean> = [
  (p) => p.length >= 10,
  (p) => /[a-zA-Z]/.test(p),
  (p) => /[0-9]/.test(p),
  (p) => p.length >= 14,
]

/**
 * Indexed by passed checks, with 0 and 1 sharing Weak. `barClass` fills the meter, where a
 * raw semantic colour is legal; `textClass` styles the label, which is words on white and
 * must clear 4.5:1 — raw amber as text is 2.15:1, so the label takes the *-text-on-bg
 * partner. Tailwind classes rather than CSS values, so the fill-only scan in
 * scripts/contrast.mjs sees them; that scan reads .ts as well as .tsx, so moving them off
 * the page did not take them out of its reach.
 */
const RUNGS = [
  { label: 'Weak', barClass: 'bg-danger', textClass: 'text-danger-text-on-bg' },
  { label: 'Fair', barClass: 'bg-warn', textClass: 'text-warn-text-on-bg' },
  { label: 'Good', barClass: 'bg-warn', textClass: 'text-warn-text-on-bg' },
  { label: 'Strong', barClass: 'bg-brand-900', textClass: 'text-brand' },
] as const

export interface PasswordStrength {
  /** 0 to 1, for `scaleX` on the meter fill. */
  scale: number
  label: string
  barClass: string
  textClass: string
}

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { scale: 0, label: '', barClass: '', textClass: '' }
  const score = CHECKS.filter((check) => check(password)).length
  return { scale: score / CHECKS.length, ...RUNGS[Math.max(score - 1, 0)] }
}
