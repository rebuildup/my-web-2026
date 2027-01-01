import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestUrl, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import type { ReactionAggregate } from '../../http/reactions/schema.ts';
import { createAuditLogger } from '../../logging/logger.ts';
import type { CatalogEntry } from '../../reactions/emoji-catalog.ts';
import {
	MAX_EMOJI_SLUG_LEN,
	insertCatalogEntry,
	isSameEmojiGlyph,
	loadCatalog,
	validateCodepoint,
	validateSlug,
} from '../../reactions/emoji-catalog.ts';
import { isValidReactionTarget } from '../../reactions/targets.ts';
import type { DataSourceDescriptor } from '../status/data-source.ts';
import {
	buildActorCookieSetHeader,
	generateActorId,
	isWellFormedActorId,
	readActorIdFromCookieHeader,
} from './cookie.ts';
import { validateEmojiSlug } from './emoji-catalog.ts';
import { readProductionReactionAggregates } from './production-read.ts';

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
 * plugin, and `scripts/check-storybook/ownership.mjs`, treat as
 * Worker-only.
 */

/**
 * Home → reactions integration (ADR-0011, Ticket E / branch 37;
 * Ticket G / branch 39 extends this with a DB-backed catalog).
 *
 * The home is its **own consumer** of the reactions API: it holds an
 * API key in `env.MY_WEB_2026_CONSUMER_API_KEY` (provisioned once per
 * environment via `scripts/bootstrap-home/api-key.mjs`) and self-calls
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
 * A failed dependency makes the optional widget unavailable (#457,
 * #1741). Only a validated response can represent zero reactions.
 * Keep the page and its other actions independent of this read.
 *
 * Upstream origin: the loader self-calls `/api/v1/reactions` and
 * `/api/v1/access/*` against the same origin it was invoked from.
 * In dev that is `http://127.0.0.1:3000` (Vite speaks plain HTTP and
 * does not inject `x-forwarded-proto`); in production it is
 * `https://rebuildup.dev` via the production mode's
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
	readonly hasActor?: boolean;
	/** DB-backed active catalog (Ticket G, branch 39). Sorted by slug. */
	catalog: readonly CatalogEntry[];
	enabled: boolean;
}

export interface HomeReactionMutationResult {
	ok: boolean;
	reason?:
		| 'api_key_unconfigured'
		| 'actor_issued'
		| 'actor_missing'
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
 * Optional UI gets a finite wait even if a transport ignores abort or
 * the headers arrive but the body never finishes. D1 has no AbortSignal.
 * Race its read too, and never keep a timer after the operation settled.
 */
export async function withReactionDeadline<T>(
	milliseconds: number,
	work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const expired = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			controller.abort();
			reject(new Error('Reaction request timed out'));
		}, milliseconds);
	});
	try {
		return await Promise.race([work(controller.signal), expired]);
	} finally {
		clearTimeout(timer);
	}
}

function unavailable(target: string): HomeReactionsData {
	return { target_key: target, enabled: false, aggregates: [], viewer_reactions: [], catalog: [] };
}

function pageReactions(
	payload: unknown,
	target: string,
	catalog: readonly CatalogEntry[],
	hasActor: boolean,
): HomeReactionsData {
	// Keep the upstream response schema inside the server read. A top-level
	// initializer would also construct these validators in every client route.
	const Reaction = z.object({
		kind: ReactionKindSchema,
		value: z.string().min(1).max(64),
	});
	const ReactionRead = z.object({
		target_key: TargetKeySchema,
		aggregates: z.array(Reaction.extend({ count: z.number().int().positive() })),
		viewer_reactions: z.array(Reaction).optional(),
	});
	const parsed = ReactionRead.safeParse(payload);
	if (!parsed.success || parsed.data.target_key !== target) return unavailable(target);
	const { aggregates, viewer_reactions: selection } = parsed.data;
	if (hasActor ? !selection : selection?.length) return unavailable(target);
	// A duplicated or dangling selection would make the next toggle
	// remove the wrong item or report a count that never existed.
	const keys = new Set<string>();
	for (const { kind, value } of aggregates) {
		const key = `${kind}:${value}`;
		if (keys.has(key)) return unavailable(target);
		if (
			kind === 'emoji'
				? value.length > MAX_EMOJI_SLUG_LEN || !value.trim()
				: !/^[a-zA-Z0-9_-]+$/.test(value)
		)
			return unavailable(target);
		keys.add(key);
	}
	for (const { kind, value } of selection ?? []) {
		if (!keys.delete(`${kind}:${value}`)) return unavailable(target);
	}
	return {
		target_key: target,
		aggregates,
		viewer_reactions: selection ?? [],
		hasActor,
		catalog,
		enabled: true,
	};
}

