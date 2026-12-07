/**
 * OpenAPI 3.1 document for `/api/v1/management` (Issue #1462, AC5).
 *
 * Served at `GET /api/v1/management/openapi.json`. The consistency
 * test (`openapi.test.ts`) asserts this document's
 * path/method set equals the router's registered surface, so the spec
 * cannot silently drift from the implementation.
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
	RESOURCE_KINDS,
	RUNTIME_AVAILABILITIES,
	RUNTIME_KINDS,
	type ResourceKind,
	SESSION_KINDS,
	SESSION_STATUSES,
} from './contract';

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

const COMMON_ERROR_RESPONSES = {
	400: errorResponse('invalid_body / invalid_query'),
	404: errorResponse('not_found'),
	429: errorResponse('rate_limited (Retry-After: 60)'),
	503: errorResponse('storage_limit_reached / temporarily_unavailable'),
};

const recordSchema = (kind: ResourceKind) => ({
	type: 'object',
	required: ['id', 'revision', 'created_at', 'updated_at', 'updated_by'],
	properties: {
		id: { type: 'string', format: 'uuid' },
		revision: { type: 'integer', minimum: 1 },
		created_at: { type: 'string', format: 'date-time' },
		updated_at: { type: 'string', format: 'date-time' },
		updated_by: { type: 'string', minLength: 1, maxLength: 128 },
		...(kind === 'projects' ? PROJECT_SCHEMA_PROPS : {}),
		...(kind === 'goals' ? GOAL_SCHEMA_PROPS : {}),
		...(kind === 'sessions' ? SESSION_SCHEMA_PROPS : {}),
		...(kind === 'prompts' ? PROMPT_SCHEMA_PROPS : {}),
		...(kind === 'agents' ? AGENT_SCHEMA_PROPS : {}),
		...(kind === 'runtimes' ? RUNTIME_SCHEMA_PROPS : {}),
	},
});

const PROJECT_SCHEMA_PROPS = {
	name: { type: 'string' },
	description: { type: ['string', 'null'] },
	repositories: { type: 'array', items: { type: 'string', format: 'uri' } },
	deadline: { type: ['string', 'null'], format: 'date-time' },
	status: { type: 'string', enum: [...PROJECT_STATUSES] },
	notes: { type: ['string', 'null'] },
};

const GOAL_SCHEMA_PROPS = {
	project_id: { type: 'string', format: 'uuid' },
	title: { type: 'string' },
	description: { type: ['string', 'null'] },
	status: { type: 'string', enum: [...GOAL_STATUSES] },
	progress: { type: ['string', 'null'] },
	next_action: { type: ['string', 'null'] },
	deadline: { type: ['string', 'null'], format: 'date-time' },
	refs: { type: 'array', items: { type: 'string', format: 'uri' } },
	blockers: {
		type: 'array',
		items: {
			type: 'object',
			required: ['reason'],
			properties: {
				reason: { type: 'string' },
				owner: { type: 'string' },
			},
		},
	},
};

const SESSION_SCHEMA_PROPS = {
	project_id: { type: 'string', format: 'uuid' },
	goal_ids: { type: 'array', items: { type: 'string', format: 'uuid' } },
	kind: { type: 'string', enum: [...SESSION_KINDS] },
	client: { type: 'string' },
	provider: { type: ['string', 'null'] },
	model: { type: ['string', 'null'] },
	url: { type: ['string', 'null'], format: 'uri' },
	external_id: { type: ['string', 'null'] },
	runtime_id: { type: ['string', 'null'], format: 'uuid' },
	parent_session_id: { type: ['string', 'null'], format: 'uuid' },
	workspace: { type: ['string', 'null'] },
	status: { type: 'string', enum: [...SESSION_STATUSES] },
	progress: { type: ['string', 'null'] },
	started_at: { type: ['string', 'null'], format: 'date-time' },
	last_activity_at: { type: ['string', 'null'], format: 'date-time' },
	observed_at: { type: ['string', 'null'], format: 'date-time' },
	ended_at: { type: ['string', 'null'], format: 'date-time' },
	observation_source: { type: ['string', 'null'] },
};

const PROMPT_SCHEMA_PROPS = {
	session_id: { type: 'string', format: 'uuid' },
	goal_id: { type: ['string', 'null'], format: 'uuid' },
	kind: { type: 'string', enum: [...PROMPT_KINDS] },
	content: { type: 'string' },
	status: { type: 'string', enum: [...PROMPT_STATUSES] },
	sent_at: { type: ['string', 'null'], format: 'date-time' },
	supersedes: { type: ['string', 'null'], format: 'uuid' },
	created_by: { type: 'string' },
};

const AGENT_SCHEMA_PROPS = {
	name: { type: 'string' },
	account_alias: { type: ['string', 'null'] },
	availability: { type: 'string', enum: [...AGENT_AVAILABILITIES] },
	capabilities: { type: 'array', items: { type: 'string' } },
	constraints: { type: ['string', 'null'] },
	observed_at: { type: ['string', 'null'], format: 'date-time' },
	notes: { type: ['string', 'null'] },
};

const RUNTIME_SCHEMA_PROPS = {
	name: { type: 'string' },
	kind: { type: 'string', enum: [...RUNTIME_KINDS] },
	availability: { type: 'string', enum: [...RUNTIME_AVAILABILITIES] },
	capacity: { type: ['string', 'null'] },
	observed_at: { type: ['string', 'null'], format: 'date-time' },
	notes: { type: ['string', 'null'] },
};

const orderSchema = {
	type: 'object',
	required: ['collection', 'items', 'revision', 'created_at', 'updated_at', 'updated_by'],
	properties: {
		collection: { type: 'string' },
		items: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
		revision: { type: 'integer', minimum: 1 },
		created_at: { type: 'string', format: 'date-time' },
		updated_at: { type: 'string', format: 'date-time' },
		updated_by: { type: 'string' },
	},
};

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
		'Order collection key, e.g. `projects`, `agents`, `projects:<projectId>:goals`, `goals:<goalId>:agents`.',
};

const writeResponses = {
	200: {
		description: 'Record',
		headers: SECURITY_HEADERS,
		content: { 'application/json': { schema: { $ref: '#/components/schemas/Record' } } },
	},
	201: {
		description: 'Created record',
		headers: {
			...SECURITY_HEADERS,
			Location: { schema: { type: 'string' }, description: 'URL of the created record.' },
		},
		content: { 'application/json': { schema: { $ref: '#/components/schemas/Record' } } },
	},
	409: errorResponse(
		'revision_conflict / reference_in_use / duplicate_session / stale_observation',
	),
	413: errorResponse('payload_too_large'),
	415: errorResponse('unsupported_media_type'),
	422: errorResponse('invalid_reference / invalid_value'),
};

function resourcePaths(kind: ResourceKind) {
	const props = recordSchema(kind).properties;
	const createBody = {
		type: 'object',
		required: ['updated_by'],
		properties: { ...props, updated_by: { type: 'string', minLength: 1 } },
		additionalProperties: false,
	};
	const patchBody = {
		type: 'object',
		required: ['revision', 'updated_by'],
		properties: {
			...Object.fromEntries(
				Object.entries(props).filter(
					([k]) => !['id', 'revision', 'created_at', 'updated_at', 'updated_by'].includes(k),
				),
			),
			revision: { type: 'integer', minimum: 1 },
			updated_by: { type: 'string', minLength: 1 },
		},
		additionalProperties: false,
	};
	const listResponse = {
		description: 'Page of records',
		headers: SECURITY_HEADERS,
		content: {
			'application/json': {
				schema: {
					type: 'object',
					required: ['items', 'next_cursor'],
					properties: {
						items: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
						next_cursor: { type: ['string', 'null'] },
					},
				},
			},
		},
	};
	const base = `/${kind}`;
	return {
		[base]: {
			get: {
				operationId: `list${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `List ${kind}`,
				parameters: [...paginationParams, ...Object.values(FILTER_PARAMS[kind])],
				responses: { 200: listResponse, ...COMMON_ERROR_RESPONSES },
			},
			post: {
				operationId: `create${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Create ${kind.slice(0, -1)}`,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: createBody } },
				},
				responses: writeResponses,
			},
		},
		[`${base}/{id}`]: {
			get: {
				operationId: `get${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Get ${kind.slice(0, -1)}`,
				parameters: [idParam],
				responses: {
					200: writeResponses[200],
					404: errorResponse('not_found'),
					429: COMMON_ERROR_RESPONSES[429],
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
			patch: {
				operationId: `patch${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Partially update ${kind.slice(0, -1)}`,
				parameters: [idParam],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: patchBody } },
				},
				responses: writeResponses,
			},
			delete: {
				operationId: `delete${kind[0].toUpperCase()}${kind.slice(1)}`,
				summary: `Delete ${kind.slice(0, -1)}`,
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
					404: errorResponse('not_found'),
					409: errorResponse('revision_conflict / reference_in_use'),
					429: COMMON_ERROR_RESPONSES[429],
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
		},
	};
}

const orderPutBody = {
	type: 'object',
	required: ['items', 'revision', 'updated_by'],
	properties: {
		items: { type: 'array', items: { type: 'string', format: 'uuid' }, maxItems: LIMITS.orderIds },
		revision: { type: 'integer', minimum: 1 },
		updated_by: { type: 'string', minLength: 1 },
	},
	additionalProperties: false,
};

const orderPatchBody = {
	type: 'object',
	required: ['op', 'revision', 'updated_by'],
	properties: {
		op: { type: 'string', enum: ['move', 'swap', 'insert', 'remove'] },
		id: { type: 'string', format: 'uuid' },
		ids: { type: 'array', items: { type: 'string', format: 'uuid' }, minItems: 2, maxItems: 2 },
		before: { type: 'string', format: 'uuid' },
		after: { type: 'string', format: 'uuid' },
		position: { type: 'string', enum: ['first', 'last'] },
		revision: { type: 'integer', minimum: 1 },
		updated_by: { type: 'string', minLength: 1 },
	},
	additionalProperties: false,
};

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
					429: COMMON_ERROR_RESPONSES[429],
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
										projects: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										goals: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										sessions: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										prompts: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										agents: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										runtimes: { type: 'array', items: { $ref: '#/components/schemas/Record' } },
										orders: { type: 'array', items: orderSchema },
										as_of: { type: 'string', format: 'date-time' },
									},
								},
							},
						},
					},
					429: COMMON_ERROR_RESPONSES[429],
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
					...COMMON_ERROR_RESPONSES,
				},
			},
		},
		'/orders/{id}': {
			get: {
				operationId: 'getOrder',
				summary: 'Get an order collection',
				parameters: [orderIdParam],
				responses: {
					200: {
						description: 'Order',
						headers: SECURITY_HEADERS,
						content: { 'application/json': { schema: orderSchema } },
					},
					404: errorResponse('not_found'),
					429: COMMON_ERROR_RESPONSES[429],
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
			put: {
				operationId: 'replaceOrder',
				summary: 'Replace an order collection',
				description:
					'Full replacement. On full collections `items` must be an exact ' +
					'permutation of current members; on subset collections any ' +
					'duplicate-free member list is accepted.',
				parameters: [orderIdParam],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: orderPutBody } },
				},
				responses: {
					200: {
						description: 'Order',
						headers: SECURITY_HEADERS,
						content: { 'application/json': { schema: orderSchema } },
					},
					400: errorResponse('invalid_body / invalid_query'),
					404: errorResponse('not_found'),
					409: errorResponse('revision_conflict'),
					413: errorResponse('payload_too_large'),
					415: errorResponse('unsupported_media_type'),
					422: errorResponse('invalid_order / invalid_value'),
					429: COMMON_ERROR_RESPONSES[429],
					503: COMMON_ERROR_RESPONSES[503],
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
					200: {
						description: 'Order',
						headers: SECURITY_HEADERS,
						content: { 'application/json': { schema: orderSchema } },
					},
					400: errorResponse('invalid_body'),
					404: errorResponse('not_found'),
					409: errorResponse('revision_conflict'),
					413: errorResponse('payload_too_large'),
					415: errorResponse('unsupported_media_type'),
					422: errorResponse('invalid_order'),
					429: COMMON_ERROR_RESPONSES[429],
					503: COMMON_ERROR_RESPONSES[503],
				},
			},
		},
		...Object.assign({}, ...RESOURCE_KINDS.map((kind) => resourcePaths(kind))),
	},
	components: {
		schemas: {
			Record: recordSchema('projects'),
		},
	},
} as const;
