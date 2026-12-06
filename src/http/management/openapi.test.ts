import { describe, expect, it } from 'vitest';
import { OPENAPI_DOC } from './openapi';
import { managementRouter } from './router';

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
