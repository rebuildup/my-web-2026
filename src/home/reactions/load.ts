import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestUrl, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import type { ReactionAggregate } from '../../http/reactions/schema';
import { createAuditLogger } from '../../logging/logger';
import type { CatalogEntry } from '../../reactions/emoji-catalog';
import {
	MAX_EMOJI_SLUG_LEN,
	insertCatalogEntry,
	loadCatalog,
	validateCodepoint,
	validateSlug,
} from '../../reactions/emoji-catalog';
import { HOME_REACTIONS_TARGET as _homeReactionsTarget, isValidReactionTarget } from '../../reactions/targets';
import type { DataSourceDescriptor } from '../status/data-source';
import {
	ACTOR_COOKIE_MAX_AGE_SECONDS as _actorCookieMaxAgeSeconds,
	buildActorCookieSetHeader,
	generateActorId,
	isWellFormedActorId,
	readActorIdFromCookieHeader,
} from './cookie';
import { validateEmojiSlug } from './emoji-catalog';
import { readProductionReactionAggregates } from './production-read';

const reactionsLogger = createAuditLogger('home.reactions');

/**
 * The TanStack Start import-protection plugin forbids
 * `@tanstack/react-start/server` imports from code reachable on the
 * client (i.e. files reachable from `src/router.tsx` through
 * `src/home/public.ts`). The plugin's static analyser treats free
 * functions as client-reachable; only the body of a
 * `createServerFn().handler()` callback is recognised as
 * server-only.
 *
 * Therefore the upstream origin is **passed in** to every impl as a
 * required `upstreamOrigin` parameter. The handler resolves it
 * inline via `getRequestUrl().origin` (which is allowed inside
 * `.handler()`); tests / scripts pass a literal so `getRequestUrl`
 * never runs outside the server runtime (where it throws `No
 * StartEvent found in AsyncLocalStorage`).
 *
 * `cloudflare:workers` follows the same rule for the same reason
 * (Issue #509): a module-level `import { env } from
 * 'cloudflare:workers'` is evaluated when the module is loaded, so it
 * stays in the graph of every client that imports this file — and the
 * Storybook preview has no start compiler plugin to strip the handler
 * bodies that make the rest of this module server-only. Each handler
 * therefore resolves the bindings it needs with `await import(…)`
 * **inside** the `.handler()` body, which is the one position the
 * plugin, and `script/checkStorybookOwnership.mjs`, treat as
 * Worker-only.
 */

/**
 * Home → reactions integration (ADR-0011, Ticket E / branch 37;
 * Ticket G / branch 39 extends this with a DB-backed catalog).
 *
 * The home is its **own consumer** of the reactions API: it holds an
 * API key in `env.MY_WEB_2026_CONSUMER_API_KEY` (provisioned once per
 * environment via `script/bootstrapHomeApiKey.mjs`) and self-calls
 * `/api/v1/reactions` over the same `fetch` boundary that the
 * external API uses.
 *
 * Visitor identity round-trips via the anonymous `mw_actor_id`
 * cookie. On a first visit we generate a fresh 32-hex value, set the
 * `Set-Cookie` header on the SSR response, and forward it as
 * `actor_id` on PUT/DELETE. On subsequent visits the same value is
 * read from the request cookie and reused — the reactions API
 * dedupes at `(target_key, principal, actor_id, kind, value)`, so a
 * returning visitor sees their own reactions.
 *
 * Aggregate scope: per ADR-0011 §3, the home sees aggregates scoped
 * to its own principal (API key id). Cross-principal rolls up are
 * out of scope.
 *
 * Catalog source: Ticket G (branch 39) replaces the hard-coded
 * catalog that lived in `emoji-catalog.ts` with the DB-backed
 * `reaction_emoji_catalog` table. The loader primes the active
 * catalog once per SSR pass and threads it through
 * `HomeReactionsData.catalog` so the widget renders the up-to-date
 * slug set; the write path validates against the same catalog.
 *
 * Graceful degradation: if the API key is missing (operator has not
 * run the bootstrap yet), `getHomeReactions` returns an empty list
 * and the write fns short-circuit. The widget renders a disabled
 * state in that case — see `widget.tsx`. The same rule applies to
 * the DB-backed catalog read: it is best-effort (see
 * `loadCatalogDegraded`) because a storage failure must not turn the
 * highest-traffic public page into a rendered D1 error (Issue
 * #457).
 *
 * Upstream origin: the loader self-calls `/api/v1/reactions` and
 * `/api/v1/access/*` against the same origin it was invoked from.
 * In dev that is `http://127.0.0.1:3000` (Vite speaks plain HTTP and
 * does not inject `x-forwarded-proto`); in production it is
 * `https://rebuildup.dev` via `wrangler.production.jsonc`'s
 * `BETTER_AUTH_URL`. TanStack Start's `getRequestUrl()` returns a
 * URL with the right protocol in both environments, so the impls
 * use its `.origin` for the upstream URL. The `upstreamOrigin`
 * parameter lets tests / scripts inject a literal origin without
 * going through the server runtime (which would throw — see
 * `getRequestUrl`'s `No StartEvent found in AsyncLocalStorage`).
 */

