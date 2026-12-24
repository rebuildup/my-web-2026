import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { folderHashV2, validateSkillLock } from './lock.mjs';

const COMMIT = 'a'.repeat(40);
const HASH = 'b'.repeat(64);
const SKILL_MD = '---\nname: demo\n---\n\n# Demo\n';

/**
 * Create an empty fixture root that is a git repository (the gate's
 * fresh-clone branch reads `.gitignore` coverage through
 * `git check-ignore`, which needs a repo).
 */
async function makeFixture(prefix) {
	const root = await mkdtemp(join(tmpdir(), prefix));
	execSync('git init -q', { cwd: root });
	await writeFile(join(root, 'skills-lock.json'), JSON.stringify({ version: 2, skills: {} }));
	return root;
}

async function writeSkill(root, name, skillMd) {
	await mkdir(join(root, '.agents', 'skills', name), { recursive: true });
	await writeFile(join(root, '.agents', 'skills', name, 'SKILL.md'), skillMd);
}

function lockEntry(overrides = {}) {
	return {
		commit: COMMIT,
		computedHash: HASH,
		skillPath: 'skills/demo/SKILL.md',
		source: 'example/skills',
		sourceType: 'github',
		...overrides,
	};
}

async function writeLock(root, skills) {
	await writeFile(
		join(root, 'skills-lock.json'),
		JSON.stringify({ version: 2, skills }, null, '\t'),
	);
}

test('folderHashV2 excludes metadata.json and is content-sensitive', async () => {
	const root = await mkdtemp(join(tmpdir(), 'skills-hash-'));
	try {
		await writeSkill(root, 'demo', SKILL_MD);
		const base = folderHashV2(join(root, '.agents/skills/demo'));
		await writeFile(join(root, '.agents/skills/demo', 'metadata.json'), '{"anything":true}');
		assert.equal(
			folderHashV2(join(root, '.agents/skills/demo')),
			base,
			'metadata.json must not affect the hash',
		);
		await writeFile(join(root, '.agents/skills/demo', 'SKILL.md'), `${SKILL_MD}\nedit\n`);
		assert.notEqual(
			folderHashV2(join(root, '.agents/skills/demo')),
			base,
			'content edits must change the hash',
		);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test('validateSkillLock passes a fresh-clone tree (not installed, gitignored)', async () => {
	const root = await makeFixture('skills-lock-fresh-');
	try {
		await writeFile(join(root, '.gitignore'), '/.agents/skills/demo\n');
		await writeLock(root, { demo: lockEntry() });
		assert.doesNotThrow(() => validateSkillLock(root));
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test('validateSkillLock accepts an installed copy that hash-matches', async () => {
	const root = await makeFixture('skills-lock-match-');
	try {
		await writeSkill(root, 'demo', SKILL_MD);
		await writeLock(root, {
			demo: lockEntry({ computedHash: folderHashV2(join(root, '.agents/skills/demo')) }),
		});
		assert.doesNotThrow(() => validateSkillLock(root));
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test('validateSkillLock rejects an edited installed copy and a tracked skills/ coexistence', async () => {
	const root = await makeFixture('skills-lock-edit-');
	try {
		await writeSkill(root, 'demo', `${SKILL_MD}\nlocal edit\n`);
		await writeLock(root, { demo: lockEntry() });
		assert.throws(() => validateSkillLock(root), /differs from skills-lock\.json/);
		// the removed vendoring model must never come back
		await mkdir(join(root, 'skills', 'demo'), { recursive: true });
		await writeFile(join(root, 'skills', 'demo', 'SKILL.md'), SKILL_MD);
		assert.throws(() => validateSkillLock(root), /published from skills\//);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test('validateSkillLock rejects hand-written provenance: missing or malformed commit SHA', async () => {
	const root = await makeFixture('skills-lock-commit-');
	try {
		await writeFile(join(root, '.gitignore'), '/.agents/skills/demo\n');
		await writeLock(root, { demo: lockEntry({ commit: undefined }) });
		assert.throws(() => validateSkillLock(root), /commit SHA/);
		await writeLock(root, { demo: lockEntry({ commit: 'deadbeef' }) });
		assert.throws(() => validateSkillLock(root), /commit SHA/);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

test('validateSkillLock requires lock version 2', async () => {
	const root = await makeFixture('skills-lock-v1-');
	try {
		await writeFile(join(root, '.gitignore'), '/.agents/skills/demo\n');
		await writeFile(
			join(root, 'skills-lock.json'),
			JSON.stringify({ version: 1, skills: { demo: lockEntry() } }),
		);
		assert.throws(() => validateSkillLock(root), /version must be 2/);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
