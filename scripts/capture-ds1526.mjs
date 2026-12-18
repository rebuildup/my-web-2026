#!/usr/bin/env node
/**
 * capture-ds-keyboard-dotfiles — Issue #1526 Proof 1.
 *
 * Builds a harness page that mounts the SHIPPED page compositions —
 * `KeyboardPage` (`src/keyboard/components/KeyboardPage.tsx`) and
 * `DotfilesIntroductionPage` (`src/projects/DotfilesIntroductionPage.tsx`)
 * with the COMMITTED source data (the same pure loaders the routes use,
 * no I/O) — inside a minimal TanStack router under the shared
 * `PublicNav` chrome, then captures and measures BOTH routes in
 * Playwright Chromium across the DS matrix:
 *
 *   route      /keyboard / /projects/dotfiles
 *   viewport   desktop 1280×800 / mobile 375×812 / mobile 390×844
 *   appearance light / dark (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on each
 *     section container — the no-horizontal-overflow contract (the
 *     diagram / table ScrollRegions scroll LOCALLY by design; the
 *     probe covers the document and the page containers, not the
 *     regions themselves);
 *   - AFTER only: every section composes on a semantic `Container`
 *     variant chosen by meaning — `/projects/dotfiles` on `default`
 *     (the 800px reading measure) and `/keyboard` on `wide` (the
 *     1024px page canvas: the 710px diagram + the detail rail do not
 *     fit the reading measure, so this is the variant the material
 *     needs, Issue #1526) — and the rendered column width matches the
 *     variant on desktop and the viewport on mobile.
 *
 * Full-page screenshots are written under `.tmp/ds-1526/<label>/` as
 * PNG (`--label` defaults to `after`). The raw observations go to
 * `.tmp/ds-1526-observations-<label>.json`. The script exits 1 when
 * any assertion fails; the JSON is still written so the failed run
 * keeps its evidence.
 *
 * Usage:
 *   node scripts/capture-ds1526.mjs [--label=before|after] [--out=dir]
 *
 * Read-only against the repo: builds a throwaway harness under
 * `.tmp/`, serves it loopback-only, touches no secret and no binding.
 *
 * BEFORE captures: the script runs against the base commit too — both
 * shipped components exist on `origin/release-0-25-0`, so the same
 * imports render the pre-#1526 compositions. The container-variant
 * assertion applies to the AFTER label only.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/ds-1526/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds-1526/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = outDir ?? `.tmp/ds-1526/${label}`;
const JSON_OUT = `.tmp/ds-1526-observations-${label}.json`;

const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 800 },
	{ name: 'mobile-375', width: 375, height: 812 },
	{ name: 'mobile-390', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'];
const ROUTES = [
	{ name: 'keyboard', path: '/keyboard' },
	{ name: 'projects-dotfiles', path: '/projects/dotfiles' },
];

// The AFTER width contract per route: `/projects/dotfiles` is a
// reading surface → `default` (800px). `/keyboard` keeps the page
// canvas `wide` (1024px) — its diagram column needs the width (DS-1
// §5.0 allows the variant the material needs).
const EXPECTED_VARIANT = {
	'/keyboard': 'wide',
	'/projects/dotfiles': 'default',
};

// --- harness ---------------------------------------------------------------

const harnessMainTsx = (harnessDir) => {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import '${up}src/styles.css';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from '@tanstack/react-router';
import { PublicNav } from '${up}src/editorial/menu/PublicNav.tsx';
import { KEYBOARD_SOURCES, loadKeyboardPage } from '${up}src/keyboard/index.ts';
import { KeyboardPage } from '${up}src/keyboard/components/KeyboardPage.tsx';
import { getDotfilesIntroduction } from '${up}src/projects/snapshot.ts';
import { DotfilesIntroductionPage } from '${up}src/projects/DotfilesIntroductionPage.tsx';

// The same pure, committed-snapshot loaders the routes call — the
// harness renders exactly what the Worker renders (no I/O, no fetch).
const keyboardData = loadKeyboardPage(KEYBOARD_SOURCES, Date.now());
const dotfilesView = getDotfilesIntroduction(Date.now());

function KeyboardHarness() {
	return (
		<>
			<PublicNav currentPath="/keyboard" />
			<KeyboardPage data={keyboardData} />
		</>
	);
}

function DotfilesHarness() {
	return (
		<>
			<PublicNav currentPath="/projects/dotfiles" />
			<DotfilesIntroductionPage view={dotfilesView} />
		</>
	);
}

const rootRoute = createRootRoute({ component: Outlet });
const keyboardRoute = createRoute({ getParentRoute: () => rootRoute, path: '/keyboard', component: KeyboardHarness });
const dotfilesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/projects/dotfiles', component: DotfilesHarness });
const routeTree = rootRoute.addChildren([keyboardRoute, dotfilesRoute]);

const initialPath = new URLSearchParams(window.location.search).get('path') ?? '/keyboard';
const router = createRouter({
	routeTree,
	history: createMemoryHistory({ initialEntries: [initialPath] }),
});

const container = document.getElementById('root');
if (!container) throw new Error('harness root missing');
createRoot(container).render(createElement(RouterProvider, { router }));
`;
};

const harnessViteConfig = (harnessDir) => {
	const resolvedRoot = join(REPO_ROOT, harnessDir);
	return `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
	root: '${resolvedRoot}',
	base: './',
	plugins: [react()],
	css: {
		postcss: '${join(REPO_ROOT, 'postcss.config.mjs')}',
	},
	build: {
		outDir: '${HARNESS_DIST}',
		emptyOutDir: true,
	},
});
`;
};

const fail = (message) => {
	process.stderr.write(`- ${message}\n`);
	return message;
};

/** Overflow + geometry probe for one element (or the document). */
const measureOverflow = (locator) =>
	locator.evaluate((node) => {
		const el = node === document.documentElement ? document.documentElement : node;
		return {
			scrollWidth: el.scrollWidth,
			clientWidth: el.clientWidth,
			scrollHeight: el.scrollHeight,
			clientHeight: el.clientHeight,
			offsetWidth: el.offsetWidth,
		};
	});

