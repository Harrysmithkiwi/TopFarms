/**
 * v3.0 (2026-12-09, DECISIONS D2): the display face is Satoshi 900, never under 28px. It was
 * Newsreader 500 with a 20px floor. Phase 1 changed what --font-display resolves to, not the
 * 32 call sites, so the sites below 28px or off 900 are PINNED as a ratchet: the count may
 * only fall. Phase 3 ports each wave and lowers the pins to zero.
 *
 * History: Newsreader was display only — marketing
 * H1/H2, app page titles, empty-state headlines — and never under 20px, never a card title,
 * label, table header, chip or button.
 *
 * This exists because of how --font-display moved. It resolved to INTER until 2026-08-25,
 * so every one of the 33 `font-display` call sites rendered sans-serif and nothing anywhere
 * enforced the floor. Flipping one line in index.css changed the face at all 33 at once —
 * and six of them were below the floor, plus a numeric match score. A rule nobody could
 * break was silently violated seven times the moment it started applying.
 *
 * Static source scan, deliberately: jsdom has no font stack and a rendered test would assert
 * on a fallback. The thing worth holding is "no call site pairs the display face with a small
 * size", which is a property of the source.
 */
import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const SRC = resolve(__dirname, '..', 'src')

/** Tailwind steps that resolve below 20px, plus this repo's two custom small tokens. */
const BELOW_FLOOR = ['micro', 'label', 'xs', 'sm', 'base', 'lg', 'xl', '2xl']

// ponytail: count pins, not a per-site list. Lower them as Phase 3 ports each wave.
//
// Wave 1 ticket 02 (AuthLayout on concept C) lowered two of the three. AuthLayout held two
// display sites: a 24px 500 page title and a 500 panel headline. The title is now 30px at 900
// and the headline left with the stat slab, so below-floor fell 6 -> 5 and off-weight 32 -> 30.
// The arbitrary pin did not move: AuthLayout never had a text-[Npx] literal, and the new door
// promise is a clamp, which the arbitrary scan does not read.
//
// Ticket 07 (the admin sign-in) lowered each by one. Its single display site was a 24px 500
// page title and is now 30px at 900, so it left both offender sets at once: below-floor
// 5 -> 4 and off-weight 30 -> 29. Measured before and after by mirroring this file's own
// filter, not by hand. The arbitrary pin did not move; that site never had a px literal.
//
// Wave 2 ticket 01 lowered off-weight by one. V12Kit's `Display` is the marketing world's
// one heading component and it was 500; it is now 900, so every public heading left the
// offender set through a single line. The other two pins did not move: `Display` sets its
// size at the call site as a clamp, which neither size scan reads, and the seven call sites
// whose clamp minimum was under 28px were raised rather than reweighted.
// Wave 2 ticket 08 lowered off-weight by one. V12Roles' empty-state headline was the last
// `font-serif font-medium` pair on the landing surface, and it left with the file; the concept
// C board's headline is `Display`, which is 900. The other two pins did not move: HomeC sets
// every size as a clamp or a Tailwind step, neither of which the two size scans read.
const PIN_BELOW_FLOOR = 2
const PIN_ARBITRARY = 6
const PIN_OFF_WEIGHT = 21

function displaySites(): string[] {
  try {
    return execFileSync(
      'grep',
      ['-rn', '--include=*.tsx', '-e', 'font-display', '-e', 'font-serif', SRC],
      { encoding: 'utf-8' },
    )
      .trim()
      .split('\n')
      .filter(Boolean)
      // A comment saying "font-body, not font-display" is not a call site. Every one of
      // the six fixes in this row carries exactly such a note, so without this the gate
      // fails on the very change that satisfies it — which is what it did on first run.
      .filter((l) => !/^[^:]*:\d+:\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
  } catch {
    return []
  }
}

describe('the display face: Satoshi 900, 28px floor', () => {
  it('sub-28px size tokens do not grow past the pin', () => {
    const offenders = displaySites().filter((line) =>
      BELOW_FLOOR.some((t) => new RegExp(`\\btext-${t}\\b`).test(line)),
    )
    expect(offenders.length, `display face below 28px:\n${offenders.join('\n')}`).toBeLessThanOrEqual(
      PIN_BELOW_FLOOR,
    )
  })

  it('arbitrary sizes under 28px do not grow past the pin', () => {
    const offenders = displaySites().filter((line) => {
      const m = line.match(/text-\[(\d+)px\]/)
      return m !== null && Number(m[1]) < 28
    })
    expect(offenders.length, `display face below 28px:\n${offenders.join('\n')}`).toBeLessThanOrEqual(
      PIN_ARBITRARY,
    )
  })

  it('off-900 weights do not grow past the pin', () => {
    // Satoshi 900 is the display weight. Any other weight class on a display site, or none
    // (which inherits 400), counts against the pin.
    const offenders = displaySites().filter((l) => !/\bfont-black\b/.test(l))
    expect(offenders.length, `display face off 900:\n${offenders.join('\n')}`).toBeLessThanOrEqual(
      PIN_OFF_WEIGHT,
    )
  })

  it('the match score is never set in the display face', () => {
    // A serif number with tabular-nums is the one thing a display face must never render.
    const offenders = displaySites().filter((l) => l.includes('MatchCircle.tsx'))
    expect(offenders, `the match score is in the display face:\n${offenders.join('\n')}`).toEqual(
      [],
    )
  })
})
