import { describe, expect, it } from 'vitest';
import { RESOURCE_INPUT_SPEC, RESOURCE_KINDS } from './contract.ts';
import { OPENAPI_DOC } from './openapi.ts';
import { managementRouter } from './router.ts';
import { IMMUTABLE_PATCH_FIELDS, RESOURCE_FIELD_KEYS } from './validate.ts';

/**
 * OpenAPI ↔ router consistency (Issue #1462 AC5).
 *
 * The served document must describe exactly the routes the router
 * registers — no missing contract, no documented-but-unserved route.
 * Router paths use Hono `:param` syntax; the document uses OpenAPI
 * `{param}` syntax, so the comparison normalises the segment marker.
 * `ALL` registrations (405 fallbacks, the 404 catch-all) are transport
 * plumbing, not contract operations, and are excluded.
 */

const HTTP_METHODS = ['GET', 'PUT', 'POST', 'PATCH', 'DELETE', 'HEAD'] as const;

function routerOps(): Set<string> {
	const ops = new Set<string>();
	for (const route of managementRouter.routes) {
		const method = route.method.toUpperCase();
		if (method === 'ALL') continue;
		ops.add(`${method} ${route.path.replace(/:([A-Za-z_]+)/g, '{$1}')}`);
	}
	return ops;
}

function docOps(): Set<string> {
	const ops = new Set<string>();
	for (const [path, item] of Object.entries(OPENAPI_DOC.paths)) {
		const operations = item as Record<string, unknown>;
		for (const method of HTTP_METHODS) {
			if (operations[method.toLowerCase()] !== undefined) ops.add(`${method} ${path}`);
		}
	}
	return ops;
}

describe('management OpenAPI consistency', () => {
	it('documents every registered route', () => {
		const missing = [...routerOps()].filter((op) => !docOps().has(op));
		expect(missing).toEqual([]);
	});

	it('documents no route the router does not serve', () => {
		const extra = [...docOps()].filter((op) => !routerOps().has(op));
		expect(extra).toEqual([]);
	});

	it('keeps the document self-describing at its own endpoint', () => {
		expect(routerOps()).toContain('GET /openapi.json');
		expect(docOps()).toContain('GET /openapi.json');
	});
});

/* ------------------------------------------------------------------ */
/* schema parity (review finding 4)                                    */
/* ------------------------------------------------------------------ */

type DocNode = Record<string, unknown> & {
	required?: string[];
	properties?: Record<string, DocNode>;
};

function paths(): Record<string, Record<string, DocNode>> {
	return OPENAPI_DOC.paths as unknown as Record<string, Record<string, DocNode>>;
}

function postBodySchema(kind: string): DocNode {
	return (
		(paths()[`/${kind}`]?.post?.requestBody as DocNode)?.content as Record<
			string,
			{ schema: DocNode }
		>
	)?.['application/json'].schema;
}

function patchBodySchema(kind: string): DocNode {
	return (
		(paths()[`/${kind}/{id}`]?.patch?.requestBody as DocNode)?.content as Record<
			string,
			{ schema: DocNode }
		>
	)?.['application/json'].schema;
}

const SERVER_METADATA = ['id', 'revision', 'created_at', 'updated_at'];

describe('OpenAPI schema parity with the validator contract', () => {
	it('POST schemas require exactly the spec fields + updated_by', () => {
		for (const kind of RESOURCE_KINDS) {
			const schema = postBodySchema(kind);
			expect([...(schema.required ?? [])].sort(), kind).toEqual(
				[...RESOURCE_INPUT_SPEC[kind].required, 'updated_by'].sort(),
			);
			// The accepted key set is the validator's field list plus
			// updated_by — no more, no less.
			expect(Object.keys(schema.properties ?? {}).sort(), kind).toEqual(
				[...RESOURCE_FIELD_KEYS[kind], 'updated_by'].sort(),
			);
			// Server metadata is never an input property.
			for (const key of SERVER_METADATA) {
				expect(schema.properties, `${kind}.${key}`).not.toHaveProperty(key);
			}
		}
	});

	it('PATCH schemas exclude immutable fields and require revision + updated_by', () => {
		for (const kind of RESOURCE_KINDS) {
			const schema = patchBodySchema(kind);
			expect([...(schema.required ?? [])].sort(), kind).toEqual(['revision', 'updated_by'].sort());
			const immutable = new Set(IMMUTABLE_PATCH_FIELDS[kind] ?? []);
			for (const key of immutable) {
				expect(schema.properties, `${kind}.${key}`).not.toHaveProperty(key);
			}
		}
	});

	it('order items are UUID arrays, never embedded records', () => {
		const components = OPENAPI_DOC.components.schemas as unknown as Record<string, DocNode>;
		for (const [name, schema] of Object.entries(components)) {
			const items = (schema.properties?.items ?? {}) as DocNode;
			if (name === 'Order') {
				expect((items.items as DocNode).format).toBe('uuid');
			} else {
				// Record schemas must not carry an `items` order field.
				expect(schema.properties).not.toHaveProperty('items');
			}
		}
	});

	it('documents Retry-After on 429 and method_not_allowed on writes', () => {
		const list = paths()['/projects']?.get;
		const responses = list?.responses as Record<string, DocNode>;
		const headers = (responses['429']?.headers ?? {}) as Record<string, DocNode>;
		expect(headers).toHaveProperty('Retry-After');
		expect(headers).toHaveProperty('Cache-Control');
		expect((responses['405'] as DocNode | undefined)?.description).toContain('method_not_allowed');
	});
});
