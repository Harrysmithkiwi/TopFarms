// Renders the L-21 employer one-pager to PDF (A4) and a PNG preview. Run: node render.mjs
import { chromium } from 'playwright';
const url = 'file://' + new URL('./one-pager.html', import.meta.url).pathname;
// ponytail: falls back to installed Chrome when Playwright's own browser build is missing.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
if (fonts < 3) throw new Error(`Satoshi not loaded (${fonts}); run npm run fetch-fonts`);
const h = await page.evaluate(() => document.documentElement.scrollHeight);
if (h > 1123) throw new Error(`content is ${h}px, taller than one A4 page (1123px)`);
await page.pdf({ path: 'topfarms-employers.pdf', format: 'A4', printBackground: true });
await page.screenshot({ path: 'topfarms-employers.png', fullPage: true });
await browser.close();
console.log('rendered topfarms-employers.pdf and .png');
