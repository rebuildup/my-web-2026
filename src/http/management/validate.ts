/**
 * Input validation for `/api/v1/management` (Issue #1462, spec §3/§5).
 *
 * Every rule here is a contract rule, not a convenience check:
 *
 *   - strict keys: an unknown property is `invalid_body` (spec §3
 *     "未知キー拒否"), a missing required property is `invalid_body`,
 *     and a present-but-rule-breaking value is `invalid_value` (422).
 *   - byte budgets are UTF-8 bytes, matching spec §3 ("UTF-8 bytes"),
 *     never UTF-16 code units.
 *   - URLs are HTTPS-only with no userinfo (spec §2).
 *   - obvious credential/secret shapes are refused everywhere in the
 *     payload (spec §2) and the rejection never echoes the value.
 *
 * Validators throw `ManagementError`; the router maps it to the
 * documented status. Nothing here touches D1 or the network.
 */

import {
	AGENT_AVAILABILITIES,
	type AgentAvailability,
	GOAL_STATUSES,
	type GoalStatus,
	LIMITS,
	MGMT_ERROR,
	ManagementError,
	PROJECT_STATUSES,
	PROMPT_KINDS,
	PROMPT_STATUSES,
	type ProjectStatus,
	type PromptKind,
	type PromptStatus,
	RESOURCE_INPUT_SPEC,
	RESOURCE_KINDS,
	RUNTIME_AVAILABILITIES,
	RUNTIME_KINDS,
	type ResourceKind,
	type RuntimeAvailability,
	type RuntimeKind,
	SESSION_KINDS,
	SESSION_STATUSES,
	type SessionKind,
	type SessionStatus,
} from './contract';

const encoder = new TextEncoder();

export function utf8Bytes(value: string): number {
	return encoder.encode(value).length;
}

/* ------------------------------------------------------------------ */
/* primitives                                                          */
/* ------------------------------------------------------------------ */

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidBody(reason: string): never {
	throw new ManagementError(MGMT_ERROR.invalidBody, reason);
}

function invalidValue(reason: string): never {
	throw new ManagementError(MGMT_ERROR.invalidValue, reason);
}

function invalidReference(reason: string): never {
	throw new ManagementError(MGMT_ERROR.invalidReference, reason);
}

/** Reject any key outside `allowed`. */
export function assertKnownKeys(obj: Record<string, unknown>, allowed: readonly string[]): void {
	const allowedSet = new Set(allowed);
	for (const key of Object.keys(obj)) {
		if (!allowedSet.has(key)) invalidBody(`unknown field: ${key}`);
	}
}

function reqObject(body: unknown): Record<string, unknown> {
	if (!isPlainObject(body)) invalidBody('body must be a JSON object');
	return body;
}

/** Required string with a byte budget. `min` defaults to 1. */
export function reqString(
	obj: Record<string, unknown>,
	key: string,
	maxBytes: number,
	minBytes = 1,
): string {
	const value = obj[key];
	if (typeof value !== 'string') invalidBody(`${key} must be a string`);
	const size = utf8Bytes(value);
	if (size < minBytes || size > maxBytes) {
		invalidValue(`${key} must be ${minBytes}..${maxBytes} UTF-8 bytes`);
	}
	return value;
}

/** Optional string: absent → null, explicit null → null, else validated. */
export function optString(
	obj: Record<string, unknown>,
	key: string,
	maxBytes: number,
	minBytes = 0,
): string | null {
	const value = obj[key];
	if (value === undefined || value === null) return null;
	if (typeof value !== 'string') invalidBody(`${key} must be a string or null`);
	const size = utf8Bytes(value);
	if (size < minBytes || size > maxBytes) {
		invalidValue(`${key} must be at most ${maxBytes} UTF-8 bytes`);
	}
	return value;
}

/** String that may be omitted on create but rejects null on patch-merge. */
export function nullableString(
	obj: Record<string, unknown>,
	key: string,
	maxBytes: number,
): string | null {
	return optString(obj, key, maxBytes, 0);
}

