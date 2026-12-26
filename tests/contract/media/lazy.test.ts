/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { listAllTools } from '../../../src/tools/registry.ts';
import { REACTIONS_MIGRATIONS } from '../../support/reactions-schema.ts';

/**
 * Lazy media / iframe contract (Issue #487).
 *
 * What this proves
 * ----------------
 * The first paint of `/` must not pull in anything the visitor has not
 * asked for yet:
 *
 *   - no Tool artifact (`/tools/<slug>/app/**`) in any *element*;
 *     ProtoType alone is a ~1.5 MB Vite bundle (gsap + three.js +
 *     pixi.js + recharts), so one accidental reference on the home
 *     surface is the most expensive regression this repository could
 *     ship;
 *   - no `<iframe>` / `<video>` / `<audio>` element, i.e. no embedded
 *     document that starts its own subresource fetch on load;
 *   - no `<link rel="preload|prefetch">` hint pointing at a Tool
 *     artifact — a page that "lazily" preloads it is not lazy;
 *   - every `<img>` declares its own `loading` mode, so no image is
 *     left on the implicit `eager` default;
 *   - the enabled home counter renders its seven inline SVG digits,
 *     without digit image elements.
 *
 * The positive control matters as much as the negative assertions:
 * `/tools/<slug>` MUST still mount its iframe as soon as the visitor
 * asks for the Tool. A "lazy" contract that also removed the Tool
 * shell would satisfy every assertion above while breaking the product.
 *
 * Issue #498 refines what "asks for the Tool" means, without weakening
 * this contract: a Tool that DECLARES third-party contacts publishes
 * that declaration in the manifest (`delivery.privacy`), and the frame
 * mounts directly (PR #914 removed the former click_to_load gate by
 * owner decision). The eager mount is the positive control below; the
 * frame's own behaviour in a browser lives in
 * `tests/browser/tools/prototype.spec.ts` / `tests/browser/lazy-media.spec.ts`.
 *
 * Element scope, not document scope
 * ---------------------------------
 * TanStack Start serialises every loader payload into the
 * `<script class="$tsr">` hydration stream, so `/tools` HTML *does*
 * contain the string `/tools/prototype/app/index.html` — as inert
 * route data the browser never fetches. Assertions therefore run over
 * markup with `<script>` bodies removed. What the browser actually
 * pulls over the wire is measured separately, from a real browser, in
 * `tests/browser/lazy-media.spec.ts`.
 *
 * Why a workerd SELF test and not Playwright
 * ------------------------------------------
 * This suite is a *contract*, not a benchmark, so it has to run in
 * `validate:fast` (`quality/profile.yaml#gates.fast`) — the gate every
 * PR and every release-branch push gets. Playwright E2E runs only on
 * pushes to `main` / `release-*` and on `ui-change` PRs, and
 * `tests/browser/lazy-media.spec.ts` builds the throttled browser waterfall on
 * top of the same rules. The two are deliberately not merged: a
 * throttled measurement is a number with a variance, and a number with
 * a variance does not belong in a gate that has to stay deterministic.
 *
 * Fixture notes
 * -------------
 * Schema bootstrap: the home route reads `reactions` and
 * `reaction_emoji_catalog`, so the tables are applied here from the
 * shared `tests/support/reactions-schema.ts` fixture. Exercise the actual
 * counter boundary with two responses. An upstream failure cannot be
 * evidence that a page rendered seven digits for a measured count.
 *
 * Each page state is fetched once, in `beforeAll`. workerd pays a
 * one-off ~5 s initialisation on the first `SELF.fetch` of a suite,
 * which is uncomfortably close to the 5 s per-test timeout; a hook has
 * more headroom, and one fetch per path is also the honest shape for
 * a document-level contract.
 */

/** `<iframe …>`, `<video …>`, `<audio …>` in any casing. */
const EMBEDDED_MEDIA = /<(iframe|video|audio)\b/i;

const D1 = () => env.DB;

/**
 * Tool artifact namespaces (`/tools/<slug>/app`) from the manifest.
 *
 * `flatMap` rather than `filter().map()`: the predicate tests
 * `tool.delivery.kind`, and TypeScript only narrows `tool.delivery`
 * inside the branch body — a `.filter()` callback returning a boolean
 * is not a type predicate, so `artifact_path` would not exist on the
 * surviving `ManifestTool` values.
 */
