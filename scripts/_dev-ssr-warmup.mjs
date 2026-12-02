#!/usr/bin/env node
/**
 * `scripts/_dev-ssr-warmup.mjs` — dev-server SSR warm-up (Issue #1364).
 *
 * Why this exists
 * ---------------
 * `vite dev` prints `ready in …` when its HTTP listener is up, but the
 * SSR pipeline is still cold: the first request pays the one-time cost
 * of transforming the whole SSR module graph inside workerd, and — in
 * `production-readonly` mode — of establishing the remote-binding
 * session's first queries. During the #1266 redesign waves that cold
 * cost was observed as a first `GET /` exceeding 120 s (and, under
 * heavier machine load, per-route SSR times in the minutes). The owner
 * flagged this as NOT an acceptable normal dev environment.
 *
 * What it does
 * ------------
 * Once the dev server's HTTP listener is up, this plugin issues ONE
 * background request per route in `SSR_WARMUP_ROUTES`, sequentially,
 * so the transform/remote-binding cost is paid before the operator's
 * first real page view instead of inside it. The requests go through
 * the same Vite → workerd path a browser uses, so they warm exactly
 * what a real visit warms.
 *
 * Boundaries
 * ----------
 * - Dev server only (`configureServer`, never `configurePreviewServer`,
 *   never `vite build`).
 * - Read-only surface: the warmed routes are public GET pages. `GET /`
 *   does record a home page-view hit — in `production-readonly` mode
 *   the write is refused by the data-source contract, and in local
 *   mode it increments the LOCAL dev counter by one, which is the
 *   same write any browser visit performs.
 * - Best-effort: a failed or slow warm-up request is logged and the
 *   sequence continues; it never fails the dev server and never blocks
 *   `configureServer` (the work is fire-and-forget after `listening`).
 * - No secrets, no bindings: the plugin only speaks HTTP to
 *   `127.0.0.1`.
 *
 * What it does NOT warm
 * ---------------------
 * The CLIENT bundle transform is per-file and driven by the browser;
 * a curl-style warm-up cannot pre-transform it. That residual cost is
 * small next to the SSR graph and is documented in
 * `docs/runbook/dev-server-troubleshooting.md`.
 */

/**
 * Routes warmed at dev-server start, in order. `/` first because it is
 * the heaviest (its loader fans out to the most bindings) and warms
 * the shared SSR graph for every route after it; `/portfolio` and
 * `/about` are the data-route canaries `dev-doctor` already probes.
 */
export const SSR_WARMUP_ROUTES = Object.freeze(['/', '/portfolio', '/about']);

/**
 * Per-route warm-up budget. The first SSR request under heavy machine
 * load was observed beyond 120 s; 300 s keeps the warm-up useful
 * without letting a wedged server hold the sequence forever. A timeout
 * aborts that route only — the next route is still attempted.
 */
export const DEFAULT_WARMUP_TIMEOUT_MS = 300_000;

/**
 * Resolve the origin the warm-up should talk to. `httpServer.address()`
 * returns `{ address, port }` for a TCP listener; Vite is configured
 * with `host: '127.0.0.1'` so the literal host is correct, but the
 * bound PORT is read back because `--port` / strictPort retries can
 * move it. Returns `null` when the listener is not a TCP socket
 * (e.g. a custom middleware-mode server) — the caller then skips.
 *
 * Pure-ish: takes the address object, exported for tests.
 */
export function warmupOriginFromAddress(address) {
	if (!address || typeof address !== 'object') return null;
	const { address: host, port } = address;
	if (typeof port !== 'number' || !Number.isInteger(port) || port <= 0) return null;
	// Vite binds 127.0.0.1 here; an IPv6/unspecified bind is still
	// reachable via the loopback literal for warm-up purposes.
	const usableHost = typeof host === 'string' && host.length > 0 ? host : '127.0.0.1';
	const displayHost = usableHost.includes(':') ? `[${usableHost}]` : usableHost;
	return `http://${displayHost}:${port}`;
}

