// Issue #1391 evidence capture — implementation stills for the
// poster-plate fidelity pass. Mirrors the 1386-compare contract:
// full-page screenshots at 1440×900 and 390×844 after a full scroll
// (so every SpatialReveal lands in its final state), plus a second
// pass with `?static=1`-equivalent settling already handled by the
// reveal system's scroll pass.
//
// Usage: node docs/verification/design/1391-fidelity/tools/capture-impl.mjs
// Requires the dev server on :3120 (MY_WEB_2026_DATA_SOURCE=production-readonly).

import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '..');
mkdirSync(OUT, { recursive: true });

const BASE = process.env.CAPTURE_BASE ?? 'http://localhost:3120';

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
		await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 120000 });
		await scrollThrough(page);
		await page.screenshot({ path: `${OUT}/${name}--impl--${vpName}.png`, fullPage: true });
		await ctx.close();
		console.log('impl', name, vpName);
	}
}

await browser.close();
console.log('done →', OUT);
