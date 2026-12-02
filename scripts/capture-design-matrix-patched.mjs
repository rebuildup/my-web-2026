#!/usr/bin/env node

/**
 * capture-design-matrix — the rendered-screen half of the UI visual
 * review (Issue #1110, ADR-0022 §5.2, docs/runbook/ui-visual-review.md).
 *
 * What this captures
 * ------------------
 * Every declared route at the review matrix:
 *
 *   viewport   desktop 1440×900 / mobile 390×844
 *   appearance light / dark   (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *   motion     `reducedMotion: 'reduce'` (matches the a11y capture
 *              convention; the page must be judged without animation)
 *
 * Output is FULL-PAGE PNG under `.tmp/design-matrix/` (gitignored):
 * PNG, not WebP, because `measure-chromatic-share.mjs` decodes the
 * same bytes the review looks at — a lossy intermediate would make the
 * chromatic-share observation a measurement of the encoder, not of
 * the page. Pages taller than 16 000 px are split into `--partN`
 * tiles like the `887-current` captures.
 *
 * Usage:
 *   node scripts/capture-design-matrix.mjs [base-url] [--routes=/,/about,…] [--out=dir] [--ready-timeout=<seconds>]
 *
 * Requires a running server (default http://127.0.0.1:3000 — `pnpm run dev`).
 * Before the first capture the script waits for the READINESS contract —
 * `GET /api/v1/health` answering 200 (`waitForDevServer` in
 * `scripts/dev-doctor.mjs`, Issue #1317) — because "vite printed ready"
 * is not readiness: under load the SSR worker can take minutes, and a
 * stale `workerd` child makes every request hang with 0 bytes. A server
 * that never becomes ready fails HERE with a named cause (and a pointer
 * to `pnpm dev:doctor`) instead of inside a Playwright `page.goto`
 * timeout.
 * Read-only against the origin: GET requests only, no mutation, no
 * secret, no binding value is touched or printed.
 *
 * Exit: 0 every capture succeeded / 1 at least one route failed /
 * 2 usage error.
 */

import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { waitForDevServer } from './dev-doctor.mjs';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** The review matrix's route set — the runbook's "対象 route" list. */
export const DEFAULT_ROUTES = [
	'/',
	'/about',
	'/portfolio',
	'/tools',
	'/stack',
	'/activity',
	'/contact',
	'/now',
];

export const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'mobile', width: 390, height: 844 },
];

export const SCHEMES = ['light', 'dark'];

/** PNG part height — same 16 000 px tile the 887 captures used. */
const PART_HEIGHT = 16_000;

function parseArgs(argv) {
	const positional = [];
	const options = { routes: null, out: null, readyTimeoutMs: 600_000 };
	// pnpm forwards its own `--` separator; drop exactly one leading one.
	const args = argv[0] === '--' ? argv.slice(1) : argv;
	for (const arg of args) {
		if (arg.startsWith('--routes=')) options.routes = arg.slice('--routes='.length);
		else if (arg.startsWith('--out=')) options.out = arg.slice('--out='.length);
		else if (arg.startsWith('--ready-timeout=')) {
			const seconds = Number(arg.slice('--ready-timeout='.length));
			if (!Number.isFinite(seconds) || seconds <= 0) {
				throw new Error(`--ready-timeout expects seconds > 0 (got ${arg})`);
			}
			options.readyTimeoutMs = seconds * 1000;
		} else if (arg.startsWith('--')) throw new Error(`unknown option: ${arg}`);
		else positional.push(arg);
	}
	return { base: positional[0] ?? 'http://127.0.0.1:3000', ...options };
}

/** `/` → `index`, `/portfolio/$slug`-style segments stay readable. */
export function slugForRoute(route) {
	const trimmed = route.replace(/^\/+|\/+$/g, '');
	if (trimmed === '') return 'index';
	return trimmed.replaceAll('/', '-').replaceAll('$', 'dollar-');
}

/**
 * Scroll the document end-to-end so every `loading="lazy"` asset enters
 * the load threshold, then wait until each `<img>` has decoded. Without
 * this pass a full-page screenshot can be taken while below-fold media
 * is still an empty box — the review then reports "missing image"
 * defects that no visitor ever sees (Issue #1280: the #1266 agy run
 * flagged the page-view counter digits and blank portfolio thumbnails,
 * both lazy assets photographed before decode).
 */
async function settleLazyAssets(page) {
	await page.evaluate(async () => {
		const step = Math.max(window.innerHeight, 400);
		const height = document.documentElement.scrollHeight;
		for (let y = 0; y < height; y += step) {
			window.scrollTo(0, y);
			await new Promise((resolve) => setTimeout(resolve, 50));
		}
		window.scrollTo(0, 0);
		// decode() has no timeout of its own: an image whose decode
		// promise never settles would hang the evaluate forever
		// (observed on /design-system, ~50k px). Race it against a
		// bounded wait — undecoded stragglers are caught by the
		// screenshot itself, not by blocking the capture.
		await Promise.race([
			Promise.all(
				[...document.images].map((img) =>
					img.decode ? img.decode().catch(() => undefined) : Promise.resolve(),
				),
			),
			new Promise((resolve) => setTimeout(resolve, 30_000)),
		]);
	});
}

