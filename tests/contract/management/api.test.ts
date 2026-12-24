/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * `/api/v1/management` contract tests (Issue #1462, AC1–AC4).
 *
 * Runs in the workerd pool against the real Worker entry (`SELF`),
 * real D1 and the real rate-limit bindings. The migration SQL below is
 * inlined because workerd cannot `fs.readFile`; it MUST stay
 * byte-identical to `migrations/0014_management.sql`.
 *
 * Every write carries `Origin: https://example.com` — the CSRF
 * same-origin contract is unchanged (spec §1); the value is evidence,
 * not authentication.
 */

const MIGRATIONS = [
	{
		name: '0014_management',
		queries: [
			`CREATE TABLE IF NOT EXISTS management_records (
    kind TEXT NOT NULL CHECK (kind IN ('projects', 'goals', 'sessions', 'prompts', 'agents', 'runtimes')),
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
    PRIMARY KEY (kind, id)
)`,
			`CREATE TABLE IF NOT EXISTS management_orders (
    collection TEXT PRIMARY KEY,
    ids TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0)
)`,
			`CREATE TABLE IF NOT EXISTS management_tx_guard (
    reason TEXT NOT NULL CHECK (0)
)`,
			`CREATE UNIQUE INDEX IF NOT EXISTS idx_management_sessions_external_id
    ON management_records(
        json_extract(data, '$.client'),
        IFNULL(json_extract(data, '$.runtime_id'), ''),
        json_extract(data, '$.external_id')
    )
    WHERE kind = 'sessions' AND json_extract(data, '$.external_id') IS NOT NULL`,
			`INSERT INTO management_orders (collection, ids, revision, created_at, updated_at, updated_by, size_bytes)
VALUES
    ('projects', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 149),
    ('agents', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 147)
ON CONFLICT (collection) DO NOTHING`,
		],
	},
];

const BASE = 'https://example.com/api/v1/management';
const ORIGIN = { origin: 'https://example.com' };

// The management limiter keys on `cf-connecting-ip` (spec §6: per
// client). Every request here gets its own address so the 60-second
// budgets cannot leak between tests; the rate-limit test pins one
// address explicitly. In production Cloudflare sets this header —
// clients cannot choose it.
let ipCounter = 0;
function nextIp(): string {
	ipCounter += 1;
	return `10.99.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

function api(
	path: string,
	init: { method?: string; body?: unknown; headers?: Record<string, string>; ip?: string } = {},
) {
	const headers: Record<string, string> = {
		...ORIGIN,
		'cf-connecting-ip': init.ip ?? nextIp(),
		...init.headers,
	};
	let body: string | undefined;
	if (init.body !== undefined) {
		headers['content-type'] = 'application/json';
		body = JSON.stringify(init.body);
	}
	return SELF.fetch(`${BASE}${path}`, {
		method: init.method ?? 'GET',
		headers,
		body,
	});
}

async function json(res: Response): Promise<Record<string, unknown>> {
	return (await res.json()) as Record<string, unknown>;
}

async function createProject(name = 'proj'): Promise<Record<string, unknown>> {
	const res = await api('/projects', {
		method: 'POST',
		body: { name, 'repositories': [], status: 'active', updated_by: 'test-client' },
	});
	expect(res.status).toBe(201);
	return json(res);
}

async function createAgent(name: string): Promise<Record<string, unknown>> {
	const res = await api('/agents', {
		method: 'POST',
		body: {
			client: name,
			provider: 'p',
			model: 'm',
			capabilities: [],
			availability: 'available',
			updated_by: 'test-client',
		},
	});
	expect(res.status).toBe(201);
	return json(res);
}

beforeAll(async () => {
	await applyD1Migrations(env.DB, MIGRATIONS);
});

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare('DELETE FROM management_records'),
		env.DB.prepare('DELETE FROM management_orders'),
		env.DB.prepare(
			`INSERT INTO management_orders (collection, ids, revision, created_at, updated_at, updated_by, size_bytes)
VALUES
    ('projects', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 149),
    ('agents', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 147)`,
		),
	]);
});

describe('AC1 — anonymous CRUD, pagination, snapshot', () => {
	it('creates, reads, patches and deletes a project', async () => {
		const created = await createProject('alpha');
		expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(created.revision).toBe(1);
		expect(created.updated_by).toBe('test-client');
		expect(typeof created.created_at).toBe('string');
		expect(typeof created.updated_at).toBe('string');

		const getRes = await api(`/projects/${created.id}`);
		expect(getRes.status).toBe(200);
		expect((await json(getRes)).name).toBe('alpha');

		const patchRes = await api(`/projects/${created.id}`, {
			method: 'PATCH',
			body: { name: 'alpha-2', revision: 1, updated_by: 'editor' },
		});
		expect(patchRes.status).toBe(200);
		const patched = await json(patchRes);
		expect(patched.revision).toBe(2);
		expect(patched.updated_by).toBe('editor');
		expect(patched.created_at).toBe(created.created_at);

		const delRes = await api(`/projects/${created.id}`, {
			method: 'DELETE',
			headers: { 'if-match': '"2"', 'x-updated-by': 'editor' },
		});
		expect(delRes.status).toBe(204);

		const after = await api(`/projects/${created.id}`);
		expect(after.status).toBe(404);
	});

	it('paginates lists with an opaque cursor', async () => {
		await createProject('p1');
		await createProject('p2');
		await createProject('p3');

		const page1 = await api('/projects?limit=2');
		expect(page1.status).toBe(200);
		const body1 = await json(page1);
		expect((body1.items as unknown[]).length).toBe(2);
		expect(typeof body1.next_cursor).toBe('string');

		const page2 = await api(`/projects?limit=2&cursor=${body1.next_cursor}`);
		const body2 = await json(page2);
		expect((body2.items as unknown[]).length).toBe(1);
		expect(body2.next_cursor).toBeNull();
	});

	it('snapshot returns every kind plus orders in one read', async () => {
		await createProject('snap');
		const snap = await api('/snapshot');
		expect(snap.status).toBe(200);
		const body = await json(snap);
		for (const key of [
			'projects',
			'goals',
			'sessions',
			'prompts',
			'agents',
			'runtimes',
			'orders',
			'as_of',
		]) {
			expect(body).toHaveProperty(key);
		}
		expect((body.projects as unknown[]).length).toBe(1);
		const collections = (body.orders as { collection: string }[]).map((o) => o.collection);
		expect(collections).toContain('projects');
		expect(collections).toContain('agents');
	});

	it('serves OpenAPI and marks every response no-store/noindex', async () => {
		const doc = await api('/openapi.json');
		expect(doc.status).toBe(200);
		const spec = await json(doc);
		expect(spec.openapi).toBe('3.1.0');
		expect(Object.keys((spec.paths ?? {}) as object)).toContain('/snapshot');

		for (const res of [
			await api('/projects'),
			await api('/projects', { method: 'POST', body: {} }),
		]) {
			expect(res.headers.get('cache-control')).toBe('private, no-store');
			expect(res.headers.get('x-robots-tag')).toBe('noindex');
		}
	});
});

describe('AC2 — ordering semantics', () => {
	it('move before, PUT permutation and swap match the spec example', async () => {
		const agents = [];
		for (const name of ['A', 'B', 'C', 'D']) agents.push(await createAgent(name));
		const [a, b, c, d] = agents.map((r) => r.id as string);

		const orderRes = await api('/orders/agents');
		expect(orderRes.status).toBe(200);
		const order = await json(orderRes);
		expect(order.items).toEqual([a, b, c, d]);
		const rev = order.revision as number;

		// move C before A → [C,A,B,D]
		const move = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'move', id: c, before: a, revision: rev, updated_by: 't' },
		});
		expect(move.status).toBe(200);
		const moved = await json(move);
		expect(moved.items).toEqual([c, a, b, d]);
		// Record metadata untouched by order ops (spec §4).
		const agentA = await json(await api(`/agents/${a}`));
		expect(agentA.revision).toBe(1);

		// PUT restores the original permutation.
		const put = await api('/orders/agents', {
			method: 'PUT',
			body: { items: [a, b, c, d], revision: moved.revision, updated_by: 't' },
		});
		expect(put.status).toBe(200);

		// swap A and C → [C,B,A,D] (spec example, applied to [A,B,C,D])
		const swap = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'swap', ids: [a, c], revision: (await json(put)).revision, updated_by: 't' },
		});
		expect(swap.status).toBe(200);
		expect((await json(swap)).items).toEqual([c, b, a, d]);
	});

	it('subset collection insert/remove works; full-collection insert is rejected', async () => {
		const project = await createProject('p');
		const goalRes = await api('/goals', {
			method: 'POST',
			body: {
				project_id: project.id,
				title: 'g1',
				refs: [],
				blockers: [],
				status: 'active',
				updated_by: 't',
			},
		});
		expect(goalRes.status).toBe(201);
		const goal = await json(goalRes);
		const agent = await createAgent('worker');

		const subsetKey = `goals:${goal.id}:agents`;
		const ins = await api(`/orders/${encodeURIComponent(subsetKey)}`, {
			method: 'PATCH',
			body: { op: 'insert', id: agent.id, position: 'first', revision: 1, updated_by: 't' },
		});
		expect(ins.status).toBe(200);
		expect((await json(ins)).items).toEqual([agent.id]);

		const rem = await api(`/orders/${encodeURIComponent(subsetKey)}`, {
			method: 'PATCH',
			body: { op: 'remove', id: agent.id, revision: 2, updated_by: 't' },
		});
		expect(rem.status).toBe(200);
		const remBody = await json(rem);
		expect(remBody.items).toEqual([]);

		// insert on a full collection → 422 invalid_order (at the
		// collection's CURRENT revision, so the op check — not the
		// revision guard — is what rejects it).
		const agentsOrder = await json(await api('/orders/agents'));
		const bad = await api('/orders/agents', {
			method: 'PATCH',
			body: {
				op: 'insert',
				id: agent.id,
				position: 'first',
				revision: agentsOrder.revision,
				updated_by: 't',
			},
		});
		expect(bad.status).toBe(422);
		expect((await json(bad)).error).toBe('invalid_order');
	});

	it('rejects stale order revision even for a no-op', async () => {
		const agent = await createAgent('x');
		const res = await api('/orders/agents', {
			method: 'PUT',
			body: {
				items: [agent.id],
				revision: 99,
				updated_by: 't',
			},
		});
		expect(res.status).toBe(409);
		expect((await json(res)).error).toBe('revision_conflict');
	});
});

describe('AC3 — concurrency and referential integrity', () => {
	it('only one of two same-revision updates succeeds', async () => {
		const project = await createProject('race');
		const [r1, r2] = await Promise.all([
			api(`/projects/${project.id}`, {
				method: 'PATCH',
				body: { name: 'winner-a', revision: 1, updated_by: 'client-a' },
			}),
			api(`/projects/${project.id}`, {
				method: 'PATCH',
				body: { name: 'winner-b', revision: 1, updated_by: 'client-b' },
			}),
		]);
		const statuses = [r1.status, r2.status].sort();
		expect(statuses).toEqual([200, 409]);
		const stored = await json(await api(`/projects/${project.id}`));
		expect(stored.revision).toBe(2);
	});

	it('rejects duplicate session external_id with the existing id', async () => {
		const project = await createProject('sess');
		const body = {
			project_id: project.id,
			goal_ids: [],
			kind: 'implementation',
			client: 'devin',
			title: 's',
			external_id: 'run-1',
			status: 'running',
			updated_by: 't',
		};
		const first = await api('/sessions', { method: 'POST', body });
		expect(first.status).toBe(201);
		const firstBody = await json(first);

		const dup = await api('/sessions', { method: 'POST', body });
		expect(dup.status).toBe(409);
		const dupBody = await json(dup);
		expect(dupBody.error).toBe('duplicate_session');
		expect(dupBody.id).toBe(firstBody.id);
	});

	it('blocks delete while references remain and invalid references on create', async () => {
		const project = await createProject('ref');
		const goalRes = await api('/goals', {
			method: 'POST',
			body: {
				project_id: project.id,
				title: 'g',
				refs: [],
				blockers: [],
				status: 'planned',
				updated_by: 't',
			},
		});
		const goal = await json(goalRes);

		const del = await api(`/projects/${project.id}`, {
			method: 'DELETE',
			headers: { 'if-match': '"1"', 'x-updated-by': 't' },
		});
		expect(del.status).toBe(409);
		expect((await json(del)).error).toBe('reference_in_use');

		const badGoal = await api('/goals', {
			method: 'POST',
			body: {
				project_id: '00000000-0000-0000-0000-000000000000',
				title: 'g',
				refs: [],
				blockers: [],
				status: 'planned',
				updated_by: 't',
			},
		});
		expect(badGoal.status).toBe(422);
		expect((await json(badGoal)).error).toBe('invalid_reference');

		// Removing the goal from session.goal_ids must not orphan prompts.
		const sess = await api('/sessions', {
			method: 'POST',
			body: {
				project_id: project.id,
				goal_ids: [goal.id],
				kind: 'implementation',
				title: 's',
				client: 'devin',
				status: 'running',
				updated_by: 't',
			},
		});
		const session = await json(sess);
		const prompt = await api('/prompts', {
			method: 'POST',
			body: {
				session_id: session.id,
				goal_id: goal.id,
				kind: 'initial',
				content: 'hello',
				status: 'draft',
				created_by: 'devin',
				updated_by: 't',
			},
		});
		expect(prompt.status).toBe(201);

		const shrink = await api(`/sessions/${session.id}`, {
			method: 'PATCH',
			body: { goal_ids: [], revision: 1, updated_by: 't' },
		});
		expect(shrink.status).toBe(422);
		expect((await json(shrink)).error).toBe('invalid_reference');
	});

	it('enforces stale_observation and the sent-prompt lock', async () => {
		const project = await createProject('obs');
		const sess = await api('/sessions', {
			method: 'POST',
			body: {
				project_id: project.id,
				goal_ids: [],
				kind: 'research',
				title: 's',
				client: 'devin',
				status: 'idle',
				observed_at: '2026-01-02T00:00:00.000Z',
				updated_by: 't',
			},
		});
		const session = await json(sess);
		const stale = await api(`/sessions/${session.id}`, {
			method: 'PATCH',
			body: {
				observed_at: '2026-01-01T00:00:00.000Z',
				revision: 1,
				updated_by: 't',
			},
		});
		expect(stale.status).toBe(409);
		expect((await json(stale)).error).toBe('stale_observation');

		const prompt = await api('/prompts', {
			method: 'POST',
			body: {
				session_id: session.id,
				kind: 'initial',
				content: 'draft body',
				status: 'draft',
				created_by: 'devin',
				updated_by: 't',
			},
		});
		const p = await json(prompt);
		const send = await api(`/prompts/${p.id}`, {
			method: 'PATCH',
			body: {
				status: 'sent',
				sent_at: '2026-01-03T00:00:00.000Z',
				revision: 1,
				updated_by: 't',
			},
		});
		expect(send.status).toBe(200);

		const overwrite = await api(`/prompts/${p.id}`, {
			method: 'PATCH',
			body: { content: 'rewritten', revision: 2, updated_by: 't' },
		});
		expect(overwrite.status).toBe(422);
	});
});

describe('AC4 — abuse limits', () => {
	it('rejects oversized bodies, unknown keys and bad queries', async () => {
		const big = await api('/projects', {
			method: 'POST',
			body: { name: 'x'.repeat(40 * 1024), status: 'active', updated_by: 't' },
		});
		expect(big.status).toBe(413);
		expect((await json(big)).error).toBe('payload_too_large');

		const unknown = await api('/projects', {
			method: 'POST',
			body: { name: 'ok', status: 'active', updated_by: 't', hacker: true },
		});
		expect(unknown.status).toBe(400);

		const badQuery = await api('/projects?limit=abc');
		expect(badQuery.status).toBe(400);
		expect((await json(badQuery)).error).toBe('invalid_query');

		const unknownQuery = await api('/projects?bogus=1');
		expect(unknownQuery.status).toBe(400);

		// SQL-injection-shaped filter value is just an invalid UUID
		// (422 invalid_value — the param name itself was valid).
		const sqli = await api(`/goals?project_id=' OR '1'='1`);
		expect(sqli.status).toBe(422);
	});

	it('enforces the snapshot rate limit bucket', async () => {
		// 6/min snapshot budget per client; the 7th request in the
		// window is refused. One pinned address, one window.
		const ip = '10.77.0.1';
		const statuses: number[] = [];
		for (let i = 0; i < 7; i += 1) {
			statuses.push((await api('/snapshot', { ip })).status);
		}
		expect(statuses.slice(0, 6)).toEqual([200, 200, 200, 200, 200, 200]);
		expect(statuses[6]).toBe(429);
	});
});
