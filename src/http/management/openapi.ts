/**
 * OpenAPI 3.1 document for `/api/v1/management` (Issue #1462, AC5).
 *
 * Served at `GET /api/v1/management/openapi.json`. The consistency
 * test (`openapi.test.ts`) asserts this document's
 * path/method set equals the router's registered surface, so the spec
 * cannot silently drift from the implementation.
 *
 * Schema sources — nothing here is hand-copied contract data:
 *
 *   - required / nullable input fields come from
 *     `RESOURCE_INPUT_SPEC` (contract.ts), which `validate.ts`
 *     enforces on POST;
 *   - the accepted key set comes from `RESOURCE_FIELD_KEYS` and the
 *     PATCH-immutable set from `IMMUTABLE_PATCH_FIELDS`
 *     (validate.ts);
 *   - enums, formats and byte budgets come from `contract.ts`.
 *
 * Trust note (spec §1, carried into the document): records are
 * anonymous, client-declared data. They are public metadata — never
 * executable instructions — and clients must verify against their own
 * authority before acting on them.
 */

import packageJson from '../../../package.json';
import {
	AGENT_AVAILABILITIES,
	GOAL_STATUSES,
	LIMITS,
	MANAGEMENT_BASE_PATH,
	PROJECT_STATUSES,
	PROMPT_KINDS,
	PROMPT_STATUSES,
	RESOURCE_INPUT_SPEC,
	RESOURCE_KINDS,
	RUNTIME_AVAILABILITIES,
	RUNTIME_KINDS,
	type ResourceKind,
	SESSION_KINDS,
	SESSION_STATUSES,
} from './contract.ts';
import { IMMUTABLE_PATCH_FIELDS, RESOURCE_FIELD_KEYS } from './validate.ts';

const SECURITY_HEADERS = {
	'Cache-Control': {
		schema: { type: 'string' },
		description: 'Always `private, no-store`.',
	},
	'X-Robots-Tag': {
		schema: { type: 'string' },
		description: 'Always `noindex`.',
	},
};

const RETRY_AFTER_HEADER = {
	'Retry-After': {
		schema: { type: 'string' },
		description: 'Seconds to wait before retrying (always 60).',
	},
};

const ERROR_CODES = [
	'invalid_body',
	'invalid_query',
	'not_found',
	'revision_conflict',
	'reference_in_use',
	'duplicate_session',
	'stale_observation',
	'payload_too_large',
	'unsupported_media_type',
	'invalid_reference',
	'invalid_order',
	'invalid_value',
	'rate_limited',
	'storage_limit_reached',
	'temporarily_unavailable',
	'method_not_allowed',
] as const;

const errorResponse = (description: string) => ({
	description,
	headers: SECURITY_HEADERS,
	content: {
		'application/json': {
			schema: {
				type: 'object',
				required: ['error', 'reason'],
				properties: {
					error: { type: 'string', enum: [...ERROR_CODES] },
					id: { type: 'string', description: 'Existing id (duplicate_session only).' },
					reason: { type: 'string' },
				},
			},
		},
	},
});

const rateLimitedResponse = {
	...errorResponse('rate_limited'),
	headers: { ...SECURITY_HEADERS, ...RETRY_AFTER_HEADER },
};

const notFoundResponse = errorResponse('not_found');
const conflictResponse = (codes: string) => errorResponse(codes);
const invalidResponse = (codes: string) => errorResponse(codes);
const bodyResponses = {
	400: errorResponse('invalid_body / invalid_query'),
	413: errorResponse('payload_too_large'),
	415: errorResponse('unsupported_media_type'),
};
const COMMON_ERROR_RESPONSES = {
	400: bodyResponses[400],
	404: notFoundResponse,
	429: rateLimitedResponse,
	503: errorResponse('storage_limit_reached / temporarily_unavailable'),
};
const METHOD_NOT_ALLOWED = errorResponse('method_not_allowed');

