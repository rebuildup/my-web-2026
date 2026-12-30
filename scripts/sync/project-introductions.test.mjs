import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { validateSnapshot } from '../_project/introduction.mjs';
import { SNAPSHOT_DIR, snapshotPathFor, syncSource } from './project-introductions.mjs';

const NOW = new Date('2026-10-20T12:00:00.000Z');
const COMMITTED = snapshotPathFor('dotfiles');

function tempSnapshotDir() {
	const dir = mkdtempSync(join(tmpdir(), 'project-introduction-'));
	copyFileSync(COMMITTED, join(dir, 'dotfiles.json'));
	return dir;
}

function silent() {
	return { write() {} };
}

async function runAgainst(responseFactory) {
	const dir = tempSnapshotDir();
	const before = readFileSync(join(dir, 'dotfiles.json'));
	const exitCode = await syncSource({
		now: NOW,
		snapshotDir: dir,
		fetchImpl: async () => responseFactory(),
		stdout: silent(),
		stderr: silent(),
	});
	const after = readFileSync(join(dir, 'dotfiles.json'));
	rmSync(dir, { recursive: true, force: true });
	return { exitCode, before, after };
}

describe('sync transport failures', () => {
	it('leaves the committed snapshot byte-identical on a rate limit', async () => {
		const { exitCode, before, after } = await runAgainst(
			() => new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } }),
		);
		assert.equal(exitCode, 1);
		assert.deepEqual(after, before);
	});

	it('leaves the committed snapshot byte-identical on a 5xx or malformed body', async () => {
		for (const response of [
			() => new Response('{}', { status: 503 }),
			() => new Response('not json', { status: 200 }),
		]) {
			const { exitCode, before, after } = await runAgainst(response);
			assert.equal(exitCode, 1);
			assert.deepEqual(after, before);
		}
	});
});

describe('project introduction workflow staging', () => {
	it('stages the synced snapshot and not a neighboring change', async () => {
		const root = resolve(SNAPSHOT_DIR, '../..');
		const workflow = readFileSync(join(root, '.github/workflows/projects-sync.yml'), 'utf8');
		const match = workflow.match(/^ +git add -- ([\w./-]+)$/m);
		assert.ok(match, 'the workflow must stage an explicit path');
		const stagingPath = match[1];
		assert.equal(stagingPath, relative(root, COMMITTED).split('\\').join('/'));
		assert.equal(
			workflow.match(/^ +if git diff --cached --quiet -- ([\w./-]+); then$/m)?.[1],
			stagingPath,
		);
		assert.equal(workflow.match(/^ +git commit -m '[^']+' -- ([\w./-]+)$/m)?.[1], stagingPath);

		const dir = mkdtempSync(join(tmpdir(), 'project-introduction-stage-'));
		try {
			const env = {
				...Object.fromEntries(
					Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
				),
				GIT_INDEX_FILE: join(dir, 'index'),
				GIT_CONFIG_NOSYSTEM: '1',
				GIT_CONFIG_GLOBAL: join(dir, 'unused-gitconfig'),
			};
			const git = (...args) => execFileSync('git', args, { cwd: dir, env });
			git('init', '--quiet', '--template=');

			const snapshotPath = join(dir, stagingPath);
			const snapshotDir = dirname(snapshotPath);
			const decoy = 'src/projects/decoy.txt';
			mkdirSync(snapshotDir, { recursive: true });
			copyFileSync(COMMITTED, snapshotPath);
			writeFileSync(join(dir, decoy), 'baseline\n');
			git('add', '--', stagingPath, decoy);
			const baseline = git('write-tree').toString().trim();
			const stagedPaths = () => git('diff', '--cached', '--name-only', baseline).toString();

			writeFileSync(join(dir, decoy), 'unrelated change\n');
			git('add', '--', stagingPath);
			assert.equal(stagedPaths(), '');

			const exitCode = await syncSource({
				now: NOW,
				snapshotDir,
				fetchImpl: async () => new Response('{}', { status: 404 }),
				stdout: silent(),
				stderr: silent(),
			});
			assert.equal(exitCode, 0);
			git('add', '--', stagingPath);
			assert.equal(stagedPaths(), `${stagingPath}\n`);
			const staged = git('show', `:${stagingPath}`);
			assert.deepEqual(staged, readFileSync(snapshotPath));
			const parsed = JSON.parse(staged.toString());
			assert.equal(parsed.availability, 'unavailable');
			assert.deepEqual(validateSnapshot(parsed), []);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
