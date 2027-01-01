#!/usr/bin/env node
/**
 * Verify the cf Build Output is a COMPLETE deploy artifact.
 *
 * Replaces the retired `wrangler:dry-run` / `wrangler:production:dry-run`
 * bundler gates (Issue #247). Those validated the Wrangler bundler's
 * output; the canonical deploy artifact is now `.cloudflare/output/v0/`,
 * so the gate must validate that instead.
 *
 * A Build Output that merely *exists* is not acceptance. `/tools/<slug>`
 * is served from the artifact, so the check is deliberately about the
 * file set, not about the directory being non-empty.
 */

import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import selection from '../../src/i18n/router/publication.json' with { type: 'json' };
import manifest from '../../src/tools/manifest.json' with { type: 'json' };
import { toolDeliveryFindings } from '../check-tool/artifact-inventory.mjs';
import { countFiles } from '../lib/files/tree.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const OUTPUT_PATH = '.cloudflare/output/v0';
const OUTPUT_DIR = join(REPO_ROOT, OUTPUT_PATH);
const WORKER_DIR = join(OUTPUT_DIR, 'workers', 'default');
const ASSETS_PATH = `${OUTPUT_PATH}/workers/default/assets`;
const ASSETS_DIR = join(REPO_ROOT, ASSETS_PATH);
const CLIENT_PATH = 'dist/client';

function fail(message) {
	console.error(`[verify-cf-build-output] FAIL: ${message}`);
	process.exit(1);
}

export function verifyToolAssets(root, toolManifest, publicationSlugs) {
	for (const path of [CLIENT_PATH, ASSETS_PATH]) {
		const findings = toolDeliveryFindings(
			root,
			toolManifest,
			publicationSlugs,
			publicationSlugs,
			path,
		);
		if (findings.length > 0) throw new Error(findings.join('\n'));
	}
	const clientCount = countFiles(join(root, CLIENT_PATH, 'tools'));
	const outputCount = countFiles(join(root, ASSETS_PATH, 'tools'));
	if (outputCount !== clientCount) {
		throw new Error(
			`Tool artifacts incomplete in the deploy artifact: ${clientCount} built, ${outputCount} present.`,
		);
	}
	return outputCount;
}

function main() {
	// 1. The Build Output exists at all.
	if (!existsSync(OUTPUT_DIR)) {
		fail('no .cloudflare/output/v0 — run `pnpm run build:cf:production` first');
	}
	if (!existsSync(join(WORKER_DIR, 'worker.config.json'))) {
		fail('no worker.config.json in the Build Output — the build did not complete');
	}

	// 2. It was built in production mode. The build context lives in the
	//    OUTPUT root config; the per-worker config carries bindings only.
	const outputConfig = JSON.parse(readFileSync(join(OUTPUT_DIR, 'config.json'), 'utf8'));
	const mode = outputConfig?.buildContext?.mode;
	if (mode !== 'production') {
		fail(`Build Output mode is ${JSON.stringify(mode)}, expected "production"`);
	}

	// 3. It carries a Worker bundle.
	if (!existsSync(join(WORKER_DIR, 'bundle'))) {
		fail('no worker bundle in the Build Output');
	}

	// 4. Tool artifacts are present. This is the check that would have
	//    caught the silent regression: Vite materialises the Build Output
	//    during `vite build`, so the Tool bundles built afterwards by
	//    `scripts/build/tools.mjs` are absent unless `sync-cf-build-output` runs.
	try {
		const outputCount = verifyToolAssets(REPO_ROOT, manifest, selection.tools);
		console.log(`[verify-cf-build-output] Tool artifacts: ${outputCount} file(s)`);
	} catch (error) {
		fail(error.message);
	}

	// 5. Client chunks carry no internal data markers (Issue #1009).
	//    Route modules are isomorphic: a top-level data import in a
	//    route file lands in the client bundle even when the loader
	//    never returns it. The markers below are field names / file
	//    names that only exist in operator data — channels.json
	//    provenance, the Tool manifest internals, the contact schema,
	//    lifecycle-registry evidence. Their presence in a client chunk
	//    means an internal record shipped to every visitor's browser.
	//    The server bundle (`bundle/`) is NOT scanned: it legitimately
	//    contains every module.
	const FORBIDDEN_CLIENT_MARKERS = [
		'$note',
		'canonical_repo',
		'submodule_path',
		'pinned_sha',
		'artifact_path',
		'disabled_reason',
		'verified_at',
		'sync-home-git-facts',
		'docs/personal/',
	];
	const clientChunksDir = join(ASSETS_DIR, 'assets');
	if (existsSync(clientChunksDir)) {
		const offenders = [];
		for (const entry of readdirSync(clientChunksDir)) {
			if (!entry.endsWith('.js')) continue;
			const content = readFileSync(join(clientChunksDir, entry), 'utf8');
			for (const marker of FORBIDDEN_CLIENT_MARKERS) {
				if (content.includes(marker)) offenders.push(`${entry}: ${marker}`);
			}
		}
		if (offenders.length > 0) {
			fail(
				`Client chunks contain internal data markers — an operator record reached the browser bundle:\n${offenders.join('\n')}`,
			);
		}
		console.log('[verify-cf-build-output] Client chunks: no internal data markers');
	}

	console.log(
		`[verify-cf-build-output] OK — mode=${mode}, assets=${countFiles(ASSETS_DIR)} file(s), bundle present`,
	);
}

if (
	process.argv[1] &&
	existsSync(process.argv[1]) &&
	realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
) {
	main();
}
