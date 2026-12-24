/**
 * How the Infisical-side scripts address the project (Issue #1621).
 *
 * `.infisical.json#workspaceId` is the committed source of truth for which
 * Infisical project the repository talks to (ADR-0015 §1). FOUR scripts read
 * it — the Cloudflare bootstrap, the seed driver, the verify driver and the
 * `.dev.vars` generator — and each carried its own reader.
 *
 * They had already drifted in the part an operator reads when it fails: three
 * said "Run `pnpm run infisical:bootstrap:api` first", one said
 * "Run `pnpm run infisical:bootstrap` first", and two of them guarded with
 * `parsed.workspaceId` while another used `parsed?.workspaceId`. Both commands
 * exist and create the file under different circumstances (one records an
 * existing project id, the other creates the project through the API), so the
 * message names BOTH instead of guessing which mistake the operator made.
 *
 * The reader stays strict on purpose: a missing or empty `workspaceId` is an
 * error, never a default. Writing secrets into a guessed project would be
 * worse than stopping.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The repository-relative location of the committed project record. */
export const INFISICAL_RECORD_PATH = '.infisical.json';

/**
 * `workspaceId` from the committed `.infisical.json` under `root`.
 *
 * @param {string} root repository directory holding `.infisical.json`
 * @returns {string} the non-empty project id
 * @throws {Error} when the file is missing, unparsable, or carries no id
 */
export function readInfisicalWorkspaceId(root) {
	const path = resolve(root, INFISICAL_RECORD_PATH);
	if (!existsSync(path)) {
		throw new Error(
			`${INFISICAL_RECORD_PATH} not found at ${path}. Run \`pnpm run infisical:bootstrap\` (existing project) or \`pnpm run infisical:bootstrap:api\` (create it) first.`,
		);
	}
	const parsed = JSON.parse(readFileSync(path, 'utf8'));
	if (typeof parsed?.workspaceId !== 'string' || parsed.workspaceId.length === 0) {
		throw new Error(`${INFISICAL_RECORD_PATH}#workspaceId must be a non-empty string`);
	}
	return parsed.workspaceId;
}