export async function getHomeReactionsImpl(
	envLike: HomeReactionsEnv,
	ctx: HomeReactionsRequestContext,
	target: string,
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	db: D1Database | null = envLike.DB ?? null,
	dataSource?: DataSourceDescriptor,
): Promise<HomeReactionsData> {
	try {
		return await withReactionDeadline(3000, async (signal) => {
			if (dataSource?.production_binding_read) {
				if (!db) return unavailable(target);
				const [catalog, aggregates] = await Promise.all([
					loadCatalog(db),
					readProductionReactionAggregates(db, target),
				]);
				return pageReactions({ target_key: target, aggregates }, target, catalog, false);
			}
			const key = envLike.MY_WEB_2026_CONSUMER_API_KEY;
			if (!key) {
				reactionsLogger.warn('consumer API key not configured');
				return unavailable(target);
			}
			const actor = readActorIdFromCookieHeader(ctx.cookie);
			const query = new URLSearchParams({ target });
			if (actor) query.set('actor_id', actor);
			const [payload, catalog] = await Promise.all([
				fetcher(`${upstreamOrigin}/api/v1/reactions?${query}`, {
					method: 'GET',
					headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
					signal,
				}).then((response) => {
					if (!response.ok) {
						reactionsLogger.warn('upstream failed (GET)', { status: response.status });
						return null;
					}
					return response.json();
				}),
				db ? loadCatalog(db) : [],
			]);
			return pageReactions(payload, target, catalog, !!actor);
		});
	} catch {
		reactionsLogger.warn('reaction read unavailable');
		return unavailable(target);
	}
}

/** The server function transport can also fail during in-app navigation. */
export async function loadPageReactions(target: string): Promise<HomeReactionsData> {
	try {
		// Leave time for the server to return its own unavailable state.
		const result = await withReactionDeadline(5000, (signal) =>
			getHomeReactions({ data: { target }, signal }),
		);
		return result?.target_key === target ? result : unavailable(target);
	} catch {
		return unavailable(target);
	}
}

async function submitReaction(
	method: 'PUT' | 'DELETE',
	fetcher: typeof fetch,
	origin: string,
	apiKey: string,
	body: { target_key: string; actor_id: string; kind: 'emoji' | 'image'; value: string },
): Promise<HomeReactionMutationResult> {
	const failed = { ok: false, reason: 'upstream_error' } as const;
	try {
		return await withReactionDeadline<HomeReactionMutationResult>(8000, async (signal) => {
			const response = await fetcher(`${origin}/api/v1/reactions`, {
				method,
				headers: {
					authorization: `Bearer ${apiKey}`,
					accept: 'application/json',
					'content-type': 'application/json',
					origin,
				},
				body: JSON.stringify(body),
				signal,
			});
			if (response.status === 429) return { ok: false, reason: 'rate_limited' };
			if (!response.ok) {
				reactionsLogger.warn('reaction write failed', { status: response.status });
				return failed;
			}
			const payload: unknown = await response.json();
			if (!payload || typeof payload !== 'object') return failed;
			if (method === 'PUT') {
				return 'created' in payload && typeof payload.created === 'boolean'
					? { ok: true, created: payload.created }
					: failed;
			}
			return 'deleted' in payload && typeof payload.deleted === 'boolean'
				? { ok: true, deleted: payload.deleted }
				: failed;
		});
	} catch {
		reactionsLogger.warn('reaction write unavailable');
		return failed;
	}
}

