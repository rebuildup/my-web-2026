import { chromium } from '@playwright/test';
const [base, route, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({
	viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
	recordVideo: { dir: '/Users/rebui/work/captures-1266/videos', size: { width: 1280, height: 800 } },
});
await context.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
const page = await context.newPage();
await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
const height = await Promise.race([page.evaluate(() => document.body.scrollHeight).catch(() => 30000), page.waitForTimeout(8000).then(() => 30000)]);
const wheels = Math.min(120, Math.ceil(height / 800));
for (let i = 0; i < wheels; i++) { await page.mouse.wheel(0, 800); await page.waitForTimeout(200); }
for (let i = 0; i < Math.ceil(height / 1600); i++) { await page.mouse.wheel(0, -1600); await page.waitForTimeout(90); }
await page.waitForTimeout(500);
const video = page.video(); if (video) await video.saveAs(out);
await context.close(); await browser.close();
console.log('saved', out);
