/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';
import routeCoverage from '../../../quality/release/route-coverage.json';
import { findIds } from '../../../scripts/check-public/private-ids.mjs';
import toolsManifest from '../../../src/tools/manifest.json';
import {
	applyPortfolioSchema,
	clearPortfolioTables,
	seedPortfolioRow,
} from '../fixtures/portfolio-d1.ts';
import { applyReactionsSchema } from '../fixtures/reactions-d1.ts';

/**
 * SSR-payload internal-id gate (Issue #1009).
 *
 * `scripts/check-public/private-ids.mjs` scans source copy
 * surfaces, but a loader can still serialise an internal field into
 * the `$_TSR` dehydrated payload — exactly the #1005 defect class
 * (manifest internals reaching the visitor). Source scanning cannot
 * see that: the leak only exists in the rendered document.
 *
 * This suite closes the gap from the other side: it fetches every
 * public SSR route's real Worker HTML — which embeds the dehydrated
 * loader payload — and applies the SAME detection rules the copy gate
 * uses. Any repo path, internal field name, issue ref or release ref
 * in the bytes a visitor receives fails the build.
 *
 * `/admin/**` is absent: it sits behind the auth boundary and its
 * content is owner-approved by definition (same scope rule as
 * `privacy-projection.test.ts`). The one exception is
 * `/admin/login`, which `quality/release/route-coverage.json` declares
 * `audience: public` — it is scanned like any other public document.
 *
 * The scanned set is DERIVED, not hand-listed: static public routes
 * come from `quality/release/route-coverage.json` (the same roster
 * `routes:quality:check` keeps honest against the route tree), and
 * `/tools/<slug>` is expanded over every slug in
 * `src/tools/manifest.json` — a `host_disabled` or `blocked` Tool
 * still serializes loader state into `$_TSR`, which is exactly the
 * #836 / #994 defect class. A coverage test below fails when a
 * public route exists that this suite does not fetch.
 */
const PUBLIC_FIXTURE_SLUG = 'id-fixture-public';

interface CoverageRoute {
	readonly audience?: string;
	readonly addressable?: boolean;
	readonly path?: string;
}

const PUBLIC_ROUTES = (routeCoverage.routes as readonly CoverageRoute[]).filter(
	(route) => route.audience === 'public' && route.addressable === true,
);

/** Concrete documents fetched for each dynamic (`$param`) public route. */
const DYNAMIC_ROUTE_SAMPLES: Readonly<Record<string, readonly string[]>> = {
	'/portfolio/$slug': [`/portfolio/${PUBLIC_FIXTURE_SLUG}`],
	'/tools/$slug': toolsManifest.tools.map((tool) => `/tools/${tool.slug}`),
};

const STATIC_PUBLIC_PATHS = PUBLIC_ROUTES.filter(
	(route) => typeof route.path === 'string' && !route.path.includes('$'),
).map((route) => route.path as string);

const PUBLIC_SSR_PATHS = [
	...STATIC_PUBLIC_PATHS,
	...Object.values(DYNAMIC_ROUTE_SAMPLES).flat(),
] as const;

/**
 * Public JSON surfaces that answer without an API key. `/api/v1/*`
 * bodies are scanned with the same rules — an internal field name in
 * a JSON key is the same leak class as one in HTML.
 */
const PUBLIC_JSON_PATHS = ['/api/v1/health', '/api/v1/db/ping'] as const;

/**
 * Error documents (Issue #1009 follow-up). A failed request still
 * returns an HTML document whose `$_TSR` payload can carry MORE than
 * a success payload: TanStack's `ShallowErrorPlugin` serialises the
 * failed match's `error.message` into the dehydrated state
 * (`test/contract/errors/states.test.ts` pins that the message —
 * and only the message — travels). An error message authored from
 * internals (a repo path, a schema field name, an Issue ref) is the
 * same leak class as a loader field, so every error surface this
 * suite can produce cheaply is scanned with the same rules:
 *
 *   - unmatched path → router `defaultNotFoundComponent` (404)
 *   - valid slug, no row → route `notFound()` (404)
 *   - unknown tool slug → route `notFoundComponent` (404)
 *   - repeated `?facets=` → `validateSearch` failure → error surface
 *     (the serialized search error is the payload canary)
 *   - slug rejected by `SlugSchema` INSIDE the loader → a real thrown
 *     loader error → `defaultErrorComponent` (5xx); the ZodError
 *     message is what `ShallowErrorPlugin` would ship
 *
 * A genuine loader-throw 503 (`D1_ERROR` → redacted
 * `portfolio_unavailable (ref=…)`) is pinned message-only by
 * `error-states.test.ts`; this file's pool applies the portfolio
 * schema, so that failure cannot be produced here without
 * fabricating one.
 */
const ERROR_DOCUMENT_PATHS = [
	'/this-route-does-not-exist-1009',
	'/portfolio/id-fixture-missing',
	'/tools/no-such-tool-1009',
	'/portfolio?facets=a&facets=b',
	'/portfolio/Invalid_Slug',
] as const;

interface ScanHit {
	readonly rule: string;
	readonly match: string;
}