function reqEnum<T extends string>(
	obj: Record<string, unknown>,
	key: string,
	allowed: readonly T[],
): T {
	const value = obj[key];
	if (typeof value !== 'string') invalidBody(`${key} must be a string`);
	if (!(allowed as readonly string[]).includes(value)) {
		invalidValue(`${key} must be one of: ${allowed.join(', ')}`);
	}
	return value as T;
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Reference id: UUID-shaped, normalised to lower case. */
export function uuidRef(value: unknown, field: string): string {
	if (typeof value !== 'string' || !UUID_RE.test(value)) {
		invalidValue(`${field} must be a UUID`);
	}
	return value.toLowerCase();
}

function optUuid(obj: Record<string, unknown>, key: string): string | null {
	const value = obj[key];
	if (value === undefined || value === null) return null;
	return uuidRef(value, key);
}

/** HTTPS URL, no userinfo, ≤2048 bytes (spec §2/§3). */
export function httpsUrl(value: unknown, field: string): string {
	if (typeof value !== 'string') invalidBody(`${field} must be a string`);
	if (utf8Bytes(value) > LIMITS.urlBytes) {
		invalidValue(`${field} must be at most ${LIMITS.urlBytes} UTF-8 bytes`);
	}
	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		invalidValue(`${field} must be a valid URL`);
	}
	if (parsed.protocol !== 'https:') invalidValue(`${field} must use https`);
	if (parsed.username !== '' || parsed.password !== '') {
		invalidValue(`${field} must not contain userinfo`);
	}
	return value;
}

function urlList(obj: Record<string, unknown>, key: string): string[] {
	const value = obj[key];
	if (value === undefined) return [];
	if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
	if (value.length > LIMITS.arrayItems) {
		invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
	}
	return value.map((item, index) => httpsUrl(item, `${key}[${index}]`));
}

const ISO_8601_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

/** ISO 8601 instant with an explicit zone; stored verbatim. */
export function isoTimestamp(value: unknown, field: string): string {
	if (typeof value !== 'string') invalidBody(`${field} must be a string`);
	if (!ISO_8601_RE.test(value) || Number.isNaN(Date.parse(value))) {
		invalidValue(`${field} must be an ISO 8601 timestamp with a timezone`);
	}
	return value;
}

function optTimestamp(obj: Record<string, unknown>, key: string): string | null {
	const value = obj[key];
	if (value === undefined || value === null) return null;
	return isoTimestamp(value, key);
}

function uuidList(obj: Record<string, unknown>, key: string): string[] {
	const value = obj[key];
	if (value === undefined) return [];
	if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
	if (value.length > LIMITS.arrayItems) {
		invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
	}
	return value.map((item, index) => uuidRef(item, `${key}[${index}]`));
}

function stringList(obj: Record<string, unknown>, key: string, maxBytes: number): string[] {
	const value = obj[key];
	if (value === undefined) return [];
	if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
	if (value.length > LIMITS.arrayItems) {
		invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
	}
	return value.map((item, index) => {
		if (typeof item !== 'string') invalidBody(`${key}[${index}] must be a string`);
		if (utf8Bytes(item) > maxBytes || utf8Bytes(item) === 0) {
			invalidValue(`${key}[${index}] must be 1..${maxBytes} UTF-8 bytes`);
		}
		return item;
	});
}

/* ------------------------------------------------------------------ */
/* secret / credential shape rejection (spec §2)                        */
/* ------------------------------------------------------------------ */

/**
 * Obvious credential formats. Deliberately conservative: only shapes a
 * reasonable client would recognise as a leaked secret. A match rejects
 * the whole payload with `invalid_value`; the matched text is never
 * echoed into the error.
 */
const SECRET_PATTERNS: readonly RegExp[] = [
	/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/,
	/\bAKIA[0-9A-Z]{16}\b/,
	/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/,
	/\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
	/\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}\b/,
	/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
	/\bAIza[0-9A-Za-z_-]{35}\b/,
	/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
];

