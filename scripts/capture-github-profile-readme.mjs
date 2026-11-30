#!/usr/bin/env node

/**
 * capture-github-profile-readme — Issue #1393 README-whole evidence
 * harness.
 *
 * What this does
 * ---------------
 * The per-surface motion harness
 * (`scripts/capture-github-profile-motion.mjs`) proves each SVG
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
 * 2. Writes full-page stills (`readme-<variant>.png`) after all 45
 *    images settle, and records per-variant image counts / broken
 *    images in `capture-report.json`.
 * 3. Captures timed viewport frames at the Profile section — the
 *    first frames hold the scroll position constant so pixel diffs
 *    isolate time-based animation from viewport shift, then a slow
 *    scroll reproduces the lazy-load trigger a real reader produces
 *    for each SVG's entrance animation — and composites them into
 *    `motion-<variant>-light-sheet.png` contact sheets.
 *
 * Usage
 * -----
 *   node scripts/capture-github-profile-readme.mjs [out-dir]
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

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(
	process.argv[2] ?? join(REPO_ROOT, 'docs', 'verification', 'github-profile', 'v25-readme-whole'),
);
const FRAMES = join(OUT, 'frames');
const URL = 'https://github.com/rebuildup';
mkdirSync(FRAMES, { recursive: true });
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
	await page.waitForTimeout(2500); // let entrance animations finish for the still
	const file = join(OUT, `readme-${v.name}.png`);
	await page.screenshot({ path: file, fullPage: true });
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
	};
	console.log(
		`${v.name}: status=${resp?.status()} imgs=${imgs.length} broken=${report.variants[v.name].broken.length}`,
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
