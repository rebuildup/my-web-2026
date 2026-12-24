/**
 * What a committed report says about the tree it was generated from
 * (Issue #1621).
 *
 * `projectVersion(root)` — the `package.json#version` the report was produced
 * from, or `unknown` when it cannot be read. Three report generators
 * (`r2-media/restore-proof.mjs`, `reports/config-drift.mjs`,
 * `reports/data/rotation-status.mjs`) each carried the same four lines.
 *
 * The reason this is one function rather than three copies is AGENTS.md §1:
 * `package.json#version` is the ONLY current-release-version source, and UI
 * copy / health responses / runbooks must not restate it. A report header is
 * exactly the place where a restated number goes stale silently — the artefact
 * is committed, so a reader comparing it with the release notes needs to know
 * the number came from the package at generation time and not from a person.
 *
 * It pairs with `headSha()` in `scripts/lib/git.mjs`: the version says what was
 * built, the commit says from which bytes.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** What a report prints when the version cannot be read. */
export const UNKNOWN_PROJECT_VERSION = 'unknown';

/**
 * `package.json#version` of the project rooted at `root`.
 *
 * @param {string} root repository directory to read `package.json` from
 * @returns {string} the declared version, or `UNKNOWN_PROJECT_VERSION`
 */
export function projectVersion(root) {
	try {
		const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
		return typeof pkg.version === 'string' ? pkg.version : UNKNOWN_PROJECT_VERSION;
	} catch {
		return UNKNOWN_PROJECT_VERSION;
	}
}
