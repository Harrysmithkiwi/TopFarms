/**
 * Craft ratchet (Machina workflow uplift U2, 2026-12-11). `transition-all` animates every
 * property that changes, layout included, so a colour hover can also animate width or
 * padding. The motion canon names its properties. The 32 sites found on 2026-12-11 are
 * PINNED: the count may only fall. A wave that fixes some lowers the pin in the same commit.
 *
 * Static source scan, like display-face-floor.test.ts, because it holds a property of the
 * source.
 */
import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const SRC = resolve(__dirname, '..', 'src')
// Wave 2 ticket 05 lowered it 32 -> 28. JobDetail held four, all of them on a hand-rolled
// button; every one went through buttonClasses(), which names its properties.
// P4-1 modal migration lowered it 28 -> 26 (MarkFilledModal's two option rows).
const PIN_TRANSITION_ALL = 0

function sites(): string[] {
  try {
    return execFileSync('grep', ['-rnE', '--include=*.tsx', '--include=*.ts', '--include=*.css',
      'transition-all|transition:\\s*all', SRC], { encoding: 'utf-8' })
      .trim().split('\n').filter(Boolean)
      .filter((l) => !/^[^:]*:\d+:\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)) // a comment is not a site
  } catch {
    return [] // grep exits 1 on no match
  }
}

describe('craft ratchet', () => {
  it('transition-all only falls', () => {
    const found = sites()
    expect(found.length, `transition-all sites:\n${found.join('\n')}\nCount ${found.length}, pin ${PIN_TRANSITION_ALL}. Above the pin: name the properties instead. Below: lower the pin to ${found.length}.`)
      .toBe(PIN_TRANSITION_ALL)
  })
})

// Satoshi ships 400/500/700/900. `font-semibold` (600) has no face, so the browser synthesises
// 700 and the code says a weight the canon forbids (CLAUDE.md (Design)). The Phase 4 audit found 50.
describe('canon weights', () => {
  it('no font-semibold anywhere in src/', () => {
    let found: string[] = []
    try {
      found = execFileSync('grep', ['-rn', '--include=*.tsx', '--include=*.ts', 'font-semibold', SRC],
        { encoding: 'utf-8' }).trim().split('\n').filter(Boolean)
        .filter((l) => !/^[^:]*:\d+:\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
    } catch { /* grep exits 1 on no match */ }
    expect(found, `font-semibold sites:\n${found.join('\n')}`).toEqual([])
  })
})

