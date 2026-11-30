// Local evidence helper (untracked): records a tools interaction clip —
// hover a tool card, open the tool, scroll the host chrome, navigate back.
// Issue #1266. usage: node record-tools-interaction.local.mjs <base> <out.webm>
import { chromium } from '@playwright/test';
import { copyFileSync } from 'node:fs';
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({
	viewport: { width: 1440, height: 900 },
	recordVideo: { dir: '/Users/rebui/work/captures-1266/videos', size: { width: 1280, height: 800 } },
});
await context.addInitScript(() => {
	try { window.localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {}
});
const page = await context.newPage();
await page.goto(`${base}/tools`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
await page.waitForTimeout(1500);
const card = page.locator('a[href="/tools/color-palette"]').first();
await card.scrollIntoViewIfNeeded().catch(() => {});
await page.waitForTimeout(600);
await card.hover().catch(() => {});
await page.waitForTimeout(1200);
await card.click().catch(() => {});
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await page.waitForTimeout(2500); // let the tool iframe boot
await page.waitForTimeout(1500);
await page.goBack({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1200);
const video = page.video();
await context.close();
if (video) copyFileSync(await video.path(), out);
await browser.close();
console.log('saved', out);