/**
 * Read the existing actor id from the request cookie, or generate a
 * fresh one and return a `Set-Cookie` header value the caller can
 * attach to the first explicit reaction request.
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
	const db = envLike.DB;
	if (!db) return [];
	// Include disabled slugs so a picker cannot register one again.
	return withReactionDeadline(3000, () => loadCatalog(db, { includeDisabled: true }));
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
		const catalog = await loadCatalogForWrite(envLike).catch(() => null);
		if (!catalog) return { ok: false, reason: 'upstream_error' };
		const existing = catalog.find((entry) => entry.slug === slug);
		if (
			existing &&
			(!existing.enabled ||
				(input.codepoint !== undefined && existing.codepoint !== input.codepoint))
		) {
			// A disabled slug is never re-enabled, and a slug bound to a
			// different glyph is not an alias for this one (Issue #1489).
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
			// A glyph curated OFF must not return under a new key.
			// Compare by glyph identity, not raw codepoint: the picker
			// emits `❤️` as `U+2764 U+FE0F` while the catalog may store
			// the bare `U+2764` — an exact match would let the disabled
			// glyph re-register under a variation-selector slug.
			if (catalog.some((entry) => !entry.enabled && isSameEmojiGlyph(entry.codepoint, codepoint))) {
				return { ok: false, reason: 'invalid_body' };
			}
			if (!db) return { ok: false, reason: 'invalid_body' };
			try {
				await insertCatalogEntry(db, { slug, codepoint, created_by: 'visitor' }, Date.now());
			} catch {
				reactionsLogger.warn('auto-register failed');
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
	return submitReaction('PUT', fetcher, upstreamOrigin, apiKey, {
		target_key: input.target,
		actor_id: actorId,
		kind: input.kind,
		value: input.value,
	});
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
		const catalog = await loadCatalogForWrite(envLike).catch(() => null);
		if (!catalog) return { ok: false, reason: 'upstream_error' };
		try {
			validateEmojiSlug(catalog, input.value);
		} catch {
			return { ok: false, reason: 'invalid_body' };
		}
	}
	// Same `actorId` atomicity note as `addHomeReactionImpl` above —
	// resolved in the handler so PUT body and Set-Cookie agree.
	if (!isWellFormedActorId(actorId)) return { ok: false, reason: 'invalid_body' };
	return submitReaction('DELETE', fetcher, upstreamOrigin, apiKey, {
		target_key: input.target,
		actor_id: actorId,
		kind: input.kind,
		value: input.value,
	});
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
			return unavailable(data.target);
		}
		const { env } = await import('cloudflare:workers');
		const envLike = env as unknown as HomeReactionsEnv;
		const { resolveHomeDataSource } = await import('../status/data-source.ts');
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
		const { resolveHomeDataSource } = await import('../status/data-source.ts');
		const dataSource = await resolveHomeDataSource(envLike);
		if (dataSource.write_policy === 'read-only') {
			return { ok: false, reason: 'production_readonly' };
		}
		if (!envLike.MY_WEB_2026_CONSUMER_API_KEY) {
			return { ok: false, reason: 'api_key_unconfigured' };
		}
		// Only start a write when the visitor has returned the HttpOnly cookie.
		// A lost first response must never leave a row with an unreachable actor.
		const { actorId, setCookieHeader } = resolveOrIssueActorId(ctx.cookie, ctx.proto === 'https');
		if (setCookieHeader) {
			setResponseHeader('Set-Cookie', setCookieHeader);
			return { ok: false, reason: 'actor_issued' };
		}
		return addHomeReactionImpl(
			envLike,
			ctx,
			data,
			actorId,
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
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
		const { resolveHomeDataSource } = await import('../status/data-source.ts');
		const dataSource = await resolveHomeDataSource(envLike);
		const actorId = readActorIdFromCookieHeader(ctx.cookie);
		if (!actorId) return { ok: false, reason: 'actor_missing' };
		return removeHomeReactionImpl(
			envLike,
			ctx,
			data,
			actorId,
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
	});
export { HOME_REACTIONS_TARGET } from '../../reactions/targets.ts';
