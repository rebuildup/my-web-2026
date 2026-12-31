#!/usr/bin/env node
/**
 * Generates `src/http/github-profile/render/contract.json` — the
 * render-contract generation fingerprint for the GitHub-profile SVG
 * surfaces the public README embeds (Issue #1451).
 *
 * The generation is a sha256 over the repository files that can change
 * the emitted SVG bytes for those surfaces (renderers, shared SVG
 * primitives, the composed model, the JST stamp helpers, the snapshot
 * readers and schemas, and the vendored rank formula). Renderer output
 * is embedded as `data-render-contract="<generation>"` on the root `<svg>`; the
 * ingest-time R2 store refuses objects whose marker is not the current
 * generation, and the production smoke asserts the same value on every
 * README surface. A release that changes any input therefore cannot
 * keep serving old-renderer bytes: stored objects miss, live render
 * produces the new marker, and the next ingest overwrites them.
 *
 * Coverage is audited, not hand-maintained: `--check` walks the
 * relative-import closure of the byte-producing modules
 * (`RENDER_CONTRACT_ENTRIES`) and fails when a reachable file is
 * neither an input nor a documented exclusion. `import type` /
 * `export type` edges are erased at compile time and do not count —
 * they cannot change emitted bytes.
 *
 * Re-run after touching any input:
 *
 *   node scripts/build-github-profile/render-contract.mjs
 *
 * `--check` is the read-only gate (`pnpm run profile:render-contract:check`):
 * it recomputes the fingerprint and fails when the committed JSON has
 * drifted from the inputs.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');

export const RENDER_CONTRACT_PATH = 'src/http/github-profile/render/contract.json';
export const RENDER_CONTRACT_VERSION = 1;

/**
 * Modules whose output or data-mapping decides the emitted SVG bytes
 * for the README surfaces (`identity`, `vitals`, `top-languages`,
 * `activity-map`, `presence`, `stack`). The closure walk starts here.
 */
export const RENDER_CONTRACT_ENTRIES = Object.freeze([
	'src/http/github-profile/data/bands.ts',
	'src/http/github-profile/data/model.ts',
	'src/http/github-profile/surfaces/presence.ts',
	'src/http/github-profile/snapshot/reads.ts',
	'src/http/github-profile/works/stack.ts',
	'src/http/github-profile/works/stats-source.ts',
]);

/**
 * Files reachable from the entries that provably cannot change the
 * README surfaces' SVG bytes. Every entry needs a reason — the audit
 * exists so a NEW dependency forces a conscious include/exclude call
 * instead of silently drifting out of the fingerprint.
 */
export const RENDER_CONTRACT_EXCLUDED = Object.freeze([
	// `model.ts` reaches the works showcase only through
	// `notionProjects()`; `works` is consumed exclusively by the compat
	// `/card` + `/profile` surfaces, never by the README bands.
	'src/cloudflare/media/visibility.ts',
	'src/portfolio/notion/contract.ts',
	'src/portfolio/notion/publish.ts',
	'src/portfolio/notion/reader.ts',
	'src/portfolio/notion/snapshot.json',
	'src/portfolio/data/schema.ts',
	// Deeper works-path dependencies reached only through the notion
	// snapshot chain (`kind-labels` via publish.ts, the i18n slug
	// helpers via the portfolio schema) — same works-only boundary.
	'src/i18n/text/slug-identity.ts',
	'src/i18n/text/unicode.ts',
	'src/portfolio/data/kind-labels.ts',
	// `exhibit.ts` (reviewed destinations + the section link-dump
	// detector) and `media/facade.ts` (the detail page's video
	// projection) are reached through the portfolio merge chain but
	// decide only public-page rendering — neither emits README SVG
	// bytes.
	'src/portfolio/data/exhibit.ts',
	'src/portfolio/media/facade.ts',
	// `markdown/lexer.ts` is reached only through `contract.ts`'s
	// `publishedRecords` destination check — it decides which D1
	// generation the works surfaces may serve, never README SVG bytes.
	'src/portfolio/markdown/lexer.ts',
]);