async function captureCondition(browser, base, route, viewport, scheme, outDir) {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: scheme,
		reducedMotion: 'reduce',
		deviceScaleFactor: 2,
	});
	// Design review judges the settled page: seed a `denied` analytics
	// consent (the privacy-conservative answer) so the first-visit
	// consent surface does not cover the composition under review.
	// The storage key is the contract in
	// `src/editorial/analytics/consent.ts` (`ANALYTICS_CONSENT_STORAGE_KEY`).
	await context.addInitScript(() => {
		try {
			window.localStorage.setItem('my-web-2026:analytics-consent', 'denied');
		} catch {
			// storage unavailable — the banner stays, same as a real visitor
		}
	});
	const page = await context.newPage();
	try {
		const url = `${base}${route === '/' ? '/' : route}`;
		// Issue #1317: 240 s — under machine load the dev server's "ready in"
		// alone was observed at 100–600 s during the #1266 redesign program,
		// and `networkidle` waits on every in-flight request, not just TTFB.
		const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 240_000 });
		const status = response?.status() ?? 0;
		if (status !== 200) {
			return { route, viewport: viewport.name, scheme, status, error: `GET ${route} -> ${status}` };
		}
		// Hard cap on the settle pass: a wedged evaluate must not stall
		// the whole matrix run (observed hanging >20min on /design-system).
		await Promise.race([
			settleLazyAssets(page),
			new Promise((resolve) => setTimeout(resolve, 120_000)),
		]);
		// 180 s: tall pages at deviceScaleFactor 2 produce very large PNGs;
		// the 30 s Playwright default timed out on the #1266 captures.
		const png = await page.screenshot({ fullPage: true, timeout: 300_000 });
		const meta = await sharp(png).metadata();
		const height = meta.height ?? 0;
		const width = meta.width ?? 1;
		const parts = Math.max(1, Math.ceil(height / PART_HEIGHT));
		const stem = `${slugForRoute(route)}--${viewport.name}-${scheme}`;
		for (let i = 0; i < parts; i += 1) {
			const suffix = parts > 1 ? `--part${i + 1}` : '';
			const out = resolve(outDir, `${stem}${suffix}.png`);
			let pipe = sharp(png);
			if (parts > 1) {
				pipe = pipe.extract({
					left: 0,
					top: i * PART_HEIGHT,
					width,
					height: Math.min(PART_HEIGHT, height - i * PART_HEIGHT),
				});
			}
			await pipe.png().toFile(out);
		}
		return { route, viewport: viewport.name, scheme, status, parts, height, width };
	} catch (error) {
		// A hung/failed navigation or screenshot is ONE route's failure,
		// not the whole matrix's — record it and keep capturing the rest
		// (previously a Playwright timeout rejected the run outright and
		// every later route was lost).
		return {
			route,
			viewport: viewport.name,
			scheme,
			status: 0,
			error: `${route}: ${error instanceof Error ? error.message : String(error)}`,
		};
	} finally {
		await context.close();
	}
}

async function main() {
	let args;
	try {
		args = parseArgs(process.argv.slice(2));
	} catch (error) {
		process.stderr.write(`[capture-design-matrix] ${error.message}\n`);
		return 2;
	}
	const routes = args.routes
		? args.routes.split(',').map((r) => (r.startsWith('/') ? r : `/${r}`))
		: DEFAULT_ROUTES;
	const outDir = resolve(REPO_ROOT, args.out ?? '.tmp/design-matrix');
	mkdirSync(outDir, { recursive: true });

	// Pre-flight readiness (Issue #1317): wait for SSR to actually answer
	// `/api/v1/health` before spending a browser on it. On timeout, name
	// the failure mode and point at the doctor instead of surfacing as a
	// Playwright navigation timeout minutes later.
	const ready = await waitForDevServer(args.base, { timeoutMs: args.readyTimeoutMs });
	if (!ready.ready) {
		const last = ready.last;
		const detail =
			last?.kind === 'timeout'
				? 'the port accepts connections but never answers — likely a stale `workerd` child from a previous dev server'
				: last?.kind === 'refused'
					? 'nothing is listening — the dev server is not running'
					: `last probe: ${last?.kind ?? 'none'}${last?.status ? ` HTTP ${last.status}` : ''}`;
		process.stderr.write(
			`[capture-design-matrix] FAIL: ${args.base} did not become ready within ${args.readyTimeoutMs / 1000}s (${ready.attempts} probe(s)) — ${detail}. Run \`pnpm dev:doctor\` for the failure-mode diagnosis.\n`,
		);
		return 1;
	}
	process.stdout.write(
		`[capture-design-matrix] ${args.base} ready after ${ready.attempts} probe(s)\n`,
	);

	const browser = await chromium.launch();
	const results = [];
	try {
		for (const route of routes) {
			for (const viewport of VIEWPORTS) {
				for (const scheme of SCHEMES) {
					const result = await captureCondition(
						browser,
						args.base,
						route,
						viewport,
						scheme,
						outDir,
					);
					results.push(result);
					const label = `${route} ${viewport.name} ${scheme}`;
					if (result.error) {
						process.stderr.write(`[capture-design-matrix] FAIL ${label}: ${result.error}\n`);
					} else {
						process.stdout.write(
							`[capture-design-matrix] ${label}: ${result.status}, ${result.parts} part(s), ${result.height}px\n`,
						);
					}
				}
			}
		}
	} finally {
		await browser.close();
	}

	const failures = results.filter((r) => r.error);
	process.stdout.write(
		`[capture-design-matrix] ${results.length - failures.length}/${results.length} captures ok -> ${outDir}\n`,
	);
	return failures.length > 0 ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	process.exit(await main());
}