const TargetKeySchema = z.string().min(1).max(256);
const ReactionKindSchema = z.enum(['emoji', 'image']);
// Slug validation runs at the catalog seam — rejects malformed
// values before they reach the upstream reactions API. The schema
// itself only enforces "non-empty ≤ MAX_EMOJI_SLUG_LEN" so the
// failure carries a domain-specific error message.
const ReactionValueSchema = z.string().min(1).max(MAX_EMOJI_SLUG_LEN);
// Optional codepoint supplied by the picker — used to auto-register
// unknown emoji slugs at click time. See `addHomeReactionImpl` for
// the full contract.
const ReactionCodepointSchema = z.string().min(1).max(16);

const GetInput = z.object({ target: TargetKeySchema });
const PutInput = z.object({
	target: TargetKeySchema,
	kind: ReactionKindSchema,
	value: ReactionValueSchema,
	codepoint: ReactionCodepointSchema.optional(),
});
const DeleteInput = z.object({
	target: TargetKeySchema,
	kind: ReactionKindSchema,
	value: ReactionValueSchema,
});

export interface HomeReactionsData {
	target_key: string;
	aggregates: readonly ReactionAggregate[];
	/**
	 * This visitor's current reactions on the target — flat
	 * `{kind, value}[]` filtered by `(target_key, principal,
	 * actor_id)`. Drives the widget's toggle predicate (P1 review
	 * finding: the previous widget code conflated the public
	 * aggregate count with "this visitor's selection", so a second
	 * visitor to click an existing emoji optimistically sent
	 * DELETE on a row they never owned). Empty for first-time
	 * visitors (no `mw_actor_id` cookie yet).
	 */
	viewer_reactions: readonly { kind: 'emoji' | 'image'; value: string }[];
	/** DB-backed active catalog (Ticket G, branch 39). Sorted by slug. */
	catalog: readonly CatalogEntry[];
	enabled: boolean;
}

export interface HomeReactionMutationResult {
	ok: boolean;
	reason?:
		| 'api_key_unconfigured'
		| 'upstream_error'
		| 'invalid_body'
		| 'rate_limited'
		| 'production_readonly';
	created?: boolean;
	deleted?: boolean;
}
export interface HomeReactionsEnv {
	MY_WEB_2026_CONSUMER_API_KEY?: string;
	MY_WEB_2026_REACTIONS_TARGET?: string;
	BETTER_AUTH_URL?: string;
	DB?: D1Database;
	/** Issue #377 — the development data source. */
	MY_WEB_2026_DATA_SOURCE?: string;
	/** Issue #186 — the mock gate of the external boundary. */
	LOCAL_API_MODE?: string;
}

export interface HomeReactionsRequestContext {
	/** Forwarded protocol header (used for the cookie Secure flag). */
	proto: string | undefined;
	/** Incoming `Cookie` header (read for `mw_actor_id`). */
	cookie: string | undefined;
}

