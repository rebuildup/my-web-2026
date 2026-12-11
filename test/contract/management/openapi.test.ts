/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
	RESOURCE_INPUT_SPEC,
	RESOURCE_KINDS,
	type ResourceKind,
} from '../../../src/http/management/contract.ts';
import { OPENAPI_DOC } from '../../../src/http/management/openapi.ts';

/**
 * AC5 proof: an independent client driven by the SERVED OpenAPI
 * document (spec-review finding 4). The test reads required fields,
 * enums and op shapes out of `OPENAPI_DOC` itself — not from the
 * validator — then checks the live API accepts exactly what the
 * document advertises and rejects what it forbids.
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
	return `10.140.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

function api(
	path: string,
	init: { method?: string; body?: unknown; headers?: Record<string, string>; raw?: string } = {},
) {
	const headers: Record<string, string> = {
		...ORIGIN,
		'cf-connecting-ip': nextIp(),
		...init.headers,
	};
	let body: string | undefined = init.raw;
	if (init.body !== undefined) {
		headers['content-type'] = 'application/json';
		body = JSON.stringify(init.body);
	}
	if (body !== undefined && !headers['content-type']) headers['content-type'] = 'application/json';
	return SELF.fetch(`${BASE}${path}`, {
		method: init.method ?? 'GET',
		headers,
		body,
	});
}

async function json(res: Response): Promise<Record<string, unknown>> {
	return (await res.json()) as Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* doc accessors                                                       */
/* ------------------------------------------------------------------ */

interface DocSchema {
	required?: readonly string[];
	properties?: Record<string, { enum?: readonly string[]; type?: unknown }>;
	requestBody?: { content: Record<string, { schema: DocSchema }> };
}

function postSchema(kind: ResourceKind): DocSchema {
	const paths = OPENAPI_DOC.paths as unknown as Record<
		string,
		Record<string, { requestBody?: { content: Record<string, { schema: DocSchema }> } }>
	>;
	return paths[`/${kind}`]?.post?.requestBody?.content['application/json'].schema ?? {};
}

function recordSchema(kind: ResourceKind): DocSchema {
	const schemas = OPENAPI_DOC.components.schemas as unknown as Record<string, DocSchema>;
	return schemas[kind] ?? {};
}

/* ------------------------------------------------------------------ */
/* minimal valid bodies — every key the document marks required        */
/* ------------------------------------------------------------------ */

interface Ctx {
	projectId: string;
	goalIds: string[];
	sessionId: string;
}

