/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deleteRecord } from '../../../src/http/management/store.ts';

/**
 * Spec-conformance review proofs (PR #1463 review comment
 * 7470586410): D1 bound-parameter budget, in-transaction reference
 * integrity, ID-array orders, and the AC4 abuse-limit fixtures.
 *
 * Bulk fixture rows are seeded through `env.DB` directly — they are
 * setup, not the contract under test; every assertion goes through
 * the real HTTP surface (`SELF`).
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

let ipCounter = 0;
function nextIp(): string {
	ipCounter += 1;
	return `10.120.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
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
		body: { name, 'repositories': [], status: 'active', updated_by: 't' },
	});
	expect(res.status).toBe(201);
	return json(res);
}

const NOW = '2026-01-01T00:00:00.000Z';

/** Seed a record row directly (setup fixture, not the contract). */
async function seedRecord(
	kind: string,
	data: Record<string, unknown>,
	sizeBytes = 200,
): Promise<string> {
	const id = crypto.randomUUID();
	await env.DB.prepare(
		`INSERT INTO management_records (kind, id, data, revision, created_at, updated_at, updated_by, size_bytes)
VALUES (?, ?, ?, 1, ?, ?, 'seed', ?)`,
	)
		.bind(kind, id, JSON.stringify(data), NOW, NOW, sizeBytes)
		.run();
	return id;
}

