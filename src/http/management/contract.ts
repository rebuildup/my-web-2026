/**
 * Management data-store contract constants (Issue #1462).
 *
 * Single source for the resource kinds, enumerations, byte limits and
 * quota budget declared by `docs/domain/management.md` §3/§5/§6. The
 * OpenAPI document (`openapi.ts`), the validators (`validate.ts`) and
 * the store (`store.ts`) all read from here so the three cannot drift.
 */

export const MANAGEMENT_BASE_PATH = '/api/v1/management';

export const RESOURCE_KINDS = [
	'projects',
	'goals',
	'sessions',
	'prompts',
	'agents',
	'runtimes',
] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export const PROJECT_STATUSES = ['active', 'paused', 'archived'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const GOAL_STATUSES = [
	'planned',
	'ready',
	'active',
	'review',
	'blocked',
	'paused',
	'completed',
	'cancelled',
] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const SESSION_KINDS = [
	'design',
	'implementation',
	'review',
	'research',
	'operations',
] as const;
export type SessionKind = (typeof SESSION_KINDS)[number];

export const SESSION_STATUSES = [
	'running',
	'idle',
	'waiting',
	'blocked',
	'completed',
	'failed',
	'terminated',
	'unknown',
] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const PROMPT_STATUSES = ['draft', 'sent'] as const;
export type PromptStatus = (typeof PROMPT_STATUSES)[number];

export const PROMPT_KINDS = ['initial', 'continuation', 'correction', 'review'] as const;
export type PromptKind = (typeof PROMPT_KINDS)[number];

export const AGENT_AVAILABILITIES = ['available', 'limited', 'unavailable', 'unknown'] as const;
export type AgentAvailability = (typeof AGENT_AVAILABILITIES)[number];

export const RUNTIME_KINDS = ['local', 'remote', 'cloud'] as const;
export type RuntimeKind = (typeof RUNTIME_KINDS)[number];

export const RUNTIME_AVAILABILITIES = ['available', 'unavailable', 'unknown'] as const;
export type RuntimeAvailability = (typeof RUNTIME_AVAILABILITIES)[number];

/**
 * Per-resource INPUT contract derived from the spec §3 field table:
 * every field without `?` is required on POST; every `?` field is
 * optional and null-accepting (arrays are never `?`, so no optional
 * non-nullable fields exist). `openapi.ts` builds request schemas
 * from this table and `validate.ts` enforces `required` on create, so
 * document and validator share one source.
 */
export const RESOURCE_INPUT_SPEC: Record<
	ResourceKind,
	{ required: readonly string[]; nullable: readonly string[] }
> = {
	projects: {
		required: ['name', 'repositories', 'status'],
		nullable: ['description', 'deadline', 'notes'],
	},
	goals: {
		required: ['project_id', 'title', 'refs', 'status', 'blockers'],
		nullable: ['description', 'progress', 'next_action', 'deadline'],
	},
	sessions: {
		required: ['project_id', 'goal_ids', 'title', 'kind', 'client', 'status'],
		nullable: [
			'provider',
			'model',
			'url',
			'external_id',
			'runtime_id',
			'parent_session_id',
			'workspace',
			'progress',
			'started_at',
			'last_activity_at',
			'observed_at',
			'ended_at',
			'observation_source',
		],
	},
	prompts: {
		required: ['session_id', 'content', 'status', 'kind', 'created_by'],
		nullable: ['goal_id', 'sent_at', 'supersedes'],
	},
	agents: {
		required: ['client', 'provider', 'model', 'capabilities', 'availability'],
		nullable: ['account_alias', 'constraints', 'observed_at', 'notes'],
	},
	runtimes: {
		required: ['name', 'kind', 'capabilities', 'availability'],
		nullable: ['capacity', 'observed_at', 'notes'],
	},
};

/** Spec §3 byte budgets. */
export const LIMITS = {
	/** JSON request body ceiling (§6). */
	bodyBytes: 32 * 1024,
	/** Short name / title fields. */
	nameBytes: 256,
	/** General free text. */
	textBytes: 4096,
	/** URL fields. */
	urlBytes: 2048,
	/** external_id / runtime_id / workspace-style identifiers. */
	externalIdBytes: 256,
	/** prompts.content — the largest single field. */
	promptContentBytes: 12 * 1024,
	/** updated_by declared string. */
	updatedByBytes: 128,
	/** Generic array ceiling (refs, goal_ids, capabilities, blockers…). */
	arrayItems: 64,
	/** Order list ceiling (§4). */
	orderIds: 256,
	/** Serialized record ceiling (§6). */
	recordBytes: 16 * 1024,
	/** Total record + order entity count (§6). */
	totalEntities: 2048,
	/** Total normalized JSON bytes, metadata included (§6). */
	totalBytes: 2 * 1024 * 1024,
	/** List page size bounds (§5). */
	listDefaultLimit: 50,
	listMaxLimit: 100,
} as const;

/** Stable error codes the boundary emits (spec §5). */
export const MGMT_ERROR = {
	invalidBody: 'invalid_body',
	invalidQuery: 'invalid_query',
	notFound: 'not_found',
	revisionConflict: 'revision_conflict',
	referenceInUse: 'reference_in_use',
	duplicateSession: 'duplicate_session',
	staleObservation: 'stale_observation',
	payloadTooLarge: 'payload_too_large',
	unsupportedMediaType: 'unsupported_media_type',
	invalidReference: 'invalid_reference',
	invalidOrder: 'invalid_order',
	invalidValue: 'invalid_value',
	rateLimited: 'rate_limited',
	storageLimitReached: 'storage_limit_reached',
	temporarilyUnavailable: 'temporarily_unavailable',
	methodNotAllowed: 'method_not_allowed',
} as const;
export type MgmtErrorCode = (typeof MGMT_ERROR)[keyof typeof MGMT_ERROR];

/** HTTP status paired with each error code. */
export const MGMT_ERROR_STATUS: Readonly<Record<MgmtErrorCode, number>> = {
	[MGMT_ERROR.invalidBody]: 400,
	[MGMT_ERROR.invalidQuery]: 400,
	[MGMT_ERROR.notFound]: 404,
	[MGMT_ERROR.revisionConflict]: 409,
	[MGMT_ERROR.referenceInUse]: 409,
	[MGMT_ERROR.duplicateSession]: 409,
	[MGMT_ERROR.staleObservation]: 409,
	[MGMT_ERROR.payloadTooLarge]: 413,
	[MGMT_ERROR.unsupportedMediaType]: 415,
	[MGMT_ERROR.invalidReference]: 422,
	[MGMT_ERROR.invalidOrder]: 422,
	[MGMT_ERROR.invalidValue]: 422,
	[MGMT_ERROR.rateLimited]: 429,
	[MGMT_ERROR.storageLimitReached]: 503,
	[MGMT_ERROR.temporarilyUnavailable]: 503,
	[MGMT_ERROR.methodNotAllowed]: 405,
};

/** Error thrown by validators / store rules; mapped by the router. */
export class ManagementError extends Error {
	readonly code: MgmtErrorCode;
	readonly status: number;
	/** Optional stable machine detail (e.g. existing id for duplicate_session). */
	readonly details?: Record<string, unknown>;

	constructor(code: MgmtErrorCode, reason: string, details?: Record<string, unknown>) {
		super(reason);
		this.name = 'ManagementError';
		this.code = code;
		this.status = MGMT_ERROR_STATUS[code];
		this.details = details;
	}
}

export function isResourceKind(value: string): value is ResourceKind {
	return (RESOURCE_KINDS as readonly string[]).includes(value);
}