/**
 * Best-effort catalog read for the public home surfaces.
 *
 * The catalog is a *widget input*, not the page: when it cannot be
 * read (D1 outage, a deployment whose `reaction_emoji_catalog`
 * migration has not run) the reactions widget renders with no
 * catalog instead of the whole `/` route throwing. Before Issue #457
 * this read was unguarded, so the provider's message
 * (`D1_ERROR: no such table: reaction_emoji_catalog: SQLITE_ERROR`)
 * reached the highest-traffic public screen through TanStack Start's
 * `ShallowErrorPlugin`.
 *
 * This mirrors the sibling home loaders, which already degrade rather
 * than throw (`getHomeCounter` in `src/home/access/load.ts`,
 * `probeCloudflareHealth` in `src/cloudflare/health.ts`). The internal
 * error goes to the redacting logger only; the visitor sees an empty
 * catalog.
 */
async function loadCatalogDegraded(db: D1Database | null): Promise<readonly CatalogEntry[]> {
	if (!db) return [];
	try {
		return await loadCatalog(db);
	} catch (err) {
		reactionsLogger.error('catalog read failed — degrading to an empty catalog', err);
		return [];
	}
}

/**
 * Call the upstream reactions API without letting a transport failure
 * escape the loader.
 *
 * The self-call targets the same Worker, so a rejection here means the
 * request never got an answer at all. Letting that reject would throw
 * the `/` route loader — the same rendered-error-screen path the
 * catalog read had. The upstream 4xx/5xx answer is already redacted by
 * the external boundary; a rejected `fetch` carries no contract at all,
 * so it degrades to the same empty widget state. Returns `null` when
 * the call could not be completed.
 */
async function fetchUpstreamSafely(
	operation: 'get' | 'add' | 'remove',
	fetcher: typeof fetch,
	url: string,
	init: RequestInit,
): Promise<Response | null> {
	try {
		return await fetcher(url, init);
	} catch (err) {
		reactionsLogger.error(`upstream ${operation} could not be reached`, err);
		return null;
	}
}

/**
 * Read-only upstream caller for `getHomeReactions`. Returns the parsed
 * payload; callers decide how to render. Returns `enabled: false`
 * when the upstream API key is not configured so the caller can
 * short-circuit to the disabled widget state.
 *
 * Also reads the DB-backed catalog (`reaction_emoji_catalog`) once
 * per call. The loader runs inside the Worker, so `env.DB` is the
 * canonical D1 binding. The catalog read is best-effort — see
 * `loadCatalogDegraded`.
 */
