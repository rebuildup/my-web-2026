import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import selection from '../../src/i18n/router/publication.json' with { type: 'json' };
import manifest from '../../src/tools/manifest.json' with { type: 'json' };
import { verifyToolAssets } from './cf-output.mjs';

const client = 'dist/client';
const deploy = '.cloudflare/output/v0/workers/default/assets';
const textCounter = 'tools/text-counter/app/index.html';

test('runs the verifier through a symlinked entry point', (t) => {
	const root = mkdtempSync(join(tmpdir(), 'cf-verify-symlink-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const link = join(root, 'verify-entry.mjs');
	try {
		symlinkSync(fileURLToPath(new URL('./cf-output.mjs', import.meta.url)), link, 'file');
	} catch {
		t.skip('symlinks are not permitted on this host');
		return;
	}
	const run = spawnSync(process.execPath, [link], { encoding: 'utf8', windowsHide: true });
	assert.match(`${run.stdout}${run.stderr}`, /\[verify-cf-build-output\]/);
});

function fixture(t) {
	const root = mkdtempSync(join(tmpdir(), 'cf-tool-assets-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	return {
		write(assetRoot, file) {
			const path = join(root, assetRoot, file);
			mkdirSync(dirname(path), { recursive: true });
			writeFileSync(path, 'fixture');
		},
		verify: (slugs = selection.tools) => verifyToolAssets(root, manifest, slugs),
	};
}

test('accepts the selected Text Counter entry in both asset trees', (t) => {
	const assets = fixture(t);
	assets.write(client, textCounter);
	assets.write(deploy, textCounter);
	assert.equal(assets.verify(), 1);
});

test('requires the selected entry even when no tools were collected', (t) => {
	const assets = fixture(t);
	assert.throws(() => assets.verify(), /TOOL_ARTEFACT_MISSING dist\/client\/tools\/text-counter/);
	assets.write(client, textCounter);
	assert.throws(() => assets.verify(), /TOOL_ARTEFACT_MISSING .+\/assets\/tools\/text-counter/);
});

test('rejects a withheld deep asset or an unknown slug independently of matching file counts', (t) => {
	const assets = fixture(t);
	assets.write(client, textCounter);
	assets.write(deploy, textCounter);
	assets.write(client, 'tools/text-counter/app/assets/index.js');
	assets.write(deploy, 'tools/prototype/app/index.html');
	assets.write(deploy, 'tools/unknown/app/index.html');
	assets.write(client, 'tools/text-counter/app/assets/style.css');
	assert.throws(
		() => assets.verify(),
		(error) =>
			error.message.includes(`UNSELECTED_TOOL_ARTEFACT ${deploy}/tools/prototype`) &&
			error.message.includes(`UNSELECTED_TOOL_ARTEFACT ${deploy}/tools/unknown`),
	);
});

test('does not skip unwanted deploy assets if the release selects no tools', (t) => {
	const assets = fixture(t);
	assert.equal(assets.verify([]), 0);
	assets.write(deploy, 'tools/prototype/app/index.html');
	assert.throws(() => assets.verify([]), /UNSELECTED_TOOL_ARTEFACT .+\/tools\/prototype/);
});

test('still detects missing companion files in the final output', (t) => {
	const assets = fixture(t);
	assets.write(client, textCounter);
	assets.write(client, 'tools/text-counter/app/assets/index.js');
	assets.write(deploy, textCounter);
	assert.throws(() => assets.verify(), /2 built, 1 present/);
});
