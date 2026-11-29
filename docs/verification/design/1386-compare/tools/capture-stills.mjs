import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT = resolve('/Users/rebui/work/my-web-2026-1386/docs/verification/design/1386-compare');
mkdirSync(OUT, { recursive: true });
mkdirSync('/tmp/1386-video', { recursive: true });

const PROD = 'http://127.0.0.1:3110';
const DESIGN_DIR =
	'/Users/rebui/work/my-web-2026-1386/docs/verification/design/1379-spatial/poster-plate';

const browser = await chromium.launch();

async function scrollThrough(page) {
	await page.evaluate(async () => {
		const step = window.innerHeight * 0.8;
		for (let y = 0; y < document.body.scrollHeight; y += step) {
			window.scrollTo(0, y);
			await new Promise((r) => setTimeout(r, 120));
		}
		window.scrollTo(0, 0);
	});
	await page.waitForTimeout(600);
}

// ---- stills: production (desktop 1440 + mobile 390) ----
for (const [route, name] of [
	['/', 'home'],
	['/portfolio', 'portfolio'],
]) {
	for (const [vpName, viewport] of [
		['desktop', { width: 1440, height: 900 }],
		['mobile', { width: 390, height: 844 }],
	]) {
		const ctx = await browser.newContext({ viewport });
		const page = await ctx.newPage();
		await page.goto(`${PROD}${route}`, { waitUntil: 'networkidle', timeout: 120000 });
		await scrollThrough(page);
		await page.screenshot({ path: `${OUT}/${name}--prod--${vpName}.png`, fullPage: true });
		await ctx.close();
		console.log('prod', name, vpName);
	}
}