/**
 * Files whose bytes can change the emitted SVG for the README surfaces.
 * Type-only dependencies and surfaces outside that set are deliberately
 * excluded so an unrelated renderer cannot invalidate the stored objects.
 */
export const RENDER_CONTRACT_INPUTS = Object.freeze([
	'src/http/activity/schema.ts',
	'src/http/github-profile/data/bands.ts',
	'src/http/github-profile/render/card.ts',
	'src/http/github-profile/render/design.ts',
	'src/http/github-profile/data/jst.ts',
	'src/http/github-profile/data/model.ts',
	'src/http/github-profile/motion.ts',
	'src/http/github-profile/surfaces/presence.ts',
	'src/http/github-profile/render/contract.ts',
	'src/http/github-profile/snapshot/reads.ts',
	'src/http/github-profile/works/stack-icons.ts',
	'src/http/github-profile/works/stack.ts',
	'src/http/github-profile/works/stats-source.ts',
	'src/http/presence/schema.ts',
	'src/http/stats/schema.ts',
	// Issue #1781 — the release publication selection decides which
	// portfolio projects the profile surfaces may name, so the selector
	// and the path reader it normalises through can change emitted bytes.
	'src/i18n/router/path.ts',
	'src/i18n/router/publication.json',
	'src/i18n/router/publication.ts',
	'src/vendor/github-readme-stats-fast/calculateRank.ts',
]);

const IMPORT_FROM = /(?:import|export)\s[\s\S]*?from\s+["']([^"']+)["']/g;
const IMPORT_SIDE_EFFECT = /import\s*["']([^"']+)["']/g;
const IMPORT_DYNAMIC = /import\s*\(\s*["']([^"']+)["']\s*\)/g;
// `[^;]*?` (not `[\s\S]*?`) is load-bearing: a type alias like
// `export type T = string;` has no `from`, so a lazy any-char match
// would run past the semicolon and erase the NEXT statement — a
// runtime `import { x } from './y'` — hiding it from the closure.
const IMPORT_TYPE_ONLY = /(?:import|export)\s+type\s[^;]*?from\s+["'][^"']+["']/g;
const RESOLVE_CANDIDATES = ['.ts', '.tsx', '.json', '/index.ts'];

/** Strip erased type-only import/export statements before scanning. */
function runtimeSource(source) {
	return source.replace(IMPORT_TYPE_ONLY, '');
}

function resolveSpecifier(root, fromFile, specifier) {
	if (!specifier.startsWith('.')) return null;
	const base = resolve(dirname(join(root, fromFile)), specifier);
	// Specifiers may already carry an extension (`./x.ts`,
	// `./generated/snapshot.json`) — try the literal path first.
	const candidates = [base, ...RESOLVE_CANDIDATES.map((suffix) => `${base}${suffix}`)];
	for (const candidate of candidates) {
		if (existsSync(candidate) && candidate.startsWith(`${root}/`)) {
			return candidate.slice(root.length + 1);
		}
	}
	return null;
}

/**
 * Repo-relative files reachable from `RENDER_CONTRACT_ENTRIES` through
 * runtime (non-type) relative imports. Includes `render-contract.json`
 * itself — callers subtract it, since the JSON is the output artefact,
 * not an input.
 */
export function collectRenderContractClosure({ root = ROOT } = {}) {
	const seen = new Set();
	const queue = [...RENDER_CONTRACT_ENTRIES];
	while (queue.length > 0) {
		const file = queue.pop();
		if (seen.has(file)) continue;
		seen.add(file);
		const fullPath = join(root, file);
		if (!existsSync(fullPath)) continue;
		const source = runtimeSource(readFileSync(fullPath, 'utf8'));
		for (const pattern of [IMPORT_FROM, IMPORT_SIDE_EFFECT, IMPORT_DYNAMIC]) {
			for (const match of source.matchAll(pattern)) {
				const resolved = resolveSpecifier(root, file, match[1]);
				if (resolved !== null && !seen.has(resolved)) queue.push(resolved);
			}
		}
	}
	return [...seen].sort();
}

