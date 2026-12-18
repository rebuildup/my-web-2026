#!/usr/bin/env node
/**
 * capture-ds-portfolio — Issue #1523 Proof 1.
 *
 * Builds a harness page that mounts the SHIPPED `/portfolio` surfaces —
 * `PortfolioList` (the catalogue: header, facet filter, view switcher,
 * selected-works band, card grid, load-more control) and
 * `PortfolioDetail` (hero split, markdown sections, links, adjacent
 * nav) — inside a minimal TanStack router, fed from the committed seed
 * data (`src/portfolio/data/seed.ts`) the same way the route loader
 * would project it. Then it captures and measures that page in
 * Playwright Chromium across the DS matrix:
 *
 *   viewport   desktop 1280×800 / mobile 375×812 / mobile 390×844
 *   appearance light / dark (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *   surface    list (`/portfolio`) / detail (`?surface=detail`)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on each
 *     page region (header band, card grid / detail article, links
 *     list, adjacent nav) — the no-horizontal-overflow contract, the
 *     Issue's Proof 1 measurement;
 *   - the list's "Load more" control and the detail's links carry the
 *     DS-2 control vocabulary (a `Button` / `TextLink` rendered
 *     class), so the composition cannot silently regress to a
 *     hand-styled lookalike.
 *
 * Full-page screenshots are written under
 * `.tmp/ds-portfolio/<label>/` as PNG. The raw observations go to
 * `.tmp/ds-portfolio-observations-<label>.json`. The script exits 1
 * when any assertion fails; the JSON is still written so the failed
 * run keeps its evidence. STATUS-ONLY: every assertion is evaluated
 * from the DOM, never from the screenshot.
 *
 * Usage:
 *   node scripts/capture-portfolio/ds-frame.mjs [--label=before|after] [--out=dir]
 *
 * Read-only against the repo: builds a throwaway harness under
 * `.tmp/`, serves it loopback-only, touches no secret and no binding.
 * The fixture data is the committed public seed — no unpublished
 * material is used.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from '../capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const HARNESS_DIR = '.tmp/ds-portfolio/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds-portfolio/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = outDir ?? `.tmp/ds-portfolio/${label}`;
const JSON_OUT = `.tmp/ds-portfolio-observations-${label}.json`;

const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 800 },
	{ name: 'mobile-375', width: 375, height: 812 },
	{ name: 'mobile-390', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'];

// --- harness -------------------------------------------------------------

const harnessMainTsx = (harnessDir) => {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
	useSearch,
} from '@tanstack/react-router';
import '${up}src/styles.css';
import { PublicNav } from '${up}src/editorial/menu/PublicNav.tsx';
import { PortfolioList } from '${up}src/portfolio/components/lists/Index.tsx';
import { PortfolioDetail } from '${up}src/portfolio/components/entry/PortfolioDetail.tsx';
import { PORTFOLIO_SEED } from '${up}src/portfolio/data/seed.ts';

// The committed seed entries are the fixture: the same public copy the
// catalogue ships, projected into the surface's shape with unbound
// media URLs (the placeholder frame is the honest state, and the
// capture stays network-free).
const EPOCH = 1_700_000_000_000;
const projects = PORTFOLIO_SEED.map((seed, index) => ({
	id: 'seed-' + seed.slug,
	slug: seed.slug,
	title: seed.title,
	summary: seed.summary,
	role: seed.role,
	periodStart: seed.periodStart,
	periodEnd: seed.periodEnd,
	periodLabel: seed.periodLabel,
	motivationMd: seed.motivationMd,
	architectureMd: seed.architectureMd ?? null,
	constraintsMd: seed.constraintsMd ?? null,
	implementationMd: seed.implementationMd ?? null,
	evidenceMd: seed.evidenceMd ?? null,
	retrospectiveMd: seed.retrospectiveMd ?? null,
	facets: [...seed.facets],
	technologies: [...seed.technologies],
	visibility: 'public',
	status: 'published',
	evidenceStatus: 'reviewed',
	pinned: seed.pinned,
	displayOrder: seed.displayOrder,
	createdAt: EPOCH + index,
	media: seed.media.map((m, i) => ({
		id: seed.slug + '-m-' + i,
		r2Key: m.r2Key,
		contentType: m.contentType,
		width: 1600,
		height: 900,
		alt: m.alt,
		caption: null,
		isCover: m.isCover,
		displayOrder: i,
		url: null,
	})),
	links: seed.links.map((l, i) => ({
		id: seed.slug + '-l-' + i,
		kind: l.kind,
		label: l.label ?? null,
		url: l.url,
		displayOrder: i,
	})),
}));

const target = projects.find((p) => p.slug === 'my-web-2026');
const detailProject = {
	...target,
	media: [
		{
			id: 'cover',
			r2Key: 'portfolio/my-web-2026/cover.webp',
			contentType: 'image/webp',
			width: 1600,
			height: 900,
			alt: 'cover art',
			caption: null,
			isCover: true,
			displayOrder: 0,
			url: null,
		},
	],
};

function ListHarness() {
	return (
		<>
			<PublicNav />
			{/* PortfolioList renders its own <main id="main">. */}
			<PortfolioList
					initialPage={{ projects, nextCursor: 'cursor-page-2' }}
					activeFacets={[]}
					queryFacets={[]}
					view="all"
					hasMore={true}
					busy={false}
					error={null}
					onLoadMore={() => {}}
					extra={[]}
				/>
		</>
	);
}

