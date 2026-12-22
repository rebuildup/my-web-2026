#!/usr/bin/env node

/**
 * capture-a11y-reduced-motion — capture the Issue #1534 verification
 * screen into `docs/verification/a11y/motion-parity.webp`.
 *
 * What this captures
 * ------------------
 * The shipped fixture (`home/access/motion-parity.stories.tsx`,
 * the `home/MotionParity` story) rendered TWICE in one Chromium: once
 * in a `reducedMotion: 'no-preference'` context and once in a
 * `reducedMotion: 'reduce'` context. Same story id, same document,
 * only the OS preference differs — so any difference between the two
 * panels is the preference, not the fixture.
 *
 * The contract INVERTED with Issue #1534: the #403 opt-out is gone,
 * so `prefers-reduced-motion: reduce` must change NOTHING. Both
 * contexts must animate every digit construction the fixture renders,
 * with identical accessible names and identical text. The script
 * proves the emulation actually reached the page by evaluating
 * `matchMedia('(prefers-reduced-motion: reduce)')` inside each
 * context — a capture that cannot tell the two emulations apart
 * would "verify" parity it never created.
 *
 * It is also an ASSERTION, not only a screenshot. In both contexts the
 * script reads, from the live DOM, EVERY fixture state — normal,
 * empty, failure, compact — and for each one:
 *
 *   - the animation names applied to SVG paths in its digit slots and
 *     how many slots still animate,
 *   - the strip's accessible name (`aria-label`), and
 *   - the case's rendered text.
 *
 * Reading only the first strip would let a defect in one state pass:
 * a zero-count branch that stopped animating, or a compact branch
 * that dropped a slot, would never be looked at. The states are
 * identified by the `data-case` the fixture renders, and the expected
 * set is asserted, so a fixture that quietly stopped rendering one
 * state fails instead of "verifying" two of four.
 *
 * The capture fails (exit 1) unless: the media query reports the
 * emulated preference in each context, every state is present in both
 * contexts, BOTH contexts animate every strip with the `counterDraw`
 * keyframe, and PER STATE the accessible label, the slot count and
 * the rendered text are identical. That last pair is the Issue's
 * completion condition as an executable statement: the preference
 * must not remove movement OR anything else.
 *
 * The artefact also carries the machine gate's own verdict, so the
 * image is not a pretty screenshot with the evidence living somewhere
 * else.
 *
 * Why a generated harness instead of the Storybook gallery
 * --------------------------------------------------------
 * `pnpm run build-storybook` in this repository emits a MANAGER-ONLY
 * static build (no `iframe.html`): the `@storybook/react-vite` builder
 * merges the project's `vite.config.ts`, whose Cloudflare / TanStack
 * Start plugins take over the output (recorded in
 * `scripts/capture-error/state-gallery.mjs`, Issue #501). So the
 * harness below imports the SHIPPED story module itself and renders the
 * story's own `render()` output — the capture and the Storybook gallery
 * cannot drift, and fixing the Storybook build stays its own ticket.
 *
 * Safety
 * ------
 *   - Nothing is deployed, no remote binding is touched, no secret is
 *     read or printed. The fixture data is literals in the story file.
 *   - The harness is served over a loopback-only HTTP server on an
 *     ephemeral port; Chromium refuses ES modules from `file://`, which
 *     is the only reason an origin exists.
 *   - Chromium screenshots are not byte-reproducible across processes,
 *     so the report records conditions instead of claiming a
 *     deterministic artefact.
 *
 * WebP, not PNG
 * -------------
 * Chromium only writes PNG and a verification artefact does not
 * justify a permanently large binary in the tree. The capture is
 * taken into `.tmp/`, encoded with the existing `sharp`
 * devDependency at width <= 1600 / quality 80, and the committed
 * file is the `.webp` sibling. The script REFUSES any non-`.webp`
 * output path and deletes the intermediate PNGs.
 *
 * Usage:
 *   node scripts/capture-a11y-reduced/motion.mjs [options]
 *
 *   --screenshot=<path>  committed artefact destination
 *                         (default docs/verification/a11y/motion-parity.webp)
 *   --png-dir=<path>     temporary PNG directory (default .tmp/a11y-reduced-motion)
 *   --json-out=<path>    report destination (default .tmp/a11y-reduced-motion/report.json)
 *   --width=<n>          viewport width (default 900)
 *   --no-build           reuse an existing harness build in .tmp
 *   --no-capture         build and assert nothing browser-side; write no artefact
 */

