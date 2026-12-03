#!/usr/bin/env node
/**
 * Generates `src/http/github-profile/render-contract.json` — the
 * render-contract generation fingerprint for the GitHub-profile SVG
 * surfaces the public README embeds (Issue #1451).
 *
 * The generation is a sha256 over the repository files that can change
 * the emitted SVG bytes for those surfaces (renderers, shared SVG
 * primitives, the composed model, the JST stamp helpers, the snapshot
 * schemas and the vendored rank formula). Renderer output is embedded
 * as `data-render-contract="<generation>"` on the root `<svg>`; the
 * ingest-time R2 store refuses objects whose marker is not the current
 * generation, and the production smoke asserts the same value on every
 * README surface. A release that changes any input therefore cannot
 * keep serving old-renderer bytes: stored objects miss, live render
 * produces the new marker, and the next ingest overwrites them.
 *
 * Re-run after touching any input:
 *
 *   node scripts/build-github-profile-render-contract.mjs
 *
 * `--check` is the read-only gate (`pnpm run profile:render-contract:check`):
 * it recomputes the fingerprint and fails when the committed JSON has
 * drifted from the inputs.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const RENDER_CONTRACT_PATH = 'src/http/github-profile/render-contract.json';
export const RENDER_CONTRACT_VERSION = 1;

/**
 * Files whose bytes can change the emitted SVG for the README surfaces
 * (`identity`, `vitals`, `top-languages`, `activity-map`, `presence`,
 * `stack`). Type-only dependencies and surfaces outside that set are
 * deliberately excluded so an unrelated renderer cannot invalidate the
 * stored objects.
 */
export const RENDER_CONTRACT_INPUTS = Object.freeze([
	'src/http/activity/schema.ts',
	'src/http/github-profile/bands.ts',
	'src/http/github-profile/card.ts',
	'src/http/github-profile/design.ts',
	'src/http/github-profile/jst.ts',
	'src/http/github-profile/model.ts',
	'src/http/github-profile/motion.ts',
	'src/http/github-profile/presence.ts',
	'src/http/github-profile/render-contract.ts',
	'src/http/github-profile/stack-icons.ts',
	'src/http/github-profile/stack.ts',
	'src/http/github-profile/stats-source.ts',
	'src/http/presence/schema.ts',
	'src/http/stats/schema.ts',
	'src/vendor/github-readme-stats-fast/calculateRank.ts',
]);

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

function main() {
	const check = process.argv.includes('--check');
	const contract = buildRenderContract();
	const expected = serializeRenderContract(contract);
	const target = join(ROOT, RENDER_CONTRACT_PATH);
	if (check) {
		const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
		if (current !== expected) {
			console.error(
				`[render-contract] FAIL: ${RENDER_CONTRACT_PATH} is stale — run \`pnpm run profile:render-contract:build\` after changing a render-contract input.`,
			);
			process.exit(1);
		}
		console.log(`[render-contract] OK: generation ${contract.generation}`);
		return;
	}
	writeFileSync(target, expected);
	console.log(`wrote ${RENDER_CONTRACT_PATH} (${contract.generation})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main();
}
