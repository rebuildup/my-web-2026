/**
 * How the operator scripts enumerate a directory tree (Issue #1621).
 *
 * Seven `scripts/**` modules needed to walk a tree and each wrote its own
 * walker. They came in three shapes, and the differences were not deliberate:
 *
 *   - `countFiles(dir)` — recursive COUNT of regular files. Three identical
 *     copies (`cf/build-output.mjs`, `sync-cf/build-output.mjs`,
 *     `verify/cf-output.mjs`): a build that produced zero files in `dist/` is
 *     a broken build, so the count is an assertion input.
 *   - `walk(dir)` — recursive LIST of regular files, sorted by name and
 *     skipping `node_modules` / `.tmp`. Two identical copies
 *     (`check-browser/baseline.mjs`, `check/repo/syntax.mjs`). The skip list is
 *     the part that matters: a gate that walked into `node_modules` would
 *     report thousands of violations the repository does not own, so both
 *     gates had to agree on it.
 *   - `listFiles(directory)` — async, unsorted, no filtering. Two identical
 *     copies (`check-client/bundle.mjs`, `tasks/client-bundle.mjs`). Nothing
 *     needed the async form; it was written that way once and copied.
 *
 * They live here as two functions. `listFiles` folded into `walkFiles`: the
 * extra shape bought nothing (a sorted list is a superset of an unsorted one,
 * and skipping `node_modules` / `.tmp` is right for a build output too), while
 * the sorted order removes one source of diff noise between two runs of the
 * same gate.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Directories a gate never walks into: dependencies, and scratch output. */
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.tmp']);

/**
 * Count the regular files under `dir`, recursively.
 *
 * A directory that does not exist counts as zero: the caller is usually asking
 * "did the build produce anything", and a missing directory is the same
 * answer.
 *
 * @param {string} dir directory to count
 * @returns {number} number of regular files below it
 */
export function countFiles(dir) {
	if (!existsSync(dir)) return 0;
	let count = 0;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		count += entry.isDirectory() ? countFiles(path) : statSync(path).isFile() ? 1 : 0;
	}
	return count;
}

/**
 * List the regular files under `dir`, recursively, sorted by name.
 *
 * Sorted so two runs of the same gate report in the same order, and so a diff
 * between two runs shows only real changes. `node_modules` and `.tmp` are
 * skipped (see `SKIPPED_DIRECTORIES`); an unreadable directory contributes
 * nothing instead of throwing, because a gate must be able to report "nothing
 * found" rather than crash on a path that does not exist yet.
 *
 * @param {string} dir directory to walk
 * @returns {string[]} paths of the files found, `dir`-prefixed
 */
export function walkFiles(dir) {
	const files = [];
	collect(dir, files);
	return files;
}

/**
 * Append the files below `dir` to `out`, sorted, skipping the excluded dirs.
 *
 * @param {string} dir directory to walk
 * @param {string[]} out accumulator, in walk order
 */
function collect(dir, out) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (SKIPPED_DIRECTORIES.has(entry.name)) continue;
			collect(path, out);
			continue;
		}
		if (entry.isFile()) out.push(path);
	}
}
