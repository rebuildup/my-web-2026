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
 * Re-run after `build-github-profile-stack-icons.mjs` changes the
 * icon set (or any layout/theme contract in `stack.ts` / `design.ts`
 * changes):
 *
 *   node scripts/build-github-profile-stack-svg.mjs
 *
 * The renderer is TypeScript with extensionless imports, which Node's
 * type stripping cannot resolve — the module is therefore loaded
 * through Vite's SSR loader (`vite` is already a dependency).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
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

try {
	const { renderStackSvg } = await server.ssrLoadModule('/src/http/github-profile/stack.ts');
	mkdirSync(OUT_DIR, { recursive: true });
	for (const variant of VARIANTS) {
		const svg = renderStackSvg({ theme: variant.theme, mobile: variant.mobile });
		const file = join(OUT_DIR, `${variant.name}.svg`);
		writeFileSync(file, svg);
		console.log(`wrote public/github-profile/stack/${variant.name}.svg (${svg.length} bytes)`);
	}
} finally {
	await server.close();
}
