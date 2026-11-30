import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Issue #1392 — wave-4 spatial evidence capture.
//
// For every public route that gained the spatial composition
// (stations / ticker / Melty traverse / reveals), record:
//   - <route>/prod--desktop.png  (1440px full page)
//   - <route>/prod--mobile.png   (390px full page)
//   - <route>/scroll-hover.webm  (1440px scroll sweep + hover pass)
//
// Run against `pnpm run dev:production-data` (MY_WEB_2026_DATA_SOURCE=
// production-readonly) so every still is drawn from the real
// production reads, never a fixture.

const OUT = resolve(new URL('..', import.meta.url).pathname);
const PROD = process.env.EVIDENCE_BASE_URL ?? 'http://127.0.0.1:3000';
const VIDEO_TMP = '/tmp/1392-video';
mkdirSync(VIDEO_TMP, { recursive: true });

const ROUTES = [
	['/about', 'about'],
	['/now', 'now'],
	['/stack', 'stack'],
	['/activity', 'activity'],
	['/tools', 'tools'],
	['/keyboard', 'keyboard'],
	['/projects/dotfiles', 'projects-dotfiles'],
	['/contact', 'contact'],
	['/links', 'links'],
	['/commission', 'commission'],
	['/design-system', 'design-system'],
];

const browser = await chromium.launch();

async function scrollThrough(page) {
	await page.evaluate(async () => {
		const step = window.innerHeight * 0.8;
		for (let y = 0; y < document.body.scrollHeight; y += step) {
			window.scrollTo(0, y);
			await new Promise((r) => setTimeout(r, 100));
		}
		window.scrollTo(0, 0);
	});
	await page.waitForTimeout(600);
}

// ---- stills: production (desktop 1440 + mobile 390) ----
for (const [route, name] of ROUTES) {
	const dir = resolve(OUT, name);
	mkdirSync(dir, { recursive: true });
	for (const [vpName, viewport] of [
		['desktop', { width: 1440, height: 900 }],
		['mobile', { width: 390, height: 844 }],
	]) {
		const ctx = await browser.newContext({ viewport });
		const page = await ctx.newPage();
		await page.goto(`${PROD}${route}`, { waitUntil: 'networkidle', timeout: 120000 });
		await scrollThrough(page);
		await page.screenshot({ path: `${dir}/prod--${vpName}.png`, fullPage: true });
		await ctx.close();
		console.log('still', name, vpName);
	}
}

// ---- videos: production scroll + hover (desktop) ----
for (const [route, name] of ROUTES) {
	const dir = resolve(OUT, name);
	mkdirSync(dir, { recursive: true });
	const ctx = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		recordVideo: { dir: VIDEO_TMP, size: { width: 1440, height: 900 } },
	});
	const page = await ctx.newPage();
	await page.goto(`${PROD}${route}`, { waitUntil: 'networkidle', timeout: 120000 });
	await page.waitForTimeout(1200);
	const height = await page.evaluate(() => document.body.scrollHeight);
	const steps = Math.min(28, Math.max(10, Math.floor(height / (900 * 0.9))));
	for (let i = 1; i <= steps; i++) {
		await page.evaluate((y) => window.scrollTo(0, y), (height * i) / steps);
		await page.waitForTimeout(320);
	}
	// hover pass: revisit the hero band and rest on a real link/card
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.waitForTimeout(500);
	const target = page.locator('main a[href], [data-spatial-section] a[href]').first();
	try {
		await target.hover({ timeout: 3000 });
		await page.waitForTimeout(1200);
	} catch {
		await page.mouse.move(700, 400);
		await page.waitForTimeout(800);
	}
	const video = page.video();
	await ctx.close();
	if (video) {
		const { copyFileSync } = await import('node:fs');
		copyFileSync(await video.path(), `${dir}/scroll-hover.webm`);
		console.log('video', name);
	}
}

await browser.close();
console.log('done');