async function seedOrder(collection: string, ids: string[]): Promise<void> {
	await env.DB.prepare(
		`INSERT INTO management_orders (collection, ids, revision, created_at, updated_at, updated_by, size_bytes)
VALUES (?, ?, 1, ?, ?, 'seed', ?)`,
	)
		.bind(collection, JSON.stringify(ids), NOW, NOW, 200 + ids.length * 40)
		.run();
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

/* ------------------------------------------------------------------ */
/* Review finding 1 — D1 100 bound-parameter budget                    */
/* ------------------------------------------------------------------ */

describe('F1 — every SQL path stays inside D1 bound-parameter budget', () => {
	it('accepts a session referencing the maximum 64 goals', async () => {
		const project = await createProject('wide');
		const goalIds: string[] = [];
		for (let i = 0; i < 64; i += 1) {
			goalIds.push(
				await seedRecord('goals', {
					project_id: project.id,
					title: `g${i}`,
					refs: [],
					status: 'active',
					blockers: [],
				}),
			);
		}
		const res = await api('/sessions', {
			method: 'POST',
			body: {
				project_id: project.id,
				goal_ids: goalIds,
				title: 'wide session',
				kind: 'implementation',
				client: 'devin',
				status: 'running',
				updated_by: 't',
			},
		});
		expect(res.status).toBe(201);
	});

	it('deletes an agent referenced by more than 50 order collections', async () => {
		const agent = await api('/agents', {
			method: 'POST',
			body: {
				client: 'c',
				provider: 'p',
				model: 'm',
				capabilities: [],
				availability: 'available',
				updated_by: 't',
			},
		});
		expect(agent.status).toBe(201);
		const agentId = (await json(agent)).id as string;

		// 55 goal subset orders — more than 50 related collections, the
		// case that overflowed the old per-order `?` revision guards.
		for (let i = 0; i < 55; i += 1) {
			const goalId = await seedRecord('goals', {
				project_id: null,
				title: `g${i}`,
				refs: [],
				status: 'planned',
				blockers: [],
			});
			await seedOrder(`goals:${goalId}:agents`, []);
		}

		const del = await api(`/agents/${agentId}`, {
			method: 'DELETE',
			headers: { 'if-match': '"1"', 'x-updated-by': 't' },
		});
		expect(del.status).toBe(204);
	});

	it('PUTs a 256-member subset order and reads it back as id array', async () => {
		const project = await createProject('big-order');
		const goalId = await seedRecord('goals', {
			project_id: project.id,
			title: 'g',
			refs: [],
			status: 'active',
			blockers: [],
		});
		await seedOrder(`goals:${goalId}:agents`, []);
		const agentIds: string[] = [];
		for (let i = 0; i < 256; i += 1) {
			agentIds.push(
				await seedRecord('agents', {
					client: `c${i}`,
					provider: 'p',
					model: 'm',
					capabilities: [],
					availability: 'available',
				}),
			);
		}
		const key = encodeURIComponent(`goals:${goalId}:agents`);
		const put = await api(`/orders/${key}`, {
			method: 'PUT',
			body: { items: agentIds, revision: 1, updated_by: 't' },
		});
		expect(put.status).toBe(200);
		const order = await json(put);
		expect(order.items).toEqual(agentIds);
		// items are bare UUID strings — no embedded record bodies.
		for (const item of order.items as unknown[]) {
			expect(typeof item).toBe('string');
		}
	});
});

/* ------------------------------------------------------------------ */
/* Review finding 2 — in-transaction referential integrity             */
/* ------------------------------------------------------------------ */

describe('F2 — concurrent writes cannot create reference cycles or dangling ids', () => {
	async function makeSession(projectId: string, title: string) {
		const res = await api('/sessions', {
			method: 'POST',
			body: {
				project_id: projectId,
				goal_ids: [],
				title,
				kind: 'design',
				client: 'devin',
				status: 'idle',
				updated_by: 't',
			},
		});
		expect(res.status).toBe(201);
		return json(res);
	}

	it('opposite parent_session_id PATCHes: exactly one wins, no cycle remains', async () => {
		const project = await createProject('cycle');
		const a = await makeSession(project.id as string, 'a');
		const b = await makeSession(project.id as string, 'b');

		const [ra, rb] = await Promise.all([
			api(`/sessions/${a.id}`, {
				method: 'PATCH',
				body: { parent_session_id: b.id, revision: 1, updated_by: 't' },
			}),
			api(`/sessions/${b.id}`, {
				method: 'PATCH',
				body: { parent_session_id: a.id, revision: 1, updated_by: 't' },
			}),
		]);
		// The loser's in-transaction guard sees the winner's edge and
		// the recheck reports the now-visible cycle as invalid_reference.
		expect([ra.status, rb.status].sort()).toEqual([200, 422]);

		// Final state is acyclic: walking each parent chain terminates.
		for (const id of [a.id, b.id]) {
			const seen = new Set<string>();
			let cursor = (await json(await api(`/sessions/${id}`))).parent_session_id as string | null;
			while (cursor) {
				expect(seen.has(cursor)).toBe(false);
				seen.add(cursor);
				cursor = (await json(await api(`/sessions/${cursor}`))).parent_session_id as string | null;
			}
		}
	});

	it('opposite supersedes PATCHes on prompts: exactly one wins', async () => {
		const project = await createProject('pcycle');
		const session = await makeSession(project.id as string, 's');
		const mk = async (content: string) => {
			const res = await api('/prompts', {
				method: 'POST',
				body: {
					session_id: session.id,
					kind: 'initial',
					content,
					status: 'draft',
					created_by: 't',
					updated_by: 't',
				},
			});
			expect(res.status).toBe(201);
			return json(res);
		};
		const p1 = await mk('one');
		const p2 = await mk('two');

		const [r1, r2] = await Promise.all([
			api(`/prompts/${p1.id}`, {
				method: 'PATCH',
				body: { supersedes: p2.id, revision: 1, updated_by: 't' },
			}),
			api(`/prompts/${p2.id}`, {
				method: 'PATCH',
				body: { supersedes: p1.id, revision: 1, updated_by: 't' },
			}),
		]);
		expect([r1.status, r2.status].sort()).toEqual([200, 422]);
	});

	it('agent delete vs concurrent subset insert: no dangling id survives', async () => {
		const project = await createProject('race-del');
		const goalRes = await api('/goals', {
			method: 'POST',
			body: {
				project_id: project.id,
				title: 'g',
				refs: [],
				blockers: [],
				status: 'active',
				updated_by: 't',
			},
		});
		const goal = await json(goalRes);
		const agentRes = await api('/agents', {
			method: 'POST',
			body: {
				client: 'c',
				provider: 'p',
				model: 'm',
				capabilities: [],
				availability: 'available',
				updated_by: 't',
			},
		});
		const agent = await json(agentRes);
		const key = encodeURIComponent(`goals:${goal.id}:agents`);

		const [insertRes, delRes] = await Promise.all([
			api(`/orders/${key}`, {
				method: 'PATCH',
				body: { op: 'insert', id: agent.id, position: 'first', revision: 1, updated_by: 't' },
			}),
			api(`/agents/${agent.id}`, {
				method: 'DELETE',
				headers: { 'if-match': '"1"', 'x-updated-by': 't' },
			}),
		]);

		const agentAfter = await api(`/agents/${agent.id}`);
		const subset = await json(await api(`/orders/${key}`));
		const memberIds = subset.items as string[];

		if (delRes.status === 204) {
			// Delete won (or planned after the insert committed and
			// removed the member itself): the agent is gone and NO
			// order may still reference it — zero dangling ids.
			expect(agentAfter.status).toBe(404);
			expect([200, 422]).toContain(insertRes.status);
			expect(memberIds).toEqual([]);
		} else {
			// Insert won: the delete's revision pins on EVERY subset
			// order aborted it — the agent survives intact and stays a
			// member, never a dangling id.
			expect(delRes.status).toBe(409);
			expect(agentAfter.status).toBe(200);
			expect(insertRes.status).toBe(200);
			expect(memberIds).toEqual([agent.id]);
		}
	});

	/**
	 * Deterministic version of the re-review counterexample: a goal
	 * created — and its `goals:<id>:agents` order populated — AFTER
	 * the delete's subset enumeration but BEFORE its batch commits.
	 * The proxy runs the concurrent writes inside that exact window,
	 * so the schedule is fixed rather than raced.
	 */
	it('agent delete vs goal created + subset insert inside the plan/commit window: batch refuses, zero dangling', async () => {
		const project = await createProject('late-subset');
		const agentRes = await api('/agents', {
			method: 'POST',
			body: {
				client: 'c',
				provider: 'p',
				model: 'm',
				capabilities: [],
				availability: 'available',
				updated_by: 't',
			},
		});
		expect(agentRes.status).toBe(201);
		const agentId = (await json(agentRes)).id as string;

		// A pre-existing subset order keeps the plan's pin path live.
		const goal1Res = await api('/goals', {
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
		expect(goal1Res.status).toBe(201);

		let goal2Id = '';
		const hooked = new Proxy(env.DB, {
			get(target, prop) {
				if (prop === 'batch') {
					return async (statements: D1PreparedStatement[]) => {
						// The "other client" commits both writes after the
						// delete enumerated subsets but before its batch.
						const g2 = await api('/goals', {
							method: 'POST',
							body: {
								project_id: project.id,
								title: 'g2',
								refs: [],
								blockers: [],
								status: 'active',
								updated_by: 't',
							},
						});
						expect(g2.status).toBe(201);
						goal2Id = (await json(g2)).id as string;
						const ins = await api(`/orders/${encodeURIComponent(`goals:${goal2Id}:agents`)}`, {
							method: 'PATCH',
							body: {
								op: 'insert',
								id: agentId,
								position: 'first',
								revision: 1,
								updated_by: 't',
							},
						});
						expect(ins.status).toBe(200);
						return target.batch(statements);
					};
				}
				const value = Reflect.get(target, prop);
				return typeof value === 'function' ? value.bind(target) : value;
			},
		});

		// The unplanned subset membership must abort the WHOLE batch —
		// the agent survives and the delete leaves zero side effects.
		await expect(
			deleteRecord(hooked, {
				kind: 'agents',
				id: agentId,
				expectedRevision: 1,
				updatedBy: 't',
				recheck: async () => null,
			}),
		).rejects.toMatchObject({ status: 409 });

		const agentAfter = await api(`/agents/${agentId}`);
		expect(agentAfter.status).toBe(200);
		const order = await json(await api(`/orders/${encodeURIComponent(`goals:${goal2Id}:agents`)}`));
		expect(order.items).toEqual([agentId]);
	});
});

/* ------------------------------------------------------------------ */
/* Review finding 3 — snapshot stays bounded with ID-array orders      */
/* ------------------------------------------------------------------ */

describe('F3 — snapshot returns orders as id arrays only', () => {
	it('orders carry UUID items and the snapshot stays parseable at scale', async () => {
		const project = await createProject('snap');
		// A populated order plus records — the snapshot must not embed
		// record bodies inside order items.
		const goalRes = await api('/goals', {
			method: 'POST',
			body: {
				project_id: project.id,
				title: 'g',
				refs: [],
				blockers: [],
				status: 'active',
				updated_by: 't',
			},
		});
		const goal = await json(goalRes);

		const snapRes = await api('/snapshot');
		expect(snapRes.status).toBe(200);
		const snap = await json(snapRes);
		const orders = snap.orders as { collection: string; items: unknown[] }[];
		const scoped = orders.find((o) => o.collection === `projects:${project.id}:goals`);
		expect(scoped?.items).toEqual([goal.id]);
		for (const order of orders) {
			for (const item of order.items) expect(typeof item).toBe('string');
		}
	});
});

/* ------------------------------------------------------------------ */
/* Review finding 5 — AC4 abuse-limit fixtures                         */
/* ------------------------------------------------------------------ */

describe('F5 — abuse-limit boundaries', () => {
	it('body limit is exact: 32768 bytes reads, 32769 refuses', async () => {
		// Exactly LIMITS.bodyBytes of JSON → reaches validation (400 for
		// the unknown field), proving the transport read it. One byte
		// more → 413 before parsing.
		const atLimit = `{"pad":"${'x'.repeat(32768 - '{"pad":""}'.length)}"}`;
		expect(new TextEncoder().encode(atLimit).length).toBe(32768);
		const okRes = await SELF.fetch(`${BASE}/projects`, {
			method: 'POST',
			headers: { ...ORIGIN, 'cf-connecting-ip': nextIp(), 'content-type': 'application/json' },
			body: atLimit,
		});
		expect(okRes.status).toBe(400);

		const over = `{"pad":"${'x'.repeat(32768 - '{"pad":""}'.length + 1)}"}`;
		expect(new TextEncoder().encode(over).length).toBe(32769);
		const bigRes = await SELF.fetch(`${BASE}/projects`, {
			method: 'POST',
			headers: { ...ORIGIN, 'cf-connecting-ip': nextIp(), 'content-type': 'application/json' },
			body: over,
		});
		expect(bigRes.status).toBe(413);
		expect((await json(bigRes)).error).toBe('payload_too_large');
	});

	it('byte quota boundary and concurrent creates never exceed 2 MiB', async () => {
		// Seed records whose size_bytes leave room for exactly two
		// small creates, then race six — the atomic quota guard admits
		// at most what fits and refuses the rest with 503.
		const LIMIT = 2 * 1024 * 1024;
		const seedTotal = LIMIT - 800; // room for ~2 small records
		const perRow = 4000;
		const rows = Math.floor(seedTotal / perRow);
		const stmts: D1PreparedStatement[] = [];
		for (let i = 0; i < rows; i += 1) {
			stmts.push(
				env.DB.prepare(
					`INSERT INTO management_records (kind, id, data, revision, created_at, updated_at, updated_by, size_bytes)
VALUES ('runtimes', ?, '{"name":"f"}', 1, ?, ?, 'seed', ?)`,
				).bind(crypto.randomUUID(), NOW, NOW, perRow),
			);
		}
		for (let i = 0; i < stmts.length; i += 400) {
			await env.DB.batch(stmts.slice(i, i + 400));
		}

		const mk = () =>
			api('/projects', {
				method: 'POST',
				body: { name: 'q', 'repositories': [], status: 'active', updated_by: 't' },
			});
		const results = await Promise.all([mk(), mk(), mk(), mk(), mk(), mk()]);
		const statuses = results.map((r) => r.status).sort();
		// Every outcome is a clean success or quota refusal — never a
		// 500 and never a partial write.
		expect(statuses.every((s) => s === 201 || s === 503)).toBe(true);
		expect(statuses.filter((s) => s === 201).length).toBeLessThanOrEqual(2);
		expect(statuses.filter((s) => s === 503).length).toBeGreaterThanOrEqual(4);

		// The quota is genuinely exhausted afterwards.
		const after = await mk();
		expect(after.status).toBe(503);
		expect((await json(after)).error).toBe('storage_limit_reached');

		// Snapshot still serves the (near-limit) dataset as one read.
		const snap = await api('/snapshot');
		expect(snap.status).toBe(200);
	});

	it('exhausting the write bucket does not affect other site surfaces', async () => {
		const ip = '10.130.0.1';
		let lastWrite = 0;
		for (let i = 0; i < 31; i += 1) {
			lastWrite = (
				await api('/runtimes', {
					method: 'POST',
					body: {
						name: `rt${i}`,
						kind: 'local',
						capabilities: [],
						availability: 'available',
						updated_by: 't',
					},
					ip,
				})
			).status;
		}
		expect(lastWrite).toBe(429);
		// A different surface on the same Worker is untouched — the
		// management buckets are isolated bindings (spec §6).
		const health = await SELF.fetch('https://example.com/api/v1/health');
		expect(health.status).toBe(200);
	});
});
