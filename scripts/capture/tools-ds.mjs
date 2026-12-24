#!/usr/bin/env node
/**
 * capture/tools-ds — Issue #1525 Proof 1.
 *
 * Captures and measures the SHIPPED `/tools` surfaces from the built
 * local preview server (the same server the Playwright gate uses,
 * `scripts/tasks/bootstrap.mjs`) across the proof matrix:
 *
 *   surface   /tools (index) · /tools/prototype (embeddable shell) ·
 *             /tools/<unknown> (404 placeholder — the disabled/blocked
 *             placeholders share its chrome and back-link treatment)
 *   viewport  desktop 1280×900 / mobile 375×812 / mobile 390×844
 *   scheme    light / dark (`colorScheme` emulation — Panda's `dark`
 *             condition reads `prefers-color-scheme`)
 *
 * Per combination it ASSERTS, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on each
 *     measured region (nav, every `<section>`, the tool grid, the
 *     embed shell) — the no-horizontal-overflow contract;
 *   - the page renders at all (HTTP < 400, and the route's own marker
 *     is in the DOM).
 *
 * A failure of ANY assertion exits 1 — a screenshot of a broken page
 * is never committed as proof. Full-page screenshots are written as
 * PNG under `.tmp/tools-ds/<label>/`, re-encoded with the `sharp`
 * devDependency (width ≤ 1600 / quality 80) and committed as `.webp`
 * under `docs/verification/design/issue-1525/<label>/`, next to the
 * raw observations JSON.
 *
 * Usage:
 *   node scripts/capture/tools-ds.mjs [--label=before|after] [--out=dir]
 *
 * Requires `pnpm run build` first (the preview server serves
 * `dist/client/`). Read-only against the repo: touches no secret and
 * no binding outside the local D1 state directory the bootstrap owns.
 */
const { chromium } = await import('@playwright/test');
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startPreviewServer } from '../lib/runtime/server.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}

const ART_DIR = outDir ?? join(REPO_ROOT, 'docs/verification/design/issue-1525', label);
const TMP_DIR = join(REPO_ROOT, '.tmp/tools-ds', label);