export async function getHomeReactionsImpl(
	envLike: HomeReactionsEnv,
	ctx: HomeReactionsRequestContext,
	target: string,
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	db: D1Database | null = (envLike.DB ?? null) as D1Database | null,
	dataSource?: DataSourceDescriptor,
): Promise<HomeReactionsData> {
	// Issue #377 — in the production-readonly development mode the
	// API path cannot answer (the development API key is not a row in
	// the production database, and every API answer is scoped to the
	// calling principal), so the aggregates are read straight from the
	// binding. The catalog was already read from the binding, so the
	// widget shows the production emoji catalogue as well.
	if (dataSource?.production_binding_read) {
		const catalog = db ? await loadCatalogDegraded(db) : [];
		if (!db) {
			return {
				target_key: target,
				aggregates: [],
				viewer_reactions: [],
				catalog,
				enabled: false,
			};
		}
		try {
			const aggregates = await readProductionReactionAggregates(db, target);
			return {
				target_key: target,
				aggregates,
				viewer_reactions: [],
				catalog,
				enabled: true,
			};
		} catch (err) {
			reactionsLogger.error('production reaction aggregate read failed', err);
			return { target_key: target, aggregates: [], viewer_reactions: [], catalog, enabled: true };
		}
	}
	const apiKey = envLike.MY_WEB_2026_CONSUMER_API_KEY;
	if (!apiKey || apiKey.length === 0) {
		reactionsLogger.warn('consumer API key not configured — returning empty');
		return {
			target_key: target,
			aggregates: [],
			viewer_reactions: [],
			catalog: [],
			enabled: false,
		};
	}
	// Forward the visitor's actor id (if any) so the upstream GET
	// returns `viewer_reactions` alongside the public aggregates.
	// First-time visitors have no cookie yet → no `actor_id` query
	// param → upstream returns the legacy shape (no viewer state),
	// which we mirror as `[]` here.
	const existingActorId = readActorIdFromCookieHeader(ctx.cookie);
	const query = new URLSearchParams({ target });
	if (existingActorId) query.set('actor_id', existingActorId);
	const upstream = `${upstreamOrigin}/api/v1/reactions?${query.toString()}`;
	const [response, catalog] = await Promise.all([
		fetchUpstreamSafely('get', fetcher, upstream, {
			method: 'GET',
			headers: {
				authorization: `Bearer ${apiKey}`,
				accept: 'application/json',
			},
		}),
		db ? loadCatalogDegraded(db) : Promise.resolve([] as readonly CatalogEntry[]),
	]);
	if (response === null) {
		return { target_key: target, aggregates: [], viewer_reactions: [], catalog, enabled: true };
	}
	if (!response.ok) {
		reactionsLogger.error('upstream failed (GET)', {
			status: response.status,
			body: await response.text(),
		});
		return { target_key: target, aggregates: [], viewer_reactions: [], catalog, enabled: true };
	}
	const payload = (await response.json()) as {
		target_key?: string;
		aggregates?: readonly ReactionAggregate[];
		viewer_reactions?: readonly { kind: 'emoji' | 'image'; value: string }[];
	};
	return {
		target_key: payload.target_key ?? target,
		aggregates: payload.aggregates ?? [],
		viewer_reactions: payload.viewer_reactions ?? [],
		catalog,
		enabled: true,
	};
}

/**
 * Read the existing actor id from the request cookie, or generate a
 * fresh one and return a `Set-Cookie` header value the caller can
 * attach to the SSR response.
 */
export function resolveOrIssueActorId(
	cookieHeader: string | undefined | null,
	secure: boolean,
): {
	actorId: string;
	setCookieHeader: string | null;
} {
	const existing = readActorIdFromCookieHeader(cookieHeader);
	if (existing) return { actorId: existing, setCookieHeader: null };
	const fresh = generateActorId();
	return { actorId: fresh, setCookieHeader: buildActorCookieSetHeader(fresh, secure) };
}

async function loadCatalogForWrite(envLike: HomeReactionsEnv): Promise<readonly CatalogEntry[]> {
	// Same degradation rule as the read path (Issue #457): a failed
	// catalog read makes the emoji look unregistered, which the write
	// paths answer as `invalid_body` — never as a throw.
	return loadCatalogDegraded((envLike.DB ?? null) as D1Database | null);
}