/**
 * References that are allowlisted pending owner triage — the same
 * "intentional technical description" class Issue #837 O-8 reserves
 * for reasoned exceptions, never a silent suppression:
 *
 *   - `/design-system` is the public design-system documentation
 *     surface; naming `src/editorial/` token sources, verification
 *     fixtures and the Issues that shipped a decision is its authored
 *     content, not leaked internals.
 *   - `/projects/dotfiles` renders authored portfolio copy that
 *     documents this repo's ADR layout; the paths are the
 *     project's subject matter.
 *   - `/` `src/home/digits/*.webp` are Vite `?url` asset imports.
 *     The workerd test pool resolves them to source paths; a
 *     production `vite build` emits content-hashed `/assets/` URLs,
 *     so the match cannot appear in deployed HTML. It is a
 *     test-env artefact, listed here so the gate stays
 *     strict everywhere else.
 *
 * Each entry is prefix-matched on `match`; removing an entry makes
 * the corresponding finding fail again — the list only shrinks.
 */
const ALLOWED_REFERENCES: readonly { path: string; rule: string; matchPrefix: string }[] = [
	{ path: '/design-system', rule: 'repo-path', matchPrefix: 'src/editorial/' },
	{ path: '/design-system', rule: 'repo-path', matchPrefix: 'docs/verification/' },
	{ path: '/design-system', rule: 'repo-path', matchPrefix: 'src/styles.css' },
	{ path: '/design-system', rule: 'issue-ref', matchPrefix: 'Issue #' },
	{ path: '/projects/dotfiles', rule: 'repo-path', matchPrefix: 'docs/adr/' },
	{ path: '/', rule: 'repo-path', matchPrefix: 'src/home/digits/' },
	// `/stack` publishes repo-path labels (`src/server.ts`,
	// `quality/profile.yaml`) as authored subject matter — the stack
	// page's whole content is the repository's own structure.
	{ path: '/stack', rule: 'repo-path', matchPrefix: 'src/server.ts' },
	{ path: '/stack', rule: 'repo-path', matchPrefix: 'quality/profile.yaml' },
];

function isAllowed(path: string, hit: ScanHit): boolean {
	return ALLOWED_REFERENCES.some(
		(entry) =>
			entry.path === path && entry.rule === hit.rule && hit.match.startsWith(entry.matchPrefix),
	);
}

function scanBody(path: string, body: string): string[] {
	const hits: ScanHit[] = [];
	// The detector works on candidate text; the whole document is fed
	// as one candidate so matches inside embedded JSON (`$_TSR`)
	// count the same as visible markup.
	for (const hit of findIds(body)) {
		hits.push({ rule: hit.rule as string, match: hit.match });
	}
	return hits
		.filter((hit) => !isAllowed(path, hit))
		.map((hit) => `${path} [${hit.rule}] "${hit.match}"`);
}

beforeAll(async () => {
	await applyReactionsSchema(env.DB);
	await applyPortfolioSchema(env.DB);
	await clearPortfolioTables(env.DB);
	await seedPortfolioRow(env.DB, PUBLIC_FIXTURE_SLUG, {
		title: 'Id Fixture Project',
		summary: '公開可能な 1 行サマリー。',
	});
});

describe('public surface — no internal ids reach rendered bytes', () => {
	it('fixture: the detector fires on a synthetic leak (non-vacuity)', () => {
		const hits = scanBody(
			'fixture',
			'<html><body><script>window.__TSR__ = {"source":"src/tools/manifest.json","note":"see Issue #465 and release-0-9-0"}</script></body></html>',
		);
		expect(hits.length).toBeGreaterThanOrEqual(3);
	});

	it('fixture: ordinary public copy passes clean', () => {
		const hits = scanBody(
			'fixture',
			'<html><body><p>Tools, portfolio, keyboard layouts and contact.</p><a href="/portfolio">Works</a></body></html>',
		);
		expect(hits).toEqual([]);
	});

	it('coverage: every public addressable route in the roster is fetched', () => {
		const fetched = new Set<string>(PUBLIC_SSR_PATHS);
		for (const route of PUBLIC_ROUTES) {
			const path = route.path as string;
			if (!path.includes('$')) {
				expect(fetched.has(path), `public route ${path} has no scanned document`).toBe(true);
				continue;
			}
			const samples = DYNAMIC_ROUTE_SAMPLES[path];
			expect(samples, `dynamic public route ${path} declares no scanned sample`).toBeDefined();
			for (const sample of samples ?? []) {
				expect(fetched.has(sample), `dynamic route ${path} sample ${sample} is not fetched`).toBe(
					true,
				);
			}
		}
	});

	for (const path of PUBLIC_SSR_PATHS) {
		it(`GET ${path} carries no internal id`, { timeout: 30_000 }, async () => {
			const response = await SELF.fetch(`https://example.com${path}`);
			expect(response.status).toBe(200);
			const html = await response.text();
			expect(scanBody(path, html)).toEqual([]);
		});
	}

	for (const path of PUBLIC_JSON_PATHS) {
		it(`GET ${path} carries no internal id`, { timeout: 30_000 }, async () => {
			const response = await SELF.fetch(`https://example.com${path}`);
			expect([200, 404]).toContain(response.status);
			const body = await response.text();
			expect(scanBody(path, body)).toEqual([]);
		});
	}

	for (const path of ERROR_DOCUMENT_PATHS) {
		it(`GET ${path} (error document) carries no internal id`, { timeout: 30_000 }, async () => {
			const response = await SELF.fetch(`https://example.com${path}`);
			// Non-vacuity: the request must actually fail — a 200 here
			// means the fixture stopped exercising the error surface.
			expect(response.status).toBeGreaterThanOrEqual(400);
			const html = await response.text();
			expect(scanBody(path, html)).toEqual([]);
		});
	}
});