function containsSecretShape(text: string): boolean {
	return SECRET_PATTERNS.some((pattern) => pattern.test(text));
}

export function scanForSecrets(value: unknown): void {
	if (typeof value === 'string') {
		if (containsSecretShape(value)) {
			invalidValue('payload contains a credential-shaped value');
		}
		return;
	}
	if (Array.isArray(value)) {
		for (const item of value) scanForSecrets(item);
		return;
	}
	if (isPlainObject(value)) {
		// Keys are scanned too: `assertKnownKeys` names the offending
		// key in its error, so a credential-shaped KEY would otherwise
		// bypass the value scan and leak through the response.
		for (const [key, item] of Object.entries(value)) {
			if (containsSecretShape(key)) {
				invalidValue('payload contains a credential-shaped value');
			}
			scanForSecrets(item);
		}
	}
}

/* ------------------------------------------------------------------ */
/* shared metadata                                                     */
/* ------------------------------------------------------------------ */

export const UPDATED_BY_KEYS = ['updated_by'] as const;

/** `updated_by`: required declared string, 1..128 UTF-8 bytes. */
export function parseUpdatedBy(obj: Record<string, unknown>): string {
	return reqString(obj, 'updated_by', LIMITS.updatedByBytes);
}

/** PATCH `revision`: required positive integer. */
export function parseRevision(obj: Record<string, unknown>): number {
	const value = obj.revision;
	if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
		invalidBody('revision must be a positive integer');
	}
	return value;
}

/* ------------------------------------------------------------------ */
/* per-resource field validators                                       */
/* ------------------------------------------------------------------ */

export interface Blocker {
	reason: string;
	owner: string | null;
}

function blockers(obj: Record<string, unknown>): Blocker[] {
	const value = obj.blockers;
	if (value === undefined) return [];
	if (!Array.isArray(value)) invalidBody('blockers must be an array');
	if (value.length > LIMITS.arrayItems) {
		invalidValue(`blockers must have at most ${LIMITS.arrayItems} items`);
	}
	return value.map((item, index) => {
		if (!isPlainObject(item)) invalidBody(`blockers[${index}] must be an object`);
		assertKnownKeys(item, ['reason', 'owner']);
		const reason = reqString(item, 'reason', LIMITS.textBytes);
		const owner = optString(item, 'owner', LIMITS.nameBytes);
		return { reason, owner };
	});
}

export interface ProjectFields {
	name: string;
	description: string | null;
	repositories: string[];
	status: ProjectStatus;
	deadline: string | null;
	notes: string | null;
}

const PROJECT_FIELDS = [
	'name',
	'description',
	'repositories',
	'status',
	'deadline',
	'notes',
] as const;

export function projectFields(obj: Record<string, unknown>): ProjectFields {
	return {
		name: reqString(obj, 'name', LIMITS.nameBytes),
		description: nullableString(obj, 'description', LIMITS.textBytes),
		repositories: urlList(obj, 'repositories'),
		status: reqEnum(obj, 'status', PROJECT_STATUSES),
		deadline: optTimestamp(obj, 'deadline'),
		notes: nullableString(obj, 'notes', LIMITS.textBytes),
	};
}

export interface GoalFields {
	project_id: string;
	title: string;
	description: string | null;
	refs: string[];
	status: GoalStatus;
	progress: string | null;
	next_action: string | null;
	blockers: Blocker[];
	deadline: string | null;
}

const GOAL_FIELDS = [
	'project_id',
	'title',
	'description',
	'refs',
	'status',
	'progress',
	'next_action',
	'blockers',
	'deadline',
] as const;

export function goalFields(obj: Record<string, unknown>): GoalFields {
	return {
		project_id: uuidRef(obj.project_id, 'project_id'),
		title: reqString(obj, 'title', LIMITS.nameBytes),
		description: nullableString(obj, 'description', LIMITS.textBytes),
		refs: urlList(obj, 'refs'),
		status: reqEnum(obj, 'status', GOAL_STATUSES),
		progress: nullableString(obj, 'progress', LIMITS.textBytes),
		next_action: nullableString(obj, 'next_action', LIMITS.textBytes),
		blockers: blockers(obj),
		deadline: optTimestamp(obj, 'deadline'),
	};
}