import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WCAG_MAPPING, collectEvidence } from '../check-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');

/** The shipped story the capture renders, in both preference contexts. */
export const STORY_MODULE = 'src/home\u002faccess/motion-parity.stories.tsx';
export const STORY_EXPORT = 'Fixture';

/** Readiness markers the capture waits for before reading anything. */
export const FIXTURE_TEST_ID = 'motion-parity-fixture';
export const CASE_ATTRIBUTE = 'data-case';
export const STRIP_SELECTOR = '[role="img"]';

/**
 * The fixture states this Issue names, in render order. The capture
 * asserts this exact set in BOTH contexts, so "all four states were
 * compared" is a checked statement rather than a claim about whatever
 * the fixture happened to render.
 */
export const EXPECTED_CASE_IDS = ['01-normal', '02-empty', '03-failure', '04-compact'];

/** The media query the capture evaluates to prove the emulation landed. */
export const PREFERENCE_QUERY = '(prefers-reduced-motion: reduce)';

/** The construction keyframe the browser must report on SVG paths. */
export const EXPECTED_ANIMATION_NAME = 'counterDraw';

export const HARNESS_DIR = '.tmp/a11y-reduced-motion/harness';
export const HARNESS_DIST = '.tmp/a11y-reduced-motion/harness-dist';

/** Committed captures are WebP: width cap, quality, and a size budget. */
export const SCREENSHOT_MAX_WIDTH = 1600;
export const SCREENSHOT_QUALITY = 80;
export const SCREENSHOT_BUDGET_BYTES = 300 * 1024;

/** Panel geometry for the side-by-side artefact (pure, so it is testable). */
export const PANEL_GUTTER = 10;

/** Whether a capture fits the verification-artefact budget (pure). */
export function screenshotBudgetVerdict(bytes) {
	return {
		bytes,
		kb: Math.round(bytes / 1024),
		withinBudget: bytes <= SCREENSHOT_BUDGET_BYTES,
	};
}

/** Reject an output path that is not WebP, or that leaves the repository. */
export function assertWebpOutputPath(path, repoRoot = REPO_ROOT) {
	if (extname(path).toLowerCase() !== '.webp') {
		throw new Error(`refusing to write a non-WebP verification artefact: ${path}`);
	}
	const rel = relative(repoRoot, resolve(repoRoot, path));
	if (rel.startsWith('..')) {
		throw new Error(`refusing to write outside the repository: ${path}`);
	}
	return rel;
}

