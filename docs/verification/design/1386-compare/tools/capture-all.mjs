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

// ---- stills: design study (desktop 1440) ----
for (const [name, file] of [
	['home', 'home.html'],
	['portfolio', 'portfolio.html'],
]) {
	const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const page = await ctx.newPage();
	await page.goto(`file://${DESIGN_DIR}/${file}`, { waitUntil: 'networkidle' });
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(800);
	await page.screenshot({ path: `${OUT}/${name}--design--desktop.png`, fullPage: true });
	await ctx.close();
	console.log('design', name);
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

// ---- videos: production scroll + hover (desktop) ----
for (const [route, name] of [
	['/', 'home'],
	['/portfolio', 'portfolio'],
]) {
	const ctx = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		recordVideo: { dir: '/tmp/1386-video', size: { width: 1440, height: 900 } },
	});
	const page = await ctx.newPage();
	await page.goto(`${PROD}${route}`, { waitUntil: 'networkidle', timeout: 120000 });
	await page.waitForTimeout(1200);
	const height = await page.evaluate(() => document.body.scrollHeight);
	const steps = 24;
	for (let i = 1; i <= steps; i++) {
		await page.evaluate((y) => window.scrollTo(0, y), (height * i) / steps);
		await page.waitForTimeout(350);
	}
	// hover pass: move across a work plate / card near the top again
	await page.evaluate((y) => window.scrollTo(0, y), height * 0.35);
	await page.waitForTimeout(400);
	const plate = page.locator('a[href^="/portfolio/"], article a, [data-work] a').first();
	try {
		await plate.hover({ timeout: 3000 });
		await page.waitForTimeout(1200);
	} catch {
		await page.mouse.move(700, 400);
		await page.waitForTimeout(800);
	}
	await ctx.close();
	console.log('video', name);
}

await browser.close();
console.log('done');
