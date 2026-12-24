#!/usr/bin/env node
/**
 * Whether a `--base-url` names this machine. Two measurement entry points
 * (`scripts/interaction/memory-profile.mjs`, `scripts/slow-network/wait-ui.mjs`)
 * carried a copy; a measurement run against a non-loopback origin can mutate a
 * shared or production database while its report still records
 * `productionTouched: false`, so the rule is one definition.
 */

/**
 * `localhost`, `*.localhost`, `127.0.0.0/8` and `[::1]` are loopback.
 * Anything else — including an IPv4 literal outside 127/8, a LAN address, or a
 * name that is not a hostname at all — is not.
 *
 * @param {string} value
 * @returns {boolean}
 */
export function isLoopbackOrigin(value) {
	let url;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
	const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
	if (hostname === 'localhost' || hostname.endsWith('.localhost')) return true;
	if (hostname === '::1' || hostname === '0:0:0:0:0:0:0:1') return true;
	const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
	if (!ipv4) return false;
	const octets = ipv4.slice(1).map(Number);
	if (octets.some((octet) => octet > 255)) return false;
	return octets[0] === 127;
}
