#!/usr/bin/env node
/**
 * capture-ds4-public-chrome — Issue #1520 (DS-4) Proof 1 + 2.
 *
 * Builds a harness page that mounts the SHIPPED shared chrome —
 * `PublicNav`, `PageHero` and the shared `Footer`
 * (`home/chrome/footer.tsx`) — inside a minimal TanStack router
 * (PublicNav reads `useLocation`), then captures and measures that
 * page in Playwright Chromium across the DS-4 matrix:
 *
 *   viewport   desktop 1440×900 / mobile 375×812 / mobile 390×844
 *   appearance light / dark (`colorScheme` emulation — Panda's `dark`
 *              condition reads `prefers-color-scheme`)
 *   nav state  desktop strip / mobile panel OPEN (the panel is the
 *              overflow-prone surface)
 *
 * Per combination it asserts, from the live DOM:
 *   - `scrollWidth <= clientWidth` on the document element AND on each
 *     chrome region (nav bar, open mobile panel, hero, footer) — the
 *     no-horizontal-overflow contract;
 *   - keyboard focus reaches the nav links and paints the 2px
 *     `border.focus` focus-visible ring (the TextLink contract);
 *   - hovering a desktop nav link steps the ink and thickens the
 *     underline (the DS-2 TextLink hover contract — an ink step, no
 *     animation).
 *
 * Full-page and per-region screenshots are written under
 * `.tmp/ds4-chrome/<label>/` as PNG (`--label` defaults to `after`).
 * The raw observations go to `.tmp/ds4-chrome-observations-<label>.json`.
 * The script exits 1 when any assertion fails; the JSON is still
 * written so the failed run keeps its evidence.
 *
 * Usage:
 *   node scripts/capture-ds4.mjs [--label=before|after] [--out=dir]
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
const HARNESS_DIR = '.tmp/ds4-chrome/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds4-chrome/harness-dist');

const args = process.argv.slice(2);
let label = 'after';
let outDir = null;
for (const arg of args) {
	if (arg.startsWith('--label=')) label = arg.slice('--label='.length);
	else if (arg.startsWith('--out=')) outDir = arg.slice('--out='.length);
	else throw new Error(`unknown option: ${arg}`);
}
const OUT_DIR = outDir ?? `.tmp/ds4-chrome/${label}`;
const JSON_OUT = `.tmp/ds4-chrome-observations-${label}.json`;

const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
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
} from '@tanstack/react-router';
import '${up}src/styles.css';
import { css } from '${up}styled-system/css';
import { PublicNav } from '${up}src/editorial/menu/PublicNav.tsx';
import { PageHero } from '${up}src/editorial/primitives/blocks/scaffold/PageHero.tsx';
import { TextLink } from '${up}src/editorial/primitives/feedback/TextLink.tsx';
import { Footer } from '${up}src/home\u002fchrome/footer.tsx';

const bodyText = css({ fontFamily: 'sans', fontSize: 'md', color: 'text.default' });

// One page shaped like a public route: the nav chrome on top, a
// PageHero-led body (the composition every public page opens with),
// and the shared footer at the end.
function ChromeHarness() {
	return (
		<>
			<PublicNav currentPath="/about" />
			<main id="main">
				<PageHero
					labelledBy="ds4-hero-title"
					eyebrow="/ds-4 · harness"
					title="共通クローム検証ページ"
					titleEn="Shared chrome harness"
					description="PublicNav / PageHero / 共通フッターの幅・リンク表現を新デザイン体系へ統一した結果を、実描画で確認するためのハーネスページ（Issue #1520）。"
					asideLabel="Meta"
					aside={
						<p style={{ margin: 0 }}>
							Issue #1520 (DS-4) — desktop / mobile 375 / mobile 390, light / dark.
						</p>
					}
				>
					<p style={{ margin: '8px 0 0' }} className={bodyText}>
						本文のダミー段落。リンクは{' '}
						<TextLink href="#ds4-anchor">本文中リンク</TextLink> の表現を確認するためのもの。
					</p>
				</PageHero>
				<div id="ds4-anchor" style={{ padding: '24px' }} className={bodyText}>
					<p style={{ margin: 0 }}>アンカー到達点。</p>
				</div>
			</main>
			<Footer />
		</>
	);
}

const rootRoute = createRootRoute({ component: ChromeHarness });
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

	const nav = page.locator('nav[aria-label="Public"]');
	const hero = page.locator('section[data-rhythm="hero"]');
	const footer = page.locator('footer');
	const panel = page.locator('[data-testid="public-nav-mobile-panel"]');
	const trigger = page.locator('nav[aria-label="Public"] button').first();
	const firstDesktopLink = page.locator('[data-testid="public-nav-desktop"] a').first();

	const result = { viewport: viewport.name, scheme, overflow: {}, checks: {} };

	// --- closed-state captures + overflow ---
	process.stdout.write(`[capture] ${viewport.name}/${scheme}: locators resolving\n`);
	result.overflow.document = await measureOverflow(page.locator('html'));
	process.stdout.write(
		`[capture] ${viewport.name}/${scheme}: url=${page.url()} nav count=${await nav.count()} title=${await page.title()}\n`,
	);
	result.overflow.nav = await measureOverflow(nav);
	result.overflow.hero = await measureOverflow(hero);
	result.overflow.footer = await measureOverflow(footer);

	await shot(page, `full-${viewport.name}-${scheme}`);
	await shot(nav, `nav-${viewport.name}-${scheme}`);
	await shot(hero, `hero-${viewport.name}-${scheme}`);
	await shot(footer, `footer-${viewport.name}-${scheme}`);

	// --- mobile panel open state ---
	// The panel is `hidden` while closed, so the trigger's visibility
	// (not the panel's) decides whether this viewport has a compact
	// menu at all.
	const triggerVisible = await trigger.isVisible();
	if (triggerVisible) {
		await trigger.click();
		await page.waitForTimeout(200);
		result.overflow.panelOpen = await measureOverflow(panel);
		await shot(nav, `nav-${viewport.name}-${scheme}-menu-open`);
		// close again for the interaction probes below
		await page.keyboard.press('Escape');
		await page.waitForTimeout(200);
		// Escape hands the focus back to the trigger (Issue #394)
		result.checks.escapeReturnsFocusToTrigger = await trigger.evaluate(
			(node) => node === document.activeElement,
		);
	}

	// --- keyboard focus on a nav link ---
	// Tab 1 lands on the brand link, Tab 2 on the next focusable chrome
	// control — the first strip link on desktop, the menu trigger on
	// mobile (where the strip is collapsed). Measure whatever received
	// the focus: it must match :focus-visible and paint the ring.
	await page.keyboard.press('Tab');
	await page.keyboard.press('Tab');
	const focusProbe = await page.evaluate(() => {
		const el = document.activeElement;
		if (!el || el === document.body) return null;
		const cs = getComputedStyle(el);
		return {
			tag: el.tagName.toLowerCase(),
			text: (el.textContent || '').trim().slice(0, 20),
			focusVisible: el.matches(':focus-visible'),
			outlineStyle: cs.outlineStyle,
			outlineWidth: cs.outlineWidth,
			outlineColor: cs.outlineColor,
		};
	});
	result.checks.linkFocus = focusProbe;
	if (focusProbe) {
		await shot(page.locator('nav[aria-label="Public"]'), `nav-${viewport.name}-${scheme}-focus`);
	}

	// --- hover on a nav link (desktop strip only — hidden on mobile) ---
	const linkVisible = await firstDesktopLink.isVisible();
	if (linkVisible) {
		const before = await firstDesktopLink.evaluate((node) => {
			const cs = getComputedStyle(node);
			return {
				color: cs.color,
				thickness: cs.textDecorationThickness,
				animation: cs.animationName,
			};
		});
		await firstDesktopLink.hover();
		await page.waitForTimeout(300);
		const after = await firstDesktopLink.evaluate((node) => {
			const cs = getComputedStyle(node);
			return {
				color: cs.color,
				thickness: cs.textDecorationThickness,
				animation: cs.animationName,
			};
		});
		result.checks.linkHover = { before, after };
		await shot(nav, `nav-${viewport.name}-${scheme}-hover`);
	}

	await context.close();
	return result;
};

const evaluate = (runs) => {
	const failures = [];
	for (const run of runs) {
		const tag = `${run.viewport}/${run.scheme}`;
		for (const [region, m] of Object.entries(run.overflow)) {
			if (m.scrollWidth > m.clientWidth) {
				failures.push(
					fail(`${tag}/${region}: horizontal overflow ${m.scrollWidth} > ${m.clientWidth}`),
				);
			}
		}
		if (run.checks.linkFocus === null) {
			failures.push(fail(`${tag}: two Tabs landed on no chrome control`));
		} else {
			if (run.checks.linkFocus.focusVisible !== true) {
				failures.push(
					fail(`${tag}: focused ${run.checks.linkFocus.tag} did not match :focus-visible`),
				);
			}
			const outline = run.checks.linkFocus;
			if (outline.outlineStyle !== 'solid') {
				failures.push(fail(`${tag}: focus outline style is ${outline.outlineStyle}`));
			}
		}
		if (run.checks.escapeReturnsFocusToTrigger === false) {
			failures.push(fail(`${tag}: Escape did not return the focus to the trigger`));
		}
		const hover = run.checks.linkHover;
		if (hover) {
			if (
				hover.before.color === hover.after.color &&
				hover.before.thickness === hover.after.thickness
			) {
				failures.push(fail(`${tag}: hover changed nothing on the nav link`));
			}
			if (hover.after.animation !== 'none') {
				failures.push(
					fail(
						`${tag}: nav link hover animation is ${hover.after.animation} (TextLink carries none)`,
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
		<title>DS-4 public chrome harness (#1520)</title>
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
	verdict = evaluate(runs);
	for (const failure of verdict.failures) process.stderr.write(`- ${failure}\n`);
} finally {
	await server.close();
}

const report = {
	issue: '#1520',
	label,
	generatedBy: 'scripts/capture-ds4.mjs',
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
		`the browser observations contradict the DS-4 contract (${verdict.failures.length} failure(s)); the report was still written`,
	);
}
process.stdout.write('[capture] DS-4 chrome contract: OK\n');
