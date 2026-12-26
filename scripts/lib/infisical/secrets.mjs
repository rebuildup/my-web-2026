/**
 * The two secrets-driven facts every rotation driver needs (Issue #1621).
 *
 * `secretValuesEqual` — compare two secret values without leaking, through the
 * comparison's running time, how many leading characters were correct. THREE
 * drivers carried their own copy under two names (`valuesEqual` in
 * `infisical/auth/strategy.mjs`, `secretValuesEqual` in
 * `rotate-better/auth-secret.mjs` and `rotate-home/api-key.mjs`). A copy that
 * fell back to `===` would compare secrets in variable time while every test
 * still passed, which is the definition of a defect no test catches: the
 * function has to live where a reviewer can see there is only one of it.
 *
 * `buildInfisicalSetArgs` — the argument vector that hands a YAML file to
 * `infisical secrets set` for one environment and one project. Two drivers
 * built it; `--path /` and `--projectId` are the parts a hand-written copy
 * drops first, and a dropped `--path` writes the secrets somewhere nobody
 * reads them from.
 *
 * Neither function reads a secret value or a credential: one compares strings
 * it is given, the other returns an argument list. Nothing here prints, logs
 * or stores a value (AGENTS.md §4).
 */

import { timingSafeEqual } from 'node:crypto';

/**
 * Constant-time comparison of two secret values.
 *
 * Length is compared first (a difference in length is not secret-dependent
 * information an attacker can use to recover the value, and
 * `timingSafeEqual` throws on unequal lengths), then the bytes are compared in
 * time proportional to their length rather than to how far they match.
 *
 * @param {string} a one value
 * @param {string} b the other value
 * @returns {boolean} whether they are identical
 */
export function secretValuesEqual(a, b) {
	const bufA = Buffer.from(a, 'utf8');
	const bufB = Buffer.from(b, 'utf8');
	if (bufA.length !== bufB.length) return false;
	return timingSafeEqual(bufA, bufB);
}

/**
 * `infisical secrets set` arguments for one file, environment and project.
 *
 * @param {string} yamlPath the secret file to upload
 * @param {string} envName the Infisical environment (`prod`, `dev`, …)
 * @param {string} workspaceId the Infisical project id
 * @returns {string[]} argv for the `infisical` CLI
 */
export function buildInfisicalSetArgs(yamlPath, envName, workspaceId) {
	return [
		'secrets',
		'set',
		'--file',
		yamlPath,
		'--env',
		envName,
		'--path',
		'/',
		'--projectId',
		workspaceId,
	];
}
