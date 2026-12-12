// npm run design:states: screenshot every route in the states that can differ there.
//
// The cut (docs/agents/skill-routing.md): every route at 1440 and 390; loading, error and
// empty only on routes that fetch; reduced motion only where there is an authored moment.
// Long text is per component (break-ui), not here.
//
// Needs the production build served: `npm run build && PORT=4173 npm start`.
// Logged-in routes reuse tests/e2e/.auth/{employer,admin,seeker}.json. The seeker test account
// (DECISIONS P3-5) has finished onboarding, so /onboarding/seeker redirects and is skipped.
// Its state is saved by .gstack/tmp/login-state.mjs, never by the Playwright setup project.
//
// Fails (exit 1) on: horizontal overflow at 390, a page error, or a logged-in route that
// bounced to /login (saved auth has expired; re-run the e2e auth setup).
// Output: test-results/design-states/index.html, a contact sheet to look at.

import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'

const BASE = process.env.STATES_BASE ?? 'http://localhost:4173'
const OUT = 'test-results/design-states'
const only = process.argv[2] // optional substring filter, e.g. `npm run design:states -- admin`

// [path, auth, fetches, authored motion]
const ROUTES = [
  ['/', null, false, true],
  ['/login', null, false, true],
  ['/signup', null, false, true],
  ['/forgot-password', null, false, true],
  ['/for-employers', null, false, true],
  ['/pricing', null, false, true],
  ['/privacy', null, false, false],
  ['/terms', null, false, false],
  ['/jobs', null, true, false],
  ['/jobs/:first', null, true, false],
  ['/dashboard/employer', 'employer', true, false],
  ['/dashboard/employer/verification', 'employer', true, false],
  ['/jobs/new', 'employer', false, false],
  ['/onboarding/employer', 'employer', false, false],
  ['/dashboard/seeker', 'seeker', true, false],
  ['/dashboard/seeker/profile', 'seeker', true, false],
  ['/dashboard/seeker/applications', 'seeker', true, false],
  ['/dashboard/seeker/saved', 'seeker', true, false],
  ['/dashboard/seeker/saved-searches', 'seeker', true, false],
  ['/dashboard/seeker/documents', 'seeker', true, false],
  ['/admin', 'admin', true, false],
  ['/admin/employers', 'admin', true, false],
  ['/admin/seekers', 'admin', true, false],
  ['/admin/jobs', 'admin', true, false],
  ['/admin/placements', 'admin', true, false],
  ['/admin/revenue', 'admin', true, false],
  ['/admin/documents', 'admin', true, false],
  ['/admin/skills', 'admin', true, false],
  ['/admin/analytics', 'admin', true, false],
  ['/admin/leads', 'admin', true, false],
  ['/admin/leads/staging', 'admin', true, false],
  ['/admin/leads/seekers', 'admin', true, false],
  ['/admin/leads/outreach', 'admin', true, false],
]
const SKIPPED = ['/onboarding/seeker (finished; driven once by .gstack/tmp/drive-seeker.mjs)', '/dashboard/employer/jobs/:id/applicants', '/jobs/:id/edit']

// Data calls only. Auth and the role lookup pass through, or the page never gets past
// ProtectedRoute and every forced state is the same skeleton.
const DATA = (url) => /\/(rest|functions)\/v1\//.test(String(url)) && !/\/rest\/v1\/user_roles\b/.test(String(url))
const STATES = {
  error: (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"design:states forced error"}' }),
  // GET lists and POST rpc reads both answer empty; a write still goes through untouched.
  empty: (route) => route.request().method() === 'GET' || /\/rpc\//.test(route.request().url())
    ? route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    : route.continue(),
}

const shots = []
const failures = []
const browser = await chromium.launch({ channel: 'chrome' })

async function shoot(path, auth, width, state, reduced) {
  const storageState = auth ? `tests/e2e/.auth/${auth}.json` : undefined
  if (storageState && !existsSync(storageState)) { failures.push(`${path}: no saved ${auth} auth`); return }
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, storageState, reducedMotion: reduced ? 'reduce' : 'no-preference' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (state === 'loading') await page.route(DATA, () => new Promise(() => {}))
  else if (state) await page.route(DATA, STATES[state])
  await page.goto(BASE + path, { waitUntil: state === 'loading' ? 'domcontentloaded' : 'networkidle' }).catch((e) => errors.push(e.message))
  await page.waitForTimeout(state === 'loading' ? 1200 : 600) // past any spinner delay; past the hero rise
  const name = `${path.replace(/\W+/g, '_') || 'home'}_${width}${state ? `_${state}` : ''}${reduced ? '_reduced' : ''}.png`
  await page.screenshot({ path: `${OUT}/${name}`, fullPage: true })
  const tag = `${path} ${width}${state ? ` ${state}` : ''}${reduced ? ' reduced' : ''}`
  if (auth && /\/login/.test(page.url())) failures.push(`${tag}: bounced to /login, saved ${auth} auth expired`)
  if (width === 390) {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (over > 0) failures.push(`${tag}: ${over}px horizontal overflow`)
  }
  if (!state) for (const e of errors) failures.push(`${tag}: page error: ${e}`)
  shots.push({ tag, name })
  await ctx.close()
}

mkdirSync(OUT, { recursive: true })
let firstJob = null
for (const [raw, auth, fetches, motion] of ROUTES) {
  if (only && !raw.includes(only)) continue
  let path = raw
  if (raw === '/jobs/:first') {
    if (!firstJob) {
      const p = await browser.newPage()
      // Cards link to a job only once expanded, so take the id from the jobs query itself.
      const res = p.waitForResponse((r) => /\/rest\/v1\/jobs\b/.test(r.url()) && r.request().method() === 'GET')
      await p.goto(BASE + '/jobs')
      const rows = await (await res).json().catch(() => [])
      if (Array.isArray(rows) && rows[0]?.id) firstJob = `/jobs/${rows[0].id}`
      await p.close()
    }
    if (!firstJob) { SKIPPED.push('/jobs/:id (no live job to open)'); continue }
    path = firstJob
  }
  for (const w of [1440, 390]) await shoot(path, auth, w)
  if (fetches) for (const s of ['loading', 'error', 'empty']) await shoot(path, auth, 390, s)
  if (motion) await shoot(path, auth, 390, null, true)
}
await browser.close()

writeFileSync(`${OUT}/index.html`, `<!doctype html><meta charset=utf-8><title>design:states</title>
<style>body{font:13px system-ui;margin:16px}div{display:inline-block;vertical-align:top;margin:0 12px 24px 0;width:300px}img{width:300px;border:1px solid #ccc}</style>
<p>${shots.length} shots. Skipped: ${SKIPPED.join(', ')}. Failures: ${failures.length}</p>
${shots.map((s) => `<div><a href="${s.name}"><img loading=lazy src="${s.name}"></a><br>${s.tag}</div>`).join('\n')}`)

console.log(`${shots.length} shots -> ${OUT}/index.html`)
for (const f of failures) console.log(`FAIL ${f}`)
process.exit(failures.length ? 1 : 0)
