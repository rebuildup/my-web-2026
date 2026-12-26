/**
 * The Infisical read-back seam (Issue #1621).
 *
 * The rotation / reconciliation drivers each read a single secret through
 * the Infisical REST API. That read is one contract, in three steps:
 *
 *   1. `buildSecretReadUrl` — the `/api/v3/secrets/raw/<name>` URL and the
 *      query parameters the endpoint actually accepts;
 *   2. `httpsGetJson` — bounded timeout, bounded response size, `Bearer`
 *      auth, 404 as "missing" when the caller allows it, anything else as
 *      an error;
 *   3. `interpretInfisicalReadResponse` — the value out of the wrapped 200
 *      body, and a hard failure for "present but empty".
 *
 * Each driver wrote all three out for itself, and the copies had already
 * drifted (one built the URL with a different parameter name), so the seam
 * lives here instead of being copied per driver.
 *
 * The error strings are part of the operator-visible surface (they are
 * asserted by the drivers' tests), so they stay byte-identical to the
 * copies this module replaces.
 */

import { request as httpsRequest } from 'node:https';

/** Hard ceiling on one read; the API answers well inside this. */
export const HTTPS_TIMEOUT_MS = 10_000;

/** A secret read is small; anything larger is a wrong endpoint. */
export const HTTPS_MAX_RESPONSE_BYTES = 64 * 1024;

/**
 * Map an Infisical GET status onto the three outcomes the drivers act on.
 *
 * @param {number} statusCode HTTP status of the read
 * @param {{ allowNotFound?: boolean }} [options] treat 404 as "missing"
 * @returns {'ok' | 'missing' | 'error'}
 */
export function classifyInfisicalHttpStatus(statusCode, { allowNotFound = false } = {}) {
	if (statusCode === 200) return 'ok';
	if (statusCode === 404 && allowNotFound) return 'missing';
	return 'error';
}

/**
 * GET a JSON document from the Infisical API with a bearer token.
 *
 * @param {string} urlString absolute URL
 * @param {string} token bearer token (never logged)
 * @param {{ allowNotFound?: boolean }} [options] resolve `null` on 404
 * @returns {Promise<unknown>} parsed body, or `null` when allowed + 404
 */
export function httpsGetJson(urlString, token, { allowNotFound = false } = {}) {
	const url = new URL(urlString);
	return new Promise((resolvePromise, rejectPromise) => {
		const req = httpsRequest(
			{
				method: 'GET',
				hostname: url.hostname,
				port: url.port || 443,
				path: url.pathname + url.search,
				headers: {
					Accept: 'application/json',
					Authorization: `Bearer ${token}`,
				},
				timeout: HTTPS_TIMEOUT_MS,
			},
			(res) => {
				const chunks = [];
				let total = 0;
				res.setEncoding('utf8');
				res.on('data', (chunk) => {
					total += chunk.length;
					if (total > HTTPS_MAX_RESPONSE_BYTES) {
						res.destroy();
						rejectPromise(new Error(`Response exceeded ${HTTPS_MAX_RESPONSE_BYTES} bytes`));
						return;
					}
					chunks.push(chunk);
				});
				res.on('end', () => {
					const status = classifyInfisicalHttpStatus(res.statusCode, { allowNotFound });
					if (status === 'missing') {
						resolvePromise(null);
						return;
					}
					if (status === 'error') {
						rejectPromise(new Error(`Infisical read failed with HTTP ${res.statusCode}`));
						return;
					}
					try {
						resolvePromise(JSON.parse(chunks.join('')));
					} catch (cause) {
						rejectPromise(new Error(`Response not valid JSON: ${cause.message}`));
					}
				});
			},
		);
		req.on('timeout', () =>
			req.destroy(new Error(`HTTPS request timed out after ${HTTPS_TIMEOUT_MS}ms`)),
		);
		req.on('error', rejectPromise);
		req.end();
	});
}

/**
 * The GET URL of one secret's raw read: `/api/v3/secrets/raw/<name>`.
 *
 * `viewSecretValue=true` is what actually returns the value; without it the
 * API answers with metadata only. `type` is deliberately absent: the API
 * rejects a direct `type` on this endpoint (HTTP 422), and `type=personal`
 * excludes shared secrets (HTTP 404), while the default resolves to the
 * project's own storage type.
 *
 * The query-param name `environment` is Infisical's wire contract, not a
 * local variable name, so it stays quoted.
 *
 * @param {{ apiUrl: string, workspaceId: string, envName: string, name: string }} input
 * @returns {string} absolute URL
 */
export function buildSecretReadUrl({ apiUrl, workspaceId, envName, name }) {
	const params = new URLSearchParams({
		workspaceId,
		'environment': envName,
		secretPath: '/',
		viewSecretValue: 'true',
	});
	return `${apiUrl.replace(/\/+$/, '')}/api/v3/secrets/raw/${name}?${params.toString()}`;
}

/**
 * The value out of a `/api/v3/secrets/raw/<name>` 200 body.
 *
 * The value lives at `response.secret.secretValue`, not at the top level: the
 * wrapper is the API's, and reading the top level is how a driver silently
 * treats a present secret as absent.
 *
 * A 404 is `null` only when the caller allowed it (the idempotent first-write
 * case). Every other empty answer throws, because "the secret is there but
 * empty" and "the secret is missing" are different operator problems and must
 * not collapse into one silent `undefined`.
 *
 * @param {{ response: unknown, allowMissing: boolean, envName: string, name: string }} input
 * @returns {string | null} the secret value, or `null` for an allowed 404
 */
export function interpretInfisicalReadResponse({ response, allowMissing, envName, name }) {
	if (response === null && allowMissing) return null;
	const value = response?.secret?.secretValue;
	if (typeof value !== 'string' || value.length === 0) {
		throw new Error(`${name} is missing or empty in environment=${envName}`);
	}
	return value;
}

/**
 * Read one secret's value.
 *
 * The three drivers that read a secret (the two rotation drivers and the
 * production reconciliation driver) each wrote this sequence out, and the
 * copies had already drifted (one read the URL builder with a different
 * parameter name). The seam is one contract — build the URL, GET it with
 * `allowNotFound` matching the caller, interpret the body — so it lives here.
 *
 * The returned value is a secret plaintext. Callers compare or forward it;
 * none of them may print it (see the AGENTS.md §4 invariant).
 *
 * @param {{ apiUrl: string, token: string, workspaceId: string, envName: string, name: string, allowMissing?: boolean }} input
 * @returns {Promise<string | null>} the secret value, or `null` for an allowed 404
 */
export async function readInfisicalSecret({
	apiUrl,
	token,
	workspaceId,
	envName,
	name,
	allowMissing = false,
}) {
	const url = buildSecretReadUrl({ apiUrl, workspaceId, envName, name });
	const response = await httpsGetJson(url, token, { allowNotFound: allowMissing });
	return interpretInfisicalReadResponse({ response, allowMissing, envName, name });
}
