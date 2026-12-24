import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
	checkPublicationSnapshots,
	checkReleaseAssets,
	manifestRelativePathFor,
	releaseVersionFromPackageJson,
	remedyText,
	versionDirFor,
} from '../check/release/assets.mjs';

// Fixture versions deliberately avoid the `0.x.y` release-literal shape
// so scripts/check/release/version.mjs never flags this file.
const FIXTURE_VERSION = '9.9.9';

function stageFixture({ assets = ['img/cover.jpg'] } = {}) {
	const root = mkdtempSync(join(tmpdir(), 'check-release-assets-'));
	const dir = join(root, versionDirFor(FIXTURE_VERSION));
	mkdirSync(dir, { recursive: true });
	for (const rel of assets) {
		const full = join(dir, rel);
		mkdirSync(join(full, '..'), { recursive: true });
		writeFileSync(full, 'bytes');
	}
	writeFileSync(
		join(dir, 'manifest.json'),
		JSON.stringify({
			release: FIXTURE_VERSION,
			assets: assets.map((assetPath) => ({ asset_relative_path: assetPath })),
		}),
	);
	return root;
}

describe('check-release-assets — version/dir derivation', () => {
	it('derives the manifest path from the version', () => {
		assert.equal(
			manifestRelativePathFor(FIXTURE_VERSION),
			`src/portfolio/publication/${FIXTURE_VERSION}/manifest.json`,
		);
	});

	it('derives the version directory from the version', () => {
		assert.equal(versionDirFor(FIXTURE_VERSION), `src/portfolio/publication/${FIXTURE_VERSION}`);
	});

	it('reads the version from package.json text', () => {
		assert.equal(
			releaseVersionFromPackageJson(JSON.stringify({ version: FIXTURE_VERSION })),
			FIXTURE_VERSION,
		);
	});
});

