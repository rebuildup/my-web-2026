// Local evidence helper (untracked): records a scroll-through .webm.
// usage: node record-scroll.local.mjs <base> <route> <out.webm>
// Scroll is driven by real mouse.wheel events. GPU compositing flags are
// REQUIRED: without them the screencast saturates the software renderer
// and input dispatch stalls indefinitely on the heavy animated pages.
import { chromium } from '@playwright/test';
const [base, route, out, viewportName] = process.argv.slice(2);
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
await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
const height = await Promise.race([
	page.evaluate(() => document.body.scrollHeight).catch(() => 30000),
	page.waitForTimeout(10000).then(() => 30000),
]);
console.log('scrollHeight', height);
await page.mouse.move(Math.floor(vp.width / 2), Math.floor(vp.height / 2));
const wheels = Math.min(160, Math.ceil(height / 750));
for (let i = 0; i < wheels; i++) {
	await page.mouse.wheel(0, 750);
	await page.waitForTimeout(650);
}
for (let i = 0; i < Math.ceil(height / 1500); i++) {
	await page.mouse.wheel(0, -1500);
	await page.waitForTimeout(320);
}
await page.waitForTimeout(700);
const video = page.video();
// saveAs() can hang indefinitely on long recordings; closing the
// context finalises the file, then video.path() exposes it directly.
await context.close();
if (video) {
	const { copyFileSync } = await import('node:fs');
	copyFileSync(await video.path(), out);
}
await browser.close();
console.log('saved', out);
