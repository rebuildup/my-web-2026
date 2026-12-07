#!/usr/bin/env node
/**
 * Generates the four static Stack band SVGs the public README embeds
 * (Issue #1333): `renderStackSvg` is a pure function of the committed
 * `stack-icons.ts` set, so the band never needed request-time
 * rendering — yet every `/api/v1/github-profile/stack` hit used to
 * rebuild ~150KB of SVG inside the Worker.
 *
 * Output: `public/github-profile/stack/{theme}-{layout}.svg`
 * (dark|light × desktop|mobile). The files are committed like
 * `stack-icons.ts` itself and the `works/*.webp` covers: generated
 * here, reviewed in the diff, always present for dev / tests /
 * production. `/api/v1/github-profile/stack` 301s to them so Camo
 * and browsers cache the Static Asset directly.
 *
 * Re-run after `scripts/build-github-profile/stack-icons.mjs` changes the
 * icon set (or any layout/theme contract in `stack.ts` / `design.ts`
 * changes):
 *
 *   node scripts/build-github-profile/stack-svg.mjs           # write
 *   node scripts/build-github-profile/stack-svg.mjs --check   # verify only
 *
 * `--check` is the read-only gate: it re-renders all four variants and
 * fails when a committed file drifted from the current renderer —
 * including the `data-render-contract` generation marker (Issue
 * #1451), so a renderer change cannot leave stale-generation bytes
 * committed for the `/stack` 301 target.
 *
 * The renderer is TypeScript with extensionless imports, which Node's
 * type stripping cannot resolve — the module is therefore loaded
 * through Vite's SSR loader (`vite` is already a dependency).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT_DIR = join(ROOT, 'public/github-profile/stack');

const VARIANTS = [
	{ theme: 'dark', mobile: false, name: 'dark-desktop' },
	{ theme: 'dark', mobile: true, name: 'dark-mobile' },
	{ theme: 'light', mobile: false, name: 'light-desktop' },
	{ theme: 'light', mobile: true, name: 'light-mobile' },
];

const server = await createServer({
	configFile: false,
	root: ROOT,
	logLevel: 'warn',
	appType: 'custom',
	server: { middlewareMode: true },
});

const CHECK_ONLY = process.argv.includes('--check');

try {
	const { renderStackSvg } = await server.ssrLoadModule('/src/http/github-profile/works/stack.ts');
	if (!CHECK_ONLY) mkdirSync(OUT_DIR, { recursive: true });
	let drifted = 0;
	for (const variant of VARIANTS) {
		const svg = renderStackSvg({ theme: variant.theme, mobile: variant.mobile });
		const file = join(OUT_DIR, `${variant.name}.svg`);
		if (CHECK_ONLY) {
			const current = existsSync(file) ? readFileSync(file, 'utf8') : null;
			if (current !== svg) {
				drifted += 1;
				console.error(
					`[stack-svg] FAIL: public/github-profile/stack/${variant.name}.svg is stale — run \`pnpm run profile:stack-svg:build\`.`,
				);
			}
			continue;
		}
		writeFileSync(file, svg);
		console.log(`wrote public/github-profile/stack/${variant.name}.svg (${svg.length} bytes)`);
	}
	if (CHECK_ONLY) {
		if (drifted > 0) process.exit(1);
		console.log('[stack-svg] OK: all four committed SVGs match the current renderer');
	}
} finally {
	await server.close();
}
