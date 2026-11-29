#!/usr/bin/env node
/**
 * capture-proposals-1364 — capture the Issue #1364 art-direction
 * proposal surfaces into `docs/verification/design/1364-proposals/`.
 *
 * What this captures
 * ------------------
 * Every proposal × surface pair renders REAL production data through
 * the dev server (`MY_WEB_2026_DATA_SOURCE=production-readonly`), so
 * the stills and videos the owner compares are the actual candidates,
 * not drawings of them:
 *
 *   proposals: exhibition | kinetic | atlas   (src/routes/proposals/-data.ts)
 *   surfaces:  `/proposals/<slug>` (home) and `/proposals/<slug>/portfolio`
 *
 * Per surface:
 *   - `desktop-1440-light.png` / `desktop-1440-dark.png` — viewport
 *     stills at the top of the page.
 *   - `desktop-1440-light-full.webp` — full-page still (split into
 *     `--partN` above the WebP 16383px side cap, like the 928-home
 *     captures).
 *   - `mobile-390-light.png` / `mobile-390-dark.png` — viewport stills.
 *   - `mobile-390-light-full.webp` — full-page still.
 *   - `desktop-1440-reduced-motion-full.webp` — full-page still under
 *     `prefers-reduced-motion: reduce`; every Reveal must already be
 *     visible (the resting document IS the complete document).
 *   - `desktop-1440-light.webm` — Playwright `recordVideo` of a slow
 *     scroll through the whole page, so scroll-linked drift and IO
 *     reveals are visible to the reviewer.
 *
 * Before every still the page is scrolled through once so lazy media
 * and IO-armed reveals settle into their final state; the scroll-back
 * returns to the top for the viewport captures.
 *
 * Usage:
 *   node scripts/capture-proposals-1364.mjs [--base http://localhost:3070]
 *       [--out docs/verification/design/1364-proposals] [--only <slug>[/<surface>]]
 *
 * Requires the dev server to be running (see PR body for the exact
 * `MY_WEB_2026_DATA_SOURCE=production-readonly` command).
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

const args = process.argv.slice(2);
function argValue(flag, fallback) {
	const i = args.indexOf(flag);
	return i >= 0 ? args[i + 1] : fallback;
}
const BASE = argValue('--base', process.env.PROPOSALS_BASE_URL ?? 'http://localhost:3070');
const OUT_DIR = resolve(REPO_ROOT, argValue('--out', 'docs/verification/design/1364-proposals'));
const ONLY = argValue('--only', null);
// `--phase reduced` recaptures only the reduced-motion stills — used
// to refresh evidence after a motion-contract fix without redoing
// the whole matrix.
const PHASE = argValue('--phase', 'all');

const PROPOSALS = ['exhibition', 'kinetic', 'atlas'];
const SURFACES = [
	{ id: 'home', path: (slug) => `/proposals/${slug}` },
	{ id: 'portfolio', path: (slug) => `/proposals/${slug}/portfolio` },
];

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const PART_PX = 12_000; // WebP side cap, same split as capture-home-928

mkdirSync(OUT_DIR, { recursive: true });

/** Scroll the full document in steps so lazy media + IO reveals fire. */
async function scrollThrough(page) {
	await page.evaluate(async () => {
		const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
		const top = () => window.scrollTo(0, 0);
		for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
			window.scrollTo(0, y);
			await new Promise((r) => setTimeout(r, 120));
		}
		top();
		await new Promise((r) => setTimeout(r, 300));
	});
	// Wait for every <img> to finish loading (bounded — a hung media
	// URL must not stall the whole capture). The scroll-through above
	// already pulled lazy media into view, so `complete` is the check.
	await page
		.waitForFunction(() => [...document.images].every((img) => img.complete), {
			timeout: 10_000,
		})
		.catch(() => {});
}

/** Full-page screenshot → webp parts under OUT_DIR/<name>.webp. */
async function fullPageWebp(page, name) {
	const png = await page.screenshot({ fullPage: true, timeout: 180_000 });
	const meta = await sharp(png).metadata();
	const height = meta.height ?? 0;
	const parts = Math.max(1, Math.ceil(height / PART_PX));
	for (let i = 0; i < parts; i += 1) {
		const suffix = parts > 1 ? `--part${i + 1}` : '';
		const out = resolve(OUT_DIR, `${name}${suffix}.webp`);
		let pipe = sharp(png);
		if (parts > 1) {
			pipe = pipe.extract({
				left: 0,
				top: i * PART_PX,
				width: meta.width ?? 1,
				height: Math.min(PART_PX, height - i * PART_PX),
			});
		}
		await pipe.webp({ quality: 82 }).toFile(out);
	}
	return { parts, height };
}

async function captureStill(page, url, file, { fullPage = false, navigate = true } = {}) {
	if (navigate) {
		const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
		if (!response || response.status() !== 200) {
			throw new Error(`GET ${url} -> ${response?.status()}`);
		}
		await scrollThrough(page);
	}
	if (fullPage) {
		return fullPageWebp(page, file.replace(/\.png$/, ''));
	}
	await page.screenshot({ path: resolve(OUT_DIR, `${file}.png`), timeout: 60_000 });
	return { parts: 1 };
}

