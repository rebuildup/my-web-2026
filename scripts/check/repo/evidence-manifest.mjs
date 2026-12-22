#!/usr/bin/env node
/**
 * Evidence-root manifest generator (guard AG-PORT-001, guard#160 /
 * aude-skills#322).
 *
 * `.config/evidence-roots.json` declares committed artifact roots whose
 * contents legitimately embed the capturing machine's paths. Guard only
 * exempts files that a per-root manifest registers with their staged
 * blob id, so every time the evidence tree changes the manifests must be
 * regenerated:
 *
 *   node scripts/check/repo/evidence-manifest.mjs          # write
 *   node scripts/check/repo/evidence-manifest.mjs --check  # verify drift
 *
 * The manifest records `root` (must equal the declared prefix),
 * `generator` (this script — the producing contract), and `files`
 * (repo-relative path -> git blob id, sorted). Blob ids are content
 * hashes, so the same bytes produce the same id whether the file is
 * staged or committed.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../');
const ROOTS_CONFIG = join(ROOT, '.config/evidence-roots.json');
const GENERATOR = 'scripts/check/repo/evidence-manifest.mjs';

function loadRoots() {
	const config = JSON.parse(readFileSync(ROOTS_CONFIG, 'utf8'));
	if (!Array.isArray(config?.roots)) {
		throw new Error(`${ROOTS_CONFIG}: roots must be an array`);
	}
	return config.roots;
}

/** path -> blob id for every tracked file, via `git ls-files -s -z`. */
function indexBlobIds() {
	const out = execFileSync('git', ['ls-files', '-s', '-z'], {
		cwd: ROOT,
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
	});
	const blobs = new Map();
	for (const record of out.split('\0')) {
		if (!record) continue;
		const tab = record.indexOf('\t');
		if (tab < 0) continue;
		// "<mode> <oid> <stage>\t<path>"
		const oid = record.slice(0, tab).split(/\s+/)[1];
		blobs.set(record.slice(tab + 1), oid);
	}
	return blobs;
}

function buildManifest(prefix, blobs) {
	const files = {};
	for (const [path, oid] of [...blobs.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
		if (path.startsWith(prefix)) files[path] = oid;
	}
	return { root: prefix, generator: GENERATOR, files };
}

function main() {
	const check = process.argv.includes('--check');
	const roots = loadRoots();
	const blobs = indexBlobIds();
	let drift = 0;
	for (const root of roots) {
		const { prefix, manifest } = root;
		if (!prefix || !manifest) {
			throw new Error(`${ROOTS_CONFIG}: each root requires prefix and manifest`);
		}
		const manifestPath = join(ROOT, manifest);
		const next = `${JSON.stringify(buildManifest(prefix, blobs), null, '\t')}\n`;
		if (check) {
			let current = null;
			try {
				current = readFileSync(manifestPath, 'utf8');
			} catch {
				// missing manifest counts as drift
			}
			if (current !== next) {
				console.error(`evidence-manifest: drift in ${manifest} — run without --check`);
				drift += 1;
			}
		} else {
			mkdirSync(dirname(manifestPath), { recursive: true });
			writeFileSync(manifestPath, next);
			const count = Object.keys(JSON.parse(next).files).length;
			console.log(`evidence-manifest: wrote ${manifest} (${count} files)`);
		}
	}
	if (check && drift > 0) process.exit(1);
}

main();
