/**
 * The shared password policy (Wave 1 ticket 05, rows W1-signup-08 and W1-signup-09).
 *
 * The cap is the red one. Supabase hashes with bcrypt, which takes at most 72 BYTES, so
 * GoTrue rejects anything longer outright — and the sign-up form had no maximum at all
 * (W1-signup-08). A passphrase user got a server error after submitting, with no hint why.
 *
 * Bytes, not characters, is the whole point: the byte cases below are well under 72
 * characters and still over the limit, so a `.max(72)` on the string would pass this file
 * and still ship the defect. The expected boundary comes from bcrypt's limit, not from the
 * implementation.
 */
import { describe, it, expect } from 'vitest'
import { passwordPolicy, passwordStrength } from '@/lib/passwordPolicy'

/** 2 bytes per `é` in UTF-8, so character length and byte length diverge. */
const accented = (count: number) => 'é'.repeat(count)
const byteLength = (s: string) => new TextEncoder().encode(s).length

describe('passwordPolicy — the 72-byte cap', () => {
  it('accepts a passphrase of exactly 72 bytes', () => {
    const password = `a1${accented(35)}`
    expect(byteLength(password)).toBe(72)
    expect(passwordPolicy.safeParse(password).success).toBe(true)
  })

  it('rejects 73 bytes of plain ASCII', () => {
    const password = `a1${'x'.repeat(71)}`
    expect(byteLength(password)).toBe(73)
    expect(passwordPolicy.safeParse(password).success).toBe(false)
  })

  it('rejects a password under 72 characters that is over 72 bytes', () => {
    // 38 characters, 74 bytes. A character-counting maximum would let this through.
    const password = `a1${accented(36)}`
    expect(password.length).toBeLessThan(72)
    expect(byteLength(password)).toBe(74)
    expect(passwordPolicy.safeParse(password).success).toBe(false)
  })

  it('says what the limit is, so the person can shorten the passphrase', () => {
    const result = passwordPolicy.safeParse(`a1${accented(36)}`)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0].message).toMatch(/72/)
  })
})

describe('passwordPolicy — the rules sign-up already had', () => {
  it('accepts ten characters with a letter and a number', () => {
    expect(passwordPolicy.safeParse('harvest123').success).toBe(true)
  })

  it.each([
    ['nine characters', 'harvest12', /at least 10 characters/],
    ['digits only', '1234567890', /at least one letter/],
    ['letters only', 'harvesting', /at least one number/],
  ])('rejects %s', (_label, password, message) => {
    const result = passwordPolicy.safeParse(password)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues.map((i) => i.message).join(' ')).toMatch(message)
  })
})

describe('passwordStrength — scores what the policy asks for', () => {
  // W1-signup-09: the old meter scored an uppercase letter and a lowercase letter as two
  // separate points, so "Password1" read Strong while failing nothing the policy checks and
  // "correct horse battery" read Weak. The four checks are the policy plus a length bonus.
  it.each([
    ['', 0, ''],
    // No letter, no digit, under ten: zero checks, and still a label rather than nothing.
    ['!!!', 0, 'Weak'],
    ['abc', 0.25, 'Weak'],
    ['abc1', 0.5, 'Fair'],
    ['harvest123', 0.75, 'Good'],
    ['harvest1234567', 1, 'Strong'],
  ])('scores %j as %s', (password, scale, label) => {
    const strength = passwordStrength(password)
    expect(strength.scale).toBe(scale)
    expect(strength.label).toBe(label)
  })

  it('scores a 14-character passphrase with no digit below one that has one', () => {
    expect(passwordStrength('harvestbarley!').scale).toBeLessThan(
      passwordStrength('harvestbarley1').scale,
    )
  })
})

// The label's colour pairing is not asserted here. A class name is a gate's business, and
// the fill-only scan in scripts/contrast.mjs already fails on a raw semantic colour used as
// text in a .ts file — which is where these classes now live.
