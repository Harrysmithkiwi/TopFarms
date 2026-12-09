#!/usr/bin/env node
/**
 * Fetches Satoshi 400/500/700/900 from Fontshare into public/fonts/satoshi/ (gitignored).
 *
 * Why at build time and not committed (DECISIONS D2a): ITF FFL v2.0 lets us self-host for our
 * own site but forbids redistributing the files from a public repository, and forbids
 * subsetting or converting them. So the official woff2 files are downloaded as-is, served by
 * Vercel as our copy, and never enter git.
 *
 * Fails the build loudly on any problem: shipping the fallback stack silently is the failure
 * this script exists to prevent.
 */
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.resolve(import.meta.dirname, '..', 'public/fonts/satoshi')
const WEIGHTS = [400, 500, 700, 900]
const CSS = `https://api.fontshare.com/v2/css?f[]=satoshi@${WEIGHTS.join(',')}&display=swap`
const file = (w) => path.join(DIR, `Satoshi-${w}.woff2`)
const isWoff2 = (buf) => buf.subarray(0, 4).toString('latin1') === 'wOF2'

// ponytail: present-and-valid files are reused, so dev restarts don't re-download.
if (WEIGHTS.every((w) => fs.existsSync(file(w)) && isWoff2(fs.readFileSync(file(w))))) {
  console.log('fetch-fonts: Satoshi already present')
  process.exit(0)
}

function fail(msg) {
  console.error(`\n✗ fetch-fonts: ${msg}\n  The build stops rather than ship without Satoshi (DECISIONS D2a).`)
  process.exit(1)
}

const res = await fetch(CSS).catch((e) => fail(`${CSS} unreachable: ${e.message}`))
if (!res.ok) fail(`${CSS} returned ${res.status}`)
const css = await res.text()

const urls = {}
for (const block of css.split('@font-face').slice(1)) {
  const weight = block.match(/font-weight:\s*(\d+)/)?.[1]
  const url = block.match(/url\('([^']+\.woff2)'\)/)?.[1]
  if (weight && url) urls[weight] = url.startsWith('//') ? `https:${url}` : url
}

fs.mkdirSync(DIR, { recursive: true })
for (const w of WEIGHTS) {
  if (!urls[w]) fail(`no woff2 URL for weight ${w} in Fontshare's CSS`)
  const r = await fetch(urls[w]).catch((e) => fail(`weight ${w} unreachable: ${e.message}`))
  if (!r.ok) fail(`weight ${w} returned ${r.status}`)
  const buf = Buffer.from(await r.arrayBuffer())
  if (!isWoff2(buf)) fail(`weight ${w} is not a woff2 file`)
  fs.writeFileSync(file(w), buf)
  console.log(`fetch-fonts: Satoshi-${w}.woff2 ${(buf.length / 1024).toFixed(1)} KB`)
}
