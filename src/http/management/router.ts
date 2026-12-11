/**
 * `/api/v1/management` router (Issue #1462, spec `docs/domain/management.md`).
 *
 * Anonymous public CRUD + ordering + snapshot. No auth, no API key —
 * the CSRF same-origin contract from the shared boundary still applies
 * to browser writes (non-browser clients send `Origin:
 * https://rebuildup.dev`, which is evidence, not authentication).
 *
 * Status contract (spec §5): POST → 201 + Location, GET/PATCH/PUT →
 * 200, DELETE → 204. Every response — errors included — carries
 * `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`
 * (enforced by the boundary middleware in `hono.ts`).
 */

import { Hono } from 'hono';
import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { methodNotAllowed, parseQueryInput, readJsonBody, rejection } from '../core/validation.ts';
import {
	AGENT_AVAILABILITIES,
	GOAL_STATUSES,
	LIMITS,
	MANAGEMENT_BASE_PATH,
	MGMT_ERROR,
	MGMT_ERROR_STATUS,
	ManagementError,
	PROJECT_STATUSES,
	PROMPT_STATUSES,
	RESOURCE_KINDS,
	RUNTIME_AVAILABILITIES,
	type ResourceKind,
	SESSION_KINDS,
	SESSION_STATUSES,
} from './contract.ts';
import { OPENAPI_DOC } from './openapi.ts';
import type { OrderOp } from './order-math.ts';
import {
	mgmtRateLimitRead,
	mgmtRateLimitSnapshotAndRead,
	mgmtRateLimitWrite,
} from './rate-limit.ts';
import {
	type ApiRecord,
	type FieldFilter,
	apiRecordJson,
	checkDuplicateSession,
	createRecord,
	deleteRecord,
	getStoredOrder,
	getStoredRecord,
	listStoredOrders,
	listStoredRecords,
	parseOrderKey,
	patchOrder,
	putOrder,
	readSnapshot,
	resolveOrder,
	resolveOrders,
	sessionGoalRemovalCond,
	updateRecord,
	validateRefs,
} from './store.ts';
import {
	assertKnownKeys,
	parseCreateBody,
	parsePatchBody,
	parseResourceFields,
	parseRevision,
	parseUpdatedBy,
	scanForSecrets,
	uuidRef,
} from './validate.ts';

type Ctx = Context<{ Bindings: Env }>;

function errorResponse(c: Ctx, err: unknown): Response {
	if (err instanceof ManagementError) {
		return c.json(
			{ error: err.code, ...(err.details ?? {}), reason: err.message },
			err.status as ContentfulStatusCode,
		);
	}
	throw err;
}

function handle(fn: (c: Ctx) => Promise<Response>) {
	return async (c: Ctx): Promise<Response> => {
		try {
			return await fn(c);
		} catch (err) {
			return errorResponse(c, err);
		}
	};
}

/* ------------------------------------------------------------------ */
/* shared request helpers                                              */
/* ------------------------------------------------------------------ */

async function readBody(c: Ctx): Promise<unknown | Response> {
	const read = await readJsonBody(c, { maxBytes: LIMITS.bodyBytes });
	if (!read.ok) return rejection(c, read.failure);
	return read.value;
}

const UUID_PATH = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function pathId(c: Ctx): string {
	const id = c.req.param('id') ?? '';
	if (!UUID_PATH.test(id)) {
		throw new ManagementError(MGMT_ERROR.notFound, 'record not found');
	}
	return id.toLowerCase();
}

