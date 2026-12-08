import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import {
	mgmtRateLimitRead,
	mgmtRateLimitSnapshotAndRead,
	mgmtRateLimitWrite,
} from './rate-limit.ts';

/**
 * Management rate-limit trust boundary (Issue #1462 AC4, spec §6).
 *
 * These tests pin the LOCAL contract of the middleware — which
 * binding each route class consumes, which header keys the bucket,
 * and the fail-closed 503. They run against stub limiter bindings;
 * the real Cloudflare edge guarantee (that `CF-Connecting-IP` is
 * set by the edge and `X-Forwarded-For` is client-controlled) is a
 * platform property documented in docs/security.md, not something a
 * unit test can prove. The integration suite proves the real
 * bindings enforce the budgets end-to-end.
 */

type Limiter = { limit(input: { key: string }): Promise<{ success: boolean }> };

function recorder(result: { success: boolean } = { success: true }) {
	const keys: string[] = [];
	const limiter: Limiter = {
		limit: async ({ key }) => {
			keys.push(key);
			return result;
		},
	};
	return { keys, limiter };
}

function throwing(): Limiter {
	return {
		limit: async () => {
			throw new Error('limiter backend down');
		},
	};
}

function envWith(limiters: Partial<Record<string, Limiter>>): Env {
	return {
		RATE_LIMIT_MANAGEMENT_READ: limiters.read ?? recorder().limiter,
		RATE_LIMIT_MANAGEMENT_WRITE: limiters.write ?? recorder().limiter,
		RATE_LIMIT_MANAGEMENT_SNAPSHOT: limiters.snapshot ?? recorder().limiter,
	} as unknown as Env;
}

function probeApp() {
	const app = new Hono<{ Bindings: Env }>();
	app.get('/read', mgmtRateLimitRead, (c) => c.json({ ok: true }));
	app.get('/write', mgmtRateLimitWrite, (c) => c.json({ ok: true }));
	app.get('/snapshot', mgmtRateLimitSnapshotAndRead, (c) => c.json({ ok: true }));
	return app;
}

describe('management rate-limit middleware', () => {
	it('fails closed with 503 when the limiter throws', async () => {
		const app = probeApp();
		const env = envWith({ read: throwing() });
		const res = await app.request('/read', {}, env);
		expect(res.status).toBe(503);
		expect(await res.json()).toMatchObject({ error: 'temporarily_unavailable' });
	});

	it('returns 429 with Retry-After when the budget is exhausted', async () => {
		const app = probeApp();
		const env = envWith({ write: recorder({ success: false }).limiter });
		const res = await app.request('/write', {}, env);
		expect(res.status).toBe(429);
		expect(res.headers.get('retry-after')).toBe('60');
		expect(await res.json()).toMatchObject({ error: 'rate_limited' });
	});

	it('keys the bucket on cf-connecting-ip and ignores X-Forwarded-For', async () => {
		const app = probeApp();
		const read = recorder();
		const env = envWith({ read: read.limiter });
		const res = await app.request(
			'/read',
			{
				headers: {
					'cf-connecting-ip': '203.0.113.7',
					// A client-controlled spoof attempt must not move
					// the bucket — the key stays the edge header.
					'x-forwarded-for': '198.51.100.99',
				},
			},
			env,
		);
		expect(res.status).toBe(200);
		expect(read.keys).toEqual(['203.0.113.7']);
	});

	it('treats a missing edge header — even with XFF present — as the shared unknown bucket', async () => {
		const app = probeApp();
		const read = recorder();
		const env = envWith({ read: read.limiter });
		const res = await app.request(
			'/read',
			{ headers: { 'x-forwarded-for': '198.51.100.99' } },
			env,
		);
		expect(res.status).toBe(200);
		expect(read.keys).toEqual(['unknown']);
	});

	it('routes consume their own buckets: read, write, snapshot+read', async () => {
		const app = probeApp();
		const read = recorder();
		const write = recorder();
		const snapshot = recorder();
		const env = envWith({
			read: read.limiter,
			write: write.limiter,
			snapshot: snapshot.limiter,
		});

		await app.request('/read', {}, env);
		expect(read.keys).toHaveLength(1);
		expect(write.keys).toHaveLength(0);
		expect(snapshot.keys).toHaveLength(0);

		await app.request('/write', {}, env);
		expect(write.keys).toHaveLength(1);
		expect(read.keys).toHaveLength(1);

		// Snapshot consumes BOTH its own bucket and the read bucket
		// (spec §6: readにも算入).
		await app.request('/snapshot', {}, env);
		expect(snapshot.keys).toHaveLength(1);
		expect(read.keys).toHaveLength(2);
	});
});
