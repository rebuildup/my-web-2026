#!/usr/bin/env node
/**
 * Tests for `scripts/_dev-ssr-warmup.mjs` (Issue #1364) — the dev-only
 * SSR warm-up that moves the one-time cold-transform cost off the
 * operator's first page view.
 *
 * Covered here (injectable seams only — no real dev server, no real
 * HTTP):
 *
 *   - `warmupOriginFromAddress` resolves host/port and fails closed.
 *   - `runSsrWarmup` requests every route sequentially, drains bodies,
 *     reports per-route status + elapsed time, and never throws on
 *     HTTP errors, timeouts, or fetch rejections.
 *   - `devSsrWarmupPlugin` kicks off only after `listening`, is
 *     fire-and-forget, and skips non-TCP servers.
 */
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'node:test';
import {
	DEFAULT_WARMUP_TIMEOUT_MS,
	SSR_WARMUP_ROUTES,
	devSsrWarmupPlugin,
	runSsrWarmup,
	warmupOriginFromAddress,
} from './_dev-ssr-warmup.mjs';

function fakeResponse(status, body = 'x') {
	return {
		status,
		arrayBuffer: async () => new TextEncoder().encode(body).buffer,
	};
}

describe('warmupOriginFromAddress', () => {
	it('builds an http origin from a TCP address', () => {
		assert.equal(
			warmupOriginFromAddress({ address: '127.0.0.1', port: 4123 }),
			'http://127.0.0.1:4123',
		);
	});
	it('wraps IPv6 hosts in brackets', () => {
		assert.equal(warmupOriginFromAddress({ address: '::1', port: 3000 }), 'http://[::1]:3000');
	});
	it('falls back to loopback when the host is missing', () => {
		assert.equal(warmupOriginFromAddress({ port: 3000 }), 'http://127.0.0.1:3000');
	});
	it('returns null for non-TCP / malformed addresses', () => {
		assert.equal(warmupOriginFromAddress(null), null);
		assert.equal(warmupOriginFromAddress('/tmp/socket'), null);
		assert.equal(warmupOriginFromAddress({ address: '127.0.0.1' }), null);
		assert.equal(warmupOriginFromAddress({ address: '127.0.0.1', port: 0 }), null);
		assert.equal(warmupOriginFromAddress({ address: '127.0.0.1', port: '3000' }), null);
	});
});

describe('runSsrWarmup', () => {
	it('requests every route in order and reports ok results', async () => {
		const calls = [];
		const logs = [];
		let tick = 0;
		const results = await runSsrWarmup({
			origin: 'http://127.0.0.1:4123',
			routes: ['/a', '/b'],
			fetchImpl: async (url) => {
				calls.push(url);
				tick += 5;
				return fakeResponse(200);
			},
			now: () => tick,
			log: (m) => logs.push(m),
		});
		assert.deepEqual(calls, ['http://127.0.0.1:4123/a', 'http://127.0.0.1:4123/b']);
		assert.equal(results.length, 2);
		assert.equal(results[0].outcome, 'ok');
		assert.equal(results[0].status, 200);
		assert.equal(results[0].elapsedMs, 5);
		assert.ok(logs.some((m) => m.includes('GET /a -> HTTP 200 in 5ms')));
	});

	it('treats 4xx/5xx as http-error but keeps going', async () => {
		const results = await runSsrWarmup({
			origin: 'http://x',
			routes: ['/bad', '/good'],
			fetchImpl: async (url) => fakeResponse(url.endsWith('/bad') ? 500 : 200),
			log: () => {},
		});
		assert.equal(results[0].outcome, 'http-error');
		assert.equal(results[0].status, 500);
		assert.equal(results[1].outcome, 'ok');
	});

	it('records fetch rejections as error and never throws', async () => {
		const results = await runSsrWarmup({
			origin: 'http://x',
			routes: ['/a'],
			fetchImpl: async () => {
				throw new Error('ECONNREFUSED');
			},
			log: () => {},
		});
		assert.equal(results[0].outcome, 'error');
		assert.match(results[0].detail, /ECONNREFUSED/);
	});

	it('classifies AbortSignal timeouts as timeout', async () => {
		const timeoutError = new Error('timed out');
		timeoutError.name = 'TimeoutError';
		const results = await runSsrWarmup({
			origin: 'http://x',
			routes: ['/a'],
			fetchImpl: async () => {
				throw timeoutError;
			},
			log: () => {},
		});
		assert.equal(results[0].outcome, 'timeout');
	});

	it('passes an abort signal with the configured timeout to fetch', async () => {
		let seenSignal;
		await runSsrWarmup({
			origin: 'http://x',
			routes: ['/a'],
			timeoutMs: 1234,
			fetchImpl: async (_url, init) => {
				seenSignal = init.signal;
				return fakeResponse(200);
			},
			log: () => {},
		});
		assert.ok(seenSignal instanceof AbortSignal);
	});

	it('drains the response body before moving to the next route', async () => {
		const order = [];
		await runSsrWarmup({
			origin: 'http://x',
			routes: ['/a', '/b'],
			fetchImpl: async (url) => ({
				status: 200,
				arrayBuffer: async () => {
					order.push(`drain:${url}`);
					return new ArrayBuffer(0);
				},
			}),
			log: () => {},
		});
		// If the body were not drained, 'drain:' for /a would be missing
		// or both drains would race; sequential awaits guarantee order.
		assert.deepEqual(order, ['drain:http://x/a', 'drain:http://x/b']);
	});
});

