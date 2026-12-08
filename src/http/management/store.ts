/**
 * D1 persistence for `/api/v1/management` (Issue #1462, spec §6).
 *
 * Atomicity model
 * ---------------
 * D1 `batch()` is a transaction: every statement commits or none do.
 * Conditional writes (`UPDATE ... WHERE revision = ?`) alone cannot
 * express "abort the whole batch when a precondition fails" — a
 * zero-row UPDATE is not an error. So every mutating operation is a
 * batch of the shape:
 *
 *   1. `INSERT INTO management_tx_guard SELECT ... WHERE NOT (<all
 *      preconditions>)` — the table's `CHECK(0)` makes any attempted
 *      insert abort the transaction. Precondition SQL is ANDed
 *      `EXISTS` / `NOT EXISTS` / quota comparisons evaluated against
 *      the pre-write state.
 *   2. Unconditional writes that are only reachable when the guard
 *      passed.
 *
 * Read-then-write is still used for validation and for computing the
 * next state (new id arrays, merged records), but no write trusts the
 * read: the guard re-checks revision, references and quota inside the
 * transaction. A lost race surfaces as a batch error, which `commit()`
 * converts into the documented conflict code by re-running the read
 * phase.
 *
 * Nothing here logs request bodies, URLs or field values (spec §6).
 */

import { LIMITS, MGMT_ERROR, ManagementError, type ResourceKind } from './contract.ts';
import { type OrderOp, applyOrderOp, sameOrder, validatePutItems } from './order-math.ts';

const encoder = new TextEncoder();
function bytes(value: string): number {
	return encoder.encode(value).length;
}

/* ------------------------------------------------------------------ */
/* shapes                                                              */
/* ------------------------------------------------------------------ */

/** Resource-specific fields exactly as stored in `data`. */
export type RecordData = Record<string, unknown>;

export interface StoredRecord {
	kind: ResourceKind;
	id: string;
	data: RecordData;
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
	size_bytes: number;
}

/** API-facing record: data fields + server metadata, `size_bytes` hidden. */
export interface ApiRecord {
	id: string;
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
	[key: string]: unknown;
}

export interface StoredOrder {
	collection: string;
	ids: string[];
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
	size_bytes: number;
}

export interface ApiOrder {
	collection: string;
	/** Member record ids in order — the order IS the id array (spec §4). */
	items: string[];
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
}

interface RecordRow {
	kind: string;
	id: string;
	data: string;
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
	size_bytes: number;
}

interface OrderRow {
	collection: string;
	ids: string;
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
	size_bytes: number;
}

function rowToStoredRecord(row: RecordRow): StoredRecord {
	return {
		kind: row.kind as ResourceKind,
		id: row.id,
		data: JSON.parse(row.data) as RecordData,
		revision: row.revision,
		created_at: row.created_at,
		updated_at: row.updated_at,
		updated_by: row.updated_by,
		size_bytes: row.size_bytes,
	};
}

function rowToStoredOrder(row: OrderRow): StoredOrder {
	return {
		collection: row.collection,
		ids: JSON.parse(row.ids) as string[],
		revision: row.revision,
		created_at: row.created_at,
		updated_at: row.updated_at,
		updated_by: row.updated_by,
		size_bytes: row.size_bytes,
	};
}

/** Canonical API record JSON — the shape `size_bytes` measures. */
export function apiRecordJson(record: StoredRecord): ApiRecord {
	return {
		...record.data,
		id: record.id,
		revision: record.revision,
		created_at: record.created_at,
		updated_at: record.updated_at,
		updated_by: record.updated_by,
	};
}

interface OrderState {
	collection: string;
	ids: string[];
	revision: number;
	created_at: string;
	updated_at: string;
	updated_by: string;
}

/** Canonical stored-order JSON — the shape order `size_bytes` measures. */
function orderStorageJson(order: OrderState): string {
	return JSON.stringify({
		collection: order.collection,
		ids: order.ids,
		revision: order.revision,
		created_at: order.created_at,
		updated_at: order.updated_at,
		updated_by: order.updated_by,
	});
}

function orderSizeBytes(order: OrderState): number {
	return bytes(orderStorageJson(order));
}

/* ------------------------------------------------------------------ */
/* guard SQL helpers                                                   */
/* ------------------------------------------------------------------ */

export interface Cond {
	sql: string;
	params: unknown[];
}

/**
 * The abort statement. `conds` are ANDed SQL fragments; each may carry
 * `?` placeholders filled from `params`. When every condition holds the
 * SELECT yields no row and the batch proceeds; when any fails the
 * CHECK(0) insert aborts the whole transaction.
 */
function buildGuard(db: D1Database, conds: Cond[]): D1PreparedStatement {
	const sql = `INSERT INTO management_tx_guard (reason) SELECT 'guard' WHERE NOT (${conds
		.map((c) => `(${c.sql})`)
		.join(' AND ')})`;
	return db.prepare(sql).bind(...conds.flatMap((c) => c.params));
}

/** Quota precondition fragment (spec §6 budgets). */
function quotaConds(deltaEntities: number, deltaBytes: number): Cond {
	return {
		sql: `(SELECT COUNT(*) FROM management_records) + (SELECT COUNT(*) FROM management_orders) + ? <= ${LIMITS.totalEntities} AND (SELECT COALESCE(SUM(size_bytes),0) FROM management_records) + (SELECT COALESCE(SUM(size_bytes),0) FROM management_orders) + ? <= ${LIMITS.totalBytes}`,
		params: [deltaEntities, deltaBytes],
	};
}

/**
 * Read-phase mirror of `quotaConds`, used by `commit()`'s recheck so a
 * guard abort caused by the quota — rather than by a reference or
 * revision race — maps to 503 `storage_limit_reached`, not 409.
 */
async function quotaExceeded(
	db: D1Database,
	deltaEntities: number,
	deltaBytes: number,
): Promise<boolean> {
	const row = await db
		.prepare(
			`SELECT ((SELECT COUNT(*) FROM management_records) + (SELECT COUNT(*) FROM management_orders) + ?) > ?
				OR ((SELECT COALESCE(SUM(size_bytes),0) FROM management_records) + (SELECT COALESCE(SUM(size_bytes),0) FROM management_orders) + ?) > ? AS over`,
		)
		.bind(deltaEntities, LIMITS.totalEntities, deltaBytes, LIMITS.totalBytes)
		.first<{ over: number }>();
	return (row?.over ?? 0) !== 0;
}