/**
 * Run the warm-up sequence against `origin`. Sequential on purpose:
 * parallel warm-up requests would contend for the same cold transform
 * pipeline and the same remote-binding session, measuring worse than
 * the serial cost they try to hide.
 *
 * Injectable seams (`fetchImpl`, `now`, `log`, `timeoutMs`) keep the
 * whole behaviour unit-testable without a dev server. Returns the
 * per-route results; never throws.
 */
export async function runSsrWarmup({
	origin,
	routes = SSR_WARMUP_ROUTES,
	fetchImpl = fetch,
	now = () => performance.now(),
	log = () => {},
	timeoutMs = DEFAULT_WARMUP_TIMEOUT_MS,
} = {}) {
	const results = [];
	for (const route of routes) {
		const url = `${origin}${route}`;
		const started = now();
		let status = null;
		let outcome = 'error';
		let detail = '';
		try {
			const response = await fetchImpl(url, {
				signal: AbortSignal.timeout(timeoutMs),
				redirect: 'manual',
			});
			// Drain the body so the workerd request fully completes —
			// SSR streaming means headers can arrive before the render
			// does, and a warm-up that stops at headers leaves the
			// expensive tail cold.
			await response.arrayBuffer().catch(() => undefined);
			status = response.status;
			outcome = status >= 200 && status < 400 ? 'ok' : 'http-error';
		} catch (error) {
			detail = error instanceof Error ? error.message : String(error);
			outcome =
				error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'timeout' : 'error';
		}
		const elapsedMs = Math.round(now() - started);
		results.push({ route, status, outcome, elapsedMs, detail });
		log(
			`[dev-ssr-warmup] GET ${route} -> ${status != null ? `HTTP ${status}` : outcome} in ${elapsedMs}ms${detail ? ` (${detail})` : ''}`,
		);
	}
	return results;
}

/**
 * Vite plugin: warm the SSR pipeline once the dev listener is up.
 *
 * `configureServer` fires before the server starts listening, so the
 * actual kick-off waits for the `listening` event (or runs immediately
 * when the server is already listening, e.g. under Vitest browser
 * mode). Everything after that is fire-and-forget: the plugin returns
 * synchronously and the warm-up promise is intentionally unawaited.
 *
 * @returns {import('vite').Plugin}
 */
export function devSsrWarmupPlugin({
	routes = SSR_WARMUP_ROUTES,
	fetchImpl = fetch,
	now,
	log = console.log,
	timeoutMs = DEFAULT_WARMUP_TIMEOUT_MS,
} = {}) {
	return {
		name: 'my-web-2026:dev-ssr-warmup',
		apply: 'serve',
		configureServer(server) {
			const httpServer = server.httpServer;
			if (!httpServer) return;
			const kick = () => {
				const origin = warmupOriginFromAddress(httpServer.address?.());
				if (!origin) return;
				log(`[dev-ssr-warmup] warming SSR routes against ${origin} …`);
				void runSsrWarmup({ origin, routes, fetchImpl, now, log, timeoutMs })
					.then((results) => {
						const failed = results.filter((r) => r.outcome !== 'ok');
						if (failed.length === 0) {
							log('[dev-ssr-warmup] complete — first page views no longer pay the cold SSR cost.');
						} else {
							log(
								`[dev-ssr-warmup] finished with ${failed.length} non-OK route(s); the dev server itself is unaffected — see the per-route lines above.`,
							);
						}
					})
					.catch(() => {
						// runSsrWarmup never throws by contract; this guard
						// exists so a future regression cannot crash the
						// dev server through an unhandled rejection.
					});
			};
			if (typeof httpServer.listening === 'boolean' && httpServer.listening) {
				kick();
			} else if (typeof httpServer.once === 'function') {
				httpServer.once('listening', kick);
			}
		},
	};
}