export interface SessionFields {
	project_id: string;
	goal_ids: string[];
	title: string;
	kind: SessionKind;
	client: string;
	provider: string | null;
	model: string | null;
	url: string | null;
	external_id: string | null;
	runtime_id: string | null;
	parent_session_id: string | null;
	workspace: string | null;
	status: SessionStatus;
	progress: string | null;
	started_at: string | null;
	last_activity_at: string | null;
	observed_at: string | null;
	ended_at: string | null;
	observation_source: string | null;
}

const SESSION_FIELDS = [
	'project_id',
	'goal_ids',
	'title',
	'kind',
	'client',
	'provider',
	'model',
	'url',
	'external_id',
	'runtime_id',
	'parent_session_id',
	'workspace',
	'status',
	'progress',
	'started_at',
	'last_activity_at',
	'observed_at',
	'ended_at',
	'observation_source',
] as const;

function optExternalId(obj: Record<string, unknown>, key: string): string | null {
	const value = optString(obj, key, LIMITS.externalIdBytes);
	return value === '' ? invalidValue(`${key} must be non-empty when present`) : value;
}

export function sessionFields(obj: Record<string, unknown>): SessionFields {
	const url = obj.url;
	return {
		project_id: uuidRef(obj.project_id, 'project_id'),
		goal_ids: uuidList(obj, 'goal_ids'),
		title: reqString(obj, 'title', LIMITS.nameBytes),
		kind: reqEnum(obj, 'kind', SESSION_KINDS),
		client: reqString(obj, 'client', LIMITS.nameBytes),
		provider: optString(obj, 'provider', LIMITS.nameBytes),
		model: optString(obj, 'model', LIMITS.nameBytes),
		url: url === undefined || url === null ? null : httpsUrl(url, 'url'),
		external_id: optExternalId(obj, 'external_id'),
		runtime_id: optUuid(obj, 'runtime_id'),
		parent_session_id: optUuid(obj, 'parent_session_id'),
		workspace: optString(obj, 'workspace', LIMITS.nameBytes),
		status: reqEnum(obj, 'status', SESSION_STATUSES),
		progress: nullableString(obj, 'progress', LIMITS.textBytes),
		started_at: optTimestamp(obj, 'started_at'),
		last_activity_at: optTimestamp(obj, 'last_activity_at'),
		observed_at: optTimestamp(obj, 'observed_at'),
		ended_at: optTimestamp(obj, 'ended_at'),
		observation_source: optString(obj, 'observation_source', LIMITS.nameBytes),
	};
}

export interface PromptFields {
	session_id: string;
	goal_id: string | null;
	content: string;
	status: PromptStatus;
	kind: PromptKind;
	created_by: string;
	sent_at: string | null;
	supersedes: string | null;
}

const PROMPT_FIELDS = [
	'session_id',
	'goal_id',
	'content',
	'status',
	'kind',
	'created_by',
	'sent_at',
	'supersedes',
] as const;

export function promptFields(obj: Record<string, unknown>): PromptFields {
	const content = reqString(obj, 'content', LIMITS.promptContentBytes);
	const status = reqEnum(obj, 'status', PROMPT_STATUSES);
	const sentAt = optTimestamp(obj, 'sent_at');
	// Spec §3: sent requires sent_at; draft forbids it.
	if (status === 'sent' && sentAt === null) {
		invalidValue('sent_at is required when status is sent');
	}
	if (status === 'draft' && sentAt !== null) {
		invalidValue('sent_at must be absent when status is draft');
	}
	return {
		session_id: uuidRef(obj.session_id, 'session_id'),
		goal_id: optUuid(obj, 'goal_id'),
		content,
		status,
		kind: reqEnum(obj, 'kind', PROMPT_KINDS),
		created_by: reqString(obj, 'created_by', LIMITS.nameBytes),
		sent_at: sentAt,
		supersedes: optUuid(obj, 'supersedes'),
	};
}

