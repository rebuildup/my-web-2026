#!/usr/bin/env node
/**
 * capture-1562 — Issue #1562 (PageSection → Home 基準) evidence harness.
 *
 * Builds a Storybook-free static harness page (the capture-ds4.mjs
 * route: throwaway vite build + panda-generated CSS + loopback serve)
 * that mounts the SHIPPED `PageSection` / `SectionHeading` / `Panel` /
 * `Container` primitives in the composition every public page uses —
 * consecutive sections on the shared page grid — then captures and
 * measures that page in Playwright Chromium:
 *
 *   viewport   PC 1280×900 / SP 390×844 (light appearance)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element — the
 *     no-horizontal-overflow contract (the tone plate is full-bleed,
 *     the content column must never push the page wide);
 *   - each section's `Container` resolves within its variant's
 *     measure (`default` → 800px reading measure, `wide` → 1024px
 *     page canvas) — the width-switch contract under review.
 *
 * The Home column (`src/routes/index.tsx`) is captured from a RUNNING
 * real server (`pnpm run dev:mock`), passed via `--home-base-url` —
 * the same route the sibling evidence PRs (#1575/#1574/#1573) used.
 *
 * Usage:
 *   node scripts/capture-1562.mjs --label=before|after [--out=dir] \
 *     [--home-base-url=http://127.0.0.1:5199]
 *   node scripts/capture-1562.mjs --compose=bef.png,aft.png,home.png \
 *     --out=dir   # side-by-side composition only (Before | After | Home)
 *
 * Read-only against the repo and the server: loopback serve, GETs
 * public pages only, touches no secret and no binding.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/1562-section/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/1562-section/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
let homeBaseUrl = null;
let compose = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else if (arg.startsWith('--home-base-url=')) homeBaseUrl = arg.slice('--home-base-url='.length);
	else if (arg.startsWith('--compose=')) compose = arg.slice('--compose='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = resolve(outDir ?? `.tmp/1562-section/${label}`);

const VIEWPORTS = [
	{ name: 'pc1280', width: 1280, height: 900 },
	{ name: 'sp390', width: 390, height: 844 },
];

// --- compose (Before | After | Home side-by-side) -------------------------

/** Compose one row of PNGs (labelled columns) and screenshot it. */
const composeRow = async (browser, viewport, files) => {
	const composeDir = join(REPO_ROOT, '.tmp/1562-section/compose', viewport.name);
	rmSync(composeDir, { recursive: true, force: true });
	mkdirSync(composeDir, { recursive: true });
	for (const [column, file] of Object.entries(files)) {
		copyFileSync(file, join(composeDir, `${column}.png`));
	}
	const columns = [
		['before', 'Before'],
		['after', 'After'],
		['home', 'Home'],
	].filter(([column]) => files[column]);
	const columnWidth = viewport.name === 'pc1280' ? 800 : 390;
	const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8" /><style>
	body { margin: 0; background: #ffffff; font-family: sans-serif; }
	.row { display: flex; align-items: flex-start; }
	.col { width: ${columnWidth}px; flex: none; }
	.col + .col { margin-left: 8px; }
	.label { text-align: center; font-size: 13px; padding: 6px 0; color: #111; }
	img { width: 100%; display: block; }
</style></head>
<body><div class="row">
${columns
	.map(
		([column, text]) =>
			`<div class="col"><div class="label">${text}</div><img src="./${column}.png" alt="${text}" /></div>`,
	)
	.join('\n')}
</div></body></html>`;
	const htmlPath = join(composeDir, 'index.html');
	writeFileSync(htmlPath, html);
	const context = await browser.newContext({
		viewport: { width: columns.length * (columnWidth + 8), height: 1000 },
		deviceScaleFactor: 2,
	});
	try {
		const page = await context.newPage();
		await page.goto(`file://${htmlPath}`);
		await page.waitForTimeout(300);
		const out = join(OUT_DIR, `1562-${viewport.name}.png`);
		await page.screenshot({ path: out, fullPage: true });
		return out;
	} finally {
		await context.close();
	}
};

if (compose) {
	// Composition-only mode: explicit PNG paths per column, PC + SP.
	const [beforePc, afterPc, homePc, beforeSp, afterSp, homeSp] = compose.split(',');
	mkdirSync(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
	try {
		for (const viewport of VIEWPORTS) {
			const isPc = viewport.name === 'pc1280';
			const files = {
				before: isPc ? beforePc : beforeSp,
				after: isPc ? afterPc : afterSp,
				home: isPc ? homePc : homeSp,
			};
			for (const [column, file] of Object.entries(files)) {
				if (!file || !file.endsWith('.png')) {
					throw new Error(`compose: missing ${column} path for ${viewport.name}`);
				}
			}
			const out = await composeRow(browser, viewport, files);
			console.log(`compose ${viewport.name} -> ${out}`);
		}
	} finally {
		await browser.close();
	}
	process.exit(0);
}

// --- harness (capture mode) ----------------------------------------------

// One page shaped like a public route body: consecutive PageSections
// on the shared grid — a hero entry, default body sections, a
// hairline-separated body section (spread heading), a full-bleed
// sunken tone band, a feature beat and a closing band. Every section
// exercises the DEFAULT prop contract (no `containerVariant` passed):
// the exact face the Home-standard refresh changes.
const harnessMainTsx = (harnessDir) => {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '${up}src/styles.css';
import { css } from '${up}styled-system/css';
import { PageSection } from '${up}src/editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '${up}src/editorial/primitives/blocks/SectionHeading.tsx';
import { Panel } from '${up}src/editorial/primitives/feedback/Panel.tsx';
import { Grid } from '${up}src/editorial/primitives/layout/Grid.tsx';

const bodyText = css({ fontFamily: 'sans', fontSize: 'md', lineHeight: '1.6', color: 'text.default', margin: '0' });

const paragraph = (key) =>
	createElement('p', { key, className: bodyText },
		'セクション区切りと余白リズムを確認するためのダミー段落です。PageSection が所有する paddingBlock の拍と、トーン帯のフルブリード面と本文幅の切り替えを実描画で比較します（Issue #1562）。');

const h = (props) => createElement(SectionHeading, props);

function SectionHarness() {
	return (
		createElement('main', { id: 'main' },
			createElement(PageSection, { rhythm: 'hero', labelledBy: 'h-hero', name: 'hero', testId: 'section-hero' },
				h({
					id: 'h-hero',
					eyebrow: 'Harness',
					title: 'セクション区切りの対比面',
					titleEn: 'PageSection harness',
					description: 'PageSection のリズム・区切り・フルブリード帯を Home 基準へ刷新した結果を、実描画で確認するためのハーネスページ（Issue #1562）。',
				}),
				paragraph('hero-p'),
			),
			createElement(PageSection, { labelledBy: 'h-body', name: 'body', testId: 'section-body' },
				h({
					id: 'h-body',
					eyebrow: 'Body',
					title: '既定の body リズム',
					description: '既定リズム（rhythm="body"）と既定の本文幅で並ぶセクション。隣接セクションとの間に表示される拍を Home の rowGap 拍と比較します。',
				}),
				paragraph('body-p'),
			),
			createElement(PageSection, { labelledBy: 'h-spread', name: 'body-spread', separator: true, testId: 'section-spread' },
				h({
					id: 'h-spread',
					variant: 'spread',
					eyebrow: 'Spread + hairline',
					title: '罫線区切りと spread 見出し',
					description: 'separator（borderTop 髪線）と spread 見出しを組み合わせた body セクション。罫線は Home のフッター髪線と同じ border.subtle。',
				}),
				paragraph('spread-p'),
			),
			createElement(PageSection, { tone: 'sunken', labelledBy: 'h-sunken', name: 'sunken', testId: 'section-sunken' },
				h({
					id: 'h-sunken',
					eyebrow: 'Tone band',
					title: 'フルブリードのトーン帯',
					description: 'トーン帯（sunken）はビューポート端まで広がり、本文だけが計測幅に収まります。',
				}),
				createElement(Grid, { columns: 3, gap: '4' },
					['A', 'B', 'C'].map((mark) =>
						createElement(Panel, { key: mark, padding: '4' },
							createElement('p', { className: bodyText }, \`Panel \${mark} — 帯の中身は本文幅に収まる。\`),
						),
					),
				),
			),
			createElement(PageSection, { rhythm: 'feature', labelledBy: 'h-feature', name: 'feature', testId: 'section-feature' },
				h({
					id: 'h-feature',
					eyebrow: 'Feature',
					title: '意図的な変拍（feature）',
					description: 'feature リズムのセクション。役割が得た大きめの拍がどの程度の余白になるかを確認します。',
				}),
				paragraph('feature-p'),
			),
			createElement(PageSection, { rhythm: 'closing', labelledBy: 'h-closing', name: 'closing', separator: true, testId: 'section-closing' },
				h({
					id: 'h-closing',
					eyebrow: 'Closing',
					title: 'クロージング帯',
					description: 'フッター隣接の closing リズム。',
				}),
				paragraph('closing-p'),
			),
		)
	);
}

const container = document.getElementById('root');
if (!container) throw new Error('harness root missing');
createRoot(container).render(createElement(SectionHarness));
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

/** Overflow + geometry probe for one element (or the document). */
const measureOverflow = (locator) =>
	locator.evaluate((node) => ({
		scrollWidth: node.scrollWidth,
		clientWidth: node.clientWidth,
	}));

const captureHome = async (browser, baseUrl, viewport) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: 'light',
		deviceScaleFactor: 2,
	});
	try {
		const page = await context.newPage();
		await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle', timeout: 90_000 });
		await page.waitForSelector('main *', { timeout: 30_000 });
		// The intro gates the sections below the hero on the hero
		// animations finishing (unconditional motion, Issue #1534) —
		// wait for the works section, then let images settle.
		await page.waitForSelector('#works, #github', { timeout: 30_000 }).catch(() => {});
		// Grant consent the way a visitor can so the band-free face
		// is captured (review of PR #1543).
		const consent = page.getByTestId('analytics-consent-grant');
		if (await consent.isVisible().catch(() => false)) {
			await consent.click();
			await page
				.waitForSelector('[data-testid="analytics-consent"]', {
					state: 'detached',
					timeout: 10_000,
				})
				.catch(() => {});
		}
		await page.waitForTimeout(1200);
		const m = await measureOverflow(page.locator('html'));
		const name = `home-${viewport.name}`;
		await page.screenshot({ path: join(OUT_DIR, `${name}.png`), fullPage: true });
		return {
			surface: 'home',
			viewport: viewport.name,
			...m,
			overflow: m.scrollWidth > m.clientWidth,
		};
	} finally {
		await context.close();
	}
};

const captureHarness = async (browser, baseUrl, viewport) => {
	const context = await browser.newContext({
		viewport: { width: viewport.width, height: viewport.height },
		colorScheme: 'light',
		deviceScaleFactor: 2,
	});
	try {
		const page = await context.newPage();
		page.on('pageerror', (error) => process.stderr.write(`[pageerror] ${error}\n`));
		await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
		await page.waitForSelector('main [data-container-variant]', { timeout: 30_000 });
		await page.waitForTimeout(300);
		const m = await measureOverflow(page.locator('html'));
		// The width-switch contract: record the resolved content width
		// of every section's Container (the live DOM check the review
		// reads instead of guessing from the class list).
		const containers = await page.evaluate(() =>
			[...document.querySelectorAll('[data-container-variant]')].map((el) => ({
				variant: el.getAttribute('data-container-variant'),
				width: el.getBoundingClientRect().width,
			})),
		);
		const sections = await page.evaluate(() =>
			[...document.querySelectorAll('section[data-rhythm]')].map((el) => ({
				rhythm: el.getAttribute('data-rhythm'),
				tone: el.getAttribute('data-tone'),
				paddingTop: getComputedStyle(el).paddingTop,
				paddingBottom: getComputedStyle(el).paddingBottom,
				borderTopWidth: getComputedStyle(el).borderTopWidth,
			})),
		);
		const name = `harness-${viewport.name}`;
		await page.screenshot({ path: join(OUT_DIR, `${name}.png`), fullPage: true });
		return {
			surface: 'harness',
			viewport: viewport.name,
			...m,
			overflow: m.scrollWidth > m.clientWidth,
			containers,
			sections,
		};
	} finally {
		await context.close();
	}
};

// --- run (capture mode) ---------------------------------------------------

// Build the harness once per invocation: the tree under capture is the
// labeled tree (before = pristine, after = refreshed PageSection).
rmSync(HARNESS_DIST, { recursive: true, force: true });
mkdirSync(join(REPO_ROOT, HARNESS_DIR), { recursive: true });
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(
	join(REPO_ROOT, HARNESS_DIR, 'index.html'),
	`<!doctype html>
<html lang="ja">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>PageSection harness (#1562)</title>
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

const server = await serveDirectory(HARNESS_DIST);
const observations = [];
let failures = 0;
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
try {
	for (const viewport of VIEWPORTS) {
		const harness = await captureHarness(browser, server.baseUrl, viewport);
		observations.push(harness);
		if (harness.overflow) failures += 1;
		// The width-switch contract per variant: `default` must resolve
		// to the 800px reading measure, `wide` to the 1024px canvas.
		for (const container of harness.containers) {
			const cap =
				container.variant === 'wide' ? 1024 : container.variant === 'default' ? 800 : null;
			if (cap !== null && container.width > cap + 1) {
				failures += 1;
				process.stderr.write(
					`- ${viewport.name}: container ${container.variant} resolved ${container.width}px > ${cap}px\n`,
				);
			}
		}
		console.log(
			`harness ${viewport.name} ${harness.scrollWidth}/${harness.clientWidth}${
				harness.overflow ? ' OVERFLOW' : ' ok'
			} containers=${JSON.stringify(harness.containers.map((c) => `${c.variant}:${Math.round(c.width)}`))}`,
		);
		const home = homeBaseUrl ? await captureHome(browser, homeBaseUrl, viewport) : null;
		if (home) {
			observations.push(home);
			if (home.overflow) failures += 1;
			console.log(
				`home ${viewport.name} ${home.scrollWidth}/${home.clientWidth}${home.overflow ? ' OVERFLOW' : ' ok'}`,
			);
		}
	}
} finally {
	await browser.close();
	await server.close();
}

writeFileSync(
	join(OUT_DIR, 'capture-1562-observations.json'),
	`${JSON.stringify(observations, null, '\t')}\n`,
);
if (failures > 0) {
	console.error(`capture-1562: ${failures} assertion(s) failed`);
	process.exit(1);
}
console.log('capture-1562: all surfaces pass');
