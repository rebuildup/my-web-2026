#!/usr/bin/env node
/**
 * render-github-profile-typography — visual proof harness for the
 * whole-profile type-scale redesign (Issue #1393 / visual doc §29.21).
 *
 * Renders the four profile surfaces from the committed fixture data
 * at a FIXED zoom and composes them into the same stack the README
 * serves. Identical data + zoom across options is what makes the
 * comparison meaningful; a single surface's PNG is never the target.
 *
 * Usage:
 *   node scripts/render/profile-typography.mjs \
 *     --out docs/verification/github-profile/v35-typography/options/current \
 *     [--stats '{"currentStreak":7,"totalContributions":999}']
 *
 * Safety: offline, no bindings, no deploy. Writes only under --out
 * and `.tmp/`. SVG CSS animations are not evaluated by the raster
 * library, so the stills are the settled (base) state by construction.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const ENTRY = join(REPO_ROOT, 'scripts', 'scripts/github-profile/typography-entry.ts');
const WORK = join(REPO_ROOT, '.tmp', 'typography-render');

const args = process.argv.slice(2);
const outArg = args.indexOf('--out');
const statsArg = args.indexOf('--stats');
if (outArg === -1 || !args[outArg + 1]) {
	console.error('usage: scripts/render/profile-typography.mjs --out <dir> [--stats <json>]');
	process.exit(1);
}
const OUT = resolve(REPO_ROOT, args[outArg + 1]);
const STATS = statsArg > -1 && args[statsArg + 1] ? JSON.parse(args[statsArg + 1]) : {};

const SURFACES = ['identity', 'vitals', 'top-langs', 'activity-map'];
const VARIANTS = [
	{ name: 'desktop-dark', mobile: false, theme: 'dark', bg: '#0d1117' },
	{ name: 'desktop-light', mobile: false, theme: 'light', bg: '#ffffff' },
	{ name: 'mobile-dark', mobile: true, theme: 'dark', bg: '#0d1117' },
	{ name: 'mobile-light', mobile: true, theme: 'light', bg: '#ffffff' },
];
const PAD = 16;
const GAP = 10;

function sh(cmd, cmdArgs, opts = {}) {
	return execFileSync(cmd, cmdArgs, { cwd: REPO_ROOT, encoding: 'utf8', ...opts });
}

function buildAndRender(svgDir) {
	rmSync(WORK, { recursive: true, force: true });
	mkdirSync(WORK, { recursive: true });
	writeFileSync(join(WORK, 'vite.config.mjs'), 'export default {};\n');
	sh('pnpm', [
		'exec',
		'vite',
		'build',
		'--config',
		join(WORK, 'vite.config.mjs'),
		'--ssr',
		ENTRY,
		'--outDir',
		join(WORK, 'dist'),
		'--logLevel',
		'error',
	]);
	const built = readdirSync(join(WORK, 'dist')).find((f) => f.endsWith('.js'));
	if (!built) throw new Error('vite produced no JS entry');
	sh(process.execPath, [join(WORK, 'dist', built), svgDir], {
		env: { ...process.env, GP_TYPO_STATS: JSON.stringify(STATS) },
	});
}

async function compose() {
	mkdirSync(OUT, { recursive: true });
	const svgDir = join(OUT, 'svgs');
	rmSync(svgDir, { recursive: true, force: true });
	mkdirSync(svgDir, { recursive: true });
	buildAndRender(svgDir);

	const manifest = {
		generatedAt: new Date().toISOString(),
		dataOverride: STATS,
		zoom: 'SVG px 1:1 (sharp default 72dpi rasterisation, no resampling)',
		stack: { padding: PAD, gap: GAP, surfaceOrder: SURFACES },
	};
	const scalePath = join(svgDir, 'type-scale.json');
	if (existsSync(scalePath)) {
		writeFileSync(join(OUT, 'type-scale.json'), readFileSync(scalePath));
	}
	mkdirSync(join(OUT, 'stacks'), { recursive: true });

	for (const v of VARIANTS) {
		const tiles = [];
		const sizes = [];
		for (const surface of SURFACES) {
			const svg = readFileSync(
				join(svgDir, `${surface}-${v.theme}-${v.mobile ? 'mobile' : 'desktop'}.svg`),
			);
			const png = await sharp(svg).png().toBuffer();
			const meta = await sharp(png).metadata();
			tiles.push(png);
			sizes.push({ surface, width: meta.width, height: meta.height });
		}
		const width = Math.max(...sizes.map((s) => s.width)) + PAD * 2;
		const height = sizes.reduce((sum, s) => sum + s.height, 0) + GAP * (sizes.length - 1) + PAD * 2;
		let y = PAD;
		const composites = [];
		for (const tile of tiles) {
			const meta = await sharp(tile).metadata();
			composites.push({ input: tile, left: PAD, top: y });
			y += meta.height + GAP;
		}
		await sharp({ create: { width, height, channels: 4, background: v.bg } })
			.composite(composites)
			.png()
			.toFile(join(OUT, 'stacks', `${v.name}.png`));
		manifest[v.name] = sizes;
	}
	writeFileSync(join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, '\t')}\n`);
	console.log(`rendered ${OUT} (${VARIANTS.length} stacks, ${SURFACES.length} surfaces)`);
}

await compose();