function refExistsCond(kind: ResourceKind, id: string, projectId?: string): Cond {
	return projectId
		? {
				sql:
					'EXISTS (SELECT 1 FROM management_records WHERE kind = ? AND id = ? ' +
					"AND json_extract(data, '$.project_id') = ?)",
				params: [kind, id, projectId],
			}
		: {
				sql: 'EXISTS (SELECT 1 FROM management_records WHERE kind = ? AND id = ?)',
				params: [kind, id],
			};
}

function orderRevisionCond(collection: string, revision: number): Cond {
	return {
		sql: 'EXISTS (SELECT 1 FROM management_orders WHERE collection = ? AND revision = ?)',
		params: [collection, revision],
	};
}

function orderAbsentCond(collection: string): Cond {
	return {
		sql: 'NOT EXISTS (SELECT 1 FROM management_orders WHERE collection = ?)',
		params: [collection],
	};
}

/**
 * "No `goals:*:agents` order outside the planned remove set contains
 * `agentId`", evaluated inside the write transaction. The delete plan
 * enumerates subset orders at read time; a goal created — and its
 * subset order populated — between that enumeration and this batch
 * would otherwise escape every revision pin and leave a dangling id.
 * The planned collections travel as one JSON bind through `json_each`,
 * so the guard stays at 2 binds for any number of subsets.
 */
function unplannedAgentSubsetCond(agentId: string, plannedCollections: readonly string[]): Cond {
	return {
		sql: `NOT EXISTS (SELECT 1 FROM management_orders o WHERE o.collection GLOB 'goals:*:agents' AND o.collection NOT IN (SELECT value FROM json_each(?)) AND EXISTS (SELECT 1 FROM json_each(o.ids) je WHERE je.value = ?))`,
		params: [JSON.stringify(plannedCollections), agentId],
	};
}

/**
 * "Every (collection, revision) pair still holds" as ONE guard
 * condition. An agent delete can touch more order collections than
 * D1's 100 bound parameters allow as individual `?` pairs, so the
 * pairs travel as a single JSON bind through `json_each`. Any
 * concurrent order write bumps that order's revision and aborts the
 * batch — this is what makes record delete + order cleanup atomic.
 */
function orderRevisionsCond(
	pairs: readonly { collection: string; revision: number }[],
): Cond | null {
	if (pairs.length === 0) return null;
	return {
		sql: `NOT EXISTS (SELECT 1 FROM json_each(?) je WHERE NOT EXISTS (SELECT 1 FROM management_orders o WHERE o.collection = json_extract(je.value, '$.c') AND o.revision = json_extract(je.value, '$.r')))`,
		params: [JSON.stringify(pairs.map((p) => ({ c: p.collection, r: p.revision })))],
	};
}

/* ------------------------------------------------------------------ */
/* reads                                                               */
/* ------------------------------------------------------------------ */

const RECORD_COLS = 'kind, id, data, revision, created_at, updated_at, updated_by, size_bytes';
const ORDER_COLS = 'collection, ids, revision, created_at, updated_at, updated_by, size_bytes';

export async function getStoredRecord(
	db: D1Database,
	kind: ResourceKind,
	id: string,
): Promise<StoredRecord | null> {
	const row = await db
		.prepare(`SELECT ${RECORD_COLS} FROM management_records WHERE kind = ? AND id = ?`)
		.bind(kind, id)
		.first<RecordRow>();
	return row ? rowToStoredRecord(row) : null;
}

export async function getStoredRecordsByIds(
	db: D1Database,
	kind: ResourceKind,
	ids: readonly string[],
): Promise<Map<string, StoredRecord>> {
	const map = new Map<string, StoredRecord>();
	if (ids.length === 0) return map;
	// The id list travels as ONE JSON bind parameter through
	// `json_each` — an `IN (?,?,…)` list would exceed D1's 100 bound
	// parameter budget for order-sized inputs (spec allows 256).
	const { results } = await db
		.prepare(
			`SELECT ${RECORD_COLS} FROM management_records WHERE kind = ? AND id IN (SELECT value FROM json_each(?))`,
		)
		.bind(kind, JSON.stringify(ids))
		.all<RecordRow>();
	for (const row of results) {
		const record = rowToStoredRecord(row);
		map.set(record.id, record);
	}
	return map;
}

export interface FieldFilter {
	/** Fixed SQL fragment built by the router from a closed template. */
	sql: string;
	params: unknown[];
}

export interface ListRecordsOptions {
	limit: number;
	/** Opaque cursor: the last id of the previous page (id-ascending). */
	cursor: string | null;
	filters: FieldFilter[];
}

export async function listStoredRecords(
	db: D1Database,
	kind: ResourceKind,
	options: ListRecordsOptions,
): Promise<{ items: StoredRecord[]; 'next_cursor': string | null }> {
	const conds = ['kind = ?'];
	const params: unknown[] = [kind];
	for (const filter of options.filters) {
		conds.push(`(${filter.sql})`);
		params.push(...filter.params);
	}
	if (options.cursor !== null) {
		conds.push('id > ?');
		params.push(options.cursor);
	}
	params.push(options.limit + 1);
	const { results } = await db
		.prepare(
			`SELECT ${RECORD_COLS} FROM management_records WHERE ${conds.join(' AND ')} ORDER BY id ASC LIMIT ?`,
		)
		.bind(...params)
		.all<RecordRow>();
	const page = results.slice(0, options.limit).map(rowToStoredRecord);
	const nextCursor = results.length > options.limit ? (page[page.length - 1]?.id ?? null) : null;
	return { items: page, 'next_cursor': nextCursor };
}

/* ------------------------------------------------------------------ */
/* orders                                                              */
/* ------------------------------------------------------------------ */

export async function getStoredOrder(
	db: D1Database,
	collection: string,
): Promise<StoredOrder | null> {
	const row = await db
		.prepare(`SELECT ${ORDER_COLS} FROM management_orders WHERE collection = ?`)
		.bind(collection)
		.first<OrderRow>();
	return row ? rowToStoredOrder(row) : null;
}

export async function listStoredOrders(
	db: D1Database,
	options: { limit: number; cursor: string | null },
): Promise<{ items: StoredOrder[]; 'next_cursor': string | null }> {
	const conds: string[] = [];
	const params: unknown[] = [];
	if (options.cursor !== null) {
		conds.push('collection > ?');
		params.push(options.cursor);
	}
	params.push(options.limit + 1);
	const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
	const { results } = await db
		.prepare(`SELECT ${ORDER_COLS} FROM management_orders ${where} ORDER BY collection ASC LIMIT ?`)
		.bind(...params)
		.all<OrderRow>();
	const page = results.slice(0, options.limit).map(rowToStoredOrder);
	const nextCursor =
		results.length > options.limit ? (page[page.length - 1]?.collection ?? null) : null;
	return { items: page, 'next_cursor': nextCursor };
}