describe('check-release-assets — present manifest passes', () => {
	it('exits ok when the manifest and every listed asset exist', () => {
		const root = stageFixture();
		try {
			const result = checkReleaseAssets({ root, version: FIXTURE_VERSION });
			assert.equal(result.ok, true);
			assert.equal(result.error, null);
			assert.deepEqual(result.missingAssets, []);
			assert.equal(result.relativePath, manifestRelativePathFor(FIXTURE_VERSION));
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe('check-release-assets — missing manifest fails direct', () => {
	it('fails with the absent path and the canonical remedy', () => {
		const root = mkdtempSync(join(tmpdir(), 'check-release-assets-empty-'));
		try {
			const result = checkReleaseAssets({ root, version: FIXTURE_VERSION });
			assert.equal(result.ok, false);
			assert.ok(
				result.error.includes(manifestRelativePathFor(FIXTURE_VERSION)),
				'error must name the absent manifest path',
			);
			assert.ok(
				result.error.includes('stage the release assets at cut time'),
				'error must state the cut-time staging remedy',
			);
			assert.ok(result.error.includes('docs/release.md'), 'error must point at the cut procedure');
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('fails when a manifest-listed asset file is absent', () => {
		const root = stageFixture({ assets: ['img/cover.jpg', 'img/missing.jpg'] });
		// Remove one listed file after staging to simulate a partial stage.
		rmSync(join(root, versionDirFor(FIXTURE_VERSION), 'img/missing.jpg'));
		try {
			const result = checkReleaseAssets({ root, version: FIXTURE_VERSION });
			assert.equal(result.ok, false);
			assert.deepEqual(result.missingAssets, ['img/missing.jpg']);
			assert.ok(result.error.includes('img/missing.jpg'));
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('remedy text names the version dir without hashing anything', () => {
		const text = remedyText(FIXTURE_VERSION);
		assert.ok(text.includes(versionDirFor(FIXTURE_VERSION)));
		assert.ok(!text.toLowerCase().includes('sha'));
	});
});

// ---------------------------------------------------------------------------
// Publication snapshot contract — the mechanical boundary behind the
// version / editorial / redaction subtree exemptions (guard#179).
// ---------------------------------------------------------------------------

const SNAPSHOT_CURRENT = '9.9.9';
const SNAPSHOT_OLD = '9.9.8';

function stageSnapshot(root, version, { assets = ['assets/cover.jpg'], mutate } = {}) {
	const dir = join(root, 'src/portfolio/publication', version);
	mkdirSync(join(dir, 'assets'), { recursive: true });
	writeFileSync(join(dir, 'README.md'), '# snapshot\n');
	for (const rel of assets) {
		const full = join(dir, rel);
		mkdirSync(join(full, '..'), { recursive: true });
		writeFileSync(full, 'bytes');
	}
	writeFileSync(
		join(dir, 'manifest.json'),
		JSON.stringify({
			release: version,
			assets: assets.map((p) => ({ asset_relative_path: p })),
		}),
	);
	if (mutate) mutate(dir);
	return dir;
}

function snapshotRoot() {
	return mkdtempSync(join(tmpdir(), 'check-release-snapshots-'));
}

describe('check-publication-snapshots — canonical records pass', () => {
	it('accepts a tree of released snapshot directories', () => {
		const root = snapshotRoot();
		try {
			stageSnapshot(root, SNAPSHOT_OLD, { assets: ['assets/a.jpg', 'assets/b.jpg'] });
			stageSnapshot(root, SNAPSHOT_CURRENT);
			const result = checkPublicationSnapshots({ root, version: SNAPSHOT_CURRENT });
			assert.equal(result.ok, true);
			assert.deepEqual(result.violations, []);
			assert.equal(result.checkedVersions, 2);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it('accepts a missing publication root (staging failure is reported elsewhere)', () => {
		const root = snapshotRoot();
		try {
			const result = checkPublicationSnapshots({ root, version: SNAPSHOT_CURRENT });
			assert.equal(result.ok, true);
			assert.equal(result.checkedVersions, 0);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe('check-publication-snapshots — off-contract content fails', () => {
	const cases = [
		{
			name: 'a stray file at the publication root',
			setup: (root) => {
				const dir = join(root, 'src/portfolio/publication');
				mkdirSync(dir, { recursive: true });
				writeFileSync(join(dir, 'notes.txt'), 'x');
			},
			want: 'not a released <semver>/ snapshot directory',
		},
		{
			name: 'a non-semver directory at the publication root',
			setup: (root) =>
				mkdirSync(join(root, 'src/portfolio/publication/drafts'), { recursive: true }),
			want: 'not a released <semver>/ snapshot directory',
		},
		{
			name: 'a version newer than package.json (unreleased input)',
			setup: (root) => stageSnapshot(root, '9.9.10'),
			want: 'unreleased input cannot claim the published-snapshot exemption',
		},
		{
			name: 'a stray source file inside a snapshot directory',
			setup: (root) =>
				stageSnapshot(root, SNAPSHOT_OLD, {
					mutate: (dir) => writeFileSync(join(dir, 'helper.ts'), 'export {}'),
				}),
			want: 'not part of the snapshot contract',
		},
		{
			name: 'an unlisted file inside assets/ (mixed content)',
			setup: (root) =>
				stageSnapshot(root, SNAPSHOT_OLD, {
					mutate: (dir) => writeFileSync(join(dir, 'assets/smuggled.txt'), 'x'),
				}),
			want: 'on disk but not listed in manifest.json',
		},
		{
			name: 'a manifest-listed asset missing on disk',
			setup: (root) => {
				const dir = stageSnapshot(root, SNAPSHOT_OLD, { assets: ['assets/a.jpg', 'assets/b.jpg'] });
				rmSync(join(dir, 'assets/b.jpg'));
			},
			want: 'listed in manifest.json but missing on disk',
		},
		{
			name: 'a manifest.release that does not match its directory',
			setup: (root) =>
				stageSnapshot(root, SNAPSHOT_OLD, {
					mutate: (dir) =>
						writeFileSync(
							join(dir, 'manifest.json'),
							JSON.stringify({
								release: SNAPSHOT_CURRENT,
								assets: [{ asset_relative_path: 'assets/cover.jpg' }],
							}),
						),
				}),
			want: 'does not match the version directory',
		},
		{
			name: 'a nested directory inside assets/',
			setup: (root) =>
				stageSnapshot(root, SNAPSHOT_OLD, {
					mutate: (dir) => mkdirSync(join(dir, 'assets/nested'), { recursive: true }),
				}),
			want: 'not a flat file',
		},
		{
			name: 'a non-flat asset_relative_path',
			setup: (root) =>
				stageSnapshot(root, SNAPSHOT_OLD, {
					assets: ['assets/sub/cover.jpg'],
				}),
			want: 'is not a flat assets/<name> entry',
		},
		{
			name: 'a snapshot directory without manifest.json',
			setup: (root) => {
				const dir = stageSnapshot(root, SNAPSHOT_OLD);
				rmSync(join(dir, 'manifest.json'));
			},
			want: 'manifest.json: missing',
		},
	];

	for (const { name, setup, want } of cases) {
		it(`fails on ${name}`, () => {
			const root = snapshotRoot();
			try {
				setup(root);
				const result = checkPublicationSnapshots({ root, version: SNAPSHOT_CURRENT });
				assert.equal(result.ok, false);
				assert.ok(
					result.violations.some((v) => v.includes(want)),
					`expected a violation containing ${JSON.stringify(want)}, got ${JSON.stringify(result.violations)}`,
				);
			} finally {
				rmSync(root, { recursive: true, force: true });
			}
		});
	}
});
