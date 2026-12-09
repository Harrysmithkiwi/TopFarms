/**
 * docs/_canonical/topfarms-tokens.css must hold exactly the @theme declarations of
 * src/index.css (Phase 1 of the design uplift, 2026-12-09). Until then it was a hand-written
 * spec sheet with its own token names, and nothing checked it: it had drifted to share almost
 * no names with the live file. index.css wins on any value; this keeps the canon copy honest.
 *
 * Comments are ignored on both sides: index.css explains WHY, the canon copy is the WHAT.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(__dirname, '..')

function themeDeclarations(file: string): string[] {
  const css = readFileSync(resolve(ROOT, file), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
  const start = css.indexOf('@theme {')
  const block = css.slice(start, css.indexOf('\n}', start))
  return [...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(
    ([, name, value]) => `${name}: ${value.replace(/\s+/g, ' ').trim()};`,
  )
}

describe('the canon token file mirrors index.css', () => {
  it('declares the same tokens, values and order as the @theme block', () => {
    const live = themeDeclarations('src/index.css')
    expect(live.length).toBeGreaterThan(50)
    expect(
      themeDeclarations('docs/_canonical/topfarms-tokens.css'),
      'topfarms-tokens.css is out of step with src/index.css — copy the @theme declarations across',
    ).toEqual(live)
  })
})