/** All `goals:<id>:agents` subset orders (agent-delete cleanup). */
export async function listGoalAgentOrders(db: D1Database): Promise<StoredOrder[]> {
	const { results } = await db
		.prepare(
			`SELECT ${ORDER_COLS} FROM management_orders WHERE collection GLOB 'goals:*:agents' ORDER BY collection ASC`,
		)
		.all<OrderRow>();
	return results.map(rowToStoredOrder);
}

/* ------------------------------------------------------------------ */
/* batch commit                                                        */
/* ------------------------------------------------------------------ */

interface WritePlan {
	statements: D1PreparedStatement[];
	/** Re-run the read phase; returns the current ManagementError or null. */
	recheck: () => Promise<ManagementError | null>;
	/** Maps a uniqueness violation (sessions external_id) to its code. */
	onUnique?: () => Promise<ManagementError>;
}

async function commit(db: D1Database, plan: WritePlan): Promise<void> {
	try {
		await db.batch(plan.statements);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		if (/unique/i.test(message) && plan.onUnique) {
			throw await plan.onUnique();
		}
		if (/unique/i.test(message)) {
			throw new ManagementError(MGMT_ERROR.invalidValue, 'uniqueness constraint violated');
		}
		const recheckError = await plan.recheck();
		if (recheckError) throw recheckError;
		throw new ManagementError(MGMT_ERROR.revisionConflict, 'concurrent modification detected');
	}
}

/* ------------------------------------------------------------------ */
/* reference rules                                                     */
/* ------------------------------------------------------------------ */

function str(data: RecordData, key: string): string | null {
	const value = data[key];
	return typeof value === 'string' ? value : null;
}

function goalProjectId(goal: StoredRecord): string | null {
	return str(goal.data, 'project_id');
}

/**
 * "The reference chain rooted at `startId` never reaches `selfId`",
 * evaluated INSIDE the write transaction by a recursive CTE. This is
 * the atomic half of the cycle rules (spec §3): the read-phase walk
 * in `validateRefs` gives the precise error, but two concurrent
 * opposite-edge PATCHes can both pass a read-phase check — the guard
 * re-evaluates against the state the batch actually commits against.
 * `UNION` (not `ALL`) dedupes, so the walk terminates even on a
 * pre-existing cycle.
 */
function noCycleCond(
	kind: ResourceKind,
	linkField: 'parent_session_id' | 'supersedes',
	selfId: string,
	startId: string,
): Cond {
	return {
		sql: `NOT EXISTS (WITH RECURSIVE chain(id) AS (SELECT ? UNION SELECT json_extract(r.data, '$.${linkField}') FROM management_records r JOIN chain c ON r.id = c.id AND r.kind = ?) SELECT 1 FROM chain WHERE id = ?)`,
		params: [startId, kind, selfId],
	};
}

/**
 * Guard conditions asserting every reference in `data` still exists
 * and satisfies its rule (same project / session membership / acyclic
 * parent & supersedes links). Used for both create and update — the
 * merged record carries the full reference set either way. ANDed into
 * the abort guard so a concurrent delete of a referenced row — or a
 * concurrent write that would close a reference cycle — aborts the
 * batch.
 *
 * `selfId` is the id of the record being written; on create it is a
 * fresh UUID that cannot appear in any chain, so the cycle conditions
 * are trivially true.
 */
export function referenceConds(kind: ResourceKind, data: RecordData, selfId?: string): Cond[] {
	const conds: Cond[] = [];
	switch (kind) {
		case 'goals': {
			const projectId = str(data, 'project_id');
			if (projectId) conds.push(refExistsCond('projects', projectId));
			break;
		}
		case 'sessions': {
			const projectId = str(data, 'project_id');
			if (projectId) conds.push(refExistsCond('projects', projectId));
			const goalIds = (data.goal_ids as string[] | undefined) ?? [];
			if (goalIds.length > 0) {
				// All goal_ids must exist as goals of the same project.
				// One `json_each` bind keeps this under D1's 100 bound
				// parameter limit for the maximum 64-id array.
				conds.push(
					projectId
						? {
								sql: `NOT EXISTS (SELECT 1 FROM json_each(?) je WHERE NOT EXISTS (SELECT 1 FROM management_records g WHERE g.kind = 'goals' AND g.id = je.value AND json_extract(g.data, '$.project_id') = ?))`,
								params: [JSON.stringify(goalIds), projectId],
							}
						: {
								sql: `NOT EXISTS (SELECT 1 FROM json_each(?) je WHERE NOT EXISTS (SELECT 1 FROM management_records g WHERE g.kind = 'goals' AND g.id = je.value))`,
								params: [JSON.stringify(goalIds)],
							},
				);
			}
			const parentId = str(data, 'parent_session_id');
			if (parentId && projectId) {
				conds.push(refExistsCond('sessions', parentId, projectId));
				if (selfId) {
					conds.push(noCycleCond('sessions', 'parent_session_id', selfId, parentId));
				}
			}
			const runtimeId = str(data, 'runtime_id');
			if (runtimeId) conds.push(refExistsCond('runtimes', runtimeId));
			break;
		}
		case 'prompts': {
			const sessionId = str(data, 'session_id');
			if (sessionId) conds.push(refExistsCond('sessions', sessionId));
			const goalId = str(data, 'goal_id');
			if (goalId && sessionId) {
				conds.push({
					sql:
						"EXISTS (SELECT 1 FROM management_records s WHERE s.kind = 'sessions' AND s.id = ? " +
						"AND EXISTS (SELECT 1 FROM json_each(s.data, '$.goal_ids') je WHERE je.value = ?))",
					params: [sessionId, goalId],
				});
			}
			const supersedes = str(data, 'supersedes');
			if (supersedes && sessionId) {
				conds.push({
					sql:
						"EXISTS (SELECT 1 FROM management_records WHERE kind = 'prompts' AND id = ? " +
						"AND json_extract(data, '$.session_id') = ?)",
					params: [supersedes, sessionId],
				});
				if (selfId) {
					conds.push(noCycleCond('prompts', 'supersedes', selfId, supersedes));
				}
			}
			break;
		}
		default:
			break;
	}
	return conds;
}

