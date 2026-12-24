#!/usr/bin/env node
/**
 * The local `vite preview` server a page measurement runs against, in one
 * definition: `scripts/interaction/memory-profile.mjs`,
 * `scripts/slow-network/wait-ui.mjs` and `scripts/perf/large-list.mjs` each
 * carried a byte-identical copy.
 *
 * Two details are the contract, not style. The readiness probe accepts only a
 * 2xx: the preview answers 404 while it is still resolving a route, and a
 * probe that accepted that would measure an unserved page. Both pipes are
 * drained: a child whose stdout nobody reads blocks once the buffer fills.
 */

import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

/**
 * Wait until `url` answers a 2xx (`redirect: 'follow'`).
 *
 * A response that is not `ok` is NOT the server being ready: the preview
 * answers 404 while it is still resolving the route, which is exactly the
 * window this probe must not accept.
 *
 * @param {string} url
 * @param {number} [timeoutMs]
 * @returns {Promise<boolean>} false when the deadline passes first
 */
export async function waitForServer(url, timeoutMs = 60_000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		try {
			const res = await fetch(url, { redirect: 'follow' });
			if (res.ok) return true;
		} catch {
			/* not up yet */
		}
		await new Promise((r) => setTimeout(r, 400));
	}
	return false;
}

/**
 * Spawn `vite preview` on `port`, rooted at the repository.
 *
 * @param {number} port
 * @returns {import('node:child_process').ChildProcess}
 */
export function startPreview(port) {
	const child = spawn(
		process.execPath,
		[join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(port)],
		{ cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
	);
	child.stdout.on('data', () => {});
	child.stderr.on('data', (chunk) => process.stderr.write(`[preview] ${chunk}`));
	return child;
}

/**
 * Stop a preview started by {@link startPreview}. Safe to call with `null`
 * (the `--base-url` path never starts one).
 *
 * @param {import('node:child_process').ChildProcess | null | undefined} child
 */
export function stopPreview(child) {
	child?.kill();
}
