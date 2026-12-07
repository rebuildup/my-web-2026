#!/usr/bin/env node

/**
 * capture-github-profile-readme — Issue #1393 README-whole evidence
 * harness.
 *
 * What this does
 * ---------------
 * The per-surface motion harness
 * (`scripts/capture-github/profile-motion.mjs`) proves each SVG
 * animates in `<img>` embed state, but §29.5's review target is the
 * WHOLE README as a reader actually sees it: the real
 * `github.com/rebuildup` profile page, where every split image
 * travels GitHub -> Camo -> origin.
 *
 * This script:
 *
 * 1. Loads `https://github.com/rebuildup` in headless Chromium at
 *    desktop (1280px) and mobile (390px) viewports, each in light and
 *    dark `prefers-color-scheme` — the same `<picture>`/`<source>`
 *    selection GitHub performs for real readers.
 * 2. Writes full-page stills (`readme-<variant>.png`) as a
 *    scroll-stitch: viewport-height tiles captured while actually
 *    scrolling (so lazy images load and their entrance animations
 *    finish exactly as a real reader sees them), then composited
 *    vertically. `page.screenshot({fullPage:true})` is NOT used —
 *    it resizes the viewport to full height at capture time, which
 *    makes every lazy `<img>` enter the viewport at once and the
 *    SVG entrance animations restart, leaving the profile surfaces
 *    unrendered in the still (§29.7). After stitching, the ink
 *    ratio of each known profile-surface rect is measured and a
 *    blank surface fails the run — a still must never record
 *    "empty" as "finished".
 * 3. Captures timed viewport frames at the Profile section — the
 *    first frames hold the scroll position constant so pixel diffs
 *    isolate time-based animation from viewport shift, then a slow
 *    scroll reproduces the lazy-load trigger a real reader produces
 *    for each SVG's entrance animation — and composites them into
 *    `motion-<variant>-light-sheet.png` contact sheets.
 *
 * Usage
 * -----
 *   node scripts/capture-github/profile-readme.mjs [out-dir]
 *
 * `out-dir` defaults to `docs/verification/github-profile/v25-readme-whole`.
 * Timed frames are written under `<out-dir>/frames/` (kept out of git —
 * the contact sheets are the committed artefact).
 *
 * Safety
 * ------
 *   - Read-only against the public profile page; writes only under
 *     `out-dir`.
 *   - No credentials, no repo mutation, no deploy.
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const OUT = resolve(
	process.argv[2] ?? join(REPO_ROOT, 'docs', 'verification', 'github-profile', 'v25-readme-whole'),
);
const FRAMES = join(OUT, 'frames');
const TILES = join(OUT, 'tiles');
const URL = 'https://github.com/rebuildup';
mkdirSync(FRAMES, { recursive: true });
mkdirSync(TILES, { recursive: true });
// Invalidate any previous run's report up front: if this run fails
// part-way, a stale success report must not survive next to
// half-overwritten images.
rmSync(join(OUT, 'capture-report.json'), { force: true });

const VARIANTS = [
	{ name: 'desktop-light', width: 1280, height: 900, colorScheme: 'light' },
	{ name: 'desktop-dark', width: 1280, height: 900, colorScheme: 'dark' },
	{ name: 'mobile-light', width: 390, height: 844, colorScheme: 'light', isMobile: true },
	{ name: 'mobile-dark', width: 390, height: 844, colorScheme: 'dark', isMobile: true },
];

const browser = await chromium.launch();
const report = { url: URL, capturedAt: new Date().toISOString(), variants: {} };

for (const v of VARIANTS) {
	const ctx = await browser.newContext({
		viewport: { width: v.width, height: v.height },
		colorScheme: v.colorScheme,
		isMobile: v.isMobile ?? false,
		deviceScaleFactor: 2,
	});
	const page = await ctx.newPage();
	const resp = await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
	// GitHub inserts README images progressively — wait until the
	// count plateaus so the still and the report do not capture a
	// half-populated DOM (observed: 25 vs 45 images across runs).
	await page
		.waitForFunction(
			() => {
				const n = document.images.length;
				window.__imgCountHistory = [...(window.__imgCountHistory ?? []), n].slice(-4);
				const h = window.__imgCountHistory;
				return h.length === 4 && h.every((x) => x === n) && n > 0;
			},
			{ timeout: 20000, polling: 500 },
		)
		.catch(() => console.log(`  [warn] ${v.name}: image count did not plateau`));
	// wait for all images to settle
	await page
		.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), {
			timeout: 30000,
		})
		.catch(() => console.log(`  [warn] ${v.name}: some images did not settle`));
	await page.waitForTimeout(2500); // let above-fold entrance animations finish

	// Scroll-stitch still: capture viewport tiles while scrolling so
	// every lazy image loads and animates through the real reader
	// path, then composite. Also harvest the profile surfaces' DOM
	// rects (document coordinates, CSS px) for the post-stitch ink
	// check.
	const DSF = 2;
	const { scrollHeight, viewportH } = await page.evaluate(() => ({
		scrollHeight: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight),
		viewportH: window.innerHeight,
	}));
	const surfaces = new Map();
	const tileFiles = [];
	const harvestSurfaces = () =>
		page.evaluate(() => {
			const out = [];
			for (const img of document.images) {
				const m = img.src.match(/camo\.githubusercontent\.com\/[a-f0-9]+\/([a-f0-9]+)/);
				if (!m) continue;
				let path = '';
				try {
					const bytes = [];
					for (let i = 0; i + 1 < m[1].length; i += 2)
						bytes.push(Number.parseInt(m[1].slice(i, i + 2), 16));
					path = decodeURIComponent(String.fromCharCode(...bytes));
				} catch {
					continue;
				}
				const sm = path.match(/github-profile\/(identity|vitals|top-languages|activity-map)/);
				if (!sm) continue;
				const r = img.getBoundingClientRect();
				out.push({
					key: sm[1],
					left: r.left + window.scrollX,
					top: r.top + window.scrollY,
					width: r.width,
					height: r.height,
				});
			}
			return out;
		});
	let y = 0;
	let tileIndex = 0;
	for (;;) {
		await page.evaluate((yy) => window.scrollTo(0, yy), y);
		// Let lazy images in this band load and their entrance
		// animations finish — same settle budget for every tile so
		// before/after comparisons share one condition.
		await page.waitForTimeout(2000);
		for (const s of await harvestSurfaces()) {
			// Always overwrite: lazy content above a surface can shift
			// its document position between tiles, so the last settled
			// layout is the one the stitched still must be measured
			// against.
			surfaces.set(s.key, s);
		}
		const f = join(TILES, `tile-${v.name}-${String(tileIndex++).padStart(2, '0')}.png`);
		await page.screenshot({ path: f });
		tileFiles.push({ file: f, top: y });
		if (y + viewportH >= scrollHeight) break;
		y = Math.min(y + viewportH, scrollHeight - viewportH);
	}
	// Final harvest after the last settle: the rects used for the ink
	// check must reflect the finished layout, not an earlier tile.
	for (const s of await harvestSurfaces()) surfaces.set(s.key, s);
	// Composite tiles at device pixels: tile top = scrollY * DSF.
	const canvasH = Math.round(scrollHeight * DSF);
	const composites = [];
	for (const t of tileFiles) {
		composites.push({
			input: await sharp(t.file).png().toBuffer(),
			left: 0,
			top: Math.round(t.top * DSF),
		});
	}
	const file = join(OUT, `readme-${v.name}.png`);
	await sharp({
		create: {
			width: Math.round(v.width * DSF),
			height: canvasH,
			channels: 4,
			background: { r: 255, g: 255, b: 255, alpha: 1 },
		},
	})
		.composite(composites)
		.png()
		.toFile(file);

	// Ink check: every profile surface rect must contain rendered
	// content in the stitched still — a blank surface means the
	// capture failed, not that the page is empty.
	const surfaceInk = {};
	const { data: stillData, info: stillInfo } = await sharp(file)
		.raw()
		.toBuffer({ resolveWithObject: true });
	const stillW = stillInfo.width;
	for (const [key, s] of surfaces) {
		const x0 = Math.max(0, Math.round(s.left * DSF));
		const y0 = Math.max(0, Math.round(s.top * DSF));
		const rw = Math.min(Math.round(s.width * DSF), stillW - x0);
		const rh = Math.min(Math.round(s.height * DSF), canvasH - y0);
		if (rw <= 0 || rh <= 0) {
			surfaceInk[key] = { inkRatio: 0, error: 'rect outside canvas' };
			continue;
		}
		// Reference background = average of the four corner pixels just
		// inside the rect. Ink = pixels whose max per-channel distance
		// from that background exceeds the threshold. A blank surface
		// (entrance animations at opacity 0) shows only its uniform
		// background in BOTH themes — counting "dark pixels" as ink
		// would pass an empty dark surface, so theme-aware background
		// subtraction is required.
		const corner = [
			[x0 + 2, y0 + 2],
			[x0 + rw - 3, y0 + 2],
			[x0 + 2, y0 + rh - 3],
			[x0 + rw - 3, y0 + rh - 3],
		];
		const bg = [0, 0, 0];
		for (const [cx, cy] of corner) {
			const idx = (cy * stillW + cx) * stillInfo.channels;
			bg[0] += stillData[idx];
			bg[1] += stillData[idx + 1];
			bg[2] += stillData[idx + 2];
		}
		for (let i = 0; i < 3; i++) bg[i] = Math.round(bg[i] / corner.length);
		let ink = 0;
		let total = 0;
		for (let yy = y0; yy < y0 + rh; yy += 2) {
			for (let xx = x0; xx < x0 + rw; xx += 2) {
				const idx = (yy * stillW + xx) * stillInfo.channels;
				const d = Math.max(
					Math.abs(stillData[idx] - bg[0]),
					Math.abs(stillData[idx + 1] - bg[1]),
					Math.abs(stillData[idx + 2] - bg[2]),
				);
				if (d > 30) ink++;
				total++;
			}
		}
		surfaceInk[key] = { inkRatio: +(ink / total).toFixed(4), rect: s };
	}
	const blankSurfaces = Object.entries(surfaceInk).filter(([, v]) => v.inkRatio < 0.01);
	if (blankSurfaces.length > 0 || surfaces.size < 4) {
		await ctx.close();
		throw new Error(
			`${v.name}: still has blank/missing profile surfaces (found ${surfaces.size}/4, blank: ${blankSurfaces.map(([k]) => k).join(',') || 'none'}) — refusing to record an empty still as finished state`,
		);
	}
	const imgs = await page.evaluate(() =>
		[...document.images].map((i) => ({
			src: i.src.slice(0, 120),
			ok: i.complete && i.naturalWidth > 0,
		})),
	);
	report.variants[v.name] = {
		status: resp?.status(),
		images: imgs.length,
		broken: imgs.filter((i) => !i.ok),
		stillMethod: 'scroll-stitch',
		tiles: tileFiles.length,
		surfaceInk,
	};
	console.log(
		`${v.name}: status=${resp?.status()} imgs=${imgs.length} broken=${report.variants[v.name].broken.length} tiles=${tileFiles.length} surfaces=${surfaces.size}/4 inkMin=${Math.min(...Object.values(surfaceInk).map((x) => x.inkRatio))}`,
	);
	await ctx.close();
}

// Motion: timed frames on the two light variants while scrolling
// through the Profile section — the lazy-load trigger a real reader
// produces. Dark variants share the same SVGs (theme is a URL param),
// so light is sufficient for the motion record.
for (const v of VARIANTS.filter((x) => x.name.endsWith('light'))) {
	const ctx = await browser.newContext({
		viewport: { width: v.width, height: v.height },
		colorScheme: v.colorScheme,
		isMobile: v.isMobile ?? false,
		deviceScaleFactor: 1,
	});
	const page = await ctx.newPage();
	await ctx.clearCookies();
	await page.route('**/*', (route) => {
		const headers = { ...route.request().headers(), 'cache-control': 'no-cache' };
		route.continue({ headers });
	});
	await page.goto(URL, { waitUntil: 'commit', timeout: 60000 });
	await page.waitForFunction(() => document.images.length > 10, { timeout: 30000 }).catch(() => {});
	// Scroll to just above the Profile section so its lazy images enter
	// the load window and their SVG entrance animations start — this
	// mirrors a real reader scrolling the README. Do NOT force eager:
	// the point is to catch the animation as it actually plays.
	// The Profile h2 is the anchor for the whole motion sequence —
	// without it the scroll path cannot be reproduced, so fail loudly
	// instead of emitting frames that prove nothing.
	const profTop = await page
		.waitForFunction(
			() => {
				const h = [...document.querySelectorAll('h2')].find(
					(x) => x.textContent.trim() === 'Profile',
				);
				return h ? h.getBoundingClientRect().top + window.scrollY : null;
			},
			{ timeout: 30000 },
		)
		.then((h) => h.jsonValue())
		.catch(() => {
			throw new Error(`${v.name}: Profile heading not found — scroll path unverifiable`);
		});
	const startY = Math.max(0, profTop - 300);
	await page.evaluate((y) => window.scrollTo(0, y), startY);
	const frames = [];
	for (let i = 0; i < 18; i++) {
		await page.waitForTimeout(i === 0 ? 250 : 320);
		// Frames 0-5 hold the scroll position constant: any pixel diff
		// there is purely time-based (entrance animation), not a
		// viewport shift. Frames 6-17 then slow-scroll through the
		// section so every surface passes the viewport while its
		// entrance animation is still running.
		if (i >= 6) await page.evaluate((y) => window.scrollTo(0, y), startY + (i - 5) * 140);
		const f = join(FRAMES, `frame-${v.name}-${String(i).padStart(2, '0')}.png`);
		await page.screenshot({ path: f });
		frames.push(f);
	}
	// contact sheet
	const tiles = [];
	for (const f of frames) {
		const buf = await sharp(f).resize(640).png().toBuffer();
		tiles.push({ input: buf });
	}
	const cols = v.isMobile ? 2 : 4;
	const rows = Math.ceil(tiles.length / cols);
	const w = 640;
	const h = Math.round(640 * (v.height / v.width));
	const composites = [];
	for (let i = 0; i < tiles.length; i++) {
		composites.push({
			input: tiles[i].input,
			left: (i % cols) * w,
			top: Math.floor(i / cols) * h,
		});
	}
	await sharp({
		create: { width: cols * w, height: rows * h, channels: 3, background: { r: 24, g: 24, b: 28 } },
	})
		.composite(composites)
		.png()
		.toFile(join(OUT, `motion-${v.name}-sheet.png`));
	console.log(`${v.name} motion: ${frames.length} frames -> sheet`);
	await ctx.close();
}

await browser.close();
writeFileSync(join(OUT, 'capture-report.json'), JSON.stringify(report, null, 2));
console.log('done ->', OUT);