/**
 * "No prompt of session `sessionId` references any goal in
 * `removedGoalIds`" — the guard half of "session.goal_ids changes must
 * not break existing prompt references" (spec §3).
 */
export function sessionGoalRemovalCond(sessionId: string, removedGoalIds: string[]): Cond | null {
	if (removedGoalIds.length === 0) return null;
	// `json_each` keeps this at 2 binds for any removal set size.
	return {
		sql:
			`NOT EXISTS (SELECT 1 FROM management_records p WHERE p.kind = 'prompts' ` +
			`AND json_extract(p.data, '$.session_id') = ? ` +
			`AND json_extract(p.data, '$.goal_id') IN (SELECT value FROM json_each(?)))`,
		params: [sessionId, JSON.stringify(removedGoalIds)],
	};
}

/**
 * Read-phase reference validation for create/update. Throws
 * ManagementError with the documented code.
 */
export async function validateRefs(
	db: D1Database,
	kind: ResourceKind,
	data: RecordData,
	selfId?: string,
): Promise<void> {
	switch (kind) {
		case 'goals': {
			const projectId = str(data, 'project_id');
			if (!projectId || !(await getStoredRecord(db, 'projects', projectId))) {
				throw new ManagementError(MGMT_ERROR.invalidReference, 'project_id does not exist');
			}
			break;
		}
		case 'sessions': {
			const projectId = str(data, 'project_id');
			if (!projectId || !(await getStoredRecord(db, 'projects', projectId))) {
				throw new ManagementError(MGMT_ERROR.invalidReference, 'project_id does not exist');
			}
			const goalIds = (data.goal_ids as string[] | undefined) ?? [];
			const goals = await getStoredRecordsByIds(db, 'goals', goalIds);
			for (const goalId of goalIds) {
				const goal = goals.get(goalId);
				if (!goal || goalProjectId(goal) !== projectId) {
					throw new ManagementError(
						MGMT_ERROR.invalidReference,
						'goal_ids must reference goals in the same project',
					);
				}
			}
			const parentId = str(data, 'parent_session_id');
			if (parentId) {
				const parent = await getStoredRecord(db, 'sessions', parentId);
				if (!parent || str(parent.data, 'project_id') !== projectId) {
					throw new ManagementError(
						MGMT_ERROR.invalidReference,
						'parent_session_id must reference a session in the same project',
					);
				}
				// Cycle check: walking the new parent's ancestor chain
				// must never reach this session (only relevant on
				// update; on create the id is fresh and cannot appear).
				if (selfId) {
					let cursor: StoredRecord | null = parent;
					const seen = new Set<string>([parentId]);
					while (cursor) {
						if (cursor.id === selfId) {
							throw new ManagementError(
								MGMT_ERROR.invalidReference,
								'parent_session_id would create a cycle',
							);
						}
						const nextId = str(cursor.data, 'parent_session_id');
						if (!nextId || seen.has(nextId)) break;
						seen.add(nextId);
						cursor = await getStoredRecord(db, 'sessions', nextId);
					}
				}
			}
			const runtimeId = str(data, 'runtime_id');
			if (runtimeId && !(await getStoredRecord(db, 'runtimes', runtimeId))) {
				throw new ManagementError(MGMT_ERROR.invalidReference, 'runtime_id does not exist');
			}
			break;
		}
		case 'prompts': {
			const sessionId = str(data, 'session_id');
			const session = sessionId ? await getStoredRecord(db, 'sessions', sessionId) : null;
			if (!session) {
				throw new ManagementError(MGMT_ERROR.invalidReference, 'session_id does not exist');
			}
			const goalId = str(data, 'goal_id');
			if (goalId) {
				const sessionGoalIds = (session.data.goal_ids as string[] | undefined) ?? [];
				if (!sessionGoalIds.includes(goalId)) {
					throw new ManagementError(
						MGMT_ERROR.invalidReference,
						'goal_id must be one of the session goal_ids',
					);
				}
			}
			const supersedes = str(data, 'supersedes');
			if (supersedes) {
				const prev = await getStoredRecord(db, 'prompts', supersedes);
				if (!prev || str(prev.data, 'session_id') !== sessionId) {
					throw new ManagementError(
						MGMT_ERROR.invalidReference,
						'supersedes must reference a prompt in the same session',
					);
				}
				// Cycle check: the superseded prompt's own supersedes
				// chain must never reach this prompt (update only).
				if (selfId) {
					let cursorId: string | null = supersedes;
					const seen = new Set<string>();
					while (cursorId && !seen.has(cursorId)) {
						if (cursorId === selfId) {
							throw new ManagementError(
								MGMT_ERROR.invalidReference,
								'supersedes would create a cycle',
							);
						}
						seen.add(cursorId);
						const cursor = await getStoredRecord(db, 'prompts', cursorId);
						if (!cursor || str(cursor.data, 'session_id') !== sessionId) break;
						cursorId = str(cursor.data, 'supersedes');
					}
				}
			}
			break;
		}
		default:
			break;
	}
}

/* ------------------------------------------------------------------ */
/* record create / update / delete                                     */
/* ------------------------------------------------------------------ */

function nowIso(): string {
	return new Date().toISOString();
}

function newId(): string {
	return crypto.randomUUID();
}

interface OrderAppend {
	collection: string;
	existing: StoredOrder;
	recordId: string;
}

interface OrderCreate {
	collection: string;
	/** Pre-seeded member ids (defensive path only). */
	seedIds?: string[];
}

interface OrderRemove {
	collection: string;
	existing: StoredOrder;
	recordId: string;
}

interface OrderDelete {
	collection: string;
	existing: StoredOrder;
}

/** Order side-effects planned for a create (spec §4 membership rules). */
async function planCreateOrders(
	db: D1Database,
	kind: ResourceKind,
	id: string,
	data: RecordData,
): Promise<{ appends: OrderAppend[]; creates: OrderCreate[] }> {
	const appends: OrderAppend[] = [];
	const creates: OrderCreate[] = [];
	switch (kind) {
		case 'projects': {
			const existing = await getStoredOrder(db, 'projects');
			if (existing) {
				appends.push({ collection: 'projects', existing, recordId: id });
			} else {
				creates.push({ collection: 'projects', seedIds: [id] });
			}
			creates.push({ collection: `projects:${id}:goals` });
			break;
		}
		case 'goals': {
			const projectId = str(data, 'project_id');
			if (projectId) {
				const collection = `projects:${projectId}:goals`;
				const existing = await getStoredOrder(db, collection);
				if (existing) {
					appends.push({ collection, existing, recordId: id });
				} else {
					// Defensive: the collection is created with the
					// project, but materialise it (seeded with this
					// goal) rather than dropping the membership.
					creates.push({ collection, seedIds: [id] });
				}
			}
			creates.push({ collection: `goals:${id}:agents` });
			break;
		}
		case 'agents': {
			const existing = await getStoredOrder(db, 'agents');
			if (existing) {
				appends.push({ collection: 'agents', existing, recordId: id });
			} else {
				creates.push({ collection: 'agents', seedIds: [id] });
			}
			break;
		}
		default:
			break;
	}
	return { appends, creates };
}