function encodeCursor(id: string): string {
	return btoa(id).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeCursor(raw: string): string {
	try {
		const padded =
			raw.replaceAll('-', '+').replaceAll('_', '/') + '=='.slice(0, (4 - (raw.length % 4)) % 4);
		const decoded = atob(padded);
		return uuidRef(decoded, 'cursor');
	} catch {
		throw new ManagementError(MGMT_ERROR.invalidQuery, 'cursor is invalid');
	}
}

/* ------------------------------------------------------------------ */
/* list filters (spec §5)                                              */
/* ------------------------------------------------------------------ */

type FilterBuilder = (value: string) => FieldFilter;

function idFilter(field: string, jsonPath: string): FilterBuilder {
	return (value) => ({
		sql: `json_extract(data, '${jsonPath}') = ?`,
		params: [uuidRef(value, field)],
	});
}

function enumFilter(field: string, jsonPath: string, allowed: readonly string[]): FilterBuilder {
	return (value) => {
		if (!(allowed as readonly string[]).includes(value)) {
			throw new ManagementError(MGMT_ERROR.invalidQuery, `${field} is invalid`);
		}
		return { sql: `json_extract(data, '${jsonPath}') = ?`, params: [value] };
	};
}

function clientFilter(value: string): FieldFilter {
	if (value.length === 0 || new TextEncoder().encode(value).length > LIMITS.nameBytes) {
		throw new ManagementError(MGMT_ERROR.invalidQuery, 'client is invalid');
	}
	return { sql: "json_extract(data, '$.client') = ?", params: [value] };
}

/** sessions.goal_id = "goal_ids array contains X" (not a scalar field). */
function sessionGoalFilter(value: string): FieldFilter {
	return {
		sql: "EXISTS (SELECT 1 FROM json_each(data, '$.goal_ids') je WHERE je.value = ?)",
		params: [uuidRef(value, 'goal_id')],
	};
}

const FILTERS: Record<ResourceKind, Record<string, FilterBuilder>> = {
	projects: {
		status: enumFilter('status', '$.status', PROJECT_STATUSES),
	},
	goals: {
		project_id: idFilter('project_id', '$.project_id'),
		status: enumFilter('status', '$.status', GOAL_STATUSES),
	},
	sessions: {
		project_id: idFilter('project_id', '$.project_id'),
		goal_id: sessionGoalFilter,
		kind: enumFilter('kind', '$.kind', SESSION_KINDS),
		client: clientFilter,
		status: enumFilter('status', '$.status', SESSION_STATUSES),
	},
	prompts: {
		session_id: idFilter('session_id', '$.session_id'),
		goal_id: idFilter('goal_id', '$.goal_id'),
		status: enumFilter('status', '$.status', PROMPT_STATUSES),
	},
	agents: {
		availability: enumFilter('availability', '$.availability', AGENT_AVAILABILITIES),
	},
	runtimes: {
		availability: enumFilter('availability', '$.availability', RUNTIME_AVAILABILITIES),
	},
};

function parseLimit(raw: string | undefined): number {
	if (raw === undefined) return LIMITS.listDefaultLimit;
	if (!/^\d+$/.test(raw)) {
		throw new ManagementError(MGMT_ERROR.invalidQuery, 'limit must be an integer');
	}
	const value = Number(raw);
	if (value < 1 || value > LIMITS.listMaxLimit) {
		throw new ManagementError(
			MGMT_ERROR.invalidQuery,
			`limit must be between 1 and ${LIMITS.listMaxLimit}`,
		);
	}
	return value;
}

/* ------------------------------------------------------------------ */
/* record handlers                                                     */
/* ------------------------------------------------------------------ */

function handleList(kind: ResourceKind) {
	return handle(async (c) => {
		const allowed = ['limit', 'cursor', ...Object.keys(FILTERS[kind])];
		const query = parseQueryInput(c, allowed, { code: 'invalid_query' });
		if (!query.ok) return rejection(c, query.failure);
		// Reject unknown query parameters (spec §5: 未知query拒否).
		const url = new URL(c.req.url);
		for (const key of url.searchParams.keys()) {
			if (!allowed.includes(key)) {
				throw new ManagementError(MGMT_ERROR.invalidQuery, `unknown query parameter: ${key}`);
			}
		}
		const values = query.value;
		const limit = parseLimit(values.limit);
		const cursor = values.cursor !== undefined ? decodeCursor(values.cursor) : null;
		const filters: FieldFilter[] = [];
		for (const [name, builder] of Object.entries(FILTERS[kind])) {
			const raw = values[name];
			if (raw !== undefined) filters.push(builder(raw));
		}
		const { items, next_cursor: nextCursor } = await listStoredRecords(c.env.DB, kind, {
			limit,
			cursor,
			filters,
		});
		return c.json({
			items: items.map((record) => apiRecordJsonFromStored(record)),
			next_cursor: nextCursor === null ? null : encodeCursor(nextCursor),
		});
	});
}

function apiRecordJsonFromStored(record: Parameters<typeof apiRecordJson>[0]): ApiRecord {
	return apiRecordJson(record);
}

function handleCreate(kind: ResourceKind) {
	return handle(async (c) => {
		const body = await readBody(c);
		if (body instanceof Response) return body;
		const input = parseCreateBody(kind, body);
		const record = await createRecord(c.env.DB, kind, input.fields, input.updatedBy);
		c.header('Location', `${MANAGEMENT_BASE_PATH}/${kind}/${record.id}`);
		return c.json(record, 201);
	});
}

function handleGet(kind: ResourceKind) {
	return handle(async (c) => {
		const id = pathId(c);
		const record = await getStoredRecord(c.env.DB, kind, id);
		if (!record) throw new ManagementError(MGMT_ERROR.notFound, 'record not found');
		return c.json(apiRecordJson(record));
	});
}

/** Fields whose update can make an `observed_at` go backwards. */
const OBSERVED_KINDS: ReadonlySet<ResourceKind> = new Set(['sessions', 'agents', 'runtimes']);

function handlePatch(kind: ResourceKind) {
	return handle(async (c) => {
		const id = pathId(c);
		const body = await readBody(c);
		if (body instanceof Response) return body;
		const input = parsePatchBody(kind, body);
		const db = c.env.DB;

		const stored = await getStoredRecord(db, kind, id);
		if (!stored) throw new ManagementError(MGMT_ERROR.notFound, 'record not found');
		if (stored.revision !== input.revision) {
			throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
		}

		// sent prompt lock (spec §3): a sent prompt accepts no field
		// changes at all — not even a no-op patch with a fresh revision.
		if (kind === 'prompts' && stored.data.status === 'sent') {
			if (Object.keys(input.patch).length > 0) {
				throw new ManagementError(MGMT_ERROR.invalidValue, 'a sent prompt cannot be modified');
			}
			return c.json(apiRecordJson(stored));
		}

		// Stale observation (spec §3): an observed_at PATCH may not move
		// the observation backwards.
		if (OBSERVED_KINDS.has(kind) && 'observed_at' in input.patch) {
			const next = input.patch.observed_at;
			const prev = stored.data.observed_at;
			if (typeof next === 'string' && typeof prev === 'string') {
				const nextMs = Date.parse(next);
				const prevMs = Date.parse(prev);
				if (Number.isFinite(nextMs) && Number.isFinite(prevMs) && nextMs < prevMs) {
					throw new ManagementError(
						MGMT_ERROR.staleObservation,
						'observed_at is older than the stored observation',
					);
				}
			}
		}

		const merged = { ...stored.data, ...input.patch };
		const canonical = parseResourceFields(kind, merged) as Record<string, unknown>;
		await validateRefs(db, kind, canonical, id);
		if (kind === 'sessions') {
			await checkDuplicateSession(db, canonical, id);
		}

		// session.goal_ids shrink must not orphan prompt.goal_id refs.
		const extraConds = [];
		if (kind === 'sessions' && Array.isArray(input.patch.goal_ids)) {
			const before = new Set((stored.data.goal_ids as string[] | undefined) ?? []);
			const after = new Set(canonical.goal_ids as string[]);
			const removed = [...before].filter((goalId) => !after.has(goalId));
			if (removed.length > 0) {
				const cond = sessionGoalRemovalCond(id, removed);
				if (cond) extraConds.push(cond);
				// Read-phase check for the precise error code.
				const row = await db
					.prepare(
						`SELECT COUNT(*) AS n FROM management_records WHERE kind = 'prompts' AND json_extract(data, '$.session_id') = ? AND json_extract(data, '$.goal_id') IN (SELECT value FROM json_each(?))`,
					)
					.bind(id, JSON.stringify(removed))
					.first<{ n: number }>();
				if ((row?.n ?? 0) > 0) {
					throw new ManagementError(
						MGMT_ERROR.invalidReference,
						'goal_ids change would break prompt references',
					);
				}
			}
		}

		const record = await updateRecord(db, {
			kind,
			id,
			data: canonical,
			expectedRevision: input.revision,
			updatedBy: input.updatedBy,
			extraConds,
			recheck: async () => {
				try {
					await validateRefs(db, kind, canonical, id);
				} catch (err) {
					return err instanceof ManagementError ? err : null;
				}
				const current = await getStoredRecord(db, kind, id);
				if (!current) return new ManagementError(MGMT_ERROR.notFound, 'record not found');
				if (current.revision !== input.revision) {
					return new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
				}
				return null;
			},
		});
		return c.json(record);
	});
}

function handleDelete(kind: ResourceKind) {
	return handle(async (c) => {
		const id = pathId(c);
		// DELETE carries no body: revision in If-Match, actor in
		// X-Updated-By (spec §5).
		const ifMatch = c.req.header('if-match');
		if (ifMatch === undefined) {
			throw new ManagementError(MGMT_ERROR.invalidBody, 'If-Match header is required');
		}
		const revision = parseRevision({
			revision: Number(ifMatch.replace(/^"|"$/g, '')),
		});
		const updatedByHeader = c.req.header('x-updated-by');
		if (updatedByHeader === undefined) {
			throw new ManagementError(MGMT_ERROR.invalidBody, 'X-Updated-By header is required');
		}
		const updatedBy = parseUpdatedBy({ updated_by: updatedByHeader });
		const db = c.env.DB;
		await deleteRecord(db, {
			kind,
			id,
			expectedRevision: revision,
			updatedBy,
			recheck: async () => {
				const current = await getStoredRecord(db, kind, id);
				if (!current) return new ManagementError(MGMT_ERROR.notFound, 'record not found');
				if (current.revision !== revision) {
					return new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
				}
				return null;
			},
		});
		return c.body(null, 204);
	});
}

/* ------------------------------------------------------------------ */
/* order handlers                                                      */
/* ------------------------------------------------------------------ */

function orderKey(c: Ctx): ReturnType<typeof parseOrderKey> {
	// The collection key is a single percent-decoded path segment
	// (Hono decodes %3A before matching, verified by contract test).
	return parseOrderKey(c.req.param('id') ?? '');
}

async function readOrderBody(c: Ctx): Promise<unknown | Response> {
	return readBody(c);
}

function parseOrderRevisionAndActor(body: Record<string, unknown>): {
	revision: number;
	updatedBy: string;
} {
	// Field keys are validated per-route/per-op: PUT requires `items`,
	// PATCH delegates to parseOrderOp's closed key sets.
	return { revision: parseRevision(body), updatedBy: parseUpdatedBy(body) };
}

const handleOrdersList = handle(async (c) => {
	const query = parseQueryInput(c, ['limit', 'cursor'], { code: 'invalid_query' });
	if (!query.ok) return rejection(c, query.failure);
	const url = new URL(c.req.url);
	for (const key of url.searchParams.keys()) {
		if (key !== 'limit' && key !== 'cursor') {
			throw new ManagementError(MGMT_ERROR.invalidQuery, `unknown query parameter: ${key}`);
		}
	}
	const limit = parseLimit(query.value.limit);
	const cursor = query.value.cursor !== undefined ? decodeCursor(query.value.cursor) : null;
	const { items, next_cursor: nextCursor } = await listStoredOrders(c.env.DB, { limit, cursor });
	return c.json({
		items: resolveOrders(items),
		next_cursor: nextCursor === null ? null : encodeCursor(nextCursor),
	});
});

const handleOrderGet = handle(async (c) => {
	const collection = orderKey(c);
	const order = await getStoredOrder(c.env.DB, collection.key);
	if (!order) throw new ManagementError(MGMT_ERROR.notFound, 'order collection not found');
	return c.json(resolveOrder(order));
});

const handleOrderPut = handle(async (c) => {
	const collection = orderKey(c);
	const body = await readOrderBody(c);
	if (body instanceof Response) return body;
	if (!isPlainObject(body)) {
		throw new ManagementError(MGMT_ERROR.invalidBody, 'body must be an object');
	}
	scanForSecrets(body);
	assertKnownKeys(body, ['items', 'revision', 'updated_by']);
	const { revision, updatedBy } = parseOrderRevisionAndActor(body);
	if (!Array.isArray(body.items)) {
		throw new ManagementError(MGMT_ERROR.invalidBody, 'items must be an array');
	}
	if (body.items.length > LIMITS.orderIds) {
		throw new ManagementError(
			MGMT_ERROR.invalidOrder,
			`items must have at most ${LIMITS.orderIds} elements`,
		);
	}
	const items = body.items.map((item, index) => uuidRef(item, `items[${index}]`));
	const order = await putOrder(c.env.DB, collection, items, revision, updatedBy);
	return c.json(order);
});

const handleOrderPatch = handle(async (c) => {
	const collection = orderKey(c);
	const body = await readOrderBody(c);
	if (body instanceof Response) return body;
	if (!isPlainObject(body)) {
		throw new ManagementError(MGMT_ERROR.invalidBody, 'body must be an object');
	}
	scanForSecrets(body);
	assertKnownKeys(body, [
		'op',
		'id',
		'before',
		'after',
		'position',
		'ids',
		'revision',
		'updated_by',
	]);
	const { revision, updatedBy } = parseOrderRevisionAndActor(body);
	const op = parseOrderOp(body);
	const order = await patchOrder(c.env.DB, collection, op, revision, updatedBy);
	return c.json(order);
});

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const ANCHOR_KEYS = ['before', 'after', 'position'] as const;

function parseAnchors(body: Record<string, unknown>): {
	before?: string;
	after?: string;
	position?: 'first' | 'last';
} {
	const present = ANCHOR_KEYS.filter((key) => body[key] !== undefined);
	if (present.length !== 1) {
		throw new ManagementError(
			MGMT_ERROR.invalidOrder,
			'exactly one of before, after or position is required',
		);
	}
	const key = present[0];
	if (key === 'position') return { position: parsePosition(body.position) };
	return { [key]: uuidRef(body[key], key) };
}

function parseOrderOp(body: Record<string, unknown>): OrderOp {
	const kind = body.op;
	if (typeof kind !== 'string') {
		throw new ManagementError(MGMT_ERROR.invalidBody, 'op is required');
	}
	switch (kind) {
		case 'move':
			assertKnownKeys(body, ['op', 'id', ...ANCHOR_KEYS, 'revision', 'updated_by']);
			return { op: 'move', payload: { id: uuidRef(body.id, 'id'), ...parseAnchors(body) } };
		case 'swap': {
			assertKnownKeys(body, ['op', 'ids', 'revision', 'updated_by']);
			if (!Array.isArray(body.ids) || body.ids.length !== 2) {
				throw new ManagementError(MGMT_ERROR.invalidOrder, 'swap requires ids[2]');
			}
			return {
				op: 'swap',
				payload: {
					ids: [uuidRef(body.ids[0], 'ids[0]'), uuidRef(body.ids[1], 'ids[1]')],
				},
			};
		}
		case 'insert':
			assertKnownKeys(body, ['op', 'id', ...ANCHOR_KEYS, 'revision', 'updated_by']);
			return { op: 'insert', payload: { id: uuidRef(body.id, 'id'), ...parseAnchors(body) } };
		case 'remove':
			assertKnownKeys(body, ['op', 'id', 'revision', 'updated_by']);
			return { op: 'remove', payload: { id: uuidRef(body.id, 'id') } };
		default:
			throw new ManagementError(MGMT_ERROR.invalidOrder, `unknown op: ${kind}`);
	}
}

function parsePosition(value: unknown): 'first' | 'last' {
	if (value !== 'first' && value !== 'last') {
		throw new ManagementError(MGMT_ERROR.invalidOrder, 'position must be first or last');
	}
	return value;
}

/* ------------------------------------------------------------------ */
/* router                                                              */
/* ------------------------------------------------------------------ */

export const managementRouter = new Hono<{ Bindings: Env }>();

managementRouter.get('/openapi.json', mgmtRateLimitRead, (c) => c.json(OPENAPI_DOC));

managementRouter.get('/snapshot', mgmtRateLimitSnapshotAndRead, async (c) => {
	try {
		return c.json(await readSnapshot(c.env.DB));
	} catch (err) {
		return errorResponse(c, err);
	}
});

managementRouter.get('/orders', mgmtRateLimitRead, handleOrdersList);
managementRouter.put('/orders/:id', mgmtRateLimitWrite, handleOrderPut);
managementRouter.patch('/orders/:id', mgmtRateLimitWrite, handleOrderPatch);
managementRouter.get('/orders/:id', mgmtRateLimitRead, handleOrderGet);
managementRouter.all('/orders', methodNotAllowed(['GET']));
managementRouter.all('/orders/:id', methodNotAllowed(['GET', 'PUT', 'PATCH']));

for (const kind of RESOURCE_KINDS) {
	managementRouter.get(`/${kind}`, mgmtRateLimitRead, handleList(kind));
	managementRouter.post(`/${kind}`, mgmtRateLimitWrite, handleCreate(kind));
	managementRouter.get(`/${kind}/:id`, mgmtRateLimitRead, handleGet(kind));
	managementRouter.patch(`/${kind}/:id`, mgmtRateLimitWrite, handlePatch(kind));
	managementRouter.delete(`/${kind}/:id`, mgmtRateLimitWrite, handleDelete(kind));
	managementRouter.all(`/${kind}`, methodNotAllowed(['GET', 'POST']));
	managementRouter.all(`/${kind}/:id`, methodNotAllowed(['GET', 'PATCH', 'DELETE']));
}

managementRouter.all('*', (c) =>
	c.json(
		{ error: MGMT_ERROR.notFound, reason: 'not found' },
		MGMT_ERROR_STATUS[MGMT_ERROR.notFound] as ContentfulStatusCode,
	),
);
