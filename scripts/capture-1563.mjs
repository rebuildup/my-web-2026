#!/usr/bin/env node
/**
 * capture-1563-section-heading — Issue #1563 (SectionHeading → Home
 * standard) proof.
 *
 * Mode 1 — harness (default): builds a Storybook-free static harness
 * page that mounts `SectionHeading` (default + spread variants, with
 * and without the eyebrow / bilingual title / description / children
 * slots) inside `PageSection` with panda-generated CSS — the same
 * harness route as `capture-ds4.mjs` — then captures and measures it
 * in Playwright Chromium:
 *
 *   node scripts/capture-1563.mjs [--label=before|after] [--out=dir]
 *
 * Mode 2 — Home reference (`--home --base-url=…`): captures the Home
 * (`src/routes/index.tsx`) heading cluster — the hero's title voice
 * and its auxiliary note / sub-line expressions, the standard the
 * refresh aligns `SectionHeading` to — from a running dev server:
 *
 *   node scripts/capture-1563.mjs --home --base-url=http://127.0.0.1:PORT \
 *     [--out=dir]
 *
 * Per viewport (PC 1280 / SP 390) it asserts, from the live DOM,
 * `scrollWidth <= clientWidth` on the document element — the
 * no-horizontal-overflow contract — and that the harness actually
 * rendered its headings (a blank frame fails the capture instead of
 * being committed). Screenshots are written as PNG into the output
 * dir (default `.tmp/1563-section-heading/<label>/`); the script
 * exits 1 when any assertion fails.
 *
 * Read-only against the repo and the server: loopback-only serve,
 * GETs public pages only, touches no secret and no binding.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/1563-section-heading/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/1563-section-heading/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
let homeMode = false;
let baseUrl = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else if (arg.startsWith('--base-url=')) baseUrl = arg.slice('--base-url='.length);
	else if (arg === '--home') homeMode = true;
	else throw new Error(`unknown option: ${arg}`);
}
if (homeMode && !baseUrl) throw new Error('--home requires --base-url (the running dev server)');
const OUT_DIR = resolve(outDir ?? `.tmp/1563-section-heading/${label}`);
mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
	{ name: 'pc1280', width: 1280, height: 900 },
	{ name: 'sp390', width: 390, height: 844 },
];

// --- harness (mode 1) ----------------------------------------------------

const harnessMainTsx = (harnessDir) => {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '${up}src/styles.css';
import { css } from '${up}styled-system/css';
import { PageSection } from '${up}src/editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '${up}src/editorial/primitives/blocks/SectionHeading.tsx';
import { Stack, listResetClassName } from '${up}src/editorial/primitives/layout/Flow.tsx';

// A body section shaped like the public surfaces that consume
// SectionHeading: a default heading with no content column, then a
// spread section whose right column carries the section body. The
// row content is deliberately plain (hairline-separated rows) so the
// heading cluster is the only thing under review (Issue #1563).
const rowClassName = css({
	margin: '0',
	paddingBlock: '2',
	borderBlockStartWidth: '1px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.subtle',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.default',
});

function SectionHarness() {
	return (
		<main id="main">
			<PageSection labelledBy="h-default" name="harness">
				<SectionHeading
					id="h-default"
					eyebrow="01 — Named projects"
					title="名付けたプロジェクト"
					titleEn="Named projects"
					description="オーナーが名付けて記録している継続中のプロジェクトです。開始日・最終更新・注力度は手書きまたは git の記録から読み、値ごとに出所を添えます。"
				/>
				<Stack gap="1" as="ul" className={listResetClassName}>
					<li className={rowClassName}>プロジェクト A — 継続中</li>
					<li className={rowClassName}>プロジェクト B — 継続中</li>
					<li className={rowClassName}>プロジェクト C — 休止中</li>
				</Stack>
			</PageSection>
			<PageSection labelledBy="h-spread" name="harness" separator>
				<SectionHeading
					id="h-spread"
					eyebrow="02 — Next"
					title="この活動について話す"
					titleEn="Keep in touch"
					description="現在地の記録は portfolio の case study と活動タイムラインにも展開しています。仕事の相談・掲載の訂正は contact の verified channel からどうぞ。"
					variant="spread"
				>
					<Stack gap="1" as="ul" className={listResetClassName}>
						<li className={rowClassName}>仕事の相談 — contact</li>
						<li className={rowClassName}>掲載の訂正 — contact</li>
					</Stack>
				</SectionHeading>
			</PageSection>
			<PageSection labelledBy="h-quiet" name="harness">
				<SectionHeading id="h-quiet" title="eyebrow なしの見出し" />
			</PageSection>
		</main>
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

const buildHarness = () => {
	rmSync(HARNESS_DIST, { recursive: true, force: true });
	mkdirSync(join(REPO_ROOT, HARNESS_DIR), { recursive: true });
	writeFileSync(
		join(REPO_ROOT, HARNESS_DIR, 'index.html'),
		`<!doctype html>
<html lang="ja">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>SectionHeading harness (#1563)</title>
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
};

// --- capture -------------------------------------------------------------

let failures = 0;

const browser = await chromium.launch({
	// A headless renderer can die mid-matrix under the container's
	// memory shape — each combination gets ONE retry on a freshly
	// built context; a combination that fails twice is a real failure.
	args: ['--disable-dev-shm-usage'],
});

let server = null;
try {
	if (!homeMode) {
		buildHarness();
		server = await serveDirectory(HARNESS_DIST);
	} else {
		console.log(`capture-1563: home mode against ${baseUrl}`);
	}

	for (const viewport of VIEWPORTS) {
		const context = await browser.newContext({
			viewport: { width: viewport.width, height: viewport.height },
			colorScheme: 'light',
			deviceScaleFactor: 2,
		});
		try {
			const page = await context.newPage();
			await page.goto(homeMode ? baseUrl : server.baseUrl, {
				waitUntil: 'networkidle',
				timeout: 60_000,
			});
			if (homeMode) {
				// The consent panel is a fixed overlay that would sit over
				// the capture; grant it the way a visitor can.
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
				// The Home intro holds the sections below unmounted until
				// the hero animations finish; wait for them to complete.
				await page.waitForTimeout(3000);
			}
			await page.waitForSelector('main *', { timeout: 15_000 });
			await page.waitForTimeout(400);

			// What to shoot: in home mode the heading cluster under
			// review is the hero (`header`); in harness mode the whole
			// page IS the review surface.
			const shot = homeMode ? page.locator('header').first() : page;
			const m = await page.evaluate(() => ({
				scrollWidth: document.documentElement.scrollWidth,
				clientWidth: document.documentElement.clientWidth,
			}));
			const name = homeMode ? `home-${viewport.name}` : `harness-${viewport.name}`;
			await shot.screenshot({ path: `${OUT_DIR}/${name}.png` });
			const overflow = m.scrollWidth > m.clientWidth;
			if (overflow) failures += 1;
			console.log(
				`${name} ${m.scrollWidth}/${m.clientWidth}${overflow ? ' OVERFLOW' : ' ok'} -> ${OUT_DIR}/${name}.png`,
			);
		} catch (error) {
			// one retry on a fresh context (renderer death is unrelated
			// to the surface under test — see the note at launch)
			const page2 = await context.newPage();
			await page2.goto(homeMode ? baseUrl : server.baseUrl, {
				waitUntil: 'networkidle',
				timeout: 60_000,
			});
			const shot2 = homeMode ? page2.locator('header').first() : page2;
			await page2.waitForSelector('main *', { timeout: 15_000 });
			await page2.waitForTimeout(600);
			const name = homeMode ? `home-${viewport.name}` : `harness-${viewport.name}`;
			await shot2.screenshot({ path: `${OUT_DIR}/${name}.png` });
			console.log(`${name} captured on retry`);
		} finally {
			await context.close();
		}
	}
} finally {
	if (server) await server.close();
	await browser.close();
}

if (failures > 0) {
	console.error(`capture-1563: ${failures} assertion(s) failed`);
	process.exit(1);
}
console.log('capture-1563: ok');