export async function createRecord(
	db: D1Database,
	kind: ResourceKind,
	fields: RecordData,
	updatedBy: string,
): Promise<ApiRecord> {
	const data: RecordData = { ...fields };
	const id = newId();
	const now = nowIso();

	await validateRefs(db, kind, data, id);

	const record: StoredRecord = {
		kind,
		id,
		data,
		revision: 1,
		created_at: now,
		updated_at: now,
		updated_by: updatedBy,
		size_bytes: 0,
	};
	record.size_bytes = bytes(JSON.stringify(apiRecordJson(record)));
	if (record.size_bytes > LIMITS.recordBytes) {
		throw new ManagementError(
			MGMT_ERROR.invalidValue,
			`record exceeds ${LIMITS.recordBytes} bytes`,
		);
	}

	const { appends, creates } = await planCreateOrders(db, kind, id, data);

	// Quota delta: +1 record entity, +N brand-new order rows; byte
	// delta is the record plus each order's new size minus the size it
	// replaces — computed exactly.
	const deltaEntities = 1 + creates.length;
	let deltaBytes = record.size_bytes;
	const orderWrites: D1PreparedStatement[] = [];
	const orderConds: Cond[] = [];

	for (const append of appends) {
		const newIds = [...append.existing.ids, append.recordId];
		const newOrder: OrderState = {
			collection: append.collection,
			ids: newIds,
			revision: append.existing.revision + 1,
			created_at: append.existing.created_at,
			updated_at: now,
			updated_by: updatedBy,
		};
		const newSize = orderSizeBytes(newOrder);
		deltaBytes += newSize - append.existing.size_bytes;
		orderWrites.push(
			db
				.prepare(
					'UPDATE management_orders SET ids = ?, revision = ?, updated_at = ?, updated_by = ?, size_bytes = ? ' +
						'WHERE collection = ?',
				)
				.bind(
					JSON.stringify(newIds),
					newOrder.revision,
					now,
					updatedBy,
					newSize,
					append.collection,
				),
		);
		orderConds.push(orderRevisionCond(append.collection, append.existing.revision));
	}

	for (const create of creates) {
		const ids = create.seedIds ?? [];
		const order: OrderState = {
			collection: create.collection,
			ids,
			revision: 1,
			created_at: now,
			updated_at: now,
			updated_by: updatedBy,
		};
		deltaBytes += orderSizeBytes(order);
		orderWrites.push(
			db
				.prepare(
					'INSERT INTO management_orders (collection, ids, revision, created_at, updated_at, updated_by, size_bytes) ' +
						'VALUES (?, ?, ?, ?, ?, ?, ?)',
				)
				.bind(
					create.collection,
					JSON.stringify(ids),
					1,
					now,
					now,
					updatedBy,
					orderSizeBytes(order),
				),
		);
		orderConds.push(orderAbsentCond(create.collection));
	}

	const conds: Cond[] = [...referenceConds(kind, data, id), ...orderConds];
	conds.push(quotaConds(deltaEntities, deltaBytes));

	const statements: D1PreparedStatement[] = [
		buildGuard(db, conds),
		db
			.prepare(
				'INSERT INTO management_records (kind, id, data, revision, created_at, updated_at, updated_by, size_bytes) ' +
					'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
			)
			.bind(kind, id, JSON.stringify(data), 1, now, now, updatedBy, record.size_bytes),
		...orderWrites,
	];

	const plan: WritePlan = {
		statements,
		recheck: async () => {
			try {
				await validateRefs(db, kind, data);
			} catch (err) {
				return err instanceof ManagementError ? err : null;
			}
			if (await quotaExceeded(db, deltaEntities, deltaBytes)) {
				return new ManagementError(MGMT_ERROR.storageLimitReached, 'quota exceeded');
			}
			return null;
		},
		onUnique: kind === 'sessions' ? () => duplicateSessionError(db, data) : undefined,
	};
	await commit(db, plan);
	return apiRecordJson(record);
}

/** sessions uniqueness lookup for the duplicate_session contract. */
async function duplicateSessionError(db: D1Database, data: RecordData): Promise<ManagementError> {
	const client = str(data, 'client');
	const runtimeId = str(data, 'runtime_id');
	const externalId = str(data, 'external_id');
	if (client && externalId) {
		const row = await db
			.prepare(
				"SELECT id FROM management_records WHERE kind = 'sessions' " +
					"AND json_extract(data, '$.client') = ? " +
					"AND IFNULL(json_extract(data, '$.runtime_id'), '') = ? " +
					"AND json_extract(data, '$.external_id') = ?",
			)
			.bind(client, runtimeId ?? '', externalId)
			.first<{ id: string }>();
		if (row) {
			return new ManagementError(MGMT_ERROR.duplicateSession, 'session already exists', {
				id: row.id,
			});
		}
	}
	return new ManagementError(MGMT_ERROR.invalidValue, 'uniqueness constraint violated');
}

/** Read-phase duplicate check for sessions (nice error before batch). */
export async function checkDuplicateSession(
	db: D1Database,
	data: RecordData,
	selfId?: string,
): Promise<void> {
	const client = str(data, 'client');
	const runtimeId = str(data, 'runtime_id');
	const externalId = str(data, 'external_id');
	if (!client || !externalId) return;
	const row = await db
		.prepare(
			"SELECT id FROM management_records WHERE kind = 'sessions' " +
				"AND json_extract(data, '$.client') = ? " +
				"AND IFNULL(json_extract(data, '$.runtime_id'), '') = ? " +
				"AND json_extract(data, '$.external_id') = ?",
		)
		.bind(client, runtimeId ?? '', externalId)
		.first<{ id: string }>();
	if (row && row.id !== selfId) {
		throw new ManagementError(MGMT_ERROR.duplicateSession, 'session already exists', {
			id: row.id,
		});
	}
}

/* -- update ------------------------------------------------------------ */

