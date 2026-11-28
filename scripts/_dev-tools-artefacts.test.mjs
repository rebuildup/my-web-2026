#!/usr/bin/env node
/**
 * Tests for `scripts/_dev-tools-artefacts.mjs` (Issue #1342) — the
 * dev-server middleware that serves `/tools/<slug>/app/*` and lazily
 * builds the artefact via `scripts/build-tools.mjs --tool=<slug>`.
 *
 * Covered here (pure / injectable seams only — no real builds, no
 * real dev server):
 *
 *   - `loadToolAppTargets` reads only `same_origin_static` entries
 *     with a `/tools/` artifact path, and fails closed to `[]`.
 *   - `matchToolAppRequest` owns exactly the artefact namespace and
 *     nothing else under `/tools/`.
 *   - `resolveArtefactFile` serves files inside
 *     `dist/client/<artifact_path>/` and rejects traversal.
 *   - `createToolBuildQueue` dedupes concurrent builds per slug,
 *     retries after failure, and never rebuilds on the fast path.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import {
	contentTypeFor,
	createToolBuildQueue,
	loadToolAppTargets,
	matchToolAppRequest,
	normaliseRelPath,
	resolveArtefactFile,
	runToolBuild,
} from './_dev-tools-artefacts.mjs';

const tmpRoots = [];
function makeRoot(files = {}) {
	const root = mkdtempSync(join(tmpdir(), 'dev-tools-artefacts-'));
	tmpRoots.push(root);
	for (const [rel, content] of Object.entries(files)) {
		const path = join(root, rel);
		mkdirSync(join(path, '..'), { recursive: true });
		writeFileSync(path, content);
	}
	return root;
}
after(() => {
	for (const root of tmpRoots) rmSync(root, { recursive: true, force: true });
});

const TARGETS = [
	{ slug: 'color-palette', artifactPath: '/tools/color-palette/app' },
	{ slug: 'prototype', artifactPath: '/tools/prototype/app' },
];

describe('loadToolAppTargets', () => {
	it('keeps only same_origin_static tools with a /tools/ artifact path', () => {
		const root = makeRoot({
			'src/tools/manifest.json': JSON.stringify({
				tools: [
					{
						slug: 'color-palette',
						delivery: {
							kind: 'same_origin_static',
							artifact_path: '/tools/color-palette/app/',
						},
					},
					{
						slug: 'disabled-one',
						delivery: { kind: 'host_disabled', artifact_path: '/tools/disabled-one/app' },
					},
					{
						slug: 'external-one',
						delivery: { kind: 'external_exception', entry_html: 'https://example.com' },
					},
					{ slug: 'no-delivery' },
				],
			}),
		});
		assert.deepEqual(loadToolAppTargets(root), [
			{ slug: 'color-palette', artifactPath: '/tools/color-palette/app' },
		]);
	});

	it('returns [] when the manifest is missing or malformed', () => {
		assert.deepEqual(loadToolAppTargets(makeRoot()), []);
		const root = makeRoot({ 'src/tools/manifest.json': '{not json' });
		assert.deepEqual(loadToolAppTargets(root), []);
	});
});

describe('matchToolAppRequest', () => {
	it('matches the bare artifact path and nested asset paths', () => {
		assert.deepEqual(matchToolAppRequest('/tools/color-palette/app', TARGETS), {
			target: TARGETS[0],
			relPath: '',
		});
		assert.deepEqual(matchToolAppRequest('/tools/color-palette/app/index.html', TARGETS), {
			target: TARGETS[0],
			relPath: 'index.html',
		});
		assert.deepEqual(matchToolAppRequest('/tools/color-palette/app/assets/app-abc.js', TARGETS), {
			target: TARGETS[0],
			relPath: 'assets/app-abc.js',
		});
	});

	it('does not match sibling namespaces or the /tools index', () => {
		assert.equal(matchToolAppRequest('/tools', TARGETS), null);
		assert.equal(matchToolAppRequest('/tools/color-palette', TARGETS), null);
		// `/app2` must not be claimed by the `/app` target.
		assert.equal(matchToolAppRequest('/tools/color-palette/app2/x.js', TARGETS), null);
		assert.equal(matchToolAppRequest('/tools/unknown/app/index.html', TARGETS), null);
		assert.equal(matchToolAppRequest('/portfolio', TARGETS), null);
	});
});

describe('normaliseRelPath / resolveArtefactFile', () => {
	it('maps directory requests to index.html', () => {
		assert.equal(normaliseRelPath(''), 'index.html');
		assert.equal(normaliseRelPath('assets/'), 'assets/index.html');
		assert.equal(normaliseRelPath('index.html'), 'index.html');
	});

	it('serves a file inside the artefact directory', () => {
		const root = makeRoot({
			'dist/client/tools/color-palette/app/index.html': '<html></html>',
			'dist/client/tools/color-palette/app/assets/app.js': 'console.log(1)',
		});
		const target = TARGETS[0];
		assert.equal(
			resolveArtefactFile({ root, target, relPath: '' }),
			join(root, 'dist/client/tools/color-palette/app/index.html'),
		);
		assert.equal(
			resolveArtefactFile({ root, target, relPath: 'assets/app.js' }),
			join(root, 'dist/client/tools/color-palette/app/assets/app.js'),
		);
	});

	it('returns null for missing files and traversal attempts', () => {
		const root = makeRoot({
			'dist/client/tools/color-palette/app/index.html': '<html></html>',
			'dist/client/secret.txt': 'nope',
		});
		const target = TARGETS[0];
		assert.equal(resolveArtefactFile({ root, target, relPath: 'missing.js' }), null);
		assert.equal(resolveArtefactFile({ root, target, relPath: '../secret.txt' }), null);
		assert.equal(resolveArtefactFile({ root, target, relPath: '../../secret.txt' }), null);
		// Encoded traversal stays literal and simply misses.
		assert.equal(resolveArtefactFile({ root, target, relPath: '%2e%2e/secret.txt' }), null);
	});
});

describe('contentTypeFor', () => {
	it('maps the artefact extensions Tool builds emit', () => {
		assert.equal(contentTypeFor('/x/index.html'), 'text/html; charset=utf-8');
		assert.equal(contentTypeFor('/x/assets/app-ABC.js'), 'text/javascript; charset=utf-8');
		assert.equal(contentTypeFor('/x/assets/app.css'), 'text/css; charset=utf-8');
		assert.equal(contentTypeFor('/x/logo.PNG'), 'image/png');
		assert.equal(contentTypeFor('/x/font.woff2'), 'font/woff2');
		assert.equal(contentTypeFor('/x/mystery.bin'), 'application/octet-stream');
		assert.equal(contentTypeFor('/x/noext'), 'application/octet-stream');
	});
});

describe('createToolBuildQueue', () => {
	it('dedupes concurrent builds for the same slug', async () => {
		let calls = 0;
		let release;
		const gate = new Promise((r) => {
			release = r;
		});
		const queue = createToolBuildQueue(async () => {
			calls += 1;
			await gate;
			return { code: 0 };
		});
		const first = queue.ensureBuilt('color-palette');
		const second = queue.ensureBuilt('color-palette');
		assert.equal(queue.pendingBuild('color-palette') !== null, true);
		release();
		assert.equal(await first, true);
		assert.equal(await second, true);
		assert.equal(calls, 1);
		assert.equal(queue.pendingBuild('color-palette'), null);
	});

	it('builds different slugs independently and retries after failure', async () => {
		const calls = [];
		const queue = createToolBuildQueue(async (slug) => {
			calls.push(slug);
			return { code: slug === 'bad' ? 1 : 0 };
		});
		assert.equal(await queue.ensureBuilt('color-palette'), true);
		assert.equal(await queue.ensureBuilt('bad'), false);
		// The failed slug is evicted, so a retry runs the build again.
		assert.equal(await queue.ensureBuilt('bad'), false);
		assert.deepEqual(calls, ['color-palette', 'bad', 'bad']);
	});
});

describe('runToolBuild', () => {
	it('spawns build-tools.mjs with --tool=<slug> and resolves the exit code', async () => {
		const seen = [];
		const fakeChild = new (await import('node:events')).EventEmitter();
		fakeChild.stderr = new (await import('node:events')).EventEmitter();
		const spawnImpl = (cmd, args, opts) => {
			seen.push({ cmd, args, opts });
			queueMicrotask(() => fakeChild.emit('close', 0));
			return fakeChild;
		};
		const result = await runToolBuild({ root: '/repo', slug: 'color-palette', spawnImpl });
		assert.equal(result.code, 0);
		assert.equal(seen.length, 1);
		assert.equal(seen[0].args[1], '--tool=color-palette');
		assert.equal(seen[0].opts.cwd, '/repo');
		assert.deepEqual(seen[0].opts.stdio, ['ignore', 'inherit', 'pipe']);
	});
});
