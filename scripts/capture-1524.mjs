#!/usr/bin/env node
/**
 * capture-1524-route-surfaces — Issue #1524 (DS unification of
 * `/contact`, `/commission`, `/links`) Proof 1 + 2.
 *
 * Status-only assertion harness for the three route surfaces. Unlike
 * `capture-ds4.mjs` (which mounts a throwaway chrome harness), this
 * script drives the REAL routes — the pages must be served the way a
 * visitor sees them, so the measurement is taken against a running
 * server (`pnpm run dev`, or `pnpm run build && pnpm run preview` for
 * the production shape):
 *
 *   node scripts/capture-1524.mjs --base-url=http://127.0.0.1:5199 \
 *     [--label=before|after] [--out=dir]
 *
 * Per route × viewport × appearance it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element — the
 *     no-horizontal-overflow contract (the reading measure is
 *     `Container` default, 800 px, so a single over-long URL segment
 *     must wrap at a `<wbr>`, never push the page wide);
 *   - the channel / link rows render (a non-empty body check — a
 *     blank frame fails the capture instead of being committed).
 *
 * Full-page screenshots and the raw observations JSON are written to
 * the output dir (default `.tmp/1524-route-surfaces/<label>/`). The
 * script exits 1 when any assertion fails; the JSON is still written
 * so the failed run keeps its evidence.
 *
 * Read-only against the server: GETs public pages only, touches no
 * secret and no binding, records no content strings.
 */
const { chromium } = await import('@playwright/test');
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
let label = 'after';
let baseUrl = 'http://127.0.0.1:4173';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--base-url=')) baseUrl = arg.slice('--base-url='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = resolve(outDir ?? `.tmp/1524-route-surfaces/${label}`);
mkdirSync(OUT_DIR, { recursive: true });

const ROUTES = ['contact', 'commission', 'links'];
const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 900 },
	{ name: 'mobile-375', width: 375, height: 812 },
	{ name: 'mobile-390', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'];

const observations = [];
let failures = 0;

const browser = await chromium.launch();
for (const viewport of VIEWPORTS) {
	for (const colorScheme of SCHEMES) {
		const context = await browser.newContext({
			viewport: { width: viewport.width, height: viewport.height },
			colorScheme,
			deviceScaleFactor: 2,
		});
		const page = await context.newPage();
		for (const route of ROUTES) {
			const name = `${route}-${viewport.name}-${colorScheme}`;
			await page.goto(`${baseUrl}/${route}`, { waitUntil: 'networkidle' });
			// The route renders through the loader; a frame that fails
			// to draw its body is a broken page, not an empty one.
			await page.waitForSelector('main *', { timeout: 10_000 });
			await page.waitForTimeout(400);
			const m = await page.evaluate(() => ({
				scrollWidth: document.documentElement.scrollWidth,
				clientWidth: document.documentElement.clientWidth,
			}));
			const overflow = m.scrollWidth > m.clientWidth;
			observations.push({
				route,
				viewport: viewport.name,
				colorScheme,
				...m,
				overflow,
			});
			if (overflow) failures += 1;
			console.log(`${name} ${m.scrollWidth}/${m.clientWidth}${overflow ? ' OVERFLOW' : ' ok'}`);
			await page.screenshot({
				path: `${OUT_DIR}/${name}.png`,
				fullPage: true,
			});
		}
		await context.close();
	}
}
await browser.close();

writeFileSync(
	`${OUT_DIR}/route-surface-observations.json`,
	`${JSON.stringify(observations, null, '\t')}\n`,
);
if (failures > 0) {
	console.error(`capture-1524: ${failures} assertion(s) failed`);
	process.exit(1);
}
console.log('capture-1524: all route surfaces pass');
