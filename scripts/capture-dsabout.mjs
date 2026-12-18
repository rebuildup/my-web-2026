#!/usr/bin/env node
/**
 * capture-ds-about — Issue #1521 Proof 1 (status-only assertions).
 *
 * Builds a harness page that mounts the SHIPPED `/about` surface —
 * `PublicNav` + `AboutPage` fed with the repo-controlled snapshot
 * (`ABOUT_DATA` / `SKILLS` / `selectPublishableCareerEntries`) plus
 * two fixture experience projects (the D1-backed experience subset
 * is the only loader seam; the fixture keeps the harness offline and
 * deterministic) — then captures and measures it in Playwright
 * Chromium across the issue's matrix:
 *
 *   viewport   desktop 1280×900 / mobile 375×812 / mobile 390×844
 *   appearance light / dark (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on
 *     each page region (hero, main, every section, footer) — the
 *     no-horizontal-overflow contract;
 *   - hovering a footer chip link steps the ink / underline (the
 *     DS-2 TextLink hover contract — an ink step, no animation).
 *
 * When `--label=after` it additionally asserts the WIDTH contract the
 * issue lands (the `before` tree legitimately still renders the wide
 * canvas, so this assertion is label-gated):
 *   - every `data-container-variant` inside the page (hero, sections,
 *     footer) reads `default` — the 800px reading measure; no `wide`
 *     canvas remains on `/about`.
 *
 * Full-page and per-region screenshots are written under
 * `.tmp/ds-about/<label>/` as PNG and converted to WEBP next to them.
 * The raw observations go to `.tmp/ds-about-observations-<label>.json`.
 * The script exits 1 when any assertion fails; the JSON is still
 * written so the failed run keeps its evidence.
 *
 * Usage:
 *   node scripts/capture-ds-about.mjs [--label=before|after] [--out=dir]
 *
 * Read-only against the repo: builds a throwaway harness under
 * `.tmp/`, serves it loopback-only, touches no secret and no binding.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/ds-about/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds-about/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = outDir ?? `.tmp/ds-about/${label}`;
const JSON_OUT = `.tmp/ds-about-observations-${label}.json`;

const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 900 },
	{ name: '375', width: 375, height: 812 },
	{ name: 'mobile', width: 390, height: 844 },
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
} from '@tanstack/react-router';
import '${up}src/styles.css';
import { PublicNav } from '${up}src/editorial/menu/PublicNav.tsx';
import { AboutPage } from '${up}src/about/components/AboutPage.tsx';
import { ABOUT_DATA } from '${up}src/about/profile/data.ts';
import { SKILLS } from '${up}src/about/profile/skills.ts';
import { selectPublishableCareerEntries } from '${up}src/about/profile/career.ts';

// The experience subset is the only D1-backed seam in AboutPageData;
// the harness feeds two offline fixture rows shaped like the loader's
// output so the section renders populated without a binding.
const fixtureProject = (suffix, title, facet, periodLabel) => ({
	id: \`fixture-\${suffix}\`,
	slug: \`fixture-project-\${suffix}\`,
	title,
	summary: 'width 計測用の fixture プロジェクト。実データには触れない。',
	role: 'design / development',
	periodStart: 20240101,
	periodEnd: null,
	periodLabel,
	motivationMd: '',
	architectureMd: null,
	constraintsMd: null,
	implementationMd: null,
	evidenceMd: null,
	retrospectiveMd: null,
	facets: [facet],
	technologies: [],
	visibility: 'public',
	status: 'published',
	evidenceStatus: 'reviewed',
	pinned: false,
	displayOrder: 0,
	createdAt: 0,
	updatedAt: 0,
	links: [],
	media: [],
});

const aboutData = {
	identity: ABOUT_DATA.identity,
	interests: ABOUT_DATA.interests,
	skills: SKILLS,
	experience: [
		fixtureProject('1', '検証用プロジェクト A', 'develop', '2024'),
		fixtureProject('2', '検証用プロジェクト B', 'video', '2023'),
	],
	career: selectPublishableCareerEntries(),
	current: ABOUT_DATA.current,
	future: ABOUT_DATA.future,
	externalHandles: ABOUT_DATA.externalHandles,
};

function AboutHarness() {
	return (
		<>
			<PublicNav />
			<AboutPage data={aboutData} />
		</>
	);
}

const rootRoute = createRootRoute({ component: AboutHarness });
const router = createRouter({
	routeTree: rootRoute,
	history: createMemoryHistory({ initialEntries: ['/about'] }),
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

const runCombination = async (browser, baseUrl, viewport, scheme) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: scheme,
		deviceScaleFactor: 2,
	});
	const page = await context.newPage();
	page.on('pageerror', (error) => process.stderr.write(`[pageerror] ${error}\n`));
	await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const shot = async (locatorOrPage, name) => {
		const path = join(OUT_DIR, `${name}.png`);
		if (locatorOrPage === page) await page.screenshot({ path, fullPage: true });
		else await locatorOrPage.screenshot({ path });
		return path;
	};

	const hero = page.locator('section[data-rhythm="hero"]');
	const main = page.locator('main#about-main');
	const sections = page.locator('main#about-main section[data-rhythm]');
	const footer = page.locator('footer');

	const result = {
		viewport: viewport.name,
		scheme,
		overflow: {},
		containerVariants: {},
		checks: {},
	};

	// --- closed-state captures + overflow ---
	result.overflow.document = await measureOverflow(page.locator('html'));
	result.overflow.hero = await measureOverflow(hero);
	result.overflow.main = await measureOverflow(main);
	result.overflow.sections = await sections.evaluateAll((nodes) =>
		nodes.map((el) => ({
			rhythm: el.getAttribute('data-rhythm'),
			tone: el.getAttribute('data-tone'),
			scrollWidth: el.scrollWidth,
			clientWidth: el.clientWidth,
		})),
	);
	result.overflow.footer = await measureOverflow(footer);

	await shot(hero, `hero-${viewport.name}-${scheme}`);
	await shot(footer, `footer-${viewport.name}-${scheme}`);

	// Full-page shot in a dsf=1 context: the page runs ~10,000 CSS px
	// tall on mobile, and at deviceScaleFactor 2 the PNG exceeds the
	// WebP codec's 16383px dimension limit (the committed artefact
	// format). Region shots above keep the 2x crispness.
	{
		const fullContext = await browser.newContext({
			viewport: { width: viewport.width, height: viewport.height },
			colorScheme: scheme,
			deviceScaleFactor: 1,
		});
		const fullPage = await fullContext.newPage();
		await fullPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
		await fullPage.waitForTimeout(300);
		await fullPage.screenshot({
			path: join(OUT_DIR, `full-${viewport.name}-${scheme}.png`),
			fullPage: true,
		});
		await fullContext.close();
	}

	// --- container variants (the #1521 width contract) ---
	// Page-owned containers only: the PublicNav strip / panel keep
	// their DS-4 `wide` canvas (shared chrome, out of this issue's
	// scope), so the assertion scopes to hero / main sections / footer.
	result.containerVariants = await page.evaluate(() =>
		[...document.querySelectorAll('[data-container-variant]')]
			.map((el) => {
				const section = el.closest('section[data-rhythm]');
				const region = section
					? section.getAttribute('data-rhythm')
					: el.closest('footer')
						? 'footer'
						: el.closest('main')
							? 'main'
							: 'other';
				return {
					variant: el.getAttribute('data-container-variant'),
					region,
				};
			})
			.filter((v) => v.region !== 'other'),
	);

	// --- hover probe on a footer chip link (DS-2 TextLink contract) ---
	const chipLink = page.locator('footer a').first();
	if (await chipLink.isVisible()) {
		const probe = (node) => {
			const cs = getComputedStyle(node);
			return {
				color: cs.color,
				decoration: cs.textDecorationLine,
				thickness: cs.textDecorationThickness,
				borderColor: cs.borderColor,
				animation: cs.animationName,
			};
		};
		const before = await chipLink.evaluate(probe);
		await chipLink.hover();
		await page.waitForTimeout(300);
		const after = await chipLink.evaluate(probe);
		result.checks.linkHover = { before, after };
	}

	await context.close();
	return result;
};

const evaluate = (runs, { expectMeasure }) => {
	const failures = [];
	for (const run of runs) {
		const tag = `${run.viewport}/${run.scheme}`;
		for (const [region, m] of Object.entries(run.overflow)) {
			if (region === 'sections') {
				for (const s of m) {
					if (s.scrollWidth > s.clientWidth) {
						failures.push(
							fail(
								`${tag}/section(${s.rhythm}/${s.tone}): overflow ${s.scrollWidth} > ${s.clientWidth}`,
							),
						);
					}
				}
				continue;
			}
			if (m.scrollWidth > m.clientWidth) {
				failures.push(
					fail(`${tag}/${region}: horizontal overflow ${m.scrollWidth} > ${m.clientWidth}`),
				);
			}
		}
		if (expectMeasure) {
			const variants = run.containerVariants ?? [];
			const nonDefault = variants.filter((v) => v.variant !== 'default');
			if (variants.length < 8) {
				failures.push(fail(`${tag}: expected >= 8 measured containers, saw ${variants.length}`));
			}
			for (const v of nonDefault) {
				failures.push(
					fail(
						`${tag}/${v.region}: container variant is "${v.variant}", expected "default" (800px measure)`,
					),
				);
			}
		}
		const hover = run.checks.linkHover;
		if (hover) {
			const stepped =
				hover.before.color !== hover.after.color ||
				hover.before.thickness !== hover.after.thickness ||
				hover.before.borderColor !== hover.after.borderColor;
			if (!stepped) {
				failures.push(fail(`${tag}: hover changed nothing on the footer link`));
			}
			if (hover.after.animation !== 'none') {
				failures.push(
					fail(
						`${tag}: footer link hover animation is ${hover.after.animation} (TextLink carries none)`,
					),
				);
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
		<title>/about DS harness (#1521)</title>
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
				runs.push(await runCombination(browser, server.baseUrl, viewport, scheme));
			}
		}
	} finally {
		await browser.close();
	}
	verdict = evaluate(runs, { expectMeasure: label === 'after' });
	for (const failure of verdict.failures) process.stderr.write(`- ${failure}\n`);
} finally {
	await server.close();
}

const report = {
	issue: '#1521',
	label,
	expectMeasure: label === 'after',
	generatedAt: new Date().toISOString(),
	runs,
	verdict,
};
writeFileSync(join(REPO_ROOT, JSON_OUT), `${JSON.stringify(report, null, '\t')}\n`);
process.stdout.write(`[capture-ds-about] observations -> ${JSON_OUT}\n`);

// --- convert the PNGs to WEBP (the format the committed artefacts use) ---
try {
	const { default: sharp } = await import('sharp');
	for (const file of readdirSync(OUT_DIR)) {
		if (!file.endsWith('.png')) continue;
		const pngPath = join(OUT_DIR, file);
		await sharp(pngPath)
			.webp({ quality: 90 })
			.toFile(pngPath.replace(/\.png$/, '.webp'));
		rmSync(pngPath);
	}
} catch (error) {
	process.stdout.write(`[capture-ds-about] webp conversion skipped: ${error.message}\n`);
}

if (!verdict.ok) process.exit(1);
process.stdout.write(`[capture-ds-about] all assertions passed (${label})\n`);