export interface UpdateInput {
	kind: ResourceKind;
	id: string;
	/** Merged, fully-validated data candidate (metadata excluded). */
	data: RecordData;
	expectedRevision: number;
	updatedBy: string;
	/** Extra guard conditions (e.g. goal-removal prompt check). */
	extraConds?: Cond[];
	/** Re-run read-phase validation; returns the current error or null. */
	recheck: () => Promise<ManagementError | null>;
}

export async function updateRecord(db: D1Database, input: UpdateInput): Promise<ApiRecord> {
	const existing = await getStoredRecord(db, input.kind, input.id);
	if (!existing) {
		throw new ManagementError(MGMT_ERROR.notFound, 'record not found');
	}
	if (existing.revision !== input.expectedRevision) {
		throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
	}

	const now = nowIso();
	const next: StoredRecord = {
		...existing,
		data: input.data,
		revision: existing.revision + 1,
		updated_at: now,
		updated_by: input.updatedBy,
		size_bytes: 0,
	};
	next.size_bytes = bytes(JSON.stringify(apiRecordJson(next)));
	if (next.size_bytes > LIMITS.recordBytes) {
		throw new ManagementError(
			MGMT_ERROR.invalidValue,
			`record exceeds ${LIMITS.recordBytes} bytes`,
		);
	}

	// No-op: identical data keeps revision and timestamps.
	if (JSON.stringify(existing.data) === JSON.stringify(input.data)) {
		return apiRecordJson(existing);
	}

	const conds: Cond[] = [
		{
			sql: 'EXISTS (SELECT 1 FROM management_records WHERE kind = ? AND id = ? AND revision = ?)',
			params: [input.kind, input.id, input.expectedRevision],
		},
		...referenceConds(input.kind, input.data, input.id),
		...(input.extraConds ?? []),
	];
	const quotaDeltaBytes = next.size_bytes - existing.size_bytes;
	conds.push(quotaConds(0, quotaDeltaBytes));

	const statements = [
		buildGuard(db, conds),
		db
			.prepare(
				'UPDATE management_records SET data = ?, revision = ?, updated_at = ?, updated_by = ?, size_bytes = ? ' +
					'WHERE kind = ? AND id = ?',
			)
			.bind(
				JSON.stringify(input.data),
				next.revision,
				now,
				input.updatedBy,
				next.size_bytes,
				input.kind,
				input.id,
			),
	];

	const plan: WritePlan = {
		statements,
		recheck: async () => {
			const error = await input.recheck();
			if (error) return error;
			if (await quotaExceeded(db, 0, quotaDeltaBytes)) {
				return new ManagementError(MGMT_ERROR.storageLimitReached, 'quota exceeded');
			}
			return null;
		},
		onUnique: input.kind === 'sessions' ? () => duplicateSessionError(db, input.data) : undefined,
	};
	await commit(db, plan);
	return apiRecordJson(next);
}

/* -- delete ------------------------------------------------------------ */

/** References that block a DELETE (spec §3 → 409 reference_in_use). */
function blockingRefsCond(kind: ResourceKind, id: string): Cond {
	switch (kind) {
		case 'projects':
			return {
				sql:
					"NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'goals' " +
					"AND json_extract(data, '$.project_id') = ?) " +
					"AND NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'sessions' " +
					"AND json_extract(data, '$.project_id') = ?)",
				params: [id, id],
			};
		case 'goals':
			return {
				sql:
					"NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'prompts' " +
					"AND json_extract(data, '$.goal_id') = ?) " +
					"AND NOT EXISTS (SELECT 1 FROM management_records s WHERE s.kind = 'sessions' " +
					"AND EXISTS (SELECT 1 FROM json_each(s.data, '$.goal_ids') je WHERE je.value = ?))",
				params: [id, id],
			};
		case 'sessions':
			return {
				sql:
					"NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'prompts' " +
					"AND json_extract(data, '$.session_id') = ?) " +
					"AND NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'sessions' " +
					"AND json_extract(data, '$.parent_session_id') = ?)",
				params: [id, id],
			};
		case 'prompts':
			return {
				sql:
					"NOT EXISTS (SELECT 1 FROM management_records WHERE kind = 'prompts' " +
					"AND json_extract(data, '$.supersedes') = ?)",
				params: [id],
			};
		default:
			// agents / runtimes are referenced only through order
			// membership, which is removed automatically (spec §3).
			return { sql: '1 = 1', params: [] };
	}
}

export interface DeleteInput {
	kind: ResourceKind;
	id: string;
	expectedRevision: number;
	updatedBy: string;
	recheck: () => Promise<ManagementError | null>;
}

export async function deleteRecord(db: D1Database, input: DeleteInput): Promise<void> {
	const existing = await getStoredRecord(db, input.kind, input.id);
	if (!existing) {
		throw new ManagementError(MGMT_ERROR.notFound, 'record not found');
	}
	if (existing.revision !== input.expectedRevision) {
		throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
	}
	if (await isReferenced(db, input.kind, input.id)) {
		throw new ManagementError(MGMT_ERROR.referenceInUse, 'record is still referenced');
	}

	const now = nowIso();
	const { removes, deletes, extraGuards } = await planDeleteOrders(
		db,
		input.kind,
		input.id,
		existing.data,
	);

	const conds: Cond[] = [
		{
			sql: 'EXISTS (SELECT 1 FROM management_records WHERE kind = ? AND id = ? AND revision = ?)',
			params: [input.kind, input.id, input.expectedRevision],
		},
		blockingRefsCond(input.kind, input.id),
	];
	const orderPairs = [
		...removes.map((r) => ({ collection: r.collection, revision: r.existing.revision })),
		...deletes.map((d) => ({ collection: d.collection, revision: d.existing.revision })),
		...extraGuards.map((g) => ({ collection: g.collection, revision: g.revision })),
	];
	const revisionsCond = orderRevisionsCond(orderPairs);
	if (revisionsCond) conds.push(revisionsCond);
	if (input.kind === 'agents') {
		// Completeness half of the subset cleanup: every subset order
		// that held this agent at plan time is in `removes`; any OTHER
		// subset still containing it at commit time aborts the batch.
		conds.push(
			unplannedAgentSubsetCond(
				input.id,
				removes.map((r) => r.collection),
			),
		);
	}
	// Deleting only shrinks the quota — no quota condition needed.

	const statements: D1PreparedStatement[] = [
		buildGuard(db, conds),
		db
			.prepare('DELETE FROM management_records WHERE kind = ? AND id = ?')
			.bind(input.kind, input.id),
		...removes.map((remove) => {
			const newIds = remove.existing.ids.filter((member) => member !== remove.recordId);
			const newSize = orderSizeBytes({
				collection: remove.collection,
				ids: newIds,
				revision: remove.existing.revision + 1,
				created_at: remove.existing.created_at,
				updated_at: now,
				updated_by: input.updatedBy,
			});
			return db
				.prepare(
					'UPDATE management_orders SET ids = ?, revision = ?, updated_at = ?, updated_by = ?, size_bytes = ? ' +
						'WHERE collection = ?',
				)
				.bind(
					JSON.stringify(newIds),
					remove.existing.revision + 1,
					now,
					input.updatedBy,
					newSize,
					remove.collection,
				);
		}),
		...deletes.map((del) =>
			db.prepare('DELETE FROM management_orders WHERE collection = ?').bind(del.collection),
		),
	];

	const plan: WritePlan = { statements, recheck: input.recheck };
	await commit(db, plan);
}

