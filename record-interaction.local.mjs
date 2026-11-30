// Local evidence helper (untracked): records a portfolio interaction clip —
// hover a card, open the detail, scroll, navigate back. Issue #1266.
// usage: node record-interaction.local.mjs <base> <listRoute> <detailRoute> <out.webm> [mobile]
import { chromium } from '@playwright/test';
import { copyFileSync } from 'node:fs';
const [base, listRoute, detailRoute, out, viewportName] = process.argv.slice(2);
const VIEWPORTS = {
	desktop: { width: 1440, height: 900 },
	mobile: { width: 390, height: 844 },
};
const vp = VIEWPORTS[viewportName] ?? VIEWPORTS.desktop;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({
	viewport: vp,
	recordVideo: {
		dir: '/Users/rebui/work/captures-1266/videos',
		size: vp.width > vp.height ? { width: 1280, height: 800 } : { width: 390, height: 844 },
	},
});
await context.addInitScript(() => {
	try { window.localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {}
});
const page = await context.newPage();
await page.goto(`${base}${listRoute}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
await page.waitForTimeout(1500);
// hover the first project card link, then click through to the detail
const card = page.locator('a[href^="/portfolio/"]').first();
await card.scrollIntoViewIfNeeded().catch(() => {});
await page.waitForTimeout(600);
await card.hover().catch(() => {});
await page.waitForTimeout(1400);
await card.click().catch(() => {});
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
await page.waitForTimeout(1200);
// scroll the detail a little
for (let i = 0; i < 6; i++) {
	await page.mouse.wheel(0, 600);
	await page.waitForTimeout(500);
}
await page.waitForTimeout(800);
// navigate back
await page.goBack({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1200);
const video = page.video();
await context.close();
if (video) copyFileSync(await video.path(), out);
await browser.close();
console.log('saved', out);
