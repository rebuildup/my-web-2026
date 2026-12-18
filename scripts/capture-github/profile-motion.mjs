#!/usr/bin/env node

/**
 * capture-github-profile-motion — Issue #1359 motion evidence harness.
 *
 * What this does
 * ---------------
 * 1. Bundles `scripts/github-profile/motion-entry.ts` with
 *    `vite build --ssr` and runs it to render the 16 standalone
 *    profile SVGs (identity / vitals / top-langs / activity-map ×
 *    dark / light × desktop 800 / mobile 400) with the CURRENT
 *    `src/http/github-profile/` renderers — the same fixture data as
 *    `bands.test.ts`.
 * 2. Captures each SVG in a headless Chromium in the SAME embed
 *    state the public README uses: `<img src="data:image/svg+xml…">`.
 *    Frames are taken at fixed offsets after image decode; pixel
 *    diffs between frames are the machine verdict that the entrance
 *    animation actually progresses, settles once and does not replay.
 * 3. Also captures two reduced-motion probes per variant. Since
 *    Issue #1534 there is no reduced-motion opt-out anywhere, so the
 *    probes now prove PARITY, not suppression:
 *      - `<img>` embed inside a `reducedMotion: 'reduce'` context —
 *        recorded alongside the settle frame.
 *      - the SVG as a TOP-LEVEL document (`file://` navigation) in a
 *        reduce context — the computed animation-name read must
 *        report the SAME animated elements a no-preference document
 *        reports. That is the machine verdict that the preference
 *        changes nothing.
 * 4. Asserts the SVG markup contract: `animation-fill-mode: both`
 *    longhand present, the `backwards forwards` shorthand absent,
 *    and NO `prefers-reduced-motion` opt-out anywhere in the
 *    stylesheet (Issue #1534).
 * 5. Writes the 16 SVGs to `docs/verification/github-profile/
 *    v22-motion/svg/` and 7-tile contact sheets next to them.
 *
 * Usage
 * -----
 *   node scripts/capture-github/profile-motion.mjs [--check]
 *
 * `--check` renders and asserts but writes nothing (CI-safe smoke).
 *
 * Safety
 * ------
 *   - Read-only against the repo; writes only under
 *     `docs/verification/github-profile/v22-motion/` and `.tmp/`.
 *   - No network, no secrets, no deploy.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const ENTRY_TS = join(REPO_ROOT, 'scripts', 'scripts/github-profile/motion-entry.ts');
const WORK_DIR = join(REPO_ROOT, '.tmp', 'github-profile-motion');
const DIST_DIR = join(WORK_DIR, 'dist');
const SVG_DIR = join(WORK_DIR, 'svg');
const EVIDENCE_DIR = join(REPO_ROOT, 'docs', 'verification', 'github-profile', 'v22-motion');
const EVIDENCE_SVG_DIR = join(EVIDENCE_DIR, 'svg');

const SURFACES = ['identity', 'vitals', 'top-langs', 'activity-map'];
const VARIANTS = [];
for (const surface of SURFACES) {
	for (const theme of ['dark', 'light']) {
		for (const layout of ['desktop', 'mobile']) {
			VARIANTS.push({ surface, theme, layout, name: `${surface}-${theme}-${layout}` });
		}
	}
}

// Frame offsets (ms after <img> decode) and labels for the contact
// sheet. The entrance contract ends <= ~1.8s; 2200ms is the settled
// frame and 3600ms proves nothing replays.
const MOTION_FRAMES = [
	{ at: 60, label: '60ms' },
	{ at: 260, label: '260ms' },
	{ at: 560, label: '560ms' },
	{ at: 960, label: '960ms' },
	{ at: 1460, label: '1460ms' },
];
const SETTLE_AT = 2200;
const REPLAY_CHECK_AT = 3600;
const REDUCE_PROBE_AT = 800;
const DIFF_THRESHOLD = 64; // differing raw bytes that count as "changed"

function sh(cmd, args, opts = {}) {
	return execFileSync(cmd, args, { cwd: REPO_ROOT, encoding: 'utf8', ...opts });
}

function buildEntry() {
	rmSync(DIST_DIR, { recursive: true, force: true });
	mkdirSync(DIST_DIR, { recursive: true });
	// The project vite.config.ts loads the TanStack Start / Cloudflare
	// plugins, which take over the build — same reason
	// scripts/capture-a11y-reduced/motion.mjs writes its own harness config.
	// This one is intentionally empty: the entry is pure TS string
	// rendering, no framework plugins needed.
	const configPath = join(WORK_DIR, 'vite.config.mjs');
	writeFileSync(configPath, 'export default {};\n');
	sh('pnpm', [
		'exec',
		'vite',
		'build',
		'--config',
		configPath,
		'--ssr',
		ENTRY_TS,
		'--outDir',
		DIST_DIR,
		'--logLevel',
		'error',
	]);
	const entry = join(DIST_DIR, 'github-profile-motion-entry.js');
	if (!existsSync(entry)) {
		// vite names the output after the entry file
		const alt = readdirSync(DIST_DIR).find((f) => f.endsWith('.js'));
		if (!alt) throw new Error(`vite build produced no JS in ${DIST_DIR}`);
		return join(DIST_DIR, alt);
	}
	return entry;
}

function renderSvgs() {
	rmSync(SVG_DIR, { recursive: true, force: true });
	mkdirSync(SVG_DIR, { recursive: true });
	const bundle = buildEntry();
	sh('node', [bundle, SVG_DIR]);
	const files = readdirSync(SVG_DIR).filter((f) => f.endsWith('.svg'));
	if (files.length !== VARIANTS.length) {
		throw new Error(`expected ${VARIANTS.length} SVGs, got ${files.length}`);
	}
}

function svgDataUri(svg) {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXmlText(s) {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function labelSvg(text, width, height) {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#1c1f26"/><text x="8" y="${height - 8}" font-family="monospace" font-size="12" fill="#9aa0aa">${escapeXmlText(text)}</text></svg>`;
}

async function captureVariant(browser, variant, svgAbsPath) {
	const svg = readFileSync(svgAbsPath, 'utf8');
	const width = variant.layout === 'mobile' ? 400 : 800;
	// viewBox height is read from the SVG itself for a snug viewport
	const vb = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
	const height = vb ? Number(vb[2]) : 400;

	const frames = {};
	const reduceFrames = {};

	async function shotInContext(mode /* 'img' | 'doc' */, atMs, reducedMotion) {
		const context = await browser.newContext({
			viewport: { width: width + 40, height: height + 60 },
			reducedMotion,
		});
		try {
			const page = await context.newPage();
			if (mode === 'img') {
				await page.setContent(
					`<!doctype html><body style="margin:20px;background:#888"><img id="t" src="${svgDataUri(svg)}" style="display:block"></body>`,
				);
				await page.waitForFunction(() => {
					const img = document.getElementById('t');
					return img?.complete && img.naturalWidth > 0;
				});
				const img = page.locator('#t');
				await img.evaluate((el) => el.decode().catch(() => {}));
				await page.waitForTimeout(atMs);
				return { png: await img.screenshot({ type: 'png' }), anim: null };
			}
			// document mode: navigate the SVG file itself. The computed
			// animation-name probe is timing-independent — a finished
			// animation still reports its keyframe name, while the
			// reduce kill rule reports 'none' — so it certifies the
			// @media opt-out where pixel timing cannot (short
			// animations may already be done at any fixed offset).
			await page.goto(`file://${svgAbsPath}`);
			await page.waitForTimeout(atMs + 400); // doc nav settle margin
			const anim = await page.evaluate(() => {
				let animated = 0;
				const names = new Set();
				for (const el of document.querySelectorAll('*')) {
					const n = getComputedStyle(el).animationName;
					if (n && n !== 'none') {
						animated += 1;
						names.add(n);
					}
				}
				return { animated, names: [...names] };
			});
			return {
				png: await page.screenshot({
					type: 'png',
					clip: { x: 0, y: 0, width, height },
				}),
				anim,
			};
		} finally {
			await context.close();
		}
	}

	// Normal-motion img embed: one context, sequential timed shots.
	{
		const context = await browser.newContext({
			viewport: { width: width + 40, height: height + 60 },
			reducedMotion: 'no-preference',
		});
		try {
			const page = await context.newPage();
			await page.setContent(
				`<!doctype html><body style="margin:20px;background:#888"><img id="t" src="${svgDataUri(svg)}" style="display:block"></body>`,
			);
			await page.waitForFunction(() => {
				const img = document.getElementById('t');
				return img?.complete && img.naturalWidth > 0;
			});
			const img = page.locator('#t');
			await img.evaluate((el) => el.decode().catch(() => {}));
			const t0 = Date.now();
			for (const f of [
				...MOTION_FRAMES,
				{ at: SETTLE_AT, label: 'settle' },
				{ at: REPLAY_CHECK_AT, label: 'replay' },
			]) {
				const wait = f.at - (Date.now() - t0);
				if (wait > 0) await page.waitForTimeout(wait);
				frames[f.label] = await img.screenshot({ type: 'png' });
			}
		} finally {
			await context.close();
		}
	}
	// reduced-motion probes. The img-reduce frame is compared against
	// the img-embed settle frame (same geometry). The doc probes use a
	// computed animation-name read in BOTH contexts: since Issue #1534
	// the reduce document must report the SAME animated elements as
	// the no-preference document — parity is the contract, and the
	// read is timing-independent (a finished animation still reports
	// its keyframe name).
	const imgReduce = await shotInContext('img', REDUCE_PROBE_AT, 'reduce');
	const docReduce = await shotInContext('doc', REDUCE_PROBE_AT, 'reduce');
	const docNormal = await shotInContext('doc', REDUCE_PROBE_AT, 'no-preference');
	reduceFrames.img = imgReduce.png;
	reduceFrames.doc = docReduce.png;

	return {
		frames,
		reduceFrames,
		settle: frames.settle,
		replay: frames.replay,
		docAnim: { reduce: docReduce.anim, normal: docNormal.anim },
	};
}

