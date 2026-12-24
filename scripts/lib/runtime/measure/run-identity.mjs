#!/usr/bin/env node
/**
 * The facts a page-measurement report records about the run itself: the
 * source SHA, whether the working tree was dirty, and the Playwright version
 * that drove the browser. `scripts/interaction/memory-profile.mjs`,
 * `scripts/slow-network/wait-ui.mjs` and `scripts/perf/large-list.mjs` each
 * carried a copy.
 *
 * Both helpers answer `unknown` instead of throwing: a measurement report that
 * cannot name its own source is still a report, but a measurement that throws
 * while writing its identity loses the numbers it just measured.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

/**
 * One `git` field, or `unknown` when git cannot answer.
 *
 * @param {string[]} args
 * @returns {string}
 */
export function git(args) {
	try {
		return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
	} catch {
		return 'unknown';
	}
}

/**
 * The pinned `@playwright/test` version, or `unknown`.
 *
 * @returns {string}
 */
export function playwrightVersion() {
	try {
		const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
		return pkg.devDependencies?.['@playwright/test'] ?? 'unknown';
	} catch {
		return 'unknown';
	}
}