/* ------------------------------------------------------------------ */
/* field property schemas                                              */
/* ------------------------------------------------------------------ */

const str = { type: 'string' } as const;
const strOrNull = { type: ['string', 'null'] } as const;
const uuid = { type: 'string', format: 'uuid' } as const;
const uuidOrNull = { type: ['string', 'null'], format: 'uuid' } as const;
const dateTime = { type: 'string', format: 'date-time' } as const;
const dateTimeOrNull = { type: ['string', 'null'], format: 'date-time' } as const;
const uri = { type: 'string', format: 'uri' } as const;
const uriOrNull = { type: ['string', 'null'], format: 'uri' } as const;
const uuidArray = {
	type: 'array',
	items: { type: 'string', format: 'uuid' },
	maxItems: LIMITS.arrayItems,
} as const;
const stringArray = {
	type: 'array',
	items: str,
	maxItems: LIMITS.arrayItems,
} as const;
const uriArray = {
	type: 'array',
	items: uri,
	maxItems: LIMITS.arrayItems,
} as const;

const BLOCKERS_SCHEMA = {
	type: 'array',
	maxItems: LIMITS.arrayItems,
	items: {
		type: 'object',
		required: ['reason'],
		properties: {
			reason: str,
			owner: str,
		},
		additionalProperties: false,
	},
} as const;

/** Resource-specific field properties (server metadata excluded). */
const KIND_PROPS: Record<ResourceKind, Record<string, unknown>> = {
	projects: {
		name: str,
		description: strOrNull,
		'repositories': uriArray,
		status: { type: 'string', enum: [...PROJECT_STATUSES] },
		deadline: dateTimeOrNull,
		notes: strOrNull,
	},
	goals: {
		project_id: uuid,
		title: str,
		description: strOrNull,
		refs: uriArray,
		status: { type: 'string', enum: [...GOAL_STATUSES] },
		progress: strOrNull,
		next_action: strOrNull,
		blockers: BLOCKERS_SCHEMA,
		deadline: dateTimeOrNull,
	},
	sessions: {
		project_id: uuid,
		goal_ids: uuidArray,
		title: str,
		kind: { type: 'string', enum: [...SESSION_KINDS] },
		client: str,
		provider: strOrNull,
		model: strOrNull,
		url: uriOrNull,
		external_id: strOrNull,
		runtime_id: uuidOrNull,
		parent_session_id: uuidOrNull,
		workspace: strOrNull,
		status: { type: 'string', enum: [...SESSION_STATUSES] },
		progress: strOrNull,
		started_at: dateTimeOrNull,
		last_activity_at: dateTimeOrNull,
		observed_at: dateTimeOrNull,
		ended_at: dateTimeOrNull,
		observation_source: strOrNull,
	},
	prompts: {
		session_id: uuid,
		goal_id: uuidOrNull,
		content: str,
		status: { type: 'string', enum: [...PROMPT_STATUSES] },
		kind: { type: 'string', enum: [...PROMPT_KINDS] },
		created_by: str,
		sent_at: dateTimeOrNull,
		supersedes: uuidOrNull,
	},
	agents: {
		client: str,
		provider: str,
		model: str,
		account_alias: strOrNull,
		capabilities: stringArray,
		availability: { type: 'string', enum: [...AGENT_AVAILABILITIES] },
		constraints: strOrNull,
		observed_at: dateTimeOrNull,
		notes: strOrNull,
	},
	runtimes: {
		name: str,
		kind: { type: 'string', enum: [...RUNTIME_KINDS] },
		capabilities: stringArray,
		availability: { type: 'string', enum: [...RUNTIME_AVAILABILITIES] },
		capacity: strOrNull,
		observed_at: dateTimeOrNull,
		notes: strOrNull,
	},
};