export async function addHomeReactionImpl(
	envLike: HomeReactionsEnv,
	ctx: HomeReactionsRequestContext,
	input: { target: string; kind: 'emoji' | 'image'; value: string; codepoint?: string },
	actorId: string,
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	dataSource?: DataSourceDescriptor,
): Promise<HomeReactionMutationResult> {
	const apiKey = envLike.MY_WEB_2026_CONSUMER_API_KEY;
	if (!apiKey || apiKey.length === 0) return { ok: false, reason: 'api_key_unconfigured' };
	// Issue #377 — while the runtime is bound to production data, the
	// reaction write (and the catalogue auto-register below, which
	// writes D1 directly) must not happen. The external boundary
	// refuses the upstream call, but the catalogue write would happen
	// BEFORE that call, so the home refuses the whole operation here.
	if (dataSource?.write_policy === 'read-only') {
		return { ok: false, reason: 'production_readonly' };
	}
	if (input.kind === 'emoji') {
		let slug: string;
		try {
			slug = validateSlug(input.value);
		} catch {
			return { ok: false, reason: 'invalid_body' };
		}
		const db = (envLike.DB ?? null) as D1Database | null;
		const catalog = await loadCatalogForWrite(envLike);
		const existing = catalog.find((entry) => entry.slug === slug);
		if (existing && !existing.enabled) {
			// Admin explicitly disabled this slug — even auto-register
			// must not silently re-enable a curated entry.
			return { ok: false, reason: 'invalid_body' };
		}
		if (!existing) {
			// Unknown slug → try visitor-driven auto-register so any
			// emoji the picker surfaces is recordable. The picker
			// (ealush/emoji-picker-react) bundles Unicode metadata for
			// its UX layer; this catalog write is the bridge that lets
			// any visitor-clicked emoji land in our DB-backed storage
			// without operator intervention.
			if (!input.codepoint) return { ok: false, reason: 'invalid_body' };
			let codepoint: string;
			try {
				codepoint = validateCodepoint(input.codepoint);
			} catch {
				return { ok: false, reason: 'invalid_body' };
			}
			if (!db) return { ok: false, reason: 'invalid_body' };
			try {
				await insertCatalogEntry(db, { slug, codepoint, created_by: 'visitor' }, Date.now());
			} catch (err) {
				reactionsLogger.error('auto-register failed', err);
				return { ok: false, reason: 'invalid_body' };
			}
		}
		// `slug` is the validated form of `input.value`; both are
		// equal because `validateSlug` returns its input unchanged
		// when it matches the grammar. Forward `input.value` directly
		// rather than reassigning the function parameter (biome
		// `noParameterAssign`).
	}
	// `actorId` is resolved by the `createServerFn` handler — see
	// `addHomeReaction` below. Doing it here would duplicate the
	// resolution and race the handler's Set-Cookie: the first call
	// would mint ID=A for the PUT body, the second would mint ID=B
	// for the cookie, and the next request would read B and not find
	// the row the visitor just created (P1 review finding).
	if (!isWellFormedActorId(actorId)) return { ok: false, reason: 'invalid_body' };
	const upstream = `${upstreamOrigin}/api/v1/reactions`;
	const response = await fetchUpstreamSafely('add', fetcher, upstream, {
		method: 'PUT',
		headers: {
			authorization: `Bearer ${apiKey}`,
			accept: 'application/json',
			'content-type': 'application/json',
			// Issue #440: declare the origin this same-origin self-call
			// is made from so the boundary's CSRF guard accepts it. The
			// request URL is `${upstreamOrigin}/api/v1/reactions`, so
			// `upstreamOrigin` is its origin by construction.
			origin: upstreamOrigin,
		},
		body: JSON.stringify({
			target_key: input.target,
			actor_id: actorId,
			kind: input.kind,
			value: input.value,
		}),
	});
	if (response === null) return { ok: false, reason: 'upstream_error' };
	if (response.status === 429) return { ok: false, reason: 'rate_limited' };
	if (!response.ok) {
		reactionsLogger.error('upstream failed (PUT)', {
			status: response.status,
			body: await response.text(),
		});
		return { ok: false, reason: 'upstream_error' };
	}
	const payload = (await response.json()) as { created?: boolean };
	return { ok: true, created: payload.created === true };
}

export async function removeHomeReactionImpl(
	envLike: HomeReactionsEnv,
	ctx: HomeReactionsRequestContext,
	input: { target: string; kind: 'emoji' | 'image'; value: string },
	actorId: string,
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	dataSource?: DataSourceDescriptor,
): Promise<HomeReactionMutationResult> {
	const apiKey = envLike.MY_WEB_2026_CONSUMER_API_KEY;
	if (!apiKey || apiKey.length === 0) return { ok: false, reason: 'api_key_unconfigured' };
	// Issue #377 — see `addHomeReactionImpl`: no write while the
	// runtime is bound to production data.
	if (dataSource?.write_policy === 'read-only') {
		return { ok: false, reason: 'production_readonly' };
	}
	if (input.kind === 'emoji') {
		try {
			const catalog = await loadCatalogForWrite(envLike);
			validateEmojiSlug(catalog, input.value);
		} catch {
			return { ok: false, reason: 'invalid_body' };
		}
	}
	// Same `actorId` atomicity note as `addHomeReactionImpl` above —
	// resolved in the handler so PUT body and Set-Cookie agree.
	if (!isWellFormedActorId(actorId)) return { ok: false, reason: 'invalid_body' };
	const upstream = `${upstreamOrigin}/api/v1/reactions`;
	const response = await fetchUpstreamSafely('remove', fetcher, upstream, {
		method: 'DELETE',
		headers: {
			authorization: `Bearer ${apiKey}`,
			accept: 'application/json',
			'content-type': 'application/json',
			// Same-origin self-call — see the PUT path above (Issue #440).
			origin: upstreamOrigin,
		},
		body: JSON.stringify({
			target_key: input.target,
			actor_id: actorId,
			kind: input.kind,
			value: input.value,
		}),
	});
	if (response === null) return { ok: false, reason: 'upstream_error' };
	if (response.status === 429) return { ok: false, reason: 'rate_limited' };
	if (!response.ok) return { ok: false, reason: 'upstream_error' };
	const payload = (await response.json()) as { deleted?: boolean };
	return { ok: true, deleted: payload.deleted === true };
}