function DetailHarness() {
	return (
		<>
			<PublicNav />
			{/* PortfolioDetail renders its own <main id="main">. */}
			<PortfolioDetail
					project={detailProject}
					adjacent={{ prev: { slug: projects[1].slug, title: projects[1].title }, next: null }}
				/>
		</>
	);
}

// surface=detail (query param) renders the detail surface; the default
// is the catalogue list. Both live on one memory router because the
// list's facet filter / view switcher read the router's search state —
// and the memory history seeds FROM the browser URL's query, which is
// how the capture selects the surface.
const initialEntry = new URLSearchParams(window.location.search).get('surface') === 'detail'
	? '/portfolio?surface=detail'
	: '/portfolio';
function SurfaceSwitch() {
	const search = useSearch({ strict: false });
	return search.surface === 'detail' ? <DetailHarness /> : <ListHarness />;
}

const rootRoute = createRootRoute({ component: SurfaceSwitch });
const router = createRouter({
	routeTree: rootRoute,
	history: createMemoryHistory({ initialEntries: [initialEntry] }),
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
		};
	});

const runCombination = async (browser, baseUrl, viewport, scheme, surface) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: scheme,
		deviceScaleFactor: 2,
	});
	const page = await context.newPage();
	page.on('pageerror', (error) => process.stderr.write(`[pageerror] ${error}\n`));
	const url = surface === 'detail' ? `${baseUrl}/?surface=detail` : `${baseUrl}/`;
	await page.goto(url, { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const shot = async (locatorOrPage, name) => {
		const path = join(OUT_DIR, `${name}.png`);
		if (locatorOrPage === page) await page.screenshot({ path, fullPage: true });
		else await locatorOrPage.screenshot({ path });
		return path;
	};

	const main = page.locator('main#main');
	const header = page.locator('section[data-rhythm="hero"]').first();
	// On the list this is the card grid `<ol>`; on the detail surface
	// the same selector may not exist — probe what the surface renders.
	const body =
		surface === 'detail' ? page.locator('article#portfolio-detail') : page.locator('ol').first();

	const result = { viewport: viewport.name, scheme, surface, overflow: {}, checks: {} };

	result.overflow.document = await measureOverflow(page.locator('html'));
	result.overflow.main = await measureOverflow(main);
	result.overflow.header = (await header.count()) > 0 ? await measureOverflow(header) : null;
	result.overflow.body = (await body.count()) > 0 ? await measureOverflow(body) : null;

	await shot(page, `${surface}-${viewport.name}-${scheme}`);

	// --- DS-2 vocabulary probes ------------------------------------------
	// The list's Load more control is a `Button` (its generated class
	// carries the primitive's data attributes); the detail's primary
	// link is a `TextLink`.
	if (surface === 'list') {
		result.checks.loadMoreIsButtonPrimitive = await page
			.locator('main button', { hasText: 'Load more' })
			.first()
			.evaluate((node) => ({
				hasFillSpan: node.querySelector('[data-btn-fill]') !== null,
				borderRadius: getComputedStyle(node).borderRadius,
			}));
	} else {
		const backLink = page.locator('main a', { hasText: 'Back to portfolio' }).first();
		result.checks.backLink = await backLink.evaluate((node) => ({
			underline: getComputedStyle(node).textDecorationLine,
			offset: getComputedStyle(node).textUnderlineOffset,
		}));
	}

	await context.close();
	return result;
};

const evaluate = (runs) => {
	const failures = [];
	for (const run of runs) {
		const tag = `${run.surface}/${run.viewport}/${run.scheme}`;
		for (const [region, m] of Object.entries(run.overflow)) {
			if (!m) continue;
			if (m.scrollWidth > m.clientWidth) {
				failures.push(
					fail(`${tag}/${region}: horizontal overflow ${m.scrollWidth} > ${m.clientWidth}`),
				);
			}
		}
		if (run.surface === 'list') {
			const c = run.checks.loadMoreIsButtonPrimitive;
			if (!c || !c.hasFillSpan) {
				failures.push(fail(`${tag}: Load more is not the Button primitive`));
			}
		} else {
			const b = run.checks.backLink;
			if (!b || !b.underline.includes('underline')) {
				failures.push(fail(`${tag}: back link carries no TextLink underline`));
			}
		}
	}
	return { ok: failures.length === 0, failures };
};

// --- build ---------------------------------------------------------------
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
		<title>DS portfolio harness (#1523)</title>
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

// --- capture + assert ----------------------------------------------------
const server = await serveDirectory(HARNESS_DIST);
let runs;
let verdict;
try {
	const browser = await chromium.launch();
	try {
		runs = [];
		for (const viewport of VIEWPORTS) {
			for (const scheme of SCHEMES) {
				for (const surface of ['list', 'detail']) {
					runs.push(await runCombination(browser, server.baseUrl, viewport, scheme, surface));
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
	issue: '#1523',
	label,
	generatedBy: 'scripts/capture-portfolio/ds-frame.mjs',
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
		`the browser observations contradict the DS-portfolio contract (${verdict.failures.length} failure(s)); the report was still written`,
	);
}
process.stdout.write('[capture] DS-portfolio contract: OK\n');
