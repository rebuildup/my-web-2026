#!/usr/bin/env node
/**
 * skills:lock:check — external Agent Skill lock gate (Issue #1624).
 *
 * Node port of the aude-skills reference gate
 * `checks/gates/skill-lock.mts` (upstream `skill-selection` §4 requires a
 * functionally equivalent gate). It validates the CLI-managed
 * `skills-lock.json` (version 2) against the gitignored native install
 * location:
 *
 *   - every entry carries a 40-hex upstream `commit` SHA and a
 *     non-empty `computedHash` (no hand-written hashes: the CLI writes
 *     both when a skill is added with `--gitignore`);
 *   - no entry is simultaneously lock-tracked and re-published from a
 *     tracked `skills/<name>/` directory (the old vendoring model);
 *   - an entry that IS installed at `.agents/skills/<name>/` (or the
 *     `.claude/skills/<name>/` symlink) must hash-match the lock —
 *     installed copies are never edited locally;
 *   - an entry that is NOT installed must be covered by `.gitignore`
 *     (the fresh-clone state: nothing is restored yet, nothing fails).
 *
 * Restore missing skills with `bunx skills install --frozen-lockfile`.
 *
 * Usage: pnpm run skills:lock:check
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../');

/**
 * skills-lock.json version 2 (skills CLI >= 1.9) mirrors the CLI's
 * `hashSkillFiles`: excludes `metadata.json` and cache dirs, resolves
 * symlinks only inside the skill root, normalizes CRLF, sorts paths
 * byte-wise, and frames each entry as path NUL length NUL content.
 */
const V2_EXCLUDE_FILES = new Set(['metadata.json']);
const V2_EXCLUDE_DIRS = new Set(['.git', '__pycache__', '__pypackages__']);

function v2Excluded(name, isDirectory) {
	return V2_EXCLUDE_FILES.has(name) || (isDirectory && V2_EXCLUDE_DIRS.has(name));
}

function v2Normalize(content) {
	if (content.includes(0) || !content.toString('latin1').includes('\r\n')) return content;
	return Buffer.from(content.toString('latin1').replaceAll('\r\n', '\n'), 'latin1');
}

function v2Collect(dir, prefix, rootDir, out) {
	for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
		if (v2Excluded(entry.name, entry.isDirectory())) continue;
		const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
		const full = join(dir, prefix, entry.name);
		if (entry.isDirectory()) {
			v2Collect(dir, relative, rootDir, out);
		} else if (entry.isSymbolicLink()) {
			try {
				const target = realpathSync(full);
				if (target !== rootDir && !target.startsWith(rootDir + sep)) continue;
				const st = statSync(target);
				if (st.isDirectory() && v2Excluded(entry.name, true)) continue;
				if (st.isDirectory()) v2Collect(dir, relative, rootDir, out);
				else if (st.isFile())
					out.push({ path: relative, content: v2Normalize(readFileSync(target)) });
			} catch {
				// dangling symlink: skip like the CLI
			}
		} else if (entry.isFile()) {
			out.push({ path: relative, content: v2Normalize(readFileSync(full)) });
		}
	}
}

export function folderHashV2(directory) {
	const skillRoot = realpathSync(directory);
	const files = [];
	v2Collect(directory, '', skillRoot, files);
	files.sort((a, b) => Buffer.compare(Buffer.from(a.path, 'utf8'), Buffer.from(b.path, 'utf8')));
	const sha = createHash('sha256');
	for (const file of files) {
		sha.update(Buffer.from(file.path, 'utf8'));
		sha.update('\0');
		sha.update(String(file.content.length));
		sha.update('\0');
		sha.update(file.content);
	}
	return sha.digest('hex');
}

function isGitIgnored(repoRoot, relativePaths) {
	return relativePaths.some((relativePath) => {
		const result = spawnSync('git', ['check-ignore', '-q', '--', relativePath], {
			cwd: repoRoot,
			stdio: 'ignore',
		});
		return result.status === 0;
	});
}

/**
 * Validate `skills-lock.json` at `repoRoot`. Throws with a stable
 * `skill lock: FAIL: <message>` reason on the first violation. Exported
 * for `skills-lock.test.mjs`; the CLI calls it against this repository.
 */
export function validateSkillLock(repoRoot) {
	const lockPath = join(repoRoot, 'skills-lock.json');
	if (!existsSync(lockPath)) throw new Error('skills-lock.json not found');
	const json = JSON.parse(readFileSync(lockPath, 'utf8'));
	if (
		typeof json !== 'object' ||
		json === null ||
		Array.isArray(json) ||
		typeof json.skills !== 'object' ||
		json.skills === null ||
		Array.isArray(json.skills)
	) {
		throw new Error('invalid skills-lock.json');
	}
	if (json.version !== 2) throw new Error('skills-lock.json version must be 2 (skills CLI >= 1.9)');
	for (const [name, value] of Object.entries(json.skills)) {
		if (typeof value !== 'object' || value === null) throw new Error(`${name}: invalid entry`);
		if (typeof value.commit !== 'string' || !/^[0-9a-f]{40}$/.test(value.commit)) {
			throw new Error(
				`${name}: lock entry must record the upstream commit SHA (40 hex) — re-add the skill with 'bunx skills add <source>@<ref> --skill <name> --gitignore' instead of writing the hash by hand`,
			);
		}
		if (typeof value.computedHash !== 'string' || value.computedHash.length === 0) {
			throw new Error(`${name}: invalid skills-lock.json hash`);
		}
		if (existsSync(join(repoRoot, 'skills', name))) {
			throw new Error(
				`${name} is both lock-tracked and published from skills/ — the tracked vendoring model was removed (Issue #1624)`,
			);
		}
		const relDirs = [`.claude/skills/${name}`, `.agents/skills/${name}`];
		const dirs = relDirs.map((p) => join(repoRoot, p));
		const directory = dirs.find(
			(p) => existsSync(join(p, 'SKILL.md')) && statSync(join(p, 'SKILL.md')).isFile(),
		);
		if (!directory) {
			if (
				isGitIgnored(
					repoRoot,
					relDirs.map((p) => `${p}/SKILL.md`),
				)
			)
				continue;
			throw new Error(
				`${name} is in skills-lock.json but neither present on disk nor matched by .gitignore; run 'bunx skills install --frozen-lockfile' or add it with --gitignore`,
			);
		}
		if (folderHashV2(directory) !== value.computedHash) {
			throw new Error(
				`${name} differs from skills-lock.json; run 'bunx skills install --force' or 'bunx skills update' instead of editing the installed copy`,
			);
		}
	}
}

if (process.argv[1] && import.meta.url === `file://${resolve(process.argv[1])}`) {
	try {
		validateSkillLock(root);
		console.log('[skills:lock:check] lock/install consistency OK');
	} catch (error) {
		console.error(
			`[skills:lock:check] FAIL: ${error instanceof Error ? error.message : String(error)}`,
		);
		process.exitCode = 1;
	}
}
