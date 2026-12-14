/**
 * The Home page chunk loads only on '/'. A static import of '@/pages/Home' (or of
 * routes/home, which imports it) from any module that other pages load puts the landing
 * chunk on their first load too: the 2026-12-15 audit found it on /terms, /login and
 * /for-employers at 375 px on Slow 4G.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'

const read = (p: string) => readFileSync(p, 'utf8')
const staticHome = /^import[^;]*from '(@\/pages\/Home|\.\/home)'/m

describe('Home chunk scope', () => {
  it('legacyRoutes loads Home lazily, not with a static import', () => {
    const src = read('src/legacyRoutes.tsx')
    expect(src).not.toMatch(staticHome)
    expect(src).toMatch(/lazy\(\(\) => import\('@\/pages\/Home'\)/)
  })

  it('no route module but routes/home imports Home or routes/home', () => {
    const offenders = readdirSync('src/routes')
      .filter((f) => f !== 'home.tsx')
      .filter((f) => staticHome.test(read(`src/routes/${f}`)))
    expect(offenders).toEqual([])
  })

  it('root, which every page loads, does not import Home', () => {
    expect(read('src/root.tsx')).not.toMatch(staticHome)
  })
})