/**
 * Closure files that are neither fingerprint inputs nor documented
 * exclusions — i.e. dependencies that could change emitted bytes
 * without advancing the generation. Empty means coverage is complete.
 */
export function uncoveredRenderContractFiles({ root = ROOT } = {}) {
	const allowed = new Set([...RENDER_CONTRACT_INPUTS, ...RENDER_CONTRACT_EXCLUDED]);
	return collectRenderContractClosure({ root }).filter(
		(file) => file !== RENDER_CONTRACT_PATH && !allowed.has(file),
	);
}

/**
 * Exclusions that are no longer reachable — a stale exclusion silently
 * pre-approves a file that could later become byte-relevant, so the
 * audit fails on them too.
 */
export function staleRenderContractExclusions({ root = ROOT } = {}) {
	const closure = new Set(collectRenderContractClosure({ root }));
	return RENDER_CONTRACT_EXCLUDED.filter((file) => !closure.has(file));
}

export function computeRenderContractGeneration({ root = ROOT } = {}) {
	const hash = createHash('sha256');
	for (const input of RENDER_CONTRACT_INPUTS) {
		const fullPath = join(root, input);
		if (!existsSync(fullPath)) {
			throw new Error(`render-contract input missing: ${input}`);
		}
		hash.update(input);
		hash.update('\0');
		hash.update(readFileSync(fullPath));
		hash.update('\0');
	}
	return `v${RENDER_CONTRACT_VERSION}-${hash.digest('hex').slice(0, 16)}`;
}

export function buildRenderContract({ root = ROOT } = {}) {
	return {
		contractVersion: RENDER_CONTRACT_VERSION,
		algorithm: 'sha256',
		generation: computeRenderContractGeneration({ root }),
		inputs: [...RENDER_CONTRACT_INPUTS],
	};
}

export function serializeRenderContract(contract) {
	return `${JSON.stringify(contract, null, '\t')}\n`;
}

function auditCoverage() {
	const uncovered = uncoveredRenderContractFiles();
	const stale = staleRenderContractExclusions();
	let ok = true;
	if (uncovered.length > 0) {
		ok = false;
		console.error(
			`[render-contract] FAIL: render-path files reachable but not fingerprinted:\n${uncovered
				.map((file) => `  - ${file}`)
				.join(
					'\n',
				)}\nAdd each to RENDER_CONTRACT_INPUTS (it can change emitted SVG bytes) or to RENDER_CONTRACT_EXCLUDED with a justification in scripts/build-github-profile/render-contract.mjs.`,
		);
	}
	if (stale.length > 0) {
		ok = false;
		console.error(
			`[render-contract] FAIL: stale exclusions no longer reachable from the render path — remove them so a future edge cannot hide behind a dead justification:\n${stale
				.map((file) => `  - ${file}`)
				.join('\n')}`,
		);
	}
	return ok;
}

function main() {
	const check = process.argv.includes('--check');
	const contract = buildRenderContract();
	const expected = serializeRenderContract(contract);
	const target = join(ROOT, RENDER_CONTRACT_PATH);
	if (check) {
		const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
		const coverageOk = auditCoverage();
		if (current !== expected || !coverageOk) {
			if (current !== expected) {
				console.error(
					`[render-contract] FAIL: ${RENDER_CONTRACT_PATH} is stale — run \`pnpm run profile:render-contract:build\` after changing a render-contract input.`,
				);
			}
			process.exit(1);
		}
		console.log(`[render-contract] OK: generation ${contract.generation}`);
		return;
	}
	writeFileSync(target, expected);
	console.log(`wrote ${RENDER_CONTRACT_PATH} (${contract.generation})`);
}

// Compare as file URLs — `import.meta.url` percent-encodes (e.g. a
// checkout path containing spaces becomes %20) while a raw
// `file://${argv[1]}` template would not, silently disabling main().
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	main();
}
