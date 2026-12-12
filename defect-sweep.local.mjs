// Defect sweep: visit routes, report overflow/epoch-ms/broken imgs/console errors.
// usage: node defect-sweep.mjs <base> <out.json>
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const [base, out] = process.argv.slice(2);
const routes = [
	'/',
	'/about',
	'/portfolio',
	'/portfolio/aulymo-v03',
	'/tools',
	'/tools/blob',
	'/stack',
	'/activity',
	'/contact',
	'/now',
	'/links',
	'/keyboard',
	'/commission',
	'/design-system',
	'/projects/dotfiles',
];
const browser = await chromium.launch();
const results = {};
for (const route of routes) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	await context.addInitScript(() => {
		try {
			localStorage.setItem('my-web-2026:analytics-consent', 'denied');
		} catch {}
	});
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
	const failedImgs = [];
	page.on('response', (r) => {
		if (r.request().resourceType() === 'image' && r.status() >= 400)
			failedImgs.push(`${r.status()} ${r.url().slice(0, 120)}`);
	});
	try {
		await page.goto(base + route, { waitUntil: 'networkidle', timeout: 120000 });
		await page.evaluate(async () => {
			for (let y = 0; y < document.body.scrollHeight; y += 2000) {
				scrollTo(0, y);
				await new Promise((r) => setTimeout(r, 60));
			}
			scrollTo(0, 0);
		});
		const info = await page.evaluate(() => {
			const text = document.body.innerText;
			const epoch = text.match(/\b1[0-9]{12}\b/g) || [];
			const iso = text.match(/\b20[0-9]{2}-[01][0-9]-[0-9]{2}T[0-9:]+/g) || [];
			return {
				overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
				epochMs: [...new Set(epoch)].slice(0, 5),
				isoDates: [...new Set(iso)].slice(0, 5),
				brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
				headingCount: document.querySelectorAll('h1').length,
			};
		});
		results[route] = {
			...info,
			pageErrors: errors.slice(0, 3),
			failedImgs: failedImgs.slice(0, 5),
		};
	} catch (e) {
		results[route] = { fatal: String(e).slice(0, 200) };
	}
	await context.close();
}
await browser.close();
writeFileSync(out, JSON.stringify(results, null, 1));
console.log('done', out);