export interface AgentFields {
	client: string;
	provider: string;
	model: string;
	account_alias: string | null;
	capabilities: string[];
	availability: AgentAvailability;
	constraints: string | null;
	observed_at: string | null;
	notes: string | null;
}

const AGENT_FIELDS = [
	'client',
	'provider',
	'model',
	'account_alias',
	'capabilities',
	'availability',
	'constraints',
	'observed_at',
	'notes',
] as const;

export function agentFields(obj: Record<string, unknown>): AgentFields {
	return {
		client: reqString(obj, 'client', LIMITS.nameBytes),
		provider: reqString(obj, 'provider', LIMITS.nameBytes),
		model: reqString(obj, 'model', LIMITS.nameBytes),
		account_alias: optString(obj, 'account_alias', LIMITS.nameBytes),
		capabilities: stringList(obj, 'capabilities', LIMITS.nameBytes),
		availability: reqEnum(obj, 'availability', AGENT_AVAILABILITIES),
		constraints: nullableString(obj, 'constraints', LIMITS.textBytes),
		observed_at: optTimestamp(obj, 'observed_at'),
		notes: nullableString(obj, 'notes', LIMITS.textBytes),
	};
}

export interface RuntimeFields {
	name: string;
	kind: RuntimeKind;
	capabilities: string[];
	availability: RuntimeAvailability;
	capacity: string | null;
	observed_at: string | null;
	notes: string | null;
}

const RUNTIME_FIELDS = [
	'name',
	'kind',
	'capabilities',
	'availability',
	'capacity',
	'observed_at',
	'notes',
] as const;

export function runtimeFields(obj: Record<string, unknown>): RuntimeFields {
	return {
		name: reqString(obj, 'name', LIMITS.nameBytes),
		kind: reqEnum(obj, 'kind', RUNTIME_KINDS),
		capabilities: stringList(obj, 'capabilities', LIMITS.nameBytes),
		availability: reqEnum(obj, 'availability', RUNTIME_AVAILABILITIES),
		capacity: nullableString(obj, 'capacity', LIMITS.textBytes),
		observed_at: optTimestamp(obj, 'observed_at'),
		notes: nullableString(obj, 'notes', LIMITS.textBytes),
	};
}

/* ------------------------------------------------------------------ */
/* body entry points                                                   */
/* ------------------------------------------------------------------ */

export const RESOURCE_FIELD_KEYS: Record<ResourceKind, readonly string[]> = {
	projects: PROJECT_FIELDS,
	goals: GOAL_FIELDS,
	sessions: SESSION_FIELDS,
	prompts: PROMPT_FIELDS,
	agents: AGENT_FIELDS,
	runtimes: RUNTIME_FIELDS,
};

const RESOURCE_FIELD_PARSERS: Record<ResourceKind, (obj: Record<string, unknown>) => object> = {
	projects: projectFields,
	goals: goalFields,
	sessions: sessionFields,
	prompts: promptFields,
	agents: agentFields,
	runtimes: runtimeFields,
};

/**
 * Run the full field parser for a kind — used on PATCH after merging
 * the patch onto the stored record, so the stored `data` is always the
 * parser's canonical output (normalised UUIDs, defaults applied).
 */
export function parseResourceFields(
	kind: ResourceKind,
	obj: Record<string, unknown>,
): Record<string, unknown> {
	return RESOURCE_FIELD_PARSERS[kind](obj) as Record<string, unknown>;
}

/** Fields that may never appear in a write body (server-owned). */
const SERVER_METADATA_KEYS = ['id', 'revision', 'created_at', 'updated_at'] as const;

export interface CreateInput {
	fields: Record<string, unknown>;
	updatedBy: string;
}

/**
 * POST body = resource fields + `updated_by`. Server metadata keys are
 * rejected as unknown fields (spec §5: "server metadataを受け取らない").
 */