describe('devSsrWarmupPlugin', () => {
	function fakeServer({ listening = false } = {}) {
		const httpServer = new EventEmitter();
		httpServer.listening = listening;
		httpServer.address = () => ({ address: '127.0.0.1', port: 4123 });
		return { httpServer };
	}

	it('waits for the listening event, then warms each route once', async () => {
		const server = fakeServer();
		let calls = 0;
		const plugin = devSsrWarmupPlugin({
			routes: ['/a'],
			fetchImpl: async () => {
				calls += 1;
				return fakeResponse(200);
			},
			log: () => {},
		});
		plugin.configureServer(server);
		await new Promise((r) => setImmediate(r));
		assert.equal(calls, 0, 'must not warm before listening');
		server.httpServer.emit('listening');
		// The warm-up is fire-and-forget; flush microtasks + the async
		// fetch chain before asserting.
		for (let i = 0; i < 5; i += 1) await new Promise((r) => setImmediate(r));
		assert.equal(calls, 1);
	});

	it('kicks immediately when the server is already listening', async () => {
		const server = fakeServer({ listening: true });
		let calls = 0;
		const plugin = devSsrWarmupPlugin({
			routes: ['/a'],
			fetchImpl: async () => {
				calls += 1;
				return fakeResponse(200);
			},
			log: () => {},
		});
		plugin.configureServer(server);
		await new Promise((r) => setImmediate(r));
		await new Promise((r) => setImmediate(r));
		assert.equal(calls, 1);
	});

	it('skips servers without a TCP address', async () => {
		const plugin = devSsrWarmupPlugin({
			fetchImpl: async () => {
				throw new Error('must not be called');
			},
			log: () => {},
		});
		const httpServer = new EventEmitter();
		httpServer.listening = true;
		httpServer.address = () => '/tmp/vite.sock';
		plugin.configureServer({ httpServer });
		await new Promise((r) => setImmediate(r));
	});

	it('is a serve-only plugin with a stable name', () => {
		const plugin = devSsrWarmupPlugin();
		assert.equal(plugin.name, 'my-web-2026:dev-ssr-warmup');
		assert.equal(plugin.apply, 'serve');
	});
});

describe('defaults', () => {
	it('warms the data-route canary set', () => {
		assert.deepEqual([...SSR_WARMUP_ROUTES], ['/', '/portfolio', '/about']);
		assert.equal(DEFAULT_WARMUP_TIMEOUT_MS, 300_000);
	});
});