const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 900 },
	{ name: 'mobile-375', width: 375, height: 812 },
	{ name: 'mobile-390', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'];

// The representative embeddable Tool — the manifest's first entry whose
// delivery kind is embeddable (the registry is a committed, ordered
// list; today that is `prototype`) — and a slug that is NOT in the
// registry (the 404 placeholder surface, which shares the
// disabled/blocked placeholders' chrome and back-link treatment).
const manifest = JSON.parse(readFileSync(resolve(REPO_ROOT, 'src/tools/manifest.json'), 'utf8'));
const embeddable = manifest.tools.find((tool) => tool.delivery.kind !== 'host_disabled');
if (!embeddable) throw new Error('no embeddable Tool in the manifest');
const EMBEDDABLE_SLUG = embeddable.slug;
const UNKNOWN_SLUG = 'not-a-registered-tool';

const SURFACES = [
	{
		name: 'tools-index',
		path: '/tools',
		// The route renders only when its card list is in the DOM.
		markerSelector: '[data-tool-slug]',
		// Measured regions: the site nav, every section (hero, the two
		// tool sections) and the tool grid itself.
		regionSpecs: [
			{ selector: 'nav', first: true },
			{ selector: 'section' },
			{ selector: 'ul', first: true },
		],
	},
	{
		name: 'tool-shell',
		path: `/tools/${EMBEDDABLE_SLUG}`,
		// The embeddable shell renders the iframe and nothing else.
		markerSelector: 'iframe[title]',
		regionSpecs: [{ selector: '[data-route="tools/$slug"]' }],
	},
	{
		name: 'tool-not-found',
		path: `/tools/${UNKNOWN_SLUG}`,
		// The 404 IS the meaningful response for an unregistered slug
		// (Issue #183) — the surface itself is the not-found page.
		expectedStatus: 404,
		markerSelector: '[data-testid="tools-not-found"]',
		regionSpecs: [{ selector: 'nav', first: true }, { selector: 'section' }],
	},
];

// Browser-side: read the live boxes of one rendered page.
//
// The criterion is `scrollWidth <= clientWidth` (allowing the 1px
// sub-pixel rounding the reflow gate allows) on the DOCUMENT and on
// each surface region. The function must be self-contained: Playwright
// serialises it, so it reads only its serialisable argument and the DOM.
const readBoxes = ({ regionSpecs }) => {
	const regions = [];
	const collect = (name, element) => {
		if (!element) return;
		regions.push({
			name,
			scrollWidth: element.scrollWidth,
			clientWidth: element.clientWidth,
		});
	};
	collect('document', document.documentElement);
	for (const spec of regionSpecs) {
		const found = spec.first
			? [document.querySelector(spec.selector)].filter(Boolean)
			: [...document.querySelectorAll(spec.selector)];
		for (const element of found) {
			collect(
				`${element.tagName.toLowerCase()}${
					element.hasAttribute('data-tool-slug')
						? `[data-tool-slug=${element.getAttribute('data-tool-slug')}]`
						: ''
				}`,
				element,
			);
		}
	}
	return { regions };
};

async function main() {
	const { baseUrl, child } = await startPreviewServer(3100 + Math.floor(Math.random() * 400));
	const observations = [];
	const failures = [];
	let browser;
	try {
		browser = await chromium.launch();
		for (const viewport of VIEWPORTS) {
			for (const scheme of SCHEMES) {
				const context = await browser.newContext({
					viewport: { width: viewport.width, height: viewport.height },
					colorScheme: scheme,
				});
				const page = await context.newPage();
				for (const surface of SURFACES) {
					const response = await page.goto(`${baseUrl}${surface.path}`, {
						waitUntil: 'load',
						timeout: 30_000,
					});
					const status = response?.status() ?? 0;
					const expected = surface.expectedStatus ?? 200;
					if (!response || status !== expected) {
						failures.push(
							`${surface.path} [${viewport.name}/${scheme}] answered ${response ? status : 'nothing'} (expected ${expected})`,
						);
						continue;
					}
					// The embeddable shell hands the viewport to the Tool
					// iframe — give the framed document a moment to paint
					// before the box is read and the screen is shot.
					await page.waitForTimeout(surface.name === 'tool-shell' ? 2500 : 800);
					// The index's lazy preview images must be IN the capture:
					// a grey `bg.subtle` box where a screenshot belongs would
					// photograph a loading state, not the surface. `loading="lazy"`
					// only fetches near the scroll position, so walk the page
					// once, wait for every img to settle, then return to top.
					if (surface.name === 'tools-index') {
						await page.evaluate(async () => {
							const step = window.innerHeight;
							for (let y = 0; y <= document.body.scrollHeight; y += step) {
								window.scrollTo(0, y);
								await new Promise((done) => setTimeout(done, 120));
							}
							window.scrollTo(0, 0);
						});
						await page
							.waitForFunction(() => [...document.images].every((img) => img.complete), null, {
								timeout: 20_000,
							})
							.catch(() => {
								failures.push(
									`${surface.path} [${viewport.name}/${scheme}] preview images did not finish loading within 20s`,
								);
							});
						await page.waitForTimeout(300);
					}
					const markerPresent = await page.evaluate(
						(markerSelector) => Boolean(document.querySelector(markerSelector)),
						surface.markerSelector,
					);
					if (!markerPresent) {
						failures.push(
							`${surface.path} [${viewport.name}/${scheme}] did not render its route marker (${surface.markerSelector})`,
						);
						continue;
					}
					const { regions } = await page.evaluate(readBoxes, surface);
					for (const region of regions) {
						if (region.scrollWidth > region.clientWidth + 1) {
							failures.push(
								`${surface.path} [${viewport.name}/${scheme}] ${region.name} overflows: scrollWidth ${region.scrollWidth} > clientWidth ${region.clientWidth}`,
							);
						}
					}
					observations.push({
						label,
						surface: surface.name,
						path: surface.path,
						viewport: viewport.name,
						viewportWidth: viewport.width,
						scheme,
						regions,
					});
					const pngPath = join(TMP_DIR, `${surface.name}-${viewport.name}-${scheme}.png`);
					await page.screenshot({ path: pngPath, fullPage: true });
					// Committed artefact: the webp sibling (sharp re-encode,
					// the same treatment the a11y captures get; no resize —
					// the capture is the live viewport's own pixel width).
					const sharp = (await import('sharp')).default;
					mkdirSync(ART_DIR, { recursive: true });
					await sharp(pngPath)
						.webp({ quality: 80 })
						.toFile(join(ART_DIR, `${surface.name}-${viewport.name}-${scheme}.webp`));
				}
				await context.close();
			}
		}
	} finally {
		await browser?.close();
		child.kill('SIGTERM');
	}

	mkdirSync(ART_DIR, { recursive: true });
	const jsonPath = join(ART_DIR, `tools-ds-observations-${label}.json`);
	writeFileSync(
		jsonPath,
		`${JSON.stringify({ label, generatedAt: new Date().toISOString(), assertions: 'document + regions: scrollWidth <= clientWidth (+1px rounding)', observations, failures }, null, '\t')}\n`,
	);

	console.log(`capture-tools-ds [${label}]: ${observations.length} observation(s) → ${jsonPath}`);
	console.log(`capture-tools-ds [${label}]: screenshots → ${ART_DIR}`);
	if (failures.length > 0) {
		console.error(`capture-tools-ds [${label}]: FAILED — ${failures.length} assertion(s):`);
		for (const failure of failures) console.error(`  - ${failure}`);
		process.exit(1);
	}
	console.log(`capture-tools-ds [${label}]: all assertions passed`);
}

await main();