async function rawPixels(png) {
	const sharp = (await import('sharp')).default;
	const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
	return { data, info };
}

async function diffBytes(a, b) {
	const [pa, pb] = await Promise.all([rawPixels(a), rawPixels(b)]);
	if (pa.info.width !== pb.info.width || pa.info.height !== pb.info.height) {
		return Number.MAX_SAFE_INTEGER;
	}
	let diff = 0;
	const n = Math.min(pa.data.length, pb.data.length);
	for (let i = 0; i < n; i += 4) {
		// compare RGB only (alpha may differ on edge antialiasing)
		if (
			pa.data[i] !== pb.data[i] ||
			pa.data[i + 1] !== pb.data[i + 1] ||
			pa.data[i + 2] !== pb.data[i + 2]
		) {
			diff++;
		}
	}
	return diff;
}

function assertMarkup(svg, name) {
	const problems = [];
	if (!/animation-fill-mode:\s*both/.test(svg))
		problems.push('missing animation-fill-mode:both longhand');
	if (/animation:[^;]*\bbackwards\b[^;]*\bforwards\b/.test(svg)) {
		problems.push('shorthand fill-mode keywords still present');
	}
	// Issue #1534: the SVG must carry NO reduced-motion opt-out — the
	// preference is not consulted anywhere in the shipped markup.
	if (/@media[^{]*prefers-reduced-motion/.test(svg)) {
		problems.push('a prefers-reduced-motion @media rule is still shipped');
	}
	if (/prefers-reduced-motion/.test(svg)) {
		problems.push('prefers-reduced-motion appears in the SVG markup');
	}
	if (problems.length > 0) {
		throw new Error(`${name}: markup contract failed — ${problems.join('; ')}`);
	}
}

async function composeSheet(pngs, labels, outPath, tileWidth) {
	const sharp = (await import('sharp')).default;
	const resized = [];
	for (let i = 0; i < pngs.length; i++) {
		const buf = await sharp(pngs[i]).resize({ width: tileWidth }).png().toBuffer();
		const meta = await sharp(buf).metadata();
		const label = Buffer.from(labelSvg(labels[i], tileWidth, 22));
		const withLabel = await sharp({
			create: {
				width: tileWidth,
				height: (meta.height ?? 0) + 22,
				channels: 4,
				background: '#1c1f26',
			},
		})
			.composite([
				{ input: buf, top: 22, left: 0 },
				{ input: label, top: 0, left: 0 },
			])
			.png()
			.toBuffer();
		resized.push({ input: withLabel, left: i * tileWidth, top: 0 });
	}
	const metas = await Promise.all(resized.map((r) => sharp(r.input).metadata()));
	const height = Math.max(...metas.map((m) => m.height ?? 0));
	await sharp({
		create: { width: tileWidth * pngs.length, height, channels: 4, background: '#1c1f26' },
	})
		.composite(resized)
		.png()
		.toFile(outPath);
}

export async function run({ checkOnly = false } = {}) {
	process.stdout.write('[capture] rendering 16 SVGs via vite --ssr bundle…\n');
	renderSvgs();

	const { chromium } = await import('@playwright/test');
	const browser = await chromium.launch();
	const results = [];
	const failures = [];
	try {
		for (const variant of VARIANTS) {
			const svgPath = join(SVG_DIR, `${variant.name}.svg`);
			const svg = readFileSync(svgPath, 'utf8');
			try {
				assertMarkup(svg, variant.name);
			} catch (e) {
				failures.push(`${variant.name}: ${e.message}`);
				continue;
			}
			const { frames, reduceFrames, settle, replay, docAnim } = await captureVariant(
				browser,
				variant,
				svgPath,
			);

			// machine verdicts
			const shotList = [...MOTION_FRAMES.map((f) => f.label), 'settle', 'replay'];
			const seq = shotList.map((l) => frames[l]);
			let progressed = 0;
			for (let i = 1; i < seq.length; i++) {
				const d = await diffBytes(seq[i - 1], seq[i]);
				if (d > DIFF_THRESHOLD) progressed++;
			}
			const settleVsReplay = await diffBytes(settle, replay);
			const earlyVsSettle = await diffBytes(frames['60ms'], settle);
			const reduceImgVsSettle = await diffBytes(reduceFrames.img, settle);
			const sharpMod = (await import('sharp')).default;
			const settleMeta = await sharpMod(settle).metadata();
			const totalPixels = (settleMeta.width ?? 1) * (settleMeta.height ?? 1);
			const settleVsReplayRatio = settleVsReplay / totalPixels;

			const verdict = {
				name: variant.name,
				progressedFrames: progressed,
				earlyVsSettleDiff: earlyVsSettle,
				settleVsReplayDiff: settleVsReplay,
				settleVsReplayRatio: Number(settleVsReplayRatio.toFixed(5)),
				reduceImgVsSettleDiff: reduceImgVsSettle,
				docReduceAnimated: docAnim.reduce?.animated ?? null,
				docNormalAnimated: docAnim.normal?.animated ?? null,
				docNormalNames: docAnim.normal?.names ?? [],
			};
			results.push({ variant, verdict, frames, reduceFrames });

			const problems = [];
			if (progressed < 2 || earlyVsSettle <= DIFF_THRESHOLD) {
				problems.push(
					`entrance did not progress (progressed=${progressed}, earlyVsSettle=${earlyVsSettle})`,
				);
			}
			// §29.20: entrance animations settle once and never replay; local
			// ambient instrument motion (`gp-halo`/`gp-breath`/`gp-sheen`/`gp-arcgleam`)
			// may touch a tightly bounded local fraction (< 2.5% of canvas pixels)
			// while keeping 100% of text, numerals, tracks, and measured fills solid.
			// Full-card re-entry or periodic gauge re-draw exceeds this ceiling.
			if (settleVsReplayRatio > 0.025) {
				problems.push(
					`post-settle change exceeds 2.5% local ambient budget (settleVsReplay=${settleVsReplay}, ratio=${(settleVsReplayRatio * 100).toFixed(2)}%)`,
				);
			}
			// reduced-motion probes: the img-embed frame is recorded for
			// the contact sheet; the doc-mode computed animation-name
			// pair gates that the reduce document reports the SAME
			// animations as the no-preference document — Issue #1534
			// parity, timing-independent (Issue #1368 review).
			const docReduceCount = docAnim.reduce?.animated ?? null;
			const docNormalCount = docAnim.normal?.animated ?? null;
			if (docReduceCount === null || docReduceCount !== docNormalCount || docNormalCount === 0) {
				problems.push(
					`document-context reduce/normal animation counts differ or are empty (reduce=${docReduceCount}, normal=${docNormalCount}) — the preference must not change the rendered motion`,
				);
			}
			if (problems.length > 0) failures.push(`${variant.name}: ${problems.join('; ')}`);

			process.stdout.write(
				`[capture] ${variant.name}: progressed=${progressed} settleVsReplay=${settleVsReplay} reduceImg=${reduceImgVsSettle} docReduce=${docAnim.reduce?.animated} docNormal=${docAnim.normal?.animated}\n`,
			);
		}
	} finally {
		await browser.close();
	}

	if (checkOnly) {
		for (const f of failures) process.stderr.write(`[FAIL] ${f}\n`);
		process.stdout.write(
			`[capture] --check: ${results.length} variants evaluated, ${failures.length} failure(s)\n`,
		);
		// --check must fail the process on verdict failures too —
		// returning normally exits 0 (Issue #1368 review).
		if (failures.length > 0) process.exitCode = 1;
		return { results, failures };
	}

	// write artefacts
	mkdirSync(EVIDENCE_SVG_DIR, { recursive: true });
	for (const variant of VARIANTS) {
		const src = join(SVG_DIR, `${variant.name}.svg`);
		writeFileSync(join(EVIDENCE_SVG_DIR, `${variant.name}.svg`), readFileSync(src));
	}
	for (const { variant, frames, reduceFrames } of results) {
		const tiles = [
			...MOTION_FRAMES.map((f) => frames[f.label]),
			frames.settle,
			reduceFrames.img,
			reduceFrames.doc,
		];
		const labels = [...MOTION_FRAMES.map((f) => f.label), 'settled', 'img+reduce', 'doc+reduce'];
		const out = join(EVIDENCE_DIR, `${variant.name}-sheet.png`);
		await composeSheet(tiles, labels, out, 200);
	}

	const report = {
		generatedAt: new Date().toISOString(),
		variants: results.map(({ variant, verdict }) => ({ ...variant, ...verdict })),
		failures,
	};
	writeFileSync(join(EVIDENCE_DIR, 'capture-report.json'), `${JSON.stringify(report, null, 2)}\n`);

	for (const f of failures) process.stderr.write(`[FAIL] ${f}\n`);
	process.stdout.write(
		`[capture] wrote ${VARIANTS.length} SVGs + ${results.length} sheets to ${EVIDENCE_DIR}\n`,
	);
	if (failures.length > 0) process.exit(1);
	return { results, failures };
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const checkOnly = process.argv.includes('--check');
	run({ checkOnly }).catch((e) => {
		console.error(e);
		process.exit(1);
	});
}