async function isReferenced(db: D1Database, kind: ResourceKind, id: string): Promise<boolean> {
	switch (kind) {
		case 'projects': {
			const goals = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'goals' AND json_extract(data, '$.project_id') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			const sessions = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'sessions' AND json_extract(data, '$.project_id') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			return (goals?.n ?? 0) > 0 || (sessions?.n ?? 0) > 0;
		}
		case 'goals': {
			const prompts = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'prompts' AND json_extract(data, '$.goal_id') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			const sessions = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records s WHERE s.kind = 'sessions' " +
						"AND EXISTS (SELECT 1 FROM json_each(s.data, '$.goal_ids') je WHERE je.value = ?)",
				)
				.bind(id)
				.first<{ n: number }>();
			return (prompts?.n ?? 0) > 0 || (sessions?.n ?? 0) > 0;
		}
		case 'sessions': {
			const prompts = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'prompts' AND json_extract(data, '$.session_id') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			const children = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'sessions' AND json_extract(data, '$.parent_session_id') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			return (prompts?.n ?? 0) > 0 || (children?.n ?? 0) > 0;
		}
		case 'prompts': {
			const successors = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM management_records WHERE kind = 'prompts' AND json_extract(data, '$.supersedes') = ?",
				)
				.bind(id)
				.first<{ n: number }>();
			return (successors?.n ?? 0) > 0;
		}
		default:
			return false;
	}
}

async function planDeleteOrders(
	db: D1Database,
	kind: ResourceKind,
	id: string,
	data: RecordData,
): Promise<{
	removes: OrderRemove[];
	deletes: OrderDelete[];
	/** Orders whose revision is pinned by the guard but not rewritten. */
	extraGuards: StoredOrder[];
}> {
	const removes: OrderRemove[] = [];
	const deletes: OrderDelete[] = [];
	const extraGuards: StoredOrder[] = [];
	const collect = async (collection: string) => {
		const existing = await getStoredOrder(db, collection);
		if (existing?.ids.includes(id)) {
			removes.push({ collection, existing, recordId: id });
		}
		return existing;
	};
	switch (kind) {
		case 'projects': {
			await collect('projects');
			const scoped = await getStoredOrder(db, `projects:${id}:goals`);
			if (scoped) deletes.push({ collection: scoped.collection, existing: scoped });
			break;
		}
		case 'goals': {
			const projectId = str(data, 'project_id');
			if (projectId) await collect(`projects:${projectId}:goals`);
			const scoped = await getStoredOrder(db, `goals:${id}:agents`);
			if (scoped) deletes.push({ collection: scoped.collection, existing: scoped });
			break;
		}
		case 'agents': {
			await collect('agents');
			const subsets = await listGoalAgentOrders(db);
			for (const order of subsets) {
				if (order.ids.includes(id)) {
					removes.push({ collection: order.collection, existing: order, recordId: id });
				} else {
					// A concurrent `insert`/`PUT` may add this agent to a
					// subset that does NOT contain it yet. Pinning every
					// subset's revision inside the transaction makes that
					// write abort this batch (and vice versa), so a
					// deleted agent can never remain as a dangling id.
					extraGuards.push(order);
				}
			}
			break;
		}
		default:
			break;
	}
	return { removes, deletes, extraGuards };
}

/* ------------------------------------------------------------------ */
/* order replace / patch (PUT / PATCH /orders/:id)                     */
/* ------------------------------------------------------------------ */

export type OrderCollectionKind =
	| { key: string; mode: 'full'; memberKind: ResourceKind }
	| { key: string; mode: 'subset'; memberKind: 'agents' };

const ORDER_KEY_UUID =
	/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * Parse a collection key (spec §4). The key arrives as ONE percent-
 * decoded path segment. Unknown shapes are `invalid_order`.
 */
export function parseOrderKey(key: string): OrderCollectionKind {
	if (key === 'projects') return { key, mode: 'full', memberKind: 'projects' };
	if (key === 'agents') return { key, mode: 'full', memberKind: 'agents' };
	const projectGoals = /^projects:(.+):goals$/.exec(key);
	if (projectGoals && ORDER_KEY_UUID.test(projectGoals[1])) {
		return { key, mode: 'full', memberKind: 'goals' };
	}
	const goalAgents = /^goals:(.+):agents$/.exec(key);
	if (goalAgents && ORDER_KEY_UUID.test(goalAgents[1])) {
		return { key, mode: 'subset', memberKind: 'agents' };
	}
	throw new ManagementError(MGMT_ERROR.invalidOrder, 'unknown order collection');
}

/**
 * Resolve an order to its API shape. `items` is the stored id array
 * verbatim — an order is independent ordering data (spec §4), so the
 * response never embeds record bodies and never hides a dangling id
 * behind a lookup filter. Record bodies stay available through the
 * resource endpoints and `/snapshot`.
 */
export function resolveOrder(order: StoredOrder): ApiOrder {
	return {
		collection: order.collection,
		items: [...order.ids],
		revision: order.revision,
		created_at: order.created_at,
		updated_at: order.updated_at,
		updated_by: order.updated_by,
	};
}

export function resolveOrders(orders: StoredOrder[]): ApiOrder[] {
	return orders.map(resolveOrder);
}

/**
 * CAS-guarded order write shared by PUT and PATCH. `newIds` is the
 * desired member list; membership/eligibility checks are the caller's.
 * A no-op (identical ids) returns the current order without writing —
 * but only after the revision check, so a stale revision still 409s
 * (spec §4).
 */
