// Local evidence helper (untracked): records a scroll-through .webm.
// usage: node record-scroll.local.mjs <base> <route> <out.webm>
// Scroll is driven by real mouse.wheel events. GPU compositing flags are
// REQUIRED: without them the screencast saturates the software renderer
// and input dispatch stalls indefinitely on the heavy animated pages.
import { chromium } from '@playwright/test';
const [base, route, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({
	viewport: { width: 1440, height: 900 },
	recordVideo: { dir: '/Users/rebui/work/captures-1266/videos', size: { width: 1280, height: 800 } },
});
await context.addInitScript(() => {
	try { window.localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {}
});
const page = await context.newPage();
await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
const height = await Promise.race([
	page.evaluate(() => document.body.scrollHeight).catch(() => 30000),
	page.waitForTimeout(10000).then(() => 30000),
]);
const wheels = Math.min(160, Math.ceil(height / 750));
for (let i = 0; i < wheels; i++) {
	await page.mouse.wheel(0, 750);
	await page.waitForTimeout(260);
}
for (let i = 0; i < Math.ceil(height / 1500); i++) {
	await page.mouse.wheel(0, -1500);
	await page.waitForTimeout(110);
}
await page.waitForTimeout(700);
const video = page.video();
if (video) await video.saveAs(out);
await context.close();
await browser.close();
console.log('saved', out);
