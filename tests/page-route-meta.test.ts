/**
 * /about, /terms, /privacy, /login and /signup each have a route module with server meta,
 * so a shared link's raw HTML carries the page's own title, description and canonical
 * instead of the homepage defaults the catch-all gave /login and /signup.
 * About, terms and privacy also server-render their body; login and signup stay
 * client-rendered (PublicOnlyRoute needs the client session).
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import type { MetaArgs, MetaDescriptor } from 'react-router'
import * as about from '@/routes/about'
import * as terms from '@/routes/terms'
import * as privacy from '@/routes/privacy'
import * as login from '@/routes/login'
import * as signup from '@/routes/signup'
import { PAGE_META } from '@/lib/siteMeta'
import { meta as jobsMeta } from '@/routes/jobs'

const cases = [
  ['/about', about, true],
  ['/terms', terms, true],
  ['/privacy', privacy, true],
  ['/login', login, false],
  ['/signup', signup, false],
] as const

const run = (m: { meta: (a: MetaArgs) => MetaDescriptor[] }) => m.meta({} as MetaArgs)

describe.each(cases)('%s route module', (path, mod, serverRendered) => {
  const tags = run(mod as unknown as { meta: (a: MetaArgs) => MetaDescriptor[] })

  it('has its own title and description, not the homepage defaults', () => {
    expect(tags).toContainEqual({ title: PAGE_META[path].title })
    expect(tags).toContainEqual({ name: 'description', content: PAGE_META[path].description })
    expect(PAGE_META[path].title).not.toMatch(/farm jobs and farm staff/)
  })

  it('declares a www canonical for its own path', () => {
    expect(tags).toContainEqual({
      tagName: 'link',
      rel: 'canonical',
      href: `https://www.topfarms.co.nz${path}`,
    })
  })

  it(serverRendered ? 'renders on the server' : 'stays client-rendered', () => {
    expect('clientLoader' in mod).toBe(!serverRendered)
    expect('HydrateFallback' in mod).toBe(!serverRendered)
  })

  it('is registered in routes.ts ahead of the catch-all', () => {
    expect(readFileSync('src/routes.ts', 'utf8')).toContain(
      `route('${path.slice(1)}', './routes${path}.tsx')`,
    )
  })
})

describe('title separator', () => {
  // One house style: "Page | TopFarms". The em dash variant crept in on four titles.
  it('every page title ends " | TopFarms" (the brand-first homepage title aside)', () => {
    const titles = [
      ...Object.entries(PAGE_META)
        .filter(([path]) => path !== '/')
        .map(([, page]) => page.title),
      ...jobsMeta().flatMap((t) => ('title' in t ? [String(t.title)] : [])),
    ]
    for (const title of titles) expect(title).toMatch(/ \| TopFarms$/)
  })
})
