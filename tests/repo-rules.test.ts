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
    for (const entry of ['.gstack/', '.codex/', '*.woff2', '*.woff', '*.ttf', '*.otf']) {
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
