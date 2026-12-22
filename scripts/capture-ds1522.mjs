#!/usr/bin/env node
/**
 * capture-ds-now-activity — Issue #1522 Proof 1.
 *
 * Builds a harness page that mounts the SHIPPED page compositions —
 * `NowPage` (`src/routes/now/Page.tsx`) and `ActivityPage`
 * (`src/routes/activity/Page.tsx`) with the committed fixture data —
 * inside a minimal TanStack router under the shared `PublicNav`
 * chrome, then captures and measures BOTH routes in Playwright
 * Chromium across the DS matrix:
 *
 *   route      /now / /activity
 *   viewport   desktop 1280×800 / mobile 375×812 / mobile 390×844
 *   appearance light / dark (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on each
 *     section container — the no-horizontal-overflow contract;
 *   - every section composes on `Container variant="default"` (the
 *     800px reading measure, `data-container-variant="default"`) and
 *     the rendered column is exactly 800px wide on desktop (viewport
 *     width on mobile) — the DS-1 width contract this issue lands.
 *
 * Full-page screenshots are written under
 * `.tmp/ds-now-activity/<label>/` as PNG (`--label` defaults to
 * `after`). The raw observations go to
 * `.tmp/ds-now-activity-observations-<label>.json`. The script exits 1
 * when any assertion fails; the JSON is still written so the failed
 * run keeps its evidence.
 *
 * Usage:
 *   node scripts/capture-ds1522.mjs [--label=before|after] [--out=dir]
 *
 * Read-only against the repo: builds a throwaway harness under
 * `.tmp/`, serves it loopback-only, touches no secret and no binding.
 *
 * BEFORE captures: the script is written to run against the base
 * commit too. When `src/routes/now/Page.tsx` does not exist yet (the
 * pre-#1522 trunk), the /now harness falls back to the page glue as
 * the base route composed it (PageHero + PageSections + the shipped
 * `CurrentProjects` page variant) — every rendered element still
 * comes from the shipped code; only the extracted composition moved.
 * The container-variant assertion applies to the AFTER label only.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/ds-now-activity/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds-now-activity/harness-dist');
const NOW_PAGE_MODULE = join(REPO_ROOT, 'src/routes/now/Page.tsx');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = outDir ?? `.tmp/ds-now-activity/${label}`;
const JSON_OUT = `.tmp/ds-now-activity-observations-${label}.json`;

const VIEWPORTS = [
	{ name: 'desktop', width: 1280, height: 800 },
	{ name: 'mobile-375', width: 375, height: 812 },
	{ name: 'mobile-390', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'];
const ROUTES = ['now', 'activity'];

// --- harness ---------------------------------------------------------------

// The fixture records for the /now harness: the same shapes the
// component's spec uses (one named record with a weight level, one
// bare named record, two GitHub-observed records) — enough to render
// BOTH enumerations, a grouped heading and the closing band.
const nowFixtureTsx = () => `const TODAY = '2026-11-01';
const fact = (value, source = 'handwritten') => ({ value, source, observedOn: TODAY });
const NOW_PROJECTS = [
	{
		id: 'my-web-2026',
		name: 'my-web-2026',
		statusJa: '個人 Web Platform の再構築。',
		startedOn: fact('2026-09-11', 'git'),
		updatedOn: fact('2026-10-20', 'git'),
		weight: {
			level: fact('primary', 'handwritten'),
			activity: fact({ commits: 2424, windowDays: 30, commitsTotal: 2910 }, 'git'),
		},
		link: { label: '詳しく見る', href: '/portfolio/my-web-2026' },
	},
	{
		id: 'tastile',
		name: 'Tastile',
		statusJa: 'scheduling を扱う product。',
	},
	{
		id: 'gh-aulymo',
		name: 'aulymo',
		statusJa: 'GitHub の公開イベントから観測されたリポジトリ。',
		updatedOn: fact('2026-10-25', 'git'),
		weight: { level: fact('active', 'git'), activity: fact({ commits: 12, windowDays: 30 }, 'git') },
	},
	{
		id: 'gh-tools',
		name: 'tools',
		statusJa: 'GitHub の公開イベントから観測されたリポジトリ。',
		updatedOn: fact('2026-09-30', 'git'),
		weight: { level: fact('active', 'git'), activity: fact({ commits: 5, windowDays: 30 }, 'git') },
	},
];
`;

// The SHIPPED page compositions (after: the extracted NowPage; the
// ActivityPage import is the same on both sides).
const sharedImportsTsx = (up) => `import '${up}src/styles.css';
import { PublicNav } from '${up}src/editorial/menu/PublicNav.tsx';
import { ActivityPage } from '${up}src/routes/activity/Page.tsx';
import { activityTimelineFixture } from '${up}src/activity/fixtures.ts';
`;

const afterNowImportTsx = (up) => `import { NowPage } from '${up}src/routes/now/Page.tsx';
`;

// The pre-#1522 page glue, verbatim from the base route markup — used
// ONLY when src/routes/now/Page.tsx does not exist (before captures).
const beforeNowHarnessTsx = (
	up,
) => `import { PageHero } from '${up}src/editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '${up}src/editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '${up}src/editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Button } from '${up}src/editorial/primitives/controls/Button.tsx';
import { MaterialSymbol } from '${up}src/editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '${up}src/editorial/primitives/media/materialSymbolPaths.ts';
import { CurrentProjects, currentProjectsSummary } from '${up}src/home\u002fnow/CurrentProjects.tsx';
import { GITHUB_PROJECT_ID_PREFIX } from '${up}src/home\u002ffeed/live/state.ts';

const summaryClassName = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	margin: '0',
});

function isGithubObserved(record) {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

function NowPage({ projects, today }) {
	const summary = currentProjectsSummary(projects, today);
	const named = projects.filter((record) => !isGithubObserved(record));
	const observed = projects.filter(isGithubObserved);
	return (
		<>
			<PageHero
				labelledBy="now-hero-title"
				eyebrow="/now"
				title="現在地"
				titleEn="Where I am now"
				description="続けているプロジェクトと、始めた日・最後に動いた日・そこに入れている量です。計測した値には出所（手書き / git / GitHub）を添えています。"
				asideLabel="Scale"
				aside={summary ? <p data-testid="home-current-projects-summary" className={summaryClassName}>{summary}</p> : undefined}
			/>
			<main id="main">
				<PageSection labelledBy="now-named-heading" name="now" testId="now-named-section">
					<SectionHeading
						id="now-named-heading"
						eyebrow="01 — Named projects"
						title="名付けたプロジェクト"
						description="オーナーが名付けて記録している継続中のプロジェクトです。開始日・最終更新・注力度は手書きまたは git の記録から読み、値ごとに出所を添えます。"
						variant="default"
					/>
					<div className={css({ marginBlockStart: '10' })}>
						<CurrentProjects projects={named} today={today} variant="page" groupHeadingLevel="h3" listTestId="now-named-projects-list" />
					</div>
				</PageSection>
				<PageSection labelledBy="now-observed-heading" separator name="now" testId="now-observed-section">
					<SectionHeading
						id="now-observed-heading"
						eyebrow="02 — Observed on GitHub"
						title="GitHub で観測されたリポジトリ"
						description="GitHub の公開イベントとコミット計測から自動選定したリポジトリです。順位は直近の計測窓における貢献量（commits + PR）順で、非公開リポジトリは匿名の集計 1 行にまとめています。"
						variant="default"
					/>
					<div className={css({ marginBlockStart: '10' })}>
						<CurrentProjects projects={observed} today={today} variant="page" groupHeadingLevel="h3" listTestId="now-observed-projects-list" />
					</div>
				</PageSection>
				<PageSection labelledBy="now-closing-heading" rhythm="closing" tone="inverse" separator name="contact">
					<SectionHeading
						id="now-closing-heading"
						eyebrow="03 — Next"
						title="この活動について話す"
						titleEn="Keep in touch"
						description="現在地の記録は portfolio の case study と活動タイムラインにも展開しています。仕事の相談・掲載の訂正は contact の verified channel からどうぞ。"
						variant="spread"
					>
						<Button as="a" href="/contact" variant="primary">
							<span lang="ja">Contact を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
						</Button>
					</SectionHeading>
				</PageSection>
			</main>
		</>
	);
}
`;

const harnessMainTsx = (harnessDir, hasNowPage) => {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from '@tanstack/react-router';
import { css } from '${up}styled-system/css';
${sharedImportsTsx(up)}${hasNowPage ? afterNowImportTsx(up) : beforeNowHarnessTsx(up)}
${nowFixtureTsx()}
function NowHarness() {
	return (
		<>
			<PublicNav currentPath="/now" />
			<NowPage projects={NOW_PROJECTS} today={TODAY} />
		</>
	);
}

function ActivityHarness() {
	return (
		<>
			<PublicNav currentPath="/activity" />
			<ActivityPage timeline={activityTimelineFixture} />
		</>
	);
}

const rootRoute = createRootRoute({ component: Outlet });
const nowRoute = createRoute({ getParentRoute: () => rootRoute, path: '/now', component: NowHarness });
const activityRoute = createRoute({ getParentRoute: () => rootRoute, path: '/activity', component: ActivityHarness });
const routeTree = rootRoute.addChildren([nowRoute, activityRoute]);

const initialPath = new URLSearchParams(window.location.search).get('path') ?? '/now';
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

const runCombination = async (browser, baseUrl, routeName, viewport, scheme) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: scheme,
		deviceScaleFactor: 2,
	});
	const page = await context.newPage();
	page.on('pageerror', (error) => process.stderr.write(`[pageerror] ${error}\n`));
	await page.goto(`${baseUrl}/?path=/${routeName}`, { waitUntil: 'networkidle' });
	await page.waitForTimeout(300);

	const shot = async (name) => {
		const path = join(OUT_DIR, `${name}.png`);
		await page.screenshot({ path, fullPage: true });
		return path;
	};

	const result = {
		route: routeName,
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

	await shot(`${routeName}-${viewport.name}-${scheme}`);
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
			// AFTER only: every section composes on the reading measure.
			if (label === 'after' && container.variant !== 'default') {
				failures.push(
					fail(`${tag}/container[${i}]: variant is ${container.variant}, expected "default"`),
				);
			}
			// The rendered column: exactly the 800px measure on desktop,
			// the viewport width on mobile (gutter ramp included).
			const expected = run.viewport === 'desktop' ? 800 : run.viewport === 'mobile-375' ? 375 : 390;
			if (container.offsetWidth !== expected) {
				failures.push(
					fail(`${tag}/container[${i}]: width ${container.offsetWidth}, expected ${expected}`),
				);
			}
		}
	}
	return { ok: failures.length === 0, failures };
};

// --- build -----------------------------------------------------------------
const hasNowPage = existsSync(NOW_PAGE_MODULE);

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
		<title>/now · /activity DS harness (#1522)</title>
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
writeFileSync(join(REPO_ROOT, HARNESS_DIR, 'main.tsx'), harnessMainTsx(HARNESS_DIR, hasNowPage));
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
		for (const routeName of ROUTES) {
			for (const viewport of VIEWPORTS) {
				for (const scheme of SCHEMES) {
					runs.push(await runCombination(browser, server.baseUrl, routeName, viewport, scheme));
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
	issue: '#1522',
	label,
	generatedBy: 'scripts/capture-ds1522.mjs',
	nowPageExtracted: hasNowPage,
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
		`the browser observations contradict the #1522 contract (${verdict.failures.length} failure(s)); the report was still written`,
	);
}
process.stdout.write('[capture] /now · /activity DS contract: OK\n');
