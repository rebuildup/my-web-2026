/**
 * One "await a CLI subprocess" contract for the operator drivers (Issue #1621).
 *
 * The rotation / reconciliation drivers spawn `infisical`, and each one
 * needs the same guard: never hang, map a timeout or a spawn failure to a
 * status the caller can report instead of throwing. The behaviour is one
 * contract, so it lives here instead of being copied per driver.
 *
 * The sentinel signal names (`SIGTERM_TIMEOUT`, `SPAWN_ERROR`) are part of
 * the operator-visible surface and stay byte-identical to the copies this
 * module replaces.
 */

/** Default hard timeout for one CLI subprocess. */
export const SUBPROCESS_TIMEOUT_MS = 30_000;

/**
 * Await a child process' exit with a hard timeout.
 *
 * @param {import('node:child_process').ChildProcess} child spawned child
 * @param {{ timeoutMs?: number }} [options] hard timeout
 * @returns {Promise<{ code: number | null, signal: string | null }>}
 */
export function awaitExit(child, { timeoutMs = SUBPROCESS_TIMEOUT_MS } = {}) {
	return new Promise((resolve) => {
		let resolved = false;
		const finish = (code, signal) => {
			if (resolved) return;
			resolved = true;
			resolve({ code, signal });
		};
		const timer = setTimeout(() => {
			child.kill('SIGTERM');
			finish(null, 'SIGTERM_TIMEOUT');
		}, timeoutMs);
		child.on('exit', (code, signal) => {
			clearTimeout(timer);
			finish(code, signal);
		});
		child.on('error', () => {
			clearTimeout(timer);
			finish(null, 'SPAWN_ERROR');
		});
	});
}