export async function writeOrderIds(
	db: D1Database,
	collection: OrderCollectionKind,
	newIds: string[],
	expectedRevision: number,
	updatedBy: string,
): Promise<ApiOrder> {
	const existing = await getStoredOrder(db, collection.key);
	if (!existing) {
		throw new ManagementError(MGMT_ERROR.notFound, 'order collection not found');
	}
	if (existing.revision !== expectedRevision) {
		throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
	}
	if (sameOrder(existing.ids, newIds)) {
		return resolveOrder(existing);
	}

	const now = nowIso();
	const newSize = orderSizeBytes({
		collection: collection.key,
		ids: newIds,
		revision: existing.revision + 1,
		created_at: existing.created_at,
		updated_at: now,
		updated_by: updatedBy,
	});
	const byteDelta = newSize - existing.size_bytes;

	// Every id must reference an existing member record — checked
	// inside the transaction via json_each over the candidate list.
	const memberCheck =
		'NOT EXISTS (SELECT 1 FROM json_each(?) je WHERE NOT EXISTS ' +
		'(SELECT 1 FROM management_records r WHERE r.kind = ? AND r.id = je.value))';
	const quota = quotaConds(0, byteDelta);
	const conds: Cond[] = [
		orderRevisionCond(collection.key, expectedRevision),
		{ sql: memberCheck, params: [JSON.stringify(newIds), collection.memberKind] },
		quota,
	];

	const statements = [
		buildGuard(db, conds),
		db
			.prepare(
				'UPDATE management_orders SET ids = ?, revision = ?, updated_at = ?, updated_by = ?, size_bytes = ? ' +
					'WHERE collection = ?',
			)
			.bind(JSON.stringify(newIds), existing.revision + 1, now, updatedBy, newSize, collection.key),
	];

	try {
		await db.batch(statements);
	} catch {
		const current = await getStoredOrder(db, collection.key);
		if (!current) throw new ManagementError(MGMT_ERROR.notFound, 'order collection not found');
		if (current.revision !== expectedRevision) {
			throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
		}
		const members = await getStoredRecordsByIds(db, collection.memberKind, newIds);
		if (members.size !== new Set(newIds).size) {
			throw new ManagementError(MGMT_ERROR.invalidOrder, 'items must reference existing records');
		}
		throw new ManagementError(MGMT_ERROR.storageLimitReached, 'quota exceeded');
	}
	const updated = await getStoredOrder(db, collection.key);
	if (!updated) {
		throw new ManagementError(MGMT_ERROR.temporarilyUnavailable, 'order write lost');
	}
	return resolveOrder(updated);
}

/** PUT semantics: full permutation for `full`, any set for `subset`. */
export async function putOrder(
	db: D1Database,
	collection: OrderCollectionKind,
	items: string[],
	expectedRevision: number,
	updatedBy: string,
): Promise<ApiOrder> {
	const existing = await getStoredOrder(db, collection.key);
	if (!existing) {
		throw new ManagementError(MGMT_ERROR.notFound, 'order collection not found');
	}
	const newIds = validatePutItems(existing.ids, items, collection.mode);
	return writeOrderIds(db, collection, newIds, expectedRevision, updatedBy);
}

/** PATCH semantics: one op per request (spec §4 table). */
export async function patchOrder(
	db: D1Database,
	collection: OrderCollectionKind,
	op: OrderOp,
	expectedRevision: number,
	updatedBy: string,
): Promise<ApiOrder> {
	const existing = await getStoredOrder(db, collection.key);
	if (!existing) {
		throw new ManagementError(MGMT_ERROR.notFound, 'order collection not found');
	}
	if (existing.revision !== expectedRevision) {
		throw new ManagementError(MGMT_ERROR.revisionConflict, 'revision mismatch');
	}

	let newIds: string[];
	switch (op.op) {
		case 'insert': {
			if (collection.mode !== 'subset') {
				throw new ManagementError(
					MGMT_ERROR.invalidOrder,
					'insert/remove are only valid on subset collections',
				);
			}
			// Eligibility: the id must be an existing agent record.
			const agent = await getStoredRecord(db, 'agents', op.payload.id);
			if (!agent) {
				throw new ManagementError(MGMT_ERROR.invalidOrder, 'insert target does not exist');
			}
			newIds = applyOrderOp(existing.ids, op);
			break;
		}
		case 'remove': {
			if (collection.mode !== 'subset') {
				throw new ManagementError(
					MGMT_ERROR.invalidOrder,
					'insert/remove are only valid on subset collections',
				);
			}
			newIds = applyOrderOp(existing.ids, op);
			break;
		}
		default:
			newIds = applyOrderOp(existing.ids, op);
			break;
	}
	return writeOrderIds(db, collection, newIds, expectedRevision, updatedBy);
}

/* ------------------------------------------------------------------ */
/* snapshot (spec §5)                                                  */
/* ------------------------------------------------------------------ */

export interface Snapshot {
	projects: ApiRecord[];
	goals: ApiRecord[];
	sessions: ApiRecord[];
	prompts: ApiRecord[];
	agents: ApiRecord[];
	runtimes: ApiRecord[];
	orders: ApiOrder[];
	as_of: string;
}

/**
 * One consistent read: both SELECTs run in a single D1 batch
 * (transaction), so the snapshot cannot mix pre- and post-write
 * states (AC3 / spec §5 "同一DBの一貫した読取時点").
 */
export async function readSnapshot(db: D1Database): Promise<Snapshot> {
	const [recordResult, orderResult] = await db.batch([
		db.prepare(`SELECT ${RECORD_COLS} FROM management_records ORDER BY kind ASC, id ASC`),
		db.prepare(`SELECT ${ORDER_COLS} FROM management_orders ORDER BY collection ASC`),
	]);
	const records = ((recordResult?.results ?? []) as RecordRow[]).map(rowToStoredRecord);
	const orders = ((orderResult?.results ?? []) as OrderRow[]).map(rowToStoredOrder);

	const byKind: Record<ResourceKind, StoredRecord[]> = {
		projects: [],
		goals: [],
		sessions: [],
		prompts: [],
		agents: [],
		runtimes: [],
	};
	for (const record of records) {
		byKind[record.kind].push(record);
	}

	const apiOrders = resolveOrders(orders);

	return {
		projects: byKind.projects.map(apiRecordJson),
		goals: byKind.goals.map(apiRecordJson),
		sessions: byKind.sessions.map(apiRecordJson),
		prompts: byKind.prompts.map(apiRecordJson),
		agents: byKind.agents.map(apiRecordJson),
		runtimes: byKind.runtimes.map(apiRecordJson),
		orders: apiOrders,
		as_of: nowIso(),
	};
}