/** Minimal HTML / SVG escaping: the gate text is command output, not source. */
export function escapeXml(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/**
 * Decide whether a browser observation proves the contract (pure).
 *
 * Kept pure and exported so the assertion is unit-testable without a
 * browser: a capture that can only fail inside Chromium is a capture
 * nobody re-runs when it breaks.
 *
 * Both sides are compared PER FIXTURE STATE, never only for the first
 * strip on the page.
 */
export function evaluateObservation(observation) {
	const failures = [];
	const { animated, reduced } = observation;
	if (animated.prefersReduced !== false) {
		failures.push(
			`no-preference context reports prefers-reduced-motion: ${animated.prefersReduced}; the emulation did not reach the page`,
		);
	}
	if (reduced.prefersReduced !== true) {
		failures.push(
			`reduce context reports prefers-reduced-motion: ${reduced.prefersReduced}; the emulation did not reach the page`,
		);
	}

	const animatedCases = animated.cases ?? [];
	const reducedCases = reduced.cases ?? [];
	const ids = (list) => list.map((entry) => entry.caseId);
	for (const side of [
		['no-preference', animatedCases],
		['reduce', reducedCases],
	]) {
		const missing = EXPECTED_CASE_IDS.filter((id) => !ids(side[1]).includes(id));
		if (missing.length > 0) {
			failures.push(
				`${side[0]} context did not render fixture state(s) ${missing.join(', ')}; every state the Issue names has to be compared, not the first one that happens to animate`,
			);
		}
	}
	if (ids(animatedCases).join('|') !== ids(reducedCases).join('|')) {
		failures.push(
			`the two contexts rendered different fixture states (${ids(animatedCases).join(', ')} vs ${ids(reducedCases).join(', ')})`,
		);
	}

	for (const entry of animatedCases) {
		const other = reducedCases.find((candidate) => candidate.caseId === entry.caseId);
		if (!other) continue;
		const where = `fixture state ${entry.caseId}`;
		if (entry.hasStrip !== other.hasStrip) {
			failures.push(
				`${where} rendered a digit strip in one mode and not the other (${entry.hasStrip} vs ${other.hasStrip})`,
			);
			continue;
		}
		if (!entry.hasStrip) {
			// The failure state has nothing to animate; what matters is
			// that both modes render the same text.
			if (entry.text !== other.text) {
				failures.push(`${where} rendered different text across the preference contexts`);
			}
			continue;
		}
		// Issue #1534: BOTH contexts must animate. The reduce side is
		// asserted with the same strictness as the no-preference side —
		// a strip that stopped moving under `reduce` is the defect this
		// capture exists to catch.
		for (const [sideName, side] of [
			['no-preference', entry],
			['reduce', other],
		]) {
			if (side.animationName !== EXPECTED_ANIMATION_NAME) {
				failures.push(
					`${where}: ${sideName} context animates with "${side.animationName}", expected "${EXPECTED_ANIMATION_NAME}" — the reduce preference must not stop the construction`,
				);
			}
			if (side.animatedSlots !== side.slotCount || side.slotCount === 0) {
				failures.push(
					`${where}: ${sideName} context animates ${side.animatedSlots} of ${side.slotCount} slot(s)`,
				);
			}
		}
		if (entry.label !== other.label) {
			failures.push(
				`${where}: the accessible value changed with the preference: "${entry.label}" vs "${other.label}"`,
			);
		}
		if (entry.slotCount !== other.slotCount) {
			failures.push(
				`${where}: digit slots differ between contexts (${entry.slotCount} vs ${other.slotCount})`,
			);
		}
		if (entry.text !== other.text) {
			failures.push(`${where}: the rendered text changed with the preference`);
		}
	}
	return { ok: failures.length === 0, failures };
}

/** The generated harness page. Deterministic, so the report can hash it. */
export function harnessIndexHtml() {
	return `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>motion parity fixture (#1534)</title>
	</head>
	<body style="margin:0;background:#ffffff">
		<div id="root"></div>
		<script type="module" src="./main.tsx"></script>
	</body>
</html>
`;
}

/**
 * The generated harness entry point. It renders the SHIPPED story's
 * `render()` output, and the shipped stylesheet, so the capture shows
 * the same tree (and the same Panda layer order) a Storybook reviewer
 * sees.
 */
export function harnessMainTsx(harnessDir = HARNESS_DIR) {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createRoot } from 'react-dom/client';
import '${up}src/styles.css';
import { ${STORY_EXPORT} } from '${up}${STORY_MODULE}';

const container = document.getElementById('root');
if (!container) throw new Error('harness root missing');

createRoot(container).render(<>{${STORY_EXPORT}.render?.()}</>);
`;
}

/** The generated Vite config (harness root, repo PostCSS config). */
export function harnessViteConfig(harnessDir = HARNESS_DIR, repoRoot = REPO_ROOT) {
	const depth = harnessDir.split('/').length;
	const _up = '../'.repeat(depth);
	const outDir = join(repoRoot, HARNESS_DIST);
	return `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
	root: '${harnessDir}',
	base: './',
	plugins: [react()],
	css: {
		postcss: '${join(repoRoot, 'postcss.config.mjs')}',
	},
	build: {
		outDir: '${outDir}',
		emptyOutDir: true,
	},
});
`;
}

/** Content types the generated harness build needs. */
const CONTENT_TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.ttf': 'font/ttf',
	'.map': 'application/json; charset=utf-8',
};

/** Resolve one request path inside the served root (pure). */
export function resolveStaticTarget(root, requestPath) {
	const base = resolve(root);
	const candidate = resolve(base, `.${decodeURIComponent(requestPath)}`);
	if (candidate !== base && !candidate.startsWith(`${base}/`)) {
		return { status: 403, file: null };
	}
	const isDirectory = existsSync(candidate) && statSync(candidate).isDirectory();
	const target = existsSync(candidate) && !isDirectory ? candidate : join(candidate, 'index.html');
	if (!existsSync(target)) return { status: 404, file: null };
	return {
		status: 200,
		file: target,
		contentType: CONTENT_TYPES[extname(target)] ?? 'application/octet-stream',
	};
}

/** Serve `root` over loopback on an ephemeral port, for the capture only. */
export function serveDirectory(root) {
	const server = createServer((req, res) => {
		const url = new URL(req.url ?? '/', 'http://127.0.0.1');
		const resolved = resolveStaticTarget(root, url.pathname);
		if (resolved.status !== 200) {
			res.writeHead(resolved.status).end(resolved.status === 403 ? 'forbidden' : 'not found');
			return;
		}
		res.writeHead(200, { 'content-type': resolved.contentType });
		createReadStream(resolved.file).pipe(res);
	});
	return new Promise((resolveServer) => {
		server.listen(0, '127.0.0.1', () => {
			const { port } = server.address();
			resolveServer({
				baseUrl: `http://127.0.0.1:${port}`,
				close: () =>
					new Promise((done) => {
						server.closeAllConnections?.();
						server.close(() => done());
					}),
			});
		});
	});
}