const TOOL_ARTIFACT_PATHS = listAllTools().flatMap((tool) =>
	tool.delivery.kind === 'same_origin_static' ? [tool.delivery.artifact_path] : [],
);

const DISABLED_TOOL = listAllTools().find((tool) => tool.delivery.kind === 'host_disabled');

/**
 * An embeddable Tool whose manifest entry declares NO third-party
 * origin (Issue #498), i.e. the one whose shell still mounts its
 * iframe on the server. Read from the manifest rather than hard-coded
 * so the positive control follows the declaration instead of a slug.
 */
const UNGATED_TOOL = listAllTools().find(
	(tool) =>
		tool.delivery.kind === 'same_origin_static' &&
		(tool.delivery.privacy?.third_party_origins?.length ?? 0) === 0,
);

/**
 * Width of the counter digit strip (`DIGIT_SLOTS` in
 * `src/home/access/tiles.tsx`). Mirrored rather than imported because
 * the import would make this contract depend on a private constant of
 * the component it is asserting on; the component's own unit test
 * (`src/home/access/tiles.test.tsx`) pins the same number from the
 * other side.
 */
const DIGIT_SLOTS = 7;

/** Markup with hydration `<script>` bodies removed. */
function markup(html: string): string {
	return html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
}

/** `<img …>` opening tags, in document order. */
function imgTags(html: string): string[] {
	return [...markup(html).matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
}

async function fetchDocument(path: string): Promise<string> {
	const res = await SELF.fetch(`https://example.com${path}`);
	expect(res.status, `GET ${path} must render 200 to assert on its markup`).toBe(200);
	return (await res.text()).replaceAll('<!-- -->', '');
}

async function fetchHome(count: number | null) {
	const upstream = vi.spyOn(globalThis, 'fetch').mockImplementation(async (request, options) => {
		const req = new Request(request, options);
		const url = new URL(req.url);
		if (url.origin === 'https://example.com') {
			if (req.method === 'POST' && url.pathname === '/api/v1/access/hit')
				return Response.json({ ok: true });
			if (
				req.method === 'GET' &&
				url.pathname === '/api/v1/access/count/home-page' &&
				count !== null
			)
				return Response.json({ count, first_hit: 1, last_hit: 2 });
		}
		return new Response(null, { status: 503 });
	});
	try {
		return await fetchDocument('/');
	} finally {
		upstream.mockRestore();
	}
}

let failedRead: string;
let home: string;
let toolsIndex: string;
let toolRoute: string;
let ungatedToolRoute: string;
let disabledRoute: string | undefined;

beforeAll(async () => {
	await applyD1Migrations(D1(), REACTIONS_MIGRATIONS);
	// Issue #771 wired the last `host_disabled` Tool (business-mail-block)
	// to `same_origin_static`, so zero is now the expected end state: the
	// disabled-route assertion below skips rather than requiring a
	// disabled entry to exist. A future disabled entry is still covered,
	// because the route is read from the manifest, not hard-coded.
	expect(
		UNGATED_TOOL,
		'the manifest must keep at least one embeddable Tool that declares no third-party contact',
	).toBeDefined();
	home = await fetchHome(42);
	failedRead = await fetchHome(null);
	[toolsIndex, toolRoute, ungatedToolRoute, disabledRoute] = await Promise.all([
		fetchDocument('/tools'),
		fetchDocument('/tools/prototype'),
		fetchDocument(`/tools/${UNGATED_TOOL?.slug}`),
		DISABLED_TOOL ? fetchDocument(`/tools/${DISABLED_TOOL.slug}`) : Promise.resolve(''),
	]);
});

describe('lazy media / iframe contract (Issue #487)', () => {
	it('the manifest still declares a same-origin Tool artifact to guard', () => {
		// Guards the assertions below from degrading into vacuous
		// truth: if every Tool were `host_disabled`, "no artifact
		// reference on home" would prove nothing.
		expect(TOOL_ARTIFACT_PATHS.length).toBeGreaterThan(0);
	});

	it('home mounts no iframe / video / audio element', () => {
		expect(home).not.toMatch(EMBEDDED_MEDIA);
	});

	it('home markup references no Tool artifact path', () => {
		const html = markup(home);
		for (const artifactPath of TOOL_ARTIFACT_PATHS) {
			expect(html).not.toContain(artifactPath);
		}
	});

	it('home emits no preload / prefetch hint for a Tool artifact', () => {
		// Scoped to Tool artifacts on purpose. Vite's dev-mode SSR
		// import analysis can inject hints for URL assets in development;
		// this contract only forbids hints for Tool artifacts.
		const html = markup(home);
		const hints = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
		for (const hint of hints) {
			for (const artifactPath of TOOL_ARTIFACT_PATHS) {
				expect(hint).not.toContain(artifactPath);
			}
		}
	});

	it('every <img> on home declares an explicit loading mode', () => {
		const tags = imgTags(home);
		for (const tag of tags) {
			expect(tag).toMatch(/\sloading="(lazy|eager)"/);
		}
	});

	it('enabled home counter renders seven inline SVG digits with an accessible name', () => {
		const html = markup(home);
		const digits = [...html.matchAll(/<svg\b[^>]*data-digit-construction[^>]*>/g)];
		const namedStrip = [...html.matchAll(/<[^>]+>/g)].some(
			([tag]) => /role="img"/.test(tag) && /aria-label="42 page views"/.test(tag),
		);
		expect(namedStrip).toBe(true);
		expect(digits).toHaveLength(DIGIT_SLOTS);
		expect(html).not.toMatch(/src="[^"]*\/\d\.webp(?:\?|"|&)/i);
	});

	it('a failed count is not drawn as seven zeroes or announced as a measurement', () => {
		const html = markup(failedRead);
		expect(html).toContain('aria-label="counter disabled"');
		expect(html).not.toContain('data-digit-construction');
		expect(html).not.toMatch(/aria-label="[^"]*page views"/);
	});

	it('a Tool that declares no third-party contact mounts its iframe eagerly (positive control)', () => {
		// `readmark` declares an empty contact list (Issue #498). The
		// shell mounts the frame directly for EVERY embeddable Tool
		// (PR #914 removed the consent gate); this readmark leg keeps the
		// eager mount asserted on a zero-contact Tool, so a regression
		// that deferred or gated frames fails here rather than passing
		// silently.
		const html = markup(ungatedToolRoute);
		const iframes = [...html.matchAll(/<iframe\b[^>]*>/gi)].map((match) => match[0]);
		expect(iframes).toHaveLength(1);
		expect(iframes[0]).toContain('src="/tools/readmark/app/index.html"');
		// ADR-0020: a first-party Tool is served without a sandbox. The
		// iframe is a layout / URL / CSS-DOM container, not a security
		// boundary, so the rendered HTML must carry NO sandbox attribute.
		expect(iframes[0]).not.toContain('sandbox=');
		expect(iframes[0]).toContain('referrerPolicy="no-referrer"');
	});

	it('a Tool that declares third-party contacts still mounts its frame (#498, PR #914)', () => {
		// ProtoType's artefact pulls Google Fonts / Typekit / Apps Script
		// on load; the manifest `delivery.privacy` declaration is the
		// published disclosure of that. PR #914 removed the consent gate,
		// so the frame mounts even for a Tool WITH declared contacts — a
		// regression that re-gated declared-contact Tools fails here.
		// The HOST markup carries exactly the one same-origin frame and
		// no other media element.
		const html = markup(toolRoute);
		const iframes = [...html.matchAll(/<iframe\b[^>]*>/gi)].map((match) => match[0]);
		expect(iframes).toHaveLength(1);
		expect(iframes[0]).toContain('src="/tools/prototype/app/index.html"');
		expect(html).not.toMatch(/<(video|audio)\b/i);
	});

	it.skipIf(!DISABLED_TOOL)('a host_disabled Tool mounts no iframe and no artifact', () => {
		const html = markup(disabledRoute ?? '');
		expect(html).not.toMatch(EMBEDDED_MEDIA);
		expect(html).not.toContain('/app/index.html');
	});

	it('the Tool index names Tools but never points at a Tool bundle', () => {
		// `/tools` is one click from home, so it is the only Tool
		// surface a visitor reaches without asking for a Tool.
		expect(toolsIndex).not.toMatch(EMBEDDED_MEDIA);
		for (const artifactPath of TOOL_ARTIFACT_PATHS) {
			expect(markup(toolsIndex)).not.toContain(artifactPath);
		}
	});
});
