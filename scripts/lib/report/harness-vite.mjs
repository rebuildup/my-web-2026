import { join } from 'node:path';

/**
 * The one Vite config every capture harness is generated from.
 *
 * Eighteen capture scripts each wrote this template into
 * `.tmp/<surface>/vite.config.ts` with a private copy of the string. Two
 * variants existed: one plain, one with a `depth`/`_up` pair that no line ever
 * read. Both produced the same file, so they are one function here, and the
 * per-script wrapper only supplies its own `HARNESS_DIR` / `HARNESS_DIST`.
 *
 * `base: './'` and the explicit `postcss` path are the two facts that were easy
 * to get wrong in a copy: the harness is served from a file-relative path, and
 * the repository's PandaCSS pipeline only runs when Vite is pointed at
 * `postcss.config.mjs` by absolute path.
 */
export function buildHarnessViteConfig({ harnessDir, harnessDist, repoRoot }) {
	const outDir = join(repoRoot, harnessDist);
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