const runCombination = async (browser, baseUrl, routePath, viewport, scheme) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: scheme,
		deviceScaleFactor: 2,
	});
	const page = await context.newPage();
	page.on('pageerror', (error) => process.stderr.write(`[pageerror] ${error}\n`));
	await page.goto(`${baseUrl}/?path=${routePath}`, { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const shot = async (name) => {
		const path = join(OUT_DIR, `${name}.png`);
		await page.screenshot({ path, fullPage: true });
		return path;
	};

	const result = {
		route: routePath,
		viewport: viewport.name,
		scheme,
		overflow: {},
		containers: [],
	};

	result.overflow.document = await measureOverflow(page.locator('html'));
	result.overflow.hero = await measureOverflow(page.locator('section[data-rhythm="hero"]'));

	// Every section Container under the PAGE CONTENT (hero + main): the
	// variant hook + the rendered width + its own overflow state (the
	// content column must not scroll). The shared `PublicNav` chrome
	// also renders Containers (DS-4 contract: `wide`) but lives outside
	// the hero/main landmarks, so it stays out of this page-level probe.
	const containers = page.locator(
		'section[data-rhythm="hero"] [data-container-variant], main [data-container-variant]',
	);
	const containerCount = await containers.count();
	for (let i = 0; i < containerCount; i += 1) {
		const container = containers.nth(i);
		result.containers.push({
			variant: await container.getAttribute('data-container-variant'),
			...(await measureOverflow(container)),
		});
	}

	await shot(`${routePath.slice(1).replaceAll('/', '-')}-${viewport.name}-${scheme}`);
	await context.close();
	return result;
};

const evaluate = (runs) => {
	const failures = [];
	for (const run of runs) {
		const tag = `${run.route}/${run.viewport}/${run.scheme}`;
		for (const [region, m] of Object.entries(run.overflow)) {
			if (m.scrollWidth > m.clientWidth) {
				failures.push(
					fail(`${tag}/${region}: horizontal overflow ${m.scrollWidth} > ${m.clientWidth}`),
				);
			}
		}
		for (const [i, container] of run.containers.entries()) {
			if (container.scrollWidth > container.clientWidth) {
				failures.push(
					fail(
						`${tag}/container[${i}] (${container.variant}): overflow ${container.scrollWidth} > ${container.clientWidth}`,
					),
				);
			}
			// AFTER only: every section composes on the semantic variant
			// the page chose by meaning (see EXPECTED_VARIANT).
			if (label === 'after' && container.variant !== EXPECTED_VARIANT[run.route]) {
				failures.push(
					fail(
						`${tag}/container[${i}]: variant is ${container.variant}, expected "${EXPECTED_VARIANT[run.route]}"`,
					),
				);
			}
			// The rendered column: the variant's measure on desktop, the
			// viewport width on mobile (gutter ramp included).
			const expectedMeasure =
				EXPECTED_VARIANT[run.route] === 'wide' ? 1024 : 800;
			const expected =
				run.viewport === 'desktop' ? expectedMeasure : run.viewport === 'mobile-375' ? 375 : 390;
			if (label === 'after' && container.offsetWidth !== expected) {
				failures.push(
					fail(`${tag}/container[${i}]: width ${container.offsetWidth}, expected ${expected}`),
				);
			}
		}
	}
	return { ok: failures.length === 0, failures };
};

// --- build -----------------------------------------------------------------

rmSync(HARNESS_DIST, { recursive: true, force: true });
mkdirSync(join(REPO_ROOT, HARNESS_DIR), { recursive: true });
mkdirSync(join(REPO_ROOT, OUT_DIR), { recursive: true });
writeFileSync(
	join(REPO_ROOT, HARNESS_DIR, 'index.html'),
	`<!doctype html>
<html lang="ja">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>/keyboard · /projects/dotfiles DS harness (#1526)</title>
		<!-- Self-hosted webfonts (Issue #876) so Japanese text renders with
		     the shipped faces, not a fallback glyph. -->
		<link rel="stylesheet" href="./fonts/faces.css" />
	</head>
	<body style="margin:0">
		<div id="root"></div>
		<script type="module" src="./main.tsx"></script>
	</body>
</html>
`,
);
writeFileSync(join(REPO_ROOT, HARNESS_DIR, 'main.tsx'), harnessMainTsx(HARNESS_DIR));
const viteConfigPath = join(REPO_ROOT, HARNESS_DIR, 'vite.config.mjs');
writeFileSync(viteConfigPath, harnessViteConfig(HARNESS_DIR));
execFileSync('pnpm', ['exec', 'vite', 'build', '--config', viteConfigPath], {
	cwd: REPO_ROOT,
	stdio: 'inherit',
});
// The self-hosted webfonts are served from /fonts at runtime (Issue #876);
// copy them next to the built harness so `faces.css` resolves.
const FONTS_SRC = join(REPO_ROOT, 'public/fonts');
const FONTS_DEST = join(HARNESS_DIST, 'fonts');
rmSync(FONTS_DEST, { recursive: true, force: true });
mkdirSync(FONTS_DEST, { recursive: true });
for (const font of ['faces.css', ...readdirSync(FONTS_SRC).filter((f) => f.endsWith('.woff2'))]) {
	copyFileSync(join(FONTS_SRC, font), join(FONTS_DEST, font));
}

// --- capture + assert ------------------------------------------------------
const server = await serveDirectory(HARNESS_DIST);
let runs;
let verdict;
try {
	const browser = await chromium.launch();
	try {
		runs = [];
		for (const { path: routePath } of ROUTES) {
			for (const viewport of VIEWPORTS) {
				for (const scheme of SCHEMES) {
					runs.push(await runCombination(browser, server.baseUrl, routePath, viewport, scheme));
				}
			}
		}
	} finally {
		await browser.close();
	}
	verdict = evaluate(runs);
	for (const failure of verdict.failures) process.stderr.write(`- ${failure}\n`);
} finally {
	await server.close();
}

const report = {
	issue: '#1526',
	label,
	generatedBy: 'scripts/capture-ds1526.mjs',
	sourceSha: execFileSync('git', ['rev-parse', 'HEAD'], {
		cwd: REPO_ROOT,
		encoding: 'utf8',
	}).trim(),
	screenshots: OUT_DIR,
	runs,
	verdict,
};
writeFileSync(resolve(REPO_ROOT, JSON_OUT), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`[capture] screenshots in ${OUT_DIR}\n`);
process.stdout.write(`[capture] observations written to ${JSON_OUT}\n`);
if (!verdict.ok) {
	throw new Error(
		`the browser observations contradict the #1526 contract (${verdict.failures.length} failure(s)); the report was still written`,
	);
}
process.stdout.write('[capture] /keyboard · /projects/dotfiles DS contract: OK\n');
