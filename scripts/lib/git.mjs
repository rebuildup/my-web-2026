/**
 * The repository state a verification report records (Issue #1621).
 *
 * Four gates (`check-asvs`, `check-release`, `check-route`,
 * `check-security`) each print the commit they were run against, and each
 * carried the same four-line `headSha()`: ask git for the short HEAD, and fall
 * back to the string `unknown` when git cannot answer.
 *
 * Both halves of that are contract, not convenience:
 *
 *   - the twelve-character short form is what the evidence documents already
 *     quote, so a report and a runbook can be compared character by character;
 *   - a tree without git (an extracted archive, a container image) must not
 *     throw — the report is still worth producing, it just cannot name a
 *     commit, and `unknown` is printed rather than a plausible-looking SHA.
 */

import { execFileSync } from 'node:child_process';

/** The marker a report carries when the commit cannot be resolved. */
export const UNKNOWN_HEAD_SHA = 'unknown';

/**
 * Short (12-character) HEAD SHA of the repository at `root`.
 *
 * @param {string} root repository directory to ask
 * @returns {string} the SHA, or `UNKNOWN_HEAD_SHA` when git cannot answer
 */
export function headSha(root) {
	try {
		return execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
			cwd: root,
			encoding: 'utf8',
		}).trim();
	} catch {
		return UNKNOWN_HEAD_SHA;
	}
}
