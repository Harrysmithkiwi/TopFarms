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
import { readFileSync } from 'node:fs'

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


// Taste rules 1, 2 and 4, approved by Harry 2026-12-12 (DECISIONS P5,
// waves/phase-4/taste-rules-proposed.md). Same static scan as above. Comments are skipped:
// a comment that quotes a retired label is history, not copy.
const FUNCTIONS = resolve(__dirname, '..', 'supabase', 'functions')
const isComment = (l: string) => /^[^:]*:\d+:\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)

function grepLines(pattern: string, dirs: string[], flags = '-rnE'): string[] {
  try {
    return execFileSync('grep', [flags, '--include=*.tsx', '--include=*.ts', pattern, ...dirs],
      { encoding: 'utf-8' }).trim().split('\n').filter(Boolean).filter((l) => !isComment(l))
  } catch {
    return []
  }
}

describe('taste rules', () => {
  // Rule 1: "Find work" and "Post a job" are the only labels for those two intents.
  it('no synonym for "Find work" or "Post a job"', () => {
    const found = grepLines(
      '\\b(browse jobs|find jobs|find a job|list a job|list your job|advertise a job|create a job|post your job|post a vacancy|post a listing|create a listing)\\b',
      [SRC, FUNCTIONS], '-rniE')
    expect(found, `Synonym action labels (rule 1):\n${found.join('\n')}`).toEqual([])
  })

  // Rule 2: copy says "matched", never sorted, scored, ranked or triaged.
  it('no "sorted", "scored", "ranked" or "triaged" in copy', () => {
    const found = grepLines('\\b(sorted|scored|ranked|triaged)\\b', [SRC, FUNCTIONS], '-rniE')
    expect(found, `Sorting words (rule 2):\n${found.join('\n')}`).toEqual([])
  })

  // Rule 4: every fee figure an employer sees says "+ GST", on its line or the next
  // (Pricing's tier object carries `gst: true` on the line after its price). Admin is exempt
  // (P4-0: the admin reads cents, not offers).
  it('every placement fee figure carries GST', () => {
    const hits = grepLines('\\$(200|400|800)\\b', [SRC, FUNCTIONS])
      .filter((l) => !l.includes('/pages/admin/'))
      // domain.ts holds the bare amount by contract (its comment says so); every render site
      // appends "+ GST", and those sites are what this scan reads.
      .filter((l) => !l.includes('/src/types/domain.ts:'))
      // a figure inside a trailing `// comment` is a note to a developer, not copy
      .filter((l) => /\$(200|400|800)\b/.test(l.split(':').slice(2).join(':').split('//')[0]))
    const bad = hits.filter((hit) => {
      const [file, lineNo] = hit.split(':')
      const lines = readFileSync(file, 'utf-8').split('\n')
      const n = Number(lineNo)
      return !/GST|gst: true/.test(`${lines[n - 1]}\n${lines[n] ?? ''}`)
    })
    expect(bad, `Fee figures without GST (rule 4):\n${bad.join('\n')}`).toEqual([])
  })
})

// From the text-to-checks audit (2026-12-15): rules DESIGN.md and MARKETING-DESIGN.md held only
// as prose. Satoshi has no italic face, so `italic` is a synthesised slant. Pinned at the
// count found; it may only fall.
const PIN_ITALIC = 3
const MARKETING = ['components/landing', 'pages/ForEmployers.tsx', 'pages/Home.tsx', 'pages/Pricing.tsx']
  .map((p) => resolve(SRC, p))

describe('type and punctuation', () => {
  it('italic only falls', () => {
    const found = grepLines('\\bitalic\\b', [SRC])
    expect(found.length, `italic sites:\n${found.join('\n')}\nBelow the pin? Lower PIN_ITALIC to ${found.length}.`)
      .toBe(PIN_ITALIC)
  })

  it('an ellipsis is one character, not three dots', () => {
    const found = grepLines("[a-z]\\.\\.\\.['\"<`]", [SRC])
    expect(found, `Use … (U+2026):\n${found.join('\n')}`).toEqual([])
  })

  it('marketing copy has no em dashes', () => {
    const found = grepLines('—', MARKETING)
    expect(found, `Em dashes in marketing copy (MARKETING-DESIGN.md voice):\n${found.join('\n')}`).toEqual([])
  })
})
