#!/usr/bin/env node
/**
 * Fail-closed release-asset staging gate (Issue #308).
 *
 * Release cuts bump `package.json#version` without staging
 * `src/portfolio/publication/<version>/`, so the cut commit is born red:
 * `scripts/publish/portfolio-production.test.mjs` derives its shipped
 * manifest path from the version and fails closed, producing a cascade
 * of downstream failures that mask the single direct cause. This gate
 * runs in `pnpm run validate:fast` BEFORE `version:check` so the absent
 * path and its canonical remedy print first.
 *
 * What it checks (cheap by design — no hashing; hash verification
 * belongs to the existing publish-portfolio-production test):
 *
 *   1. `src/portfolio/publication/<version>/manifest.json` exists, where
 *      `<version>` is derived from `package.json#version` (the sole
 *      version source per AGENTS.md section 1 — never hard-coded here).
 *   2. Every `asset_relative_path` listed in that manifest exists on
 *      disk under the same version directory.
 *   3. Every entry under `src/portfolio/publication/` is a released
 *      snapshot record in the canonical shape — `<semver>/` containing
 *      only `manifest.json`, `README.md` and a flat `assets/` whose
 *      files are exactly the manifest-listed `assets/<name>` entries.
 *      This is the boundary that lets version / editorial / redaction
 *      gates exempt the subtree: arbitrary source or unapproved content
 *      cannot hide inside it, because anything off-contract fails here.
 *
 * Exit codes: 0 = staged, 1 = missing manifest / asset / unreadable
 * manifest / off-contract snapshot content. Every failure prints the
 * absent path plus the canonical remedy (stage release assets at cut
 * time) directly — no test cascade is needed to diagnose it.
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../');

// Follow-up staging commits that repaired version-only cuts. Referenced
// so the failure message points at the established pattern.
const STAGING_PRECEDENTS = ['d026899', '6c9f74a'];

/** Derive the release version from raw `package.json` text. */
export function releaseVersionFromPackageJson(packageJsonText) {
	const pkg = JSON.parse(packageJsonText);
	if (typeof pkg.version !== 'string' || pkg.version.length === 0) {
		throw new Error('package.json has no usable version field');
	}
	return pkg.version;
}

/** Repo-relative manifest path for a release version. */
export function manifestRelativePathFor(version) {
	return `src/portfolio/publication/${version}/manifest.json`;
}

/** Repo-relative directory holding a release version's staged assets. */
export function versionDirFor(version) {
	return `src/portfolio/publication/${version}`;
}

/** Canonical remedy text shared by every failure shape of this gate. */
export function remedyText(version) {
	return `Remedy: stage the release assets at cut time — the cut commit that bumps package.json#version must also stage ${versionDirFor(version)}/ (same pattern as commits ${STAGING_PRECEDENTS.join(' / ')}). When the portfolio itself is unchanged, copy the previous version directory and swap the version references. See docs/release.md Sprint cycle.`;
}

/**
 * Run the gate against an explicit repo root + version (pure seam for
 * tests; production calls it with the real root and the
 * `package.json`-derived version).
 */
export function checkReleaseAssets({ root, version }) {
	const relativePath = manifestRelativePathFor(version);
	const fullPath = resolve(root, relativePath);
	if (!existsSync(fullPath)) {
		return {
			ok: false,
			relativePath,
			missingAssets: [],
			error: `[check-release-assets] FAIL: release asset manifest missing: ${relativePath} (package.json#version=${version}). The release cut bumped the version without staging the assets, so the publish-portfolio-production manifest check cannot pass. ${remedyText(version)}`,
		};
	}
	let manifest;
	try {
		manifest = JSON.parse(readFileSync(fullPath, 'utf8'));
	} catch (error) {
		return {
			ok: false,
			relativePath,
			missingAssets: [],
			error: `[check-release-assets] FAIL: release asset manifest unreadable: ${relativePath} (${error.message}). ${remedyText(version)}`,
		};
	}
	const listed = Array.isArray(manifest.assets) ? manifest.assets : [];
	const missingAssets = listed
		.map((asset) => asset?.asset_relative_path)
		.filter((p) => typeof p === 'string' && p.length > 0)
		.filter((p) => !existsSync(resolve(root, versionDirFor(version), p)));
	if (missingAssets.length > 0) {
		return {
			ok: false,
			relativePath,
			missingAssets,
			error: `[check-release-assets] FAIL: ${missingAssets.length} manifest-listed asset(s) missing under ${versionDirFor(version)}/:\n${missingAssets.map((p) => `  - ${p}`).join('\n')}\n${remedyText(version)}`,
		};
	}
	return { ok: true, relativePath, missingAssets: [], error: null };
}

// ---------------------------------------------------------------------------
// Publication snapshot contract (guard#179 follow-up).
//
// `src/portfolio/publication/` is exempt from the release-literal,
// editorial-copy and redaction scans because it holds published release
// snapshots — historical records, not active source. That exemption is
// only sound while the subtree contains nothing but snapshot records, so
// this check is the mechanical boundary: it fails on ANY entry that is
// not a released `<semver>/` snapshot in the canonical shape.
// ---------------------------------------------------------------------------

const PUBLICATION_ROOT = 'src/portfolio/publication';
const SNAPSHOT_VERSION_RE = /^\d+\.\d+\.\d+$/;
const SNAPSHOT_VERSION_ENTRIES = new Set(['README.md', 'manifest.json', 'assets']);
const SNAPSHOT_ASSET_PATH_RE = /^assets\/[^/]+$/;

