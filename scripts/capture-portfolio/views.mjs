#!/usr/bin/env node
/**
 * `/portfolio` view measurements (Issue #1556).
 *
 * Records what the four catalogue views actually render — the canvas
 * width, the composition, the pager and the overflow state at each
 * measured viewport — so the verification document
 * (`docs/verification/portfolio/views-1556.md`) is reproducible instead
 * of retyped, and so the next ticket that touches this surface has a
 * before/after to compare.
 *
 * The script is a MEASUREMENT, not a gate: it asserts nothing about
 * policy and exits 0 even when a value moved. The contract lives in
 * `tests/browser/portfolio/views.spec.ts` (the same properties, as
 * pass/fail); this file exists to produce the record.
 *
 * Status-only output: widths, counts, ratios and verdict strings. No
 * visitor data, no cookie value, no media URL.
 *
 * Usage:
 *   node scripts/capture-portfolio/views.mjs [baseUrl] [--out <path>]
 *
 * The default base is the local preview the e2e bootstrap serves; for
 * real media run it against `pnpm run dev:production-data` (read-only)
 * and say so in the document — the numbers in the record are only as
 * meaningful as the catalogue behind them.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { isLoopbackOrigin } from '../lib/runtime/measure/loopback.mjs';

const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const OUT = resolve(outIndex === -1 ? '.tmp/portfolio-views.json' : args[outIndex + 1]);
const BASE =
	args.find((arg, index) => !arg.startsWith('--') && index !== outIndex + 1) ??
	'http://127.0.0.1:3000';

// The record this script writes is quoted as THIS tree's measurement, so a
// non-loopback origin is refused instead of silently describing a
// deployment nobody in this session built (Issue #1619 owns the rule).
if (!isLoopbackOrigin(BASE)) {
	console.error(
		`capture-portfolio/views: refusing a non-loopback origin (${BASE}) — point it at a local preview`,
	);
	process.exit(2);
}

const VIEWS = ['all', 'development', 'video', 'design'];
const WIDTHS = [1280, 1440, 390];

/** The Home column each width resolves to (`sizes.page` capped by the gutters). */
const CANVAS = { 1280: 1024, 1440: 1024, 390: 358 };

const browser = await chromium.launch();
const record = { base: BASE, measuredAt: new Date().toISOString(), widths: {} };

try {
	for (const width of WIDTHS) {
		const page = await browser.newPage({ viewport: { width, height: 900 } });
		const perView = {};
		for (const view of VIEWS) {
			const response = await page.goto(`${BASE}/portfolio?view=${view}`, {
				waitUntil: 'networkidle',
			});
			await page.waitForTimeout(300);
			const gallery = page.locator(`[data-portfolio-view="${view}"]`).first();
			const box = await gallery.boundingBox();
			const columns = await gallery.evaluate((el) => {
				const style = getComputedStyle(el);
				return style.columnCount !== 'auto' && style.columnCount !== '1'
					? `${style.columnCount} (columns)`
					: `${style.gridTemplateColumns.split(' ').length} (grid)`;
			});
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			const height = await page.evaluate(() => document.documentElement.scrollHeight);
			const items = await gallery.evaluate((el) => el.children.length);
			const frames = await page
				.locator(`[data-portfolio-view="${view}"] figure`)
				.evaluateAll((els) =>
					els.slice(0, 6).map((el) => {
						const rect = el.getBoundingClientRect();
						return {
							width: Math.round(rect.width),
							height: Math.round(rect.height),
							ratio: Math.round((rect.height / rect.width) * 1000) / 1000,
						};
					}),
				);
			const pager = page.locator('nav[aria-label="ページ / Pages"]');
			const pagerBox = (await pager.count()) === 1 ? await pager.boundingBox() : null;
			perView[view] = {
				status: response?.status() ?? null,
				canvasWidth: Math.round(box?.width ?? 0),
				expectedCanvasWidth: CANVAS[width],
				columns,
				itemsOnPage: items,
				pageHeight: height,
				horizontalOverflow: overflow,
				realImages: await page.locator(`[data-portfolio-view="${view}"] figure img`).count(),
				missingPreviewLabels: await page
					.locator(`[data-portfolio-view="${view}"]`)
					.getByText('プレビュー未登録', { exact: true })
					.count(),
				frames,
				pager: pagerBox
					? {
							present: true,
							centre: Math.round(pagerBox.x + pagerBox.width / 2),
							currentPages: await pager.locator('[aria-current="page"]').count(),
						}
					: { present: false },
			};
		}
		record.widths[width] = perView;
		await page.close();
	}
	console.log(
		`portfolio-views: measured ${WIDTHS.length} widths x ${VIEWS.length} views at ${BASE}`,
	);
} finally {
	await browser.close();
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(record, null, '\t')}\n`);
console.log(`portfolio-views: wrote ${OUT}`);
