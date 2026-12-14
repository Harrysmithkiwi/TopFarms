import { describe, it, expect } from 'vitest'
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { cn } from '@/lib/utils'

// Rules that used to live only as prose in CLAUDE.md (text-to-checks audit, 2026-12-15).
// Each was watched failing against a planted violation before the prose was deleted.

const tracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n')
const srcFiles = tracked.filter((f) => /^src\/.*\.(tsx|ts)$/.test(f))

describe('what never gets committed', () => {
  it('no font files, .gstack/ or .codex/ are tracked', () => {
    expect(tracked.filter((f) => /\.(woff2?|ttf|otf)$|^\.gstack\/|^\.codex\//.test(f))).toEqual([])
  })

  it('.gitignore keeps them out of a careless add', () => {
    const ignore = readFileSync('.gitignore', 'utf8')
    for (const entry of ['.gstack/', '.codex/', '*.woff2', '*.woff', '*.ttf', '*.otf', 'design-lab/', '.variate/']) {
      expect(ignore.split('\n')).toContain(entry)
    }
  })
})

describe('the design hook can find its docs', () => {
  // The impeccable hook reads these two paths; moving either switches it off without warning.
  it.each(['docs/DESIGN.md', 'docs/PRODUCT.md'])('%s exists', (p) => {
    expect(existsSync(p)).toBe(true)
  })
})

describe('tailwind traps', () => {
  it('every custom font-size token is registered in cn()', () => {
    // tailwind-merge reads an unknown text-* as a colour and silently drops the real colour.
    const css = readFileSync('src/index.css', 'utf8')
    const sizes = [...css.matchAll(/^\s*--text-([a-z0-9-]+):/gm)]
      .map((m) => m[1])
      .filter((n) => !n.includes('--'))
    expect(sizes.length).toBeGreaterThan(0)
    for (const size of sizes) expect(cn('text-white', `text-${size}`)).toContain('text-white')
  })

  it('no class list pairs outline-none with focus-visible:outline-* (v4 never paints it)', () => {
    const hits = srcFiles.flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .filter(
          (l) =>
            /(^|[\s"'`])outline-none\b/.test(l) &&
            /focus-visible:outline-(?!none)/.test(l) &&
            !/^\s*(\/\/|\*)/.test(l),
        )
        .map((l) => `${f}: ${l.trim()}`),
    )
    expect(hits).toEqual([])
  })

  it('shadows are tinted, never black', () => {
    const hits = srcFiles.filter((f) =>
      /shadow-black|rgba\(\s*0\s*,\s*0\s*,\s*0\s*,/.test(
        readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, ''),
      ),
    )
    expect(hits).toEqual([])
  })
})

describe('no ADRs or CONTEXT.md', () => {
  // Harry's ruling (DECISIONS.md P2-0): decisions go in .planning/design-uplift/DECISIONS.md.
  it.each(['CONTEXT.md', 'docs/adr'])('%s does not exist', (p) => {
    expect(existsSync(p)).toBe(false)
  })
})

describe('instruction docs point at real paths', () => {
  // The docs an agent is sent to. A path that has moved sends it nowhere, or somewhere stale
  // (issue-tracker.md pointed at an archived wave folder for weeks). Records such as audits and
  // the test backlog are exempt: a path there is history or a plan.
  const docs = tracked.filter((f) =>
    /^(CLAUDE\.md|docs\/agents\/.*\.md|docs\/DESIGN\.md|docs\/PRODUCT\.md|docs\/_canonical\/Brand_and_Design\.md|docs\/design\/MARKETING-DESIGN\.md)$/.test(f),
  )
  it.each(docs)('%s', (doc) => {
    const dir = doc.includes('/') ? doc.slice(0, doc.lastIndexOf('/') + 1) : ''
    const dead = [...readFileSync(doc, 'utf8').matchAll(
      /`([\w.][\w.-]*\/[\w./-]*\.(?:md|tsx?|mjs|css|json|sql|ya?ml|html))(?::\d+)?`/g,
    )]
      .map((m) => m[1])
      .filter((p) => !existsSync(p) && !existsSync(dir + p))
    expect(dead).toEqual([])
  })
})

describe('dates are New Zealand dates', () => {
  // Pages render on Vercel in UTC and workers read them in NZ. A date formatted without
  // timeZone prints the UTC day on the server and the NZ day in the browser: off by one, and it
  // flickers on hydration (the UTC "Applications close" bug). The count may only fall.
  const PIN = 32
  it('every date formatted for display names its timeZone', () => {
    const hits: string[] = []
    for (const f of srcFiles) {
      const s = readFileSync(f, 'utf8')
      const lines = s.split('\n')
      for (const m of s.matchAll(/\.toLocale(Date|Time)?String\(/g)) {
        const line = s.slice(0, m.index).split('\n').length
        if (/^\s*(\/\/|\*)/.test(lines[line - 1])) continue
        // toLocaleString() also formats numbers; count it only when a date precedes it.
        if (!m[1] && !/[dD]ate|At\b/.test(s.slice(Math.max(0, m.index! - 40), m.index))) continue
        const args = s.slice(m.index, m.index! + 300).split(/\)\s*\n/)[0]
        if (!args.includes('timeZone')) hits.push(`${f}:${line}`)
      }
    }
    // A ceiling, not an exact pin, so an open PR that fixes some (PR #125) can't turn main red
    // by merge order. Lower PIN when the count falls.
    expect(hits.length, `Unpinned dates:\n${hits.join('\n')}\nAdd timeZone: 'Pacific/Auckland'.`).toBeLessThanOrEqual(PIN)
  })
})