export function parseCreateBody(kind: ResourceKind, body: unknown): CreateInput {
	scanForSecrets(body);
	const obj = reqObject(body);
	assertKnownKeys(obj, [...RESOURCE_FIELD_KEYS[kind], ...UPDATED_BY_KEYS]);
	for (const key of SERVER_METADATA_KEYS) {
		if (key in obj) invalidBody(`server metadata field is not accepted: ${key}`);
	}
	// Spec §3: every field without `?` is required on create — the
	// table in contract.ts is the same source the OpenAPI document
	// advertises, so document and validator cannot drift.
	for (const field of RESOURCE_INPUT_SPEC[kind].required) {
		if (!(field in obj)) invalidBody(`${field} is required`);
	}
	const fields = RESOURCE_FIELD_PARSERS[kind](obj) as Record<string, unknown>;
	return { fields, updatedBy: parseUpdatedBy(obj) };
}

export interface PatchInput {
	/** Only the keys the caller supplied; values may be null (clear). */
	patch: Record<string, unknown>;
	revision: number;
	updatedBy: string;
}

/**
 * PATCH body = any subset of mutable resource fields + `revision` +
 * `updated_by`. Immutable fields are rejected here for the kinds where
 * the contract forbids changing them (spec §3).
 */
export const IMMUTABLE_PATCH_FIELDS: Partial<Record<ResourceKind, readonly string[]>> = {
	goals: ['project_id'],
	sessions: ['project_id'],
	prompts: ['session_id'],
};

export function parsePatchBody(kind: ResourceKind, body: unknown): PatchInput {
	scanForSecrets(body);
	const obj = reqObject(body);
	assertKnownKeys(obj, [...RESOURCE_FIELD_KEYS[kind], 'revision', 'updated_by']);
	const immutable = IMMUTABLE_PATCH_FIELDS[kind] ?? [];
	for (const key of immutable) {
		if (key in obj) invalidValue(`${key} cannot be changed`);
	}
	const patch: Record<string, unknown> = {};
	for (const key of RESOURCE_FIELD_KEYS[kind]) {
		if (key in obj) patch[key] = obj[key];
	}
	// Validate the patch SHAPE per field without requiring untouched
	// required fields: merge onto a sentinel is the store's job, so here
	// we only check that supplied values are well-formed by running the
	// field parser against a merged probe is not possible — instead each
	// supplied key is validated individually below.
	validatePatchValues(kind, patch);
	return { patch, revision: parseRevision(obj), updatedBy: parseUpdatedBy(obj) };
}

/**
 * Field-level validation for a PATCH payload. Required-field checks do
 * not apply (untouched fields keep their stored value), but every
 * supplied value must satisfy the same rules as on create. Explicit
 * null is only accepted for nullable fields; arrays are never nullable.
 */
function validatePatchValues(kind: ResourceKind, patch: Record<string, unknown>): void {
	// Reuse the create parsers against a probe object that supplies
	// syntactically valid stand-ins for every required field, then
	// compare: too clever. Instead validate each supplied key directly.
	for (const [key, value] of Object.entries(patch)) {
		validatePatchField(kind, key, value);
	}
}

// Nullable-on-PATCH fields are exactly the spec's `?` fields — the
// same table the OpenAPI document advertises, derived not restated.
const NULLABLE_FIELDS = Object.fromEntries(
	RESOURCE_KINDS.map((kind) => [kind, new Set(RESOURCE_INPUT_SPEC[kind].nullable)]),
) as unknown as Record<ResourceKind, ReadonlySet<string>>;

