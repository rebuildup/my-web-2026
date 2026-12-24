/**
 * One HTTPS JSON GET for the Infisical read-back seams (Issue #1621).
 *
 * The rotation / reconciliation drivers each read a single secret through
 * the Infisical REST API. That read is one contract — bounded timeout,
 * bounded response size, `Bearer` auth, 404 as "missing" when the caller
 * allows it, anything else as an error — so it lives here instead of being
 * copied per driver.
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
