import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { collectToolShippedSources } from './diff.mjs';

/**
 * The audit must never describe a surface the checkout cannot show.
 *
 * A Tool submodule that was never checked out still materialises an
 * EMPTY directory in a `git worktree`, so "the directory exists" is not
 * evidence that the checkout exists. Before this test the collector
 * treated that directory as present, silently measured a smaller
 * surface, and `publication:write` recorded the shrunken surface as an
 * approved transition instead of failing closed with
 * `E013 tool-source-missing`.
 */
const root = mkdtempSync(join(tmpdir(), 'publication-tool-sources-'));

after(() => rmSync(root, { recursive: true, force: true }));

const manifest = {
	tools: [
		{
			slug: 'present',
			delivery: { kind: 'same_origin_static' },
			source: { submodule_path: 'external/present' },
		},
		{
			slug: 'empty',
			delivery: { kind: 'same_origin_static' },
			source: { submodule_path: 'external/empty' },
		},
		{
			slug: 'absent',
			delivery: { kind: 'same_origin_static' },
			source: { submodule_path: 'external/absent' },
		},
	],
};

describe('collectToolShippedSources — what counts as a checkout', () => {
	it('reports an empty gitlink directory as missing, not as a smaller surface', () => {
		mkdirSync(join(root, 'external/present'), { recursive: true });
		writeFileSync(join(root, 'external/present/index.html'), '<a href="https://a.example/x">a</a>');
		mkdirSync(join(root, 'external/empty'), { recursive: true });

		const { files, missing } = collectToolShippedSources(manifest, root);

		assert.deepEqual(missing.sort(), ['external/absent', 'external/empty']);
		assert.equal(files.length, 1);
		assert.ok(files[0].text.includes('https://a.example/x'));
	});

	it('audits only selected source and still requires the selected checkout', () => {
		const selected = collectToolShippedSources(manifest, root, ['present']);
		assert.deepEqual(
			selected.files.map((entry) => entry.path),
			['external/present/index.html'],
		);
		assert.deepEqual(selected.missing, []);
		assert.deepEqual(collectToolShippedSources(manifest, root, ['empty']).missing, [
			'external/empty',
		]);
	});
});