function readRequestContext(): HomeReactionsRequestContext {
	const proto = getRequestHeader('x-forwarded-proto');
	const cookie = getRequestHeader('cookie');
	return {
		proto,
		cookie,
	};
}

export const getHomeReactions = createServerFn({ method: 'GET' })
	.validator(GetInput)
	.handler(async ({ data }): Promise<HomeReactionsData> => {
		if (!isValidReactionTarget(data.target)) {
			return {
				target_key: data.target,
				aggregates: [],
				viewer_reactions: [],
				catalog: [],
				enabled: false,
			};
		}
		const { env } = await import('cloudflare:workers');
		const envLike = env as unknown as HomeReactionsEnv;
		const { resolveHomeDataSource } = await import('../status/data-source');
		const dataSource = await resolveHomeDataSource(envLike);
		return getHomeReactionsImpl(
			envLike,
			readRequestContext(),
			data.target,
			getRequestUrl().origin,
			undefined,
			undefined,
			dataSource,
		);
	});

export const addHomeReaction = createServerFn({ method: 'POST' })
	.validator(PutInput)
	.handler(async ({ data }): Promise<HomeReactionMutationResult> => {
		if (!isValidReactionTarget(data.target)) {
			return { ok: false, reason: 'invalid_body' };
		}
		const { env } = await import('cloudflare:workers');
		const envLike = env as unknown as HomeReactionsEnv;
		const ctx = readRequestContext();
		const { actorId, setCookieHeader } = resolveOrIssueActorId(ctx.cookie, ctx.proto === 'https');
		if (!isWellFormedActorId(actorId)) return { ok: false, reason: 'invalid_body' };
		const { resolveHomeDataSource } = await import('../status/data-source');
		const dataSource = await resolveHomeDataSource(envLike);
		const result = await addHomeReactionImpl(
			envLike,
			ctx,
			data,
			actorId,
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
		if (setCookieHeader && result.ok) setResponseHeader('Set-Cookie', setCookieHeader);
		return result;
	});

export const removeHomeReaction = createServerFn({ method: 'POST' })
	.validator(DeleteInput)
	.handler(async ({ data }): Promise<HomeReactionMutationResult> => {
		if (!isValidReactionTarget(data.target)) {
			return { ok: false, reason: 'invalid_body' };
		}
		const { env } = await import('cloudflare:workers');
		const envLike = env as unknown as HomeReactionsEnv;
		const ctx = readRequestContext();
		const { actorId, setCookieHeader } = resolveOrIssueActorId(ctx.cookie, ctx.proto === 'https');
		if (!isWellFormedActorId(actorId)) return { ok: false, reason: 'invalid_body' };
		const { resolveHomeDataSource } = await import('../status/data-source');
		const dataSource = await resolveHomeDataSource(envLike);
		const result = await removeHomeReactionImpl(
			envLike,
			ctx,
			data,
			actorId,
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
		if (setCookieHeader && result.ok) setResponseHeader('Set-Cookie', setCookieHeader);
		return result;
	});
export { HOME_REACTIONS_TARGET } from '../../reactions/targets';
