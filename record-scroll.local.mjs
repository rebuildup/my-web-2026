// Local evidence helper: records a scroll-through .webm.
// usage: node record-scroll.local.mjs <base> <route> <out.webm>
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';
const [base, route, out] = process.argv.slice(2);
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
	viewport: { width: 1440, height: 900 },
	recordVideo: { dir: dirname(out), size: { width: 1440, height: 900 } },
});
await context.addInitScript(() => {
	try {
		window.localStorage.setItem('my-web-2026:analytics-consent', 'denied');
	} catch {}
});
const page = await context.newPage();
await page.goto(`${base}${route}`, { waitUntil: 'networkidle', timeout: 240000 });
await page.evaluate(async () => {
	const step = window.innerHeight * 0.8;
	for (let y = 0; y < document.body.scrollHeight; y += step) {
		window.scrollTo(0, y);
		await new Promise((r) => setTimeout(r, 350));
	}
	window.scrollTo(0, 0);
	await new Promise((r) => setTimeout(r, 800));
});
const video = page.video();
await context.close();
await browser.close();
if (video) await video.saveAs(out);
console.log('saved', out);
