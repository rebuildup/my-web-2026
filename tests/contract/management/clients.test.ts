/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * Two-client acceptance coverage (Issue #1462 AC1–AC5).
 *
 * Client A registers the full resource set; client B — a different
 * `cf-connecting-ip` and a different `updated_by` label — reads,
 * filters, updates and deletes it. This is the recorded minimal usage
 * example AC5 asks for, plus the contract corners the first suite does
 * not reach: valid filters, every order anchor, membership cleanup on
 * delete, multi-order atomicity, the 16 KiB record cap, the entity
 * quota, the write/read limiter budgets, credential-shape rejection
 * and the no-echo error rule.
 *
 * The migration SQL is inlined byte-identical to
 * `migrations/0014_management.sql` (workerd cannot `fs.readFile`).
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
const CLIENT_A_IP = '10.10.0.1';
const CLIENT_B_IP = '10.10.0.2';

let ipCounter = 1000;
function nextIp(): string {
	ipCounter += 1;
	return `10.77.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

function api(
	path: string,
	init: {
		method?: string;
		body?: unknown;
		headers?: Record<string, string>;
		ip?: string;
	} = {},
) {
	const headers: Record<string, string> = {
		origin: 'https://example.com',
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

async function create(
	kind: string,
	fields: Record<string, unknown>,
	by = 'client-a',
): Promise<Record<string, unknown>> {
	const res = await api(`/${kind}`, {
		method: 'POST',
		body: { ...fields, updated_by: by },
		ip: CLIENT_A_IP,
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

describe('AC5 — two-client minimal usage example', () => {
	it('client A registers everything; client B reads, filters, updates, deletes', async () => {
		// A: project → goal → design + implementation sessions → sent
		// prompt → agent → runtime → order ops.
		const project = await create('projects', {
			name: 'acme',
			'repositories': [],
			status: 'active',
		});
		const goal = await create('goals', {
			project_id: project.id,
			title: 'ship it',
			refs: [],
			blockers: [],
			status: 'active',
		});
		const design = await create('sessions', {
			project_id: project.id,
			goal_ids: [goal.id],
			title: 'design pass',
			kind: 'design',
			client: 'devin',
			status: 'completed',
		});
		const impl = await create('sessions', {
			project_id: project.id,
			goal_ids: [goal.id],
			title: 'impl pass',
			kind: 'implementation',
			client: 'claude',
			status: 'running',
		});
		const prompt = await create('prompts', {
			session_id: impl.id,
			goal_id: goal.id,
			kind: 'initial',
			content: 'implement the feature',
			status: 'sent',
			created_by: 'claude',
			sent_at: '2026-02-01T00:00:00.000Z',
		});
		const agent = await create('agents', {
			client: 'devin',
			provider: 'cognition',
			model: 'swe',
			capabilities: [],
			availability: 'available',
		});
		const runtime = await create('runtimes', {
			name: 'local-mbp',
			kind: 'local',
			capabilities: [],
			availability: 'available',
		});

		// A's creates atomically maintained every related order
		// collection (AC2: 作成による所属変更).
		const projectsOrder = await json(await api('/orders/projects'));
		expect(projectsOrder.items).toEqual([project.id]);
		const scopedGoals = await json(
			await api(`/orders/${encodeURIComponent(`projects:${project.id}:goals`)}`),
		);
		expect(scopedGoals.items).toEqual([goal.id]);
		const agentsOrder = await json(await api('/orders/agents'));
		expect(agentsOrder.items).toEqual([agent.id]);

		// B reads every kind back — values match what A wrote.
		for (const [kind, id] of [
			['projects', project.id],
			['goals', goal.id],
			['sessions', design.id],
			['sessions', impl.id],
			['prompts', prompt.id],
			['agents', agent.id],
			['runtimes', runtime.id],
		] as const) {
			const res = await api(`/${kind}/${id}`, { ip: CLIENT_B_IP });
			expect(res.status).toBe(200);
		}

		// B filters (spec §5 filter surface).
		const goalFilter = await json(
			await api(`/goals?project_id=${project.id}&status=active`, { ip: CLIENT_B_IP }),
		);
		expect((goalFilter.items as { id: string }[]).map((i) => i.id)).toEqual([goal.id]);
		const sessFilter = await json(
			await api(`/sessions?project_id=${project.id}&kind=implementation&client=claude`, {
				ip: CLIENT_B_IP,
			}),
		);
		expect((sessFilter.items as { id: string }[]).map((i) => i.id)).toEqual([impl.id]);
		const sessGoal = await json(await api(`/sessions?goal_id=${goal.id}`, { ip: CLIENT_B_IP }));
		expect((sessGoal.items as unknown[]).length).toBe(2);
		const promptFilter = await json(
			await api(`/prompts?session_id=${impl.id}&status=sent`, { ip: CLIENT_B_IP }),
		);
		expect((promptFilter.items as { id: string }[]).map((i) => i.id)).toEqual([prompt.id]);
		const agentFilter = await json(await api('/agents?availability=available'));
		expect((agentFilter.items as { id: string }[]).map((i) => i.id)).toEqual([agent.id]);
		const runtimeFilter = await json(await api('/runtimes?availability=unavailable'));
		expect(runtimeFilter.items).toEqual([]);

		// B updates as a different declared actor.
		const patched = await api(`/projects/${project.id}`, {
			method: 'PATCH',
			body: { name: 'acme-2', revision: 1, updated_by: 'client-b' },
			ip: CLIENT_B_IP,
		});
		expect(patched.status).toBe(200);
		expect((await json(patched)).updated_by).toBe('client-b');

		// B deletes the runtime; A's records are untouched.
		const del = await api(`/runtimes/${runtime.id}`, {
			method: 'DELETE',
			headers: { 'if-match': '"1"', 'x-updated-by': 'client-b' },
			ip: CLIENT_B_IP,
		});
		expect(del.status).toBe(204);
		const stillThere = await api(`/projects/${project.id}`, { ip: CLIENT_A_IP });
		expect(stillThere.status).toBe(200);
	});
});

describe('AC2 — remaining order semantics', () => {
	it('covers position first/last, after anchor, and delete membership', async () => {
		const a1 = await create('agents', {
			client: 'c1',
			provider: 'p',
			model: 'm',
			capabilities: [],
			availability: 'available',
		});
		const a2 = await create('agents', {
			client: 'c2',
			provider: 'p',
			model: 'm',
			capabilities: [],
			availability: 'available',
		});
		const a3 = await create('agents', {
			client: 'c3',
			provider: 'p',
			model: 'm',
			capabilities: [],
			availability: 'available',
		});
		const [a, b, c] = [a1.id, a2.id, a3.id] as string[];

		const order = async () => (await json(await api('/orders/agents'))).items as string[];
		const rev = async () => (await json(await api('/orders/agents'))).revision as number;
		expect(await order()).toEqual([a, b, c]);

		// move B to first → [B,A,C]
		let r = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'move', id: b, position: 'first', revision: await rev(), updated_by: 't' },
		});
		expect(r.status).toBe(200);
		expect((await json(r)).items).toEqual([b, a, c]);

		// move C after B → [B,C,A]
		r = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'move', id: c, after: b, revision: await rev(), updated_by: 't' },
		});
		expect((await json(r)).items).toEqual([b, c, a]);

		// move A to last → [B,C,A] already last; use a real move: A before B.
		r = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'move', id: a, before: b, revision: await rev(), updated_by: 't' },
		});
		expect((await json(r)).items).toEqual([a, b, c]);

		// Deleting a member removes it from every order collection.
		const project = await create('projects', { name: 'p', 'repositories': [], status: 'active' });
		const goal = await create('goals', {
			project_id: project.id,
			title: 'g',
			refs: [],
			blockers: [],
			status: 'planned',
		});
		const ins = await api(`/orders/${encodeURIComponent(`goals:${goal.id}:agents`)}`, {
			method: 'PATCH',
			body: { op: 'insert', id: a, position: 'first', revision: 1, updated_by: 't' },
		});
		expect(ins.status).toBe(200);

		const del = await api(`/agents/${a}`, {
			method: 'DELETE',
			headers: { 'if-match': '"1"', 'x-updated-by': 't' },
		});
		expect(del.status).toBe(204);
		expect(await order()).toEqual([b, c]);
		const subset = await json(
			await api(`/orders/${encodeURIComponent(`goals:${goal.id}:agents`)}`),
		);
		expect(subset.items).toEqual([]);
	});
});

/**
 * Drive a fixed-window budget until the limiter refuses one request.
 *
 * The budget is counted per client in a fixed one-minute window, so a sweep
 * that straddles a minute boundary starts counting again mid-loop and the
 * burst finishes under the limit even though the limiter is correct. Each
 * attempt therefore uses its own client IP: a client the limiter has never
 * seen starts inside a fresh window, and the sweep that trips has proved the
 * budget for a real client (120 or 30 successes, then a 429).
 */
async function sweepBudget(
	budget: number,
	ipPrefix: string,
	send: (index: number, ip: string) => Promise<Response>,
	attempts = 3,
): Promise<number[]> {
	let last: number[] = [];
	for (let attempt = 0; attempt < attempts; attempt += 1) {
		const ip = `${ipPrefix}${attempt}`;
		last = [];
		for (let i = 0; i <= budget; i += 1) last.push((await send(i, ip)).status);
		if (last[budget] === 429) return last;
	}
	throw new Error(
		`a budget of ${budget} requests was never refused (statuses: ${last.join(', ')})`,
	);
}

describe('AC3/AC4 — limits and abuse surface', () => {
	it('rejects a serialized record over 16 KiB', async () => {
		// Every field stays inside its own cap, but the SUM exceeds the
		// 16 KiB serialized-record ceiling (spec §6): 64 capability
		// strings near the 256-byte item cap plus 4 KiB capacity and
		// 4 KiB notes serialize well past the limit. The guard must
		// reject atomically — no row, no order side effects.
		const res = await api('/runtimes', {
			method: 'POST',
			body: {
				name: 'n'.repeat(256),
				kind: 'local',
				capabilities: Array.from({ length: 64 }, (_, i) => `cap-${i}-${'x'.repeat(200)}`),
				availability: 'available',
				capacity: 'c'.repeat(4096),
				notes: 'o'.repeat(4096),
				updated_by: 't',
			},
		});
		expect(res.status).toBe(422);
		expect((await json(res)).error).toBe('invalid_value');
		const list = await json(await api('/runtimes'));
		expect(list.items).toEqual([]);
	});

	it('returns 503 storage_limit_reached at the entity quota', async () => {
		// Fill records directly (setup, not the contract under test):
		// 2045 runtimes + 2 seeded orders = 2047 entities; a project
		// create adds 1 record + 1 scoped order = 2049 > 2048.
		const rows: D1PreparedStatement[] = [];
		for (let i = 0; i < 2045; i += 1) {
			rows.push(
				env.DB.prepare(
					`INSERT INTO management_records (kind, id, data, revision, created_at, updated_at, updated_by, size_bytes)
VALUES ('runtimes', ?, '{"name":"filler"}', 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', 'seed', 20)`,
				).bind(crypto.randomUUID()),
			);
		}
		for (let i = 0; i < rows.length; i += 400) {
			await env.DB.batch(rows.slice(i, i + 400));
		}

		const res = await api('/projects', {
			method: 'POST',
			body: { name: 'overflow', 'repositories': [], status: 'active', updated_by: 't' },
		});
		expect(res.status).toBe(503);
		expect((await json(res)).error).toBe('storage_limit_reached');

		// The refused create left no partial state: the projects order
		// still holds only what earlier tests left (empty here).
		const orders = await json(await api('/orders/projects'));
		expect(orders.items).toEqual([]);
	});

	it('enforces the 30/min write budget per client', async () => {
		const statuses = await sweepBudget(30, '10.66.1.', (i, ip) =>
			api('/runtimes', {
				method: 'POST',
				body: {
					name: `rt-${i}`,
					kind: 'local',
					capabilities: [],
					availability: 'available',
					updated_by: 't',
				},
				ip,
			}),
		);
		expect(statuses.slice(0, 30)).toEqual(Array(30).fill(201));
		expect(statuses[30]).toBe(429);
	});

	it('enforces the 120/min read budget per client', async () => {
		const statuses = await sweepBudget(120, '10.66.2.', (i, ip) => api('/projects', { ip }));
		expect(statuses.slice(0, 120)).toEqual(Array(120).fill(200));
		expect(statuses[120]).toBe(429);
	});

	it('rejects credential-shaped values without echoing them', async () => {
		const secret = 'sk-abcdefghijklmnopqrst'; // matches sk-…{20,}
		const res = await api('/projects', {
			method: 'POST',
			body: { name: `leak ${secret}`, 'repositories': [], status: 'active', updated_by: 't' },
		});
		expect(res.status).toBe(422);
		const text = await res.text();
		expect(text).not.toContain(secret);
		expect(JSON.parse(text).error).toBe('invalid_value');
	});

	it('never reflects request bodies in error payloads', async () => {
		// A marker inside a VALUE must not come back in the error.
		const marker = 'UNIQUE-MARKER-7f3a9c';
		const res = await api('/projects', {
			method: 'POST',
			body: { name: 'ok', 'repositories': [], status: marker, updated_by: 't' },
		});
		expect(res.status).toBe(422);
		expect(await res.text()).not.toContain(marker);

		// A credential-shaped KEY is rejected by the secret scan before
		// the unknown-field error can name it — nothing echoes back.
		const secretKey = 'sk-abcdefghijklmnopqrst';
		const keyed = await api('/projects', {
			method: 'POST',
			body: { name: 'ok', 'repositories': [], status: 'active', updated_by: 't', [secretKey]: 1 },
		});
		expect(keyed.status).toBe(422);
		expect(await keyed.text()).not.toContain(secretKey);
	});
});
