// First-visit consent capture: NO consent seed. usage: node consent-shot.local.mjs <base> <outdir> <tag>
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [base, outdir, tag] = process.argv.slice(2);
mkdirSync(outdir, { recursive: true });
const browser = await chromium.launch();
for (const vp of [
  { name: 'desktop-light', width: 1440, height: 900, scheme: 'light' },
  { name: 'mobile-light', width: 390, height: 844, scheme: 'light' },
]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: vp.scheme });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle', timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${outdir}/consent-first-visit--${vp.name}.png` });
  await ctx.close();
}
await browser.close();
console.log('done', tag);