function compareVersions(a, b) {
	const pa = a.split('.').map(Number);
	const pb = b.split('.').map(Number);
	for (let i = 0; i < 3; i += 1) {
		if (pa[i] !== pb[i]) return pa[i] - pb[i];
	}
	return 0;
}

/**
 * Validate every entry under `src/portfolio/publication/` against the
 * snapshot contract. Pure seam for tests, same as checkReleaseAssets.
 *
 * A version directory certifies "this release was published" only when
 * its version is not newer than the current `package.json#version` —
 * anything newer is an unreleased input and must not inherit the
 * published-record exemption.
 */
export function checkPublicationSnapshots({ root, version: currentVersion }) {
	const publicationDir = resolve(root, PUBLICATION_ROOT);
	if (!existsSync(publicationDir)) {
		return { ok: true, checkedVersions: 0, violations: [] };
	}
	const violations = [];
	const topEntries = readdirSync(publicationDir, { withFileTypes: true });
	for (const entry of topEntries) {
		const rel = `${PUBLICATION_ROOT}/${entry.name}`;
		if (!entry.isDirectory() || !SNAPSHOT_VERSION_RE.test(entry.name)) {
			violations.push(`${rel}: not a released <semver>/ snapshot directory`);
			continue;
		}
		if (compareVersions(entry.name, currentVersion) > 0) {
			violations.push(
				`${rel}: version is newer than package.json#version=${currentVersion} — an unreleased input cannot claim the published-snapshot exemption`,
			);
			continue;
		}
		const dir = resolve(publicationDir, entry.name);
		for (const inner of readdirSync(dir, { withFileTypes: true })) {
			if (!SNAPSHOT_VERSION_ENTRIES.has(inner.name)) {
				violations.push(
					`${rel}/${inner.name}: not part of the snapshot contract (manifest.json / README.md / assets/ only)`,
				);
			} else if (inner.name === 'assets' && !inner.isDirectory()) {
				violations.push(`${rel}/assets: must be a directory`);
			} else if (inner.name !== 'assets' && !inner.isFile()) {
				violations.push(`${rel}/${inner.name}: must be a file`);
			}
		}
		const manifestPath = resolve(dir, 'manifest.json');
		if (!existsSync(manifestPath)) {
			violations.push(`${rel}/manifest.json: missing`);
			continue;
		}
		let manifest;
		try {
			manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
		} catch (error) {
			violations.push(`${rel}/manifest.json: unreadable (${error.message})`);
			continue;
		}
		if (manifest.release !== entry.name) {
			violations.push(
				`${rel}/manifest.json: release=${JSON.stringify(manifest.release)} does not match the version directory`,
			);
		}
		const listed = new Set();
		for (const asset of Array.isArray(manifest.assets) ? manifest.assets : []) {
			const p = asset?.asset_relative_path;
			if (typeof p !== 'string' || !SNAPSHOT_ASSET_PATH_RE.test(p)) {
				violations.push(
					`${rel}/manifest.json: asset_relative_path ${JSON.stringify(p)} is not a flat assets/<name> entry`,
				);
				continue;
			}
			listed.add(p);
		}
		const assetsDir = resolve(dir, 'assets');
		if (!existsSync(assetsDir)) {
			violations.push(`${rel}/assets/: missing`);
			continue;
		}
		const onDisk = new Set();
		for (const assetEntry of readdirSync(assetsDir, { withFileTypes: true })) {
			const assetRel = `${rel}/assets/${assetEntry.name}`;
			if (!assetEntry.isFile()) {
				violations.push(
					`${assetRel}: not a flat file — snapshot assets are single files under assets/`,
				);
				continue;
			}
			onDisk.add(`assets/${assetEntry.name}`);
		}
		for (const p of onDisk) {
			if (!listed.has(p)) {
				violations.push(
					`${rel}/${p}: on disk but not listed in manifest.json — unapproved content cannot hide in a snapshot`,
				);
			}
		}
		for (const p of listed) {
			if (!onDisk.has(p)) {
				violations.push(`${rel}/${p}: listed in manifest.json but missing on disk`);
			}
		}
	}
	return {
		ok: violations.length === 0,
		checkedVersions: topEntries.filter((e) => e.isDirectory() && SNAPSHOT_VERSION_RE.test(e.name))
			.length,
		violations,
	};
}

function main() {
	const version = releaseVersionFromPackageJson(
		readFileSync(resolve(repoRoot, 'package.json'), 'utf8'),
	);
	const result = checkReleaseAssets({ root: repoRoot, version });
	const snapshots = checkPublicationSnapshots({ root: repoRoot, version });
	if (!snapshots.ok) {
		console.error(
			`[check-release-assets] FAIL: ${snapshots.violations.length} publication snapshot contract violation(s) under ${PUBLICATION_ROOT}/:`,
		);
		for (const v of snapshots.violations) console.error(`  - ${v}`);
	}
	if (!result.ok || !snapshots.ok) {
		if (result.ok)
			console.log(
				`[check-release-assets] OK: ${result.relativePath} staged with all listed assets present.`,
			);
		if (!result.ok) console.error(result.error);
		process.exit(1);
	}
	console.log(
		`[check-release-assets] OK: ${result.relativePath} staged with all listed assets present; ${snapshots.checkedVersions} publication snapshot(s) satisfy the contract.`,
	);
}

// ESM main-module guard: importing this file for testing must not run
// the gate (same pattern as scripts/publish/portfolio-production.mjs).
if (import.meta.url === `file://${process.argv[1]}`) {
	main();
}