async function captureVideo(browser, slug, surfaceId, url) {
	const videoDir = resolve(OUT_DIR, '.video-tmp');
	mkdirSync(videoDir, { recursive: true });
	const context = await browser.newContext({
		viewport: DESKTOP,
		deviceScaleFactor: 1,
		recordVideo: { dir: videoDir, size: DESKTOP },
	});
	const page = await context.newPage();
	const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 120_000 });
	if (!response || response.status() !== 200) {
		throw new Error(`GET ${url} -> ${response?.status()}`);
	}
	// Slow, even scroll so drift + reveals read on playback.
	await page.evaluate(async () => {
		const step = Math.max(160, Math.floor(window.innerHeight * 0.6));
		const max = document.documentElement.scrollHeight;
		for (let y = 0; y <= max; y += step) {
			window.scrollTo(0, y);
			await new Promise((r) => setTimeout(r, 350));
		}
	});
	await page.waitForTimeout(800);
	const video = page.video();
	await context.close();
	if (video) {
		const tmp = await video.path();
		renameSync(tmp, resolve(OUT_DIR, `${slug}--${surfaceId}--desktop-1440-light.webm`));
	}
}

const browser = await chromium.launch();
const manifestPath = resolve(OUT_DIR, 'manifest.json');
// Merge into any existing manifest so `--only` runs accumulate.
const manifest = existsSync(manifestPath)
	? JSON.parse(readFileSync(manifestPath, 'utf8')).surfaces
	: {};
try {
	for (const slug of PROPOSALS) {
		for (const surface of SURFACES) {
			const key = `${slug}/${surface.id}`;
			if (ONLY && key !== ONLY && `${slug}` !== ONLY) continue;
			const reducedOnly = PHASE === 'reduced';
			const url = `${BASE}${surface.path(slug)}`;
			const prefix = `${slug}--${surface.id}`;
			manifest[key] ??= { url, captures: [] };
			console.log(`[capture] ${key} — ${url}`);

			if (!reducedOnly) {
				// Desktop light — viewport + full page.
				{
					const ctx = await browser.newContext({
						viewport: DESKTOP,
						colorScheme: 'light',
						deviceScaleFactor: 2,
					});
					const page = await ctx.newPage();
					await captureStill(page, url, `${prefix}--desktop-1440-light`);
					const full = await captureStill(page, url, `${prefix}--desktop-1440-light-full`, {
						fullPage: true,
						navigate: false,
					});
					manifest[key].captures.push(
						'desktop-1440-light.png',
						`desktop-1440-light-full.webp×${full.parts}`,
					);
					await ctx.close();
				}

				// Desktop dark — viewport still.
				{
					const ctx = await browser.newContext({
						viewport: DESKTOP,
						colorScheme: 'dark',
						deviceScaleFactor: 2,
					});
					const page = await ctx.newPage();
					await captureStill(page, url, `${prefix}--desktop-1440-dark`);
					manifest[key].captures.push('desktop-1440-dark.png');
					await ctx.close();
				}

				// Mobile light + dark — viewport stills.
				for (const scheme of ['light', 'dark']) {
					const ctx = await browser.newContext({
						viewport: MOBILE,
						colorScheme: scheme,
						deviceScaleFactor: 2,
						isMobile: true,
						hasTouch: true,
					});
					const page = await ctx.newPage();
					await captureStill(page, url, `${prefix}--mobile-390-${scheme}`);
					manifest[key].captures.push(`mobile-390-${scheme}.png`);
					await ctx.close();
				}

				// Mobile light full page.
				{
					const ctx = await browser.newContext({
						viewport: MOBILE,
						colorScheme: 'light',
						deviceScaleFactor: 2,
						isMobile: true,
						hasTouch: true,
					});
					const page = await ctx.newPage();
					const full = await captureStill(page, url, `${prefix}--mobile-390-light-full`, {
						fullPage: true,
					});
					manifest[key].captures.push(`mobile-390-light-full.webp×${full.parts}`);
					await ctx.close();
				}
			}

			// Reduced motion — full page must be complete at rest.
			{
				const ctx = await browser.newContext({
					viewport: DESKTOP,
					colorScheme: 'light',
					deviceScaleFactor: 2,
					reducedMotion: 'reduce',
				});
				const page = await ctx.newPage();
				const full = await captureStill(page, url, `${prefix}--desktop-1440-reduced-motion-full`, {
					fullPage: true,
				});
				if (reducedOnly) {
					manifest[key].captures = manifest[key].captures.filter(
						(c) => !c.startsWith('desktop-1440-reduced-motion'),
					);
				}
				manifest[key].captures.push(`desktop-1440-reduced-motion-full.webp×${full.parts}`);
				await ctx.close();
			}

			if (!reducedOnly) {
				// Scroll video.
				await captureVideo(browser, slug, surface.id, url);
				manifest[key].captures.push('desktop-1440-light.webm');
			}
		}
	}
} finally {
	await browser.close();
}

writeFileSync(
	manifestPath,
	`${JSON.stringify({ base: BASE, capturedAt: new Date().toISOString(), surfaces: manifest }, null, 2)}\n`,
);
console.log(`[capture] done — ${Object.keys(manifest).length} surface(s) → ${OUT_DIR}`);