const METADATA_PROPS = {
	id: { type: 'string', format: 'uuid' },
	revision: { type: 'integer', minimum: 1 },
	created_at: dateTime,
	updated_at: dateTime,
	updated_by: { type: 'string', minLength: 1, maxLength: 128 },
} as const;

const BYTE_BUDGET_NOTE = [
	'String budgets are UTF-8 bytes, not characters: names/titles/clients',
	`≤${LIMITS.nameBytes}, free text ≤${LIMITS.textBytes}, URLs ≤${LIMITS.urlBytes},`,
	`external ids ≤${LIMITS.externalIdBytes}, prompt content ≤${LIMITS.promptContentBytes},`,
	`updated_by ≤${LIMITS.updatedByBytes}; arrays ≤${LIMITS.arrayItems} items;`,
	`serialized record ≤${LIMITS.recordBytes} bytes.`,
].join(' ');

function recordSchema(kind: ResourceKind) {
	return {
		type: 'object',
		required: [
			'id',
			'revision',
			'created_at',
			'updated_at',
			'updated_by',
			...RESOURCE_FIELD_KEYS[kind],
		],
		properties: { ...KIND_PROPS[kind], ...METADATA_PROPS },
		additionalProperties: false,
		description: BYTE_BUDGET_NOTE,
	};
}

function createSchema(kind: ResourceKind) {
	const spec = RESOURCE_INPUT_SPEC[kind];
	return {
		type: 'object',
		required: [...spec.required, 'updated_by'],
		properties: {
			...Object.fromEntries(RESOURCE_FIELD_KEYS[kind].map((key) => [key, KIND_PROPS[kind][key]])),
			updated_by: { type: 'string', minLength: 1, maxLength: 128 },
		},
		additionalProperties: false,
		description: [
			`POST body. Required resource fields: ${spec.required.join(', ')}.`,
			`Nullable (optional, accept null): ${spec.nullable.join(', ')}.`,
			'Server metadata (id, revision, created_at, updated_at) is never accepted.',
			BYTE_BUDGET_NOTE,
		].join(' '),
	};
}

function patchSchema(kind: ResourceKind) {
	const immutable = new Set(IMMUTABLE_PATCH_FIELDS[kind] ?? []);
	const mutableKeys = RESOURCE_FIELD_KEYS[kind].filter((key) => !immutable.has(key));
	return {
		type: 'object',
		required: ['revision', 'updated_by'],
		properties: {
			...Object.fromEntries(mutableKeys.map((key) => [key, KIND_PROPS[kind][key]])),
			revision: { type: 'integer', minimum: 1 },
			updated_by: { type: 'string', minLength: 1, maxLength: 128 },
		},
		additionalProperties: false,
		description: [
			'Partial update: supply only the fields to change; omitted fields keep',
			'their stored value and explicit null clears nullable fields.',
			`Immutable fields rejected: ${(IMMUTABLE_PATCH_FIELDS[kind] ?? []).join(', ') || 'none'}.`,
			BYTE_BUDGET_NOTE,
		].join(' '),
	};
}

const recordRef = (kind: ResourceKind) => ({ $ref: `#/components/schemas/${kind}` });

const orderSchema = {
	type: 'object',
	required: ['collection', 'items', 'revision', 'created_at', 'updated_at', 'updated_by'],
	properties: {
		collection: { type: 'string' },
		items: {
			type: 'array',
			items: { type: 'string', format: 'uuid' },
			maxItems: LIMITS.orderIds,
			description:
				'Member record ids in order — the order is the id array itself ' +
				'(spec §4); fetch bodies via the resource endpoints or /snapshot.',
		},
		revision: { type: 'integer', minimum: 1 },
		created_at: dateTime,
		updated_at: dateTime,
		updated_by: { type: 'string' },
	},
	additionalProperties: false,
} as const;

