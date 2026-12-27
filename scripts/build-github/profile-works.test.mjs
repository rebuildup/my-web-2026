import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { it } from 'node:test';
import { buildWorkAssets } from './profile-works.mjs';

const sample = readFileSync(
	new URL('../../public/github-profile/works/multislicer.webp', import.meta.url),
);
const names = ['kosen-fes-2025', 'multislicer', 'my-web-2025', 'pomodoroom', 'seishun'];
function output(t) {
	const scratch = resolve('.tmp');
	mkdirSync(scratch, { recursive: true });
	const dir = mkdtempSync(join(scratch, 'works-test-'));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	for (const slug of names) writeFileSync(join(dir, `${slug}.webp`), 'old');
	return dir;
}
function mockFailure(status) {
	let calls = 0;
	return async (url) => {
		assert(url.startsWith('https://rebuildup.dev/media/portfolio/'));
		if (++calls === 2) return new Response(null, { status });
		return new Response(sample, { headers: { 'Content-Type': 'image/webp' } });
	};
}
it('an incomplete read cannot promote mixed bytes or sweep the existing site assets', async (t) => {
	const dir = output(t);
	await assert.rejects(buildWorkAssets({ dir, read: mockFailure(503) }), /503/);
	for (const slug of names) assert.equal(readFileSync(join(dir, `${slug}.webp`), 'utf8'), 'old');
});
it('checks exactly the registered works and retires missing public covers only on build', async (t) => {
	const dir = output(t);
	assert.equal((await buildWorkAssets({ dir, read: mockFailure(404), checkOnly: true })).ok, false);
	for (const slug of names) assert.equal(readFileSync(join(dir, `${slug}.webp`), 'utf8'), 'old');
	const report = await buildWorkAssets({ dir, read: mockFailure(404) });
	assert.equal(report.ok, false);
	assert.equal(report.assets.length, 4);
	assert.equal(existsSync(join(dir, 'multislicer.webp')), false);
	const complete = await buildWorkAssets({
		dir,
		read: async () => new Response(sample, { headers: { 'Content-Type': 'image/webp' } }),
	});
	assert.equal(complete.ok, true);
	assert.deepEqual(complete.assets.map((a) => a.slug).sort(), names);
});