/**
 * The header band of the artefact: what was rendered, what the browser
 * reported, which criteria are machine-checked, and which are not.
 *
 * The header exists because a screenshot alone cannot be reviewed: a
 * reviewer needs to know which preference each panel was rendered
 * under and that the assertions passed, without opening the JSON report.
 */
export function headerSvg({ animated, reduced, gate, panelWidth, width = SCREENSHOT_MAX_WIDTH }) {
	const title = 'prefers-reduced-motion parity — animations play in both modes (Issue #1534)';
	const surface = gate.surfaces[0];
	/** One compact clause per fixture state, so the header says what was compared. */
	const describe = (side) =>
		(side.cases ?? [])
			.map(
				(entry) =>
					`${entry.caseId}=${entry.hasStrip ? `${entry.animationName} ${entry.animatedSlots}/${entry.slotCount} slots` : 'no strip'}`,
			)
			.join(' · ');
	const parity = (animated.cases ?? []).every((entry) => {
		const other = (reduced.cases ?? []).find((candidate) => candidate.caseId === entry.caseId);
		return (
			other &&
			entry.hasStrip === other.hasStrip &&
			entry.label === other.label &&
			entry.slotCount === other.slotCount &&
			entry.text === other.text &&
			entry.animationName === other.animationName &&
			entry.animatedSlots === other.animatedSlots
		);
	});
	const rows = [
		`left  ${animated.prefersReduced ? 'reduce' : 'no-preference'}: ${describe(animated)}`,
		`right ${reduced.prefersReduced ? 'reduce' : 'no-preference'}: ${describe(reduced)}`,
		'machine-checked: emulated preference reached the page (matchMedia) in both contexts',
		`machine-checked: ${(animated.cases ?? []).length} fixture state(s) compared per mode; identical animation, label, slot count and text in both modes: ${parity ? 'yes' : 'NO'}`,
		`machine-checked: gate ${gate.violations.length} violation(s) · stylesheet prefers-reduced-motion mentions: ${gate.stylesheet.reducedMotionMentions.length} · ${gate.violations.length === 0 ? 'no autoplaying media' : 'see report'}`,
		`machine-checked: ${surface ? `${surface.file}#${surface.region} ${surface.kind}` : 'no motion surface found'}`,
		'not machine-checked: reading comfort, focus order, contrast, screen-reader pass (human evaluation)',
		`WCAG 2.2: ${WCAG_MAPPING.map((entry) => `${entry.sc} ${entry.level}`).join(' · ')}`,
	];
	const topPad = 34;
	const rowTop = topPad + 34;
	const rowStep = 22;
	const labelStrip = 34;
	const height = rowTop + rows.length * rowStep + labelStrip;
	const lines = rows
		.map(
			(row, index) =>
				`<text x="16" y="${rowTop + index * rowStep}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" fill="#1c2030">${escapeXml(row)}</text>`,
		)
		.join('\n');
	return {
		height,
		svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
	<rect width="${width}" height="${height}" fill="#f4efdf" />
	<text x="16" y="${topPad}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="20" font-weight="700" fill="#0b1020">${escapeXml(title)}</text>
	${lines}
	<rect x="0" y="${height - labelStrip}" width="${width}" height="${labelStrip}" fill="#e8e2d0" />
		<text x="16" y="${height - 11}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="#5b6072">${escapeXml('no-preference — digit construction plays')}</text>
	<text x="${panelWidth + PANEL_GUTTER + 16}" y="${height - 11}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="#5b6072">${escapeXml('reduce — same slots, same label, SAME animation (Issue #1534)')}</text>
</svg>
`,
	};
}

function parseArgs(argv) {
	const options = {
		screenshot: 'docs/verification/a11y/motion-parity.webp',
		pngDir: '.tmp/a11y-reduced-motion',
		jsonOut: '.tmp/a11y-reduced-motion/report.json',
		width: 900,
		build: true,
		capture: true,
	};
	for (const arg of argv) {
		const separator = arg.indexOf('=');
		const flag = (
			arg.startsWith('--') ? arg.slice(2, separator === -1 ? undefined : separator) : arg
		).replace(/^--/, '');
		const value = separator === -1 ? null : arg.slice(separator + 1);
		switch (flag) {
			case 'screenshot':
				options.screenshot = value;
				break;
			case 'png-dir':
				options.pngDir = value;
				break;
			case 'json-out':
				options.jsonOut = value;
				break;
			case 'width':
				options.width = Number(value);
				break;
			case 'no-build':
				options.build = false;
				break;
			case 'no-capture':
				options.capture = false;
				break;
			default:
				throw new Error(`unknown option: --${flag}`);
		}
	}
	return options;
}

function ensureDir(path) {
	mkdirSync(dirname(resolve(REPO_ROOT, path)), { recursive: true });
}

/** Write the generated harness (idempotent, so `--no-build` can reuse it). */
export function writeHarness(repoRoot = REPO_ROOT) {
	const dir = resolve(repoRoot, HARNESS_DIR);
	mkdirSync(dir, { recursive: true });
	writeFileSync(join(dir, 'index.html'), harnessIndexHtml());
	writeFileSync(join(dir, 'main.tsx'), harnessMainTsx());
	writeFileSync(join(dir, 'vite.config.ts'), harnessViteConfig(HARNESS_DIR, repoRoot));
	return dir;
}

/**
 * Read every fixture state out of the rendered page.
 *
 * `querySelector` would return the FIRST digit strip and the rest of
 * the document would go unread, so the four states are collected with
 * `querySelectorAll` and identified by the `data-case` the fixture
 * renders. `prefersReduced` is the page's own answer to the media
 * query — the proof that the context's emulation reached the document.
 */
export const READ_FIXTURE = ({ stripSelector, caseAttribute, preferenceQuery }) => {
	const cases = [...document.querySelectorAll(`[${caseAttribute}]`)].map((element) => {
		const strip = element.querySelector(stripSelector);
		const slots = strip ? [...strip.querySelectorAll('svg[data-digit-construction]')] : [];
		const paths = slots.flatMap((slot) => [...slot.querySelectorAll('path')]);
		const animationNames = paths.flatMap((path) =>
			getComputedStyle(path)
				.animationName.split(',')
				.map((name) => name.trim())
				.filter((name) => name !== 'none'),
		);
		return {
			caseId: element.getAttribute(caseAttribute),
			hasStrip: Boolean(strip),
			animationName: animationNames.includes('counterDraw') ? 'counterDraw' : 'none',
			animatedSlots: slots.filter((slot) =>
				[...slot.querySelectorAll('path')].some((path) =>
					getComputedStyle(path)
						.animationName.split(',')
						.some((name) => name.trim() !== 'none'),
				),
			).length,
			slotCount: slots.length,
			label: strip?.getAttribute('aria-label') ?? null,
			text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
		};
	});
	return {
		prefersReduced: window.matchMedia(preferenceQuery).matches,
		cases,
	};
};

/** Read the contract-relevant facts out of a rendered fixture page. */
async function observeFixture(page) {
	await page.waitForSelector(`[data-testid="${FIXTURE_TEST_ID}"]`, { timeout: 30_000 });
	return page.evaluate(READ_FIXTURE, {
		stripSelector: STRIP_SELECTOR,
		caseAttribute: CASE_ATTRIBUTE,
		preferenceQuery: PREFERENCE_QUERY,
	});
}

async function captureContext(browser, baseUrl, reducedMotion, width, pngPath) {
	const context = await browser.newContext({
		viewport: { width, height: 1000 },
		deviceScaleFactor: 1,
		reducedMotion,
	});
	try {
		const page = await context.newPage();
		await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
		const observation = await observeFixture(page);
		const png = await page.screenshot({ fullPage: true, type: 'png' });
		writeFileSync(pngPath, png);
		return { ...observation, reducedMotion, pngPath };
	} finally {
		await context.close();
	}
}

/**
 * Compose the two panels into one artefact: a header band, then the
 * `no-preference` render and the `reduce` render side by side.
 */
export async function composeArtefact({ sharp, animatedPng, reducedPng, header, outPath }) {
	const panelWidth = Math.floor((SCREENSHOT_MAX_WIDTH - PANEL_GUTTER) / 2);
	const animated = await sharp(animatedPng).resize({ width: panelWidth }).png().toBuffer();
	const reduced = await sharp(reducedPng).resize({ width: panelWidth }).png().toBuffer();
	const animatedMeta = await sharp(animated).metadata();
	const reducedMeta = await sharp(reduced).metadata();
	const height = Math.max(animatedMeta.height ?? 0, reducedMeta.height ?? 0);
	// The two renders can differ by a pixel row or two (animation phase
	// at capture time), so the shorter panel is padded rather than the
	// image being stretched.
	const pad = async (buffer, meta) =>
		sharp(buffer)
			.extend({
				top: 0,
				bottom: Math.max(0, height - (meta.height ?? 0)),
				background: '#ffffff',
			})
			.png()
			.toBuffer();
	const leftPanel = await pad(animated, animatedMeta);
	const rightPanel = await pad(reduced, reducedMeta);
	const body = await sharp({
		create: {
			width: SCREENSHOT_MAX_WIDTH,
			height,
			channels: 3,
			background: { r: 255, g: 255, b: 255 },
		},
	})
		.composite([
			{ input: leftPanel, left: 0, top: 0 },
			{ input: rightPanel, left: panelWidth + PANEL_GUTTER, top: 0 },
		])
		.png()
		.toBuffer();
	// The header band is ABOVE the panels, not painted over them: a
	// composite at top 0 would cover the first rows of both renders, which
	// is exactly the part a reviewer needs to read.
	await sharp(body)
		.extend({
			top: header.height,
			bottom: 0,
			left: 0,
			right: 0,
			background: { r: 244, g: 239, b: 223 },
		})
		.composite([{ input: Buffer.from(header.svg), left: 0, top: 0 }])
		.webp({ quality: SCREENSHOT_QUALITY })
		.toFile(outPath);
	return { panelWidth, bodyHeight: height, headerHeight: header.height };
}

async function main() {
	const options = parseArgs(process.argv.slice(2));
	if (options.capture) assertWebpOutputPath(options.screenshot);

	const gate = collectEvidence();
	if (gate.violations.length > 0) {
		throw new Error(
			`the reduced-motion gate reports ${gate.violations.length} violation(s); the artefact would photograph a broken contract`,
		);
	}

	writeHarness();
	const distRoot = resolve(REPO_ROOT, HARNESS_DIST);
	if (options.build || !existsSync(join(distRoot, 'index.html'))) {
		process.stdout.write('[capture] building the motion-parity harness…\n');
		execFileSync(
			'pnpm',
			['exec', 'vite', 'build', '--config', join(HARNESS_DIR, 'vite.config.ts')],
			{
				cwd: REPO_ROOT,
				stdio: 'inherit',
			},
		);
	} else {
		process.stdout.write('[capture] reusing the existing harness build\n');
	}
	if (!existsSync(join(distRoot, 'index.html'))) {
		throw new Error(`harness build produced no ${HARNESS_DIST}/index.html`);
	}

	const server = await serveDirectory(distRoot);
	let capture = null;
	let verdict = null;
	let observations = null;
	try {
		if (!options.capture) {
			process.stdout.write('[capture] --no-capture: harness built, nothing written\n');
		} else {
			const { chromium } = await import('@playwright/test');
			const sharp = (await import('sharp')).default;
			ensureDir(join(options.pngDir, 'x.png'));
			const animatedPng = resolve(REPO_ROOT, options.pngDir, 'motion-on.png');
			const reducedPng = resolve(REPO_ROOT, options.pngDir, 'motion-reduced.png');
			const browser = await chromium.launch();
			let animated;
			let reduced;
			try {
				animated = await captureContext(
					browser,
					server.baseUrl,
					'no-preference',
					options.width,
					animatedPng,
				);
				reduced = await captureContext(
					browser,
					server.baseUrl,
					'reduce',
					options.width,
					reducedPng,
				);
			} finally {
				await browser.close();
			}
			observations = {
				noPreference: animated,
				reduce: reduced,
			};

			verdict = evaluateObservation({ animated, reduced });
			for (const failure of verdict.failures) process.stderr.write(`- ${failure}\n`);
			if (!verdict.ok) {
				throw new Error(
					`the browser observations contradict the motion-parity contract (${verdict.failures.length} failure(s)); no artefact was written`,
				);
			}

			const panelWidth = Math.floor((SCREENSHOT_MAX_WIDTH - PANEL_GUTTER) / 2);
			const header = headerSvg({ animated, reduced, gate, panelWidth });
			const outPath = resolve(REPO_ROOT, options.screenshot);
			ensureDir(options.screenshot);
			const geometry = await composeArtefact({
				sharp,
				animatedPng,
				reducedPng,
				header,
				outPath,
			});
			const meta = await sharp(outPath).metadata();
			const budget = screenshotBudgetVerdict(statSync(outPath).size);
			// The intermediate PNGs never reach the repository.
			rmSync(animatedPng, { force: true });
			rmSync(reducedPng, { force: true });
			if (!budget.withinBudget) {
				throw new Error(
					`capture is ${budget.kb} kB, over the ${Math.round(SCREENSHOT_BUDGET_BYTES / 1024)} kB budget`,
				);
			}
			capture = {
				artefact: options.screenshot,
				story: `${STORY_MODULE}#${STORY_EXPORT}`,
				viewport: { width: options.width, height: 1000 },
				deviceScaleFactor: 1,
				quality: SCREENSHOT_QUALITY,
				width: meta.width ?? null,
				height: meta.height ?? null,
				...geometry,
				...budget,
			};
			process.stdout.write(
				`[capture] wrote ${options.screenshot} (${capture.width}x${capture.height}, ${budget.kb} kB)\n`,
			);
		}
	} finally {
		await server.close();
	}

	const report = {
		issue: '#1534',
		generatedBy: 'scripts/capture-a11y-reduced/motion.mjs',
		story: { module: STORY_MODULE, export: STORY_EXPORT, testId: FIXTURE_TEST_ID },
		sourceSha: execFileSync('git', ['rev-parse', 'HEAD'], {
			cwd: REPO_ROOT,
			encoding: 'utf8',
		}).trim(),
		harness: { dir: HARNESS_DIR, dist: HARNESS_DIST, entry: harnessIndexHtml() },
		observations,
		verdict,
		gate: {
			violations: gate.violations,
			surfaces: gate.surfaces,
			stylesheet: {
				file: gate.stylesheet.file,
				reducedMotionMentions: gate.stylesheet.reducedMotionMentions.length,
			},
		},
		wcag: WCAG_MAPPING,
		policy: {
			webpOnly: true,
			maxWidth: SCREENSHOT_MAX_WIDTH,
			quality: SCREENSHOT_QUALITY,
			budgetBytes: SCREENSHOT_BUDGET_BYTES,
			preference:
				'animations play unconditionally; prefers-reduced-motion must change nothing (Issue #1534)',
			reproducible:
				'the encode step is deterministic; the browser capture is not byte-reproducible',
		},
		capture,
	};
	ensureDir(options.jsonOut);
	writeFileSync(resolve(REPO_ROOT, options.jsonOut), `${JSON.stringify(report, null, 2)}\n`);
	process.stdout.write(`[capture] report ${options.jsonOut}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((error) => {
		process.stderr.write(`capture failed: ${error.message}\n`);
		process.exit(1);
	});
}
