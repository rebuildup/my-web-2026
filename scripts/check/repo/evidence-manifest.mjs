#!/usr/bin/env node
/**
 * Evidence-root manifest generator (guard AG-PORT-001, guard#160 /
 * guard#169 / aude-skills#322).
 *
 * `.config/evidence-roots.json` declares committed artifact roots whose
 * contents legitimately embed the capturing machine's paths. Guard only
 * exempts files whose provenance a per-root manifest proves, so every
 * time the evidence tree changes the manifests must be regenerated:
 *
 *   node scripts/check/repo/evidence-manifest.mjs          # write
 *   node scripts/check/repo/evidence-manifest.mjs --check  # verify drift
 *
 * Schema v2 manifest fields:
 *
 *   schema_version  always 2
 *   root            must equal the declared prefix
 *   generator       { path, oid } — this script pinned to its index blob
 *                   id, so the producing contract cannot drift silently
 *   as_of           the last commit that touched the prefix (the capture
 *                   point); must stay an ancestor of HEAD and `files`
 *                   must equal `git ls-tree -r <as_of> -- <prefix>`
 *                   exactly. Deriving it from the prefix history keeps
 *                   the manifest stable across unrelated commits.
 *   files           path -> blob id, exactly the committed tree at as_of
 *
 * Evidence bytes must be committed before regenerating: uncommitted
 * content cannot appear in any as_of tree, so it stays unregistered and
 * scanned. Commit the evidence change first, then regenerate and commit
 * the manifests.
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

function git(args, { binary = false } = {}) {
	return execFileSync('git', args, {
		cwd: ROOT,
		encoding: binary ? 'buffer' : 'utf8',
		maxBuffer: 64 * 1024 * 1024,
	});
}

/** path -> blob id for every index entry, via `git ls-files -s -z`. */
function indexBlobIds() {
	const out = git(['ls-files', '-s', '-z']);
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

/** path -> blob id for the committed tree at `asOf` under `prefix`. */
function treeBlobIds(asOf, prefix) {
	const out = git(['ls-tree', '-r', '-z', '--full-tree', asOf, '--', prefix], {
		binary: true,
	});
	const blobs = new Map();
	for (const record of out.toString('utf8').split('\0')) {
		if (!record) continue;
		const tab = record.indexOf('\t');
		if (tab < 0) continue;
		// "<mode> <type> <oid>\t<path>"
		const [, type, oid] = record.slice(0, tab).split(/\s+/);
		if (type !== 'blob' || !oid) {
			throw new Error(`non-blob entry under ${prefix}: ${record.slice(0, tab)}`);
		}
		blobs.set(record.slice(tab + 1), oid);
	}
	return blobs;
}

function buildManifest(prefix, asOf, generatorOid, blobs) {
	const files = {};
	for (const [path, oid] of [...blobs.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
		files[path] = oid;
	}
	return {
		schema_version: 2,
		root: prefix,
		generator: { path: GENERATOR, oid: generatorOid },
		as_of: asOf,
		files,
	};
}

function main() {
	const check = process.argv.includes('--check');
	const roots = loadRoots();
	const indexBlobs = indexBlobIds();
	const generatorOid = indexBlobs.get(GENERATOR);
	if (!generatorOid) {
		throw new Error(`${GENERATOR} is not tracked in the index`);
	}
	const head = git(['rev-parse', '--verify', 'HEAD^{commit}']).trim();
	let drift = 0;
	for (const root of roots) {
		const { prefix, manifest } = root;
		if (!prefix || !manifest) {
			throw new Error(`${ROOTS_CONFIG}: each root requires prefix and manifest`);
		}
		// as_of = the most recent commit that changed the prefix tree; it is
		// the capture point the manifest describes and stays stable until
		// the evidence tree itself changes again.
		const asOf = git(['log', '-1', '--format=%H', 'HEAD', '--', prefix]).trim() || head;
		const manifestPath = join(ROOT, manifest);
		const next = `${JSON.stringify(buildManifest(prefix, asOf, generatorOid, treeBlobIds(asOf, prefix)), null, '\t')}\n`;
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
			console.log(
				`evidence-manifest: wrote ${manifest} (${count} files, as_of ${asOf.slice(0, 9)})`,
			);
		}
	}
	if (check && drift > 0) process.exit(1);
}

main();