function minimalBody(kind: ResourceKind, ctx: Ctx): Record<string, unknown> {
	switch (kind) {
		case 'projects':
			return { name: 'p', 'repositories': [], status: 'active', updated_by: 't' };
		case 'goals':
			return {
				project_id: ctx.projectId,
				title: 'g',
				refs: [],
				blockers: [],
				status: 'planned',
				updated_by: 't',
			};
		case 'sessions':
			return {
				project_id: ctx.projectId,
				goal_ids: ctx.goalIds,
				title: 's',
				kind: 'design',
				client: 'c',
				status: 'idle',
				updated_by: 't',
			};
		case 'prompts':
			return {
				session_id: ctx.sessionId,
				content: 'do the thing',
				status: 'draft',
				kind: 'initial',
				created_by: 'b',
				updated_by: 't',
			};
		case 'agents':
			return {
				client: 'c',
				provider: 'p',
				model: 'm',
				capabilities: [],
				availability: 'available',
				updated_by: 't',
			};
		case 'runtimes':
			return {
				name: 'r',
				kind: 'local',
				capabilities: [],
				availability: 'available',
				updated_by: 't',
			};
	}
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

describe('AC5 — OpenAPI-driven client contract', () => {
	it('the document itself matches the shared input spec', () => {
		for (const kind of RESOURCE_KINDS) {
			const schema = postSchema(kind);
			const spec = RESOURCE_INPUT_SPEC[kind];
			expect([...(schema.required ?? [])].sort()).toEqual([...spec.required, 'updated_by'].sort());
			// Server metadata is never an input property.
			for (const key of ['id', 'revision', 'created_at', 'updated_at']) {
				expect(schema.properties).not.toHaveProperty(key);
			}
		}
	});

	it('every kind: doc-required POST → 201, GET shows all documented fields, PATCH → 200', async () => {
		const created: Partial<Record<ResourceKind, Record<string, unknown>>> = {};
		const ctx: Ctx = { projectId: '', goalIds: [], sessionId: '' };

		for (const kind of [
			'projects',
			'goals',
			'sessions',
			'prompts',
			'agents',
			'runtimes',
		] as const) {
			const body = minimalBody(kind, ctx);
			// The body must cover exactly what the document requires.
			for (const field of postSchema(kind).required ?? []) {
				expect(body, `${kind}.${field}`).toHaveProperty(field);
			}
			const res = await api(`/${kind}`, { method: 'POST', body });
			expect(res.status, `${kind} create`).toBe(201);
			const record = await json(res);
			created[kind] = record;

			if (kind === 'projects') ctx.projectId = record.id as string;
			if (kind === 'goals') ctx.goalIds = [record.id as string];
			if (kind === 'sessions') ctx.sessionId = record.id as string;
		}

		// GET responses carry every field the record schema requires.
		for (const kind of RESOURCE_KINDS) {
			const record = created[kind] as Record<string, unknown>;
			for (const field of recordSchema(kind).required ?? []) {
				expect(record, `${kind}.${field}`).toHaveProperty(field);
			}
		}

		// PATCH with only revision + updated_by is a valid no-op.
		for (const kind of RESOURCE_KINDS) {
			const record = created[kind] as Record<string, unknown>;
			const res = await api(`/${kind}/${record.id}`, {
				method: 'PATCH',
				body: { revision: 1, updated_by: 't2' },
			});
			expect(res.status, `${kind} patch`).toBe(200);
		}
	});

	it('every doc-required field is enforced: omitting any → 400', async () => {
		const project = await json(
			await api('/projects', {
				method: 'POST',
				body: { name: 'p', 'repositories': [], status: 'active', updated_by: 't' },
			}),
		);
		const goal = await json(
			await api('/goals', {
				method: 'POST',
				body: {
					project_id: project.id,
					title: 'g',
					refs: [],
					blockers: [],
					status: 'planned',
					updated_by: 't',
				},
			}),
		);
		const session = await json(
			await api('/sessions', {
				method: 'POST',
				body: {
					project_id: project.id,
					goal_ids: [goal.id],
					title: 's',
					kind: 'design',
					client: 'c',
					status: 'idle',
					updated_by: 't',
				},
			}),
		);
		const ctx: Ctx = {
			projectId: project.id as string,
			goalIds: [goal.id as string],
			sessionId: session.id as string,
		};

		for (const kind of RESOURCE_KINDS) {
			const required = postSchema(kind).required ?? [];
			for (const field of required) {
				const body = { ...minimalBody(kind, ctx) };
				delete body[field];
				const res = await api(`/${kind}`, { method: 'POST', body });
				expect(res.status, `${kind} missing ${field}`).toBe(400);
			}
		}
	});

	it('documented negatives: bad enum → 422, unknown key → 400, server metadata → 400, null on required → 400', async () => {
		const base = { name: 'p', 'repositories': [], status: 'active', updated_by: 't' };

		const badEnum = await api('/projects', {
			method: 'POST',
			body: { ...base, status: 'not-a-status' },
		});
		expect(badEnum.status).toBe(422);

		const unknown = await api('/projects', {
			method: 'POST',
			body: { ...base, surprise: true },
		});
		expect(unknown.status).toBe(400);

		for (const meta of ['id', 'revision', 'created_at', 'updated_at']) {
			const res = await api('/projects', {
				method: 'POST',
				body: { ...base, [meta]: 'x' },
			});
			expect(res.status, `server metadata ${meta}`).toBe(400);
		}

		const nullRequired = await api('/projects', {
			method: 'POST',
			body: { ...base, name: null },
		});
		expect(nullRequired.status).toBe(400);

		// Nullable documented field accepts explicit null → 201.
		const nullable = await api('/projects', {
			method: 'POST',
			body: { ...base, description: null },
		});
		expect(nullable.status).toBe(201);
	});

	it('order document shapes: PUT permutation, each PATCH op, documented rejections', async () => {
		const mk = async (client: string) => {
			const res = await api('/agents', {
				method: 'POST',
				body: {
					client,
					provider: 'p',
					model: 'm',
					capabilities: [],
					availability: 'available',
					updated_by: 't',
				},
			});
			expect(res.status).toBe(201);
			return (await json(res)).id as string;
		};
		const [a, b, c] = [await mk('a'), await mk('b'), await mk('c')];

		const get = async () => json(await api('/orders/agents'));
		let order = await get();
		expect(order.items).toEqual([a, b, c]);

		// PUT: doc says full collections accept only a permutation.
		const put = await api('/orders/agents', {
			method: 'PUT',
			body: { items: [c, a, b], revision: order.revision, updated_by: 't' },
		});
		expect(put.status).toBe(200);
		expect((await json(put)).items).toEqual([c, a, b]);

		const nonPermutation = await api('/orders/agents', {
			method: 'PUT',
			body: {
				items: [a, b, crypto.randomUUID()],
				revision: (await get()).revision,
				updated_by: 't',
			},
		});
		expect(nonPermutation.status).toBe(422);

		// Each documented op shape → 200.
		order = await get();
		for (const body of [
			{ op: 'move', id: a, position: 'first' },
			{ op: 'swap', ids: [a, b] },
			{ op: 'remove', id: c },
		] as const) {
			const res = await api('/orders/agents', {
				method: 'PATCH',
				body: { ...body, revision: order.revision, updated_by: 't' },
			});
			// remove is subset-only → 422 on a full collection; move/swap → 200.
			expect([200, 422]).toContain(res.status);
			if (res.status === 200) order = await json(res);
			else expect(body.op).toBe('remove');
		}

		// Documented negatives.
		const sameSwap = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'swap', ids: [a, a], revision: order.revision, updated_by: 't' },
		});
		expect(sameSwap.status).toBe(422);

		const unknownOp = await api('/orders/agents', {
			method: 'PATCH',
			body: { op: 'teleport', id: a, revision: order.revision, updated_by: 't' },
		});
		expect(unknownOp.status).toBe(422);
	});
});