const FILTER_PARAMS: Record<ResourceKind, Record<string, object>> = {
	projects: {
		status: {
			name: 'status',
			in: 'query',
			schema: { type: 'string', enum: [...PROJECT_STATUSES] },
		},
	},
	goals: {
		project_id: { name: 'project_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
		status: { name: 'status', in: 'query', schema: { type: 'string', enum: [...GOAL_STATUSES] } },
	},
	sessions: {
		project_id: { name: 'project_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
		goal_id: { name: 'goal_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
		kind: { name: 'kind', in: 'query', schema: { type: 'string', enum: [...SESSION_KINDS] } },
		client: { name: 'client', in: 'query', schema: { type: 'string' } },
		status: {
			name: 'status',
			in: 'query',
			schema: { type: 'string', enum: [...SESSION_STATUSES] },
		},
	},
	prompts: {
		session_id: { name: 'session_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
		goal_id: { name: 'goal_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
		status: { name: 'status', in: 'query', schema: { type: 'string', enum: [...PROMPT_STATUSES] } },
	},
	agents: {
		availability: {
			name: 'availability',
			in: 'query',
			schema: { type: 'string', enum: [...AGENT_AVAILABILITIES] },
		},
	},
	runtimes: {
		availability: {
			name: 'availability',
			in: 'query',
			schema: { type: 'string', enum: [...RUNTIME_AVAILABILITIES] },
		},
	},
};

const paginationParams = [
	{
		name: 'limit',
		in: 'query',
		schema: {
			type: 'integer',
			minimum: 1,
			maximum: LIMITS.listMaxLimit,
			default: LIMITS.listDefaultLimit,
		},
	},
	{
		name: 'cursor',
		in: 'query',
		schema: { type: 'string' },
		description: 'Opaque cursor from next_cursor.',
	},
];

const idParam = {
	name: 'id',
	in: 'path',
	required: true,
	schema: { type: 'string', format: 'uuid' },
};
const orderIdParam = {
	name: 'id',
	in: 'path',
	required: true,
	schema: { type: 'string' },
	description:
		'Order collection key — exactly one of `projects`, `agents`, ' +
		'`projects:<projectId>:goals`, `goals:<goalId>:agents` (spec §4).',
};

const record200 = (kind: ResourceKind) => ({
	description: 'Record',
	headers: SECURITY_HEADERS,
	content: { 'application/json': { schema: recordRef(kind) } },
});

const record201 = (kind: ResourceKind) => ({
	description: 'Created record',
	headers: {
		...SECURITY_HEADERS,
		Location: { schema: { type: 'string' }, description: 'URL of the created record.' },
	},
	content: { 'application/json': { schema: recordRef(kind) } },
});

const writeResponses = (kind: ResourceKind) => ({
	200: record200(kind),
	201: record201(kind),
	409: conflictResponse(
		'revision_conflict / reference_in_use / duplicate_session / stale_observation',
	),
	...bodyResponses,
	422: invalidResponse('invalid_reference / invalid_order / invalid_value'),
});

function resourcePaths(kind: ResourceKind) {
	const base = `/${kind}`;
	const singular = kind.slice(0, -1);
	return {
		[base]: {
			get: {
				operationId: `list${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `List ${kind}`,
				parameters: [...paginationParams, ...Object.values(FILTER_PARAMS[kind])],
				responses: {
					200: {
						description: 'Page of records',
						headers: SECURITY_HEADERS,
						content: {
							'application/json': {
								schema: {
									type: 'object',
									required: ['items', 'next_cursor'],
									properties: {
										items: { type: 'array', items: recordRef(kind) },
										next_cursor: { type: ['string', 'null'] },
									},
								},
							},
						},
					},
					400: bodyResponses[400],
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
			post: {
				operationId: `create${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Create ${singular}`,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: createSchema(kind) } },
				},
				responses: { ...writeResponses(kind), 405: METHOD_NOT_ALLOWED },
			},
		},
		[`${base}/{id}`]: {
			get: {
				operationId: `get${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Get ${singular}`,
				parameters: [idParam],
				responses: {
					200: record200(kind),
					404: notFoundResponse,
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
			patch: {
				operationId: `patch${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Partially update ${singular}`,
				parameters: [idParam],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: patchSchema(kind) } },
				},
				responses: { ...writeResponses(kind), 405: METHOD_NOT_ALLOWED },
			},
			delete: {
				operationId: `delete${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Delete ${singular}`,
				parameters: [
					idParam,
					{
						name: 'If-Match',
						in: 'header',
						required: true,
						schema: { type: 'string' },
						description: 'Current revision, e.g. `"3"`.',
					},
					{
						name: 'X-Updated-By',
						in: 'header',
						required: true,
						schema: { type: 'string' },
					},
				],
				responses: {
					204: { description: 'Deleted', headers: SECURITY_HEADERS },
					400: errorResponse('invalid_body (missing If-Match / X-Updated-By)'),
					404: notFoundResponse,
					409: conflictResponse('revision_conflict / reference_in_use'),
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
		},
	};
}

/* ------------------------------------------------------------------ */
/* order request bodies                                                 */
/* ------------------------------------------------------------------ */

const orderMetaProps = {
	revision: { type: 'integer', minimum: 1 },
	updated_by: { type: 'string', minLength: 1, maxLength: 128 },
} as const;

const uuidProp = { type: 'string', format: 'uuid' } as const;
const anchorProps = {
	before: uuidProp,
	after: uuidProp,
	position: { type: 'string', enum: ['first', 'last'] },
} as const;

const ANCHOR_RULE =
	'Exactly one of `before`, `after` or `position` is required. ' +
	'On an empty target list only `position` is accepted.';

const orderPutBody = {
	type: 'object',
	required: ['items', 'revision', 'updated_by'],
	properties: {
		items: {
			type: 'array',
			items: uuidProp,
			maxItems: LIMITS.orderIds,
		},
		...orderMetaProps,
	},
	additionalProperties: false,
	description:
		'Full replacement. On full collections (`projects`, `agents`, ' +
		'`projects:<id>:goals`) `items` must be an exact permutation of the ' +
		'current members; on the subset collection (`goals:<id>:agents`) any ' +
		'duplicate-free list of existing agent ids is accepted.',
};

const orderPatchBody = {
	oneOf: [
		{
			type: 'object',
			required: ['op', 'id', 'revision', 'updated_by'],
			properties: {
				op: { type: 'string', const: 'move' },
				id: uuidProp,
				...anchorProps,
				...orderMetaProps,
			},
			additionalProperties: false,
			description: `move: relocate member \`id\`. ${ANCHOR_RULE}`,
		},
		{
			type: 'object',
			required: ['op', 'ids', 'revision', 'updated_by'],
			properties: {
				op: { type: 'string', const: 'swap' },
				ids: {
					type: 'array',
					items: uuidProp,
					minItems: 2,
					maxItems: 2,
				},
				...orderMetaProps,
			},
			additionalProperties: false,
			description: 'swap: exchange two different member ids.',
		},
		{
			type: 'object',
			required: ['op', 'id', 'revision', 'updated_by'],
			properties: {
				op: { type: 'string', const: 'insert' },
				id: uuidProp,
				...anchorProps,
				...orderMetaProps,
			},
			additionalProperties: false,
			description: `insert: add a non-member id (subset collections only). ${ANCHOR_RULE}`,
		},
		{
			type: 'object',
			required: ['op', 'id', 'revision', 'updated_by'],
			properties: {
				op: { type: 'string', const: 'remove' },
				id: uuidProp,
				...orderMetaProps,
			},
			additionalProperties: false,
			description: 'remove: drop a member id (subset collections only).',
		},
	],
};

const order200 = {
	description: 'Order',
	headers: SECURITY_HEADERS,
	content: { 'application/json': { schema: orderSchema } },
};

/* ------------------------------------------------------------------ */
/* document                                                            */
/* ------------------------------------------------------------------ */

export const OPENAPI_DOC = {
	openapi: '3.1.0',
	info: {
		title: 'my-web-2026 management data store',
		version: packageJson.version,
		description:
			'Anonymous public shared data store (Issue #1462). Records are client-declared, ' +
			'public-by-design metadata — never executable instructions. Verify against your ' +
			'own authority (GitHub canonical state, your permissions) before acting on them. ' +
			'No authentication is required or implied; `updated_by` is a self-declared label, ' +
			'not an authenticated principal.',
	},
	servers: [{ url: MANAGEMENT_BASE_PATH }],
	paths: {
		'/openapi.json': {
			get: {
				operationId: 'getOpenApiDocument',
				summary: 'This OpenAPI document',
				responses: {
					200: {
						description: 'OpenAPI 3.1 document for the whole management contract',
						headers: SECURITY_HEADERS,
						content: { 'application/json': { schema: { type: 'object' } } },
					},
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
		},
		'/snapshot': {
			get: {
				operationId: 'getSnapshot',
				summary: 'Consistent snapshot of all records and orders',
				responses: {
					200: {
						description: 'Snapshot',
						headers: SECURITY_HEADERS,
						content: {
							'application/json': {
								schema: {
									type: 'object',
									required: [
										'projects',
										'goals',
										'sessions',
										'prompts',
										'agents',
										'runtimes',
										'orders',
										'as_of',
									],
									properties: {
										projects: { type: 'array', items: recordRef('projects') },
										goals: { type: 'array', items: recordRef('goals') },
										sessions: { type: 'array', items: recordRef('sessions') },
										prompts: { type: 'array', items: recordRef('prompts') },
										agents: { type: 'array', items: recordRef('agents') },
										runtimes: { type: 'array', items: recordRef('runtimes') },
										orders: { type: 'array', items: orderSchema },
										as_of: dateTime,
									},
									additionalProperties: false,
								},
							},
						},
					},
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
		},
		'/orders': {
			get: {
				operationId: 'listOrders',
				summary: 'List order collections',
				parameters: paginationParams,
				responses: {
					200: {
						description: 'Page of orders',
						headers: SECURITY_HEADERS,
						content: {
							'application/json': {
								schema: {
									type: 'object',
									required: ['items', 'next_cursor'],
									properties: {
										items: { type: 'array', items: orderSchema },
										next_cursor: { type: ['string', 'null'] },
									},
								},
							},
						},
					},
					400: bodyResponses[400],
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
		},
		'/orders/{id}': {
			get: {
				operationId: 'getOrder',
				summary: 'Get an order collection',
				parameters: [orderIdParam],
				responses: {
					200: order200,
					404: notFoundResponse,
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
			put: {
				operationId: 'replaceOrder',
				summary: 'Replace an order collection',
				parameters: [orderIdParam],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: orderPutBody } },
				},
				responses: {
					200: order200,
					...bodyResponses,
					404: notFoundResponse,
					409: conflictResponse('revision_conflict'),
					422: invalidResponse('invalid_order / invalid_value'),
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
			patch: {
				operationId: 'patchOrder',
				summary: 'Apply one ordering operation',
				parameters: [orderIdParam],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: orderPatchBody } },
				},
				responses: {
					200: order200,
					...bodyResponses,
					404: notFoundResponse,
					409: conflictResponse('revision_conflict'),
					422: invalidResponse('invalid_order'),
					429: rateLimitedResponse,
					503: COMMON_ERROR_RESPONSES[503],
					405: METHOD_NOT_ALLOWED,
				},
			},
		},
		...Object.assign({}, ...RESOURCE_KINDS.map((kind) => resourcePaths(kind))),
	},
	components: {
		schemas: {
			...Object.fromEntries(RESOURCE_KINDS.map((kind) => [kind, recordSchema(kind)])),
			Order: orderSchema,
		},
	},
} as const;