function validatePatchField(kind: ResourceKind, key: string, value: unknown): void {
	if (value === null) {
		if (!NULLABLE_FIELDS[kind].has(key)) {
			invalidValue(`${key} cannot be null`);
		}
		return;
	}
	// Delegate to the same primitives the create parser uses.
	switch (key) {
		case 'name':
		case 'title':
		case 'client':
		case 'provider':
		case 'model':
		case 'account_alias':
		case 'workspace':
		case 'observation_source':
		case 'created_by':
			reqString({ [key]: value }, key, LIMITS.nameBytes);
			return;
		case 'description':
		case 'notes':
		case 'progress':
		case 'next_action':
		case 'constraints':
		case 'capacity':
			reqString({ [key]: value }, key, LIMITS.textBytes, 0);
			return;
		case 'content':
			reqString({ [key]: value }, key, LIMITS.promptContentBytes);
			return;
		case 'reason':
			reqString({ [key]: value }, key, LIMITS.textBytes);
			return;
		case 'owner':
			reqString({ [key]: value }, key, LIMITS.nameBytes, 0);
			return;
		case 'url':
			httpsUrl(value, key);
			return;
		case 'repositories':
		case 'refs': {
			if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
			if (value.length > LIMITS.arrayItems) {
				invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
			}
			value.forEach((item, index) => httpsUrl(item, `${key}[${index}]`));
			return;
		}
		case 'goal_ids': {
			if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
			if (value.length > LIMITS.arrayItems) {
				invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
			}
			value.forEach((item, index) => uuidRef(item, `${key}[${index}]`));
			return;
		}
		case 'capabilities': {
			if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
			if (value.length > LIMITS.arrayItems) {
				invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
			}
			value.forEach((item, index) => {
				if (
					typeof item !== 'string' ||
					utf8Bytes(item) === 0 ||
					utf8Bytes(item) > LIMITS.nameBytes
				) {
					invalidValue(`${key}[${index}] must be 1..${LIMITS.nameBytes} UTF-8 bytes`);
				}
			});
			return;
		}
		case 'blockers': {
			if (!Array.isArray(value)) invalidBody(`${key} must be an array`);
			if (value.length > LIMITS.arrayItems) {
				invalidValue(`${key} must have at most ${LIMITS.arrayItems} items`);
			}
			value.forEach((item, index) => {
				if (!isPlainObject(item)) invalidBody(`blockers[${index}] must be an object`);
				assertKnownKeys(item, ['reason', 'owner']);
				reqString(item, 'reason', LIMITS.textBytes);
				optString(item, 'owner', LIMITS.nameBytes);
			});
			return;
		}
		case 'status':
			reqEnum({ [key]: value }, key, enumForStatus(kind, key));
			return;
		case 'kind':
			reqEnum({ [key]: value }, key, enumForKind(kind));
			return;
		case 'availability':
			reqEnum({ [key]: value }, key, enumForAvailability(kind));
			return;
		case 'project_id':
		case 'session_id':
		case 'goal_id':
		case 'supersedes':
		case 'parent_session_id':
		case 'runtime_id':
			uuidRef(value, key);
			return;
		case 'external_id':
			if (
				typeof value !== 'string' ||
				utf8Bytes(value) === 0 ||
				utf8Bytes(value) > LIMITS.externalIdBytes
			) {
				invalidValue(`${key} must be 1..${LIMITS.externalIdBytes} UTF-8 bytes`);
			}
			return;
		case 'deadline':
		case 'sent_at':
		case 'started_at':
		case 'last_activity_at':
		case 'observed_at':
		case 'ended_at':
			isoTimestamp(value, key);
			return;
		default:
			invalidBody(`unknown field: ${key}`);
	}
}

function enumForStatus(kind: ResourceKind, key: string): readonly string[] {
	if (key !== 'status') return [];
	if (kind === 'projects') return PROJECT_STATUSES;
	if (kind === 'goals') return GOAL_STATUSES;
	if (kind === 'sessions') return SESSION_STATUSES;
	if (kind === 'prompts') return PROMPT_STATUSES;
	return [];
}

function enumForKind(kind: ResourceKind): readonly string[] {
	if (kind === 'sessions') return SESSION_KINDS;
	if (kind === 'prompts') return PROMPT_KINDS;
	if (kind === 'runtimes') return RUNTIME_KINDS;
	return [];
}

function enumForAvailability(kind: ResourceKind): readonly string[] {
	if (kind === 'agents') return AGENT_AVAILABILITIES;
	if (kind === 'runtimes') return RUNTIME_AVAILABILITIES;
	return [];
}
