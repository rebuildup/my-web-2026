import { env } from 'cloudflare:workers';
import { createServerFn } from '@tanstack/react-start';
import { getRequestUrl } from '@tanstack/react-start/server';
import { z } from 'zod';
import { createAuditLogger } from '../../logging/logger.ts';
import type { DataSourceDescriptor } from '../status/data-source.ts';
import { readProductionCounter } from './production-read.ts';

const accessLogger = createAuditLogger('home.access');

/**
 * Home → access counter integration (ADR-0011).
 *
 * The home is its **own consumer** of the access counter API. Each
 * request to `/` mints a fresh `session_id = crypto.randomUUID()` and
 * self-calls `POST /api/v1/access/hit` with the configured `key`
 * (default `home-page`). The widget then reads
 * `GET /api/v1/access/count/:key` and renders the aggregate.
 *
 * Per ADR-0012 §2, `session_id` is **per-request** — the
 * counter is therefore a page-view counter. Per-visitor dedup via
 * the `mw_actor_id` cookie is deferred; coupling it to Ticket
 * E's cookie now would mix two backends.
 *
 * Upstream origin: the loader self-calls `/api/v1/access/*` against
 * the same origin it was invoked from. In dev that is
 * `http://127.0.0.1:3000` (Vite speaks plain HTTP and does not
 * inject `x-forwarded-proto`); in production it is
 * `https://rebuildup.dev` via the production mode's
 * `BETTER_AUTH_URL`. TanStack Start's `getRequestUrl()` returns a
 * URL with the right protocol in both environments, so the impls
 * use its `.origin` for the upstream URL. The `upstreamOrigin`
 * parameter lets tests / scripts inject a literal origin without
 * going through the server runtime (which would throw — see
 * `getRequestUrl`'s `No StartEvent found in AsyncLocalStorage`).
 */

const HitInput = z.object({
	'session_id': z.string().min(1).max(256).optional(),
});
const GetInput = z.object({});

export interface HomeCounterData {
	key: string;
	count: number;
	first_hit: number | null;
	last_hit: number | null;
	enabled: boolean;
}

export interface HomeAccessEnv {
	MY_WEB_2026_CONSUMER_API_KEY?: string;
	MY_WEB_2026_COUNTER_KEY?: string;
	BETTER_AUTH_URL?: string;
	/** Issue #377 — read directly in the production-readonly dev mode. */
	DB?: D1Database;
	/** Issue #377 — the development data source. */
	MY_WEB_2026_DATA_SOURCE?: string;
	/** Issue #186 — the mock gate of the external boundary. */
	LOCAL_API_MODE?: string;
}

/**
 * Empty request context. The upstream URL is resolved from the
 * incoming request by the server-fn handler (which has access to
 * `getRequestUrl()`); no per-call headers need to be threaded
 * through. The interface stays for parity with
 * `HomeReactionsRequestContext` and to keep tests honest about the
 * function's dependency surface.
 */
export interface HomeAccessRequestContext {
	readonly _placeholder?: never;
}

export const HOME_COUNTER_KEY_DEFAULT = 'home-page';

export function unavailableCounter(key = HOME_COUNTER_KEY_DEFAULT): HomeCounterData {
	return { key, count: 0, first_hit: null, last_hit: null, enabled: false };
}

export async function recordHomeHitImpl(
	envLike: HomeAccessEnv,
	ctx: HomeAccessRequestContext,
	input: { 'session_id'?: string },
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	dataSource?: DataSourceDescriptor,
): Promise<{
	ok: boolean;
	reason?: 'api_key_unconfigured' | 'upstream_error' | 'rate_limited' | 'production_readonly';
}> {
	// Issue #377 — while the runtime is bound to production data, the
	// page-view counter must NOT be incremented. The self-call below
	// would reach the production counter; the external boundary
	// refuses it, but the home does not even attempt it.
	if (dataSource?.write_policy === 'read-only') {
		return { ok: false, reason: 'production_readonly' };
	}
	const apiKey = envLike.MY_WEB_2026_CONSUMER_API_KEY;
	if (!apiKey || apiKey.length === 0) return { ok: false, reason: 'api_key_unconfigured' };
	const key = envLike.MY_WEB_2026_COUNTER_KEY ?? HOME_COUNTER_KEY_DEFAULT;
	const sessionId = input.session_id ?? crypto.randomUUID();
	try {
		const response = await fetcher(`${upstreamOrigin}/api/v1/access/hit`, {
			signal: AbortSignal.timeout(3000),
			method: 'POST',
			headers: {
				authorization: `Bearer ${apiKey}`,
				accept: 'application/json',
				'content-type': 'application/json',
				// Issue #440: the boundary's CSRF guard requires a
				// same-origin signal on every unsafe method. This self-call
				// targets `upstreamOrigin` — the origin of the request that
				// triggered it — so it declares that origin. Without the
				// header the upstream boundary answers 403 `csrf_rejected`
				// and the counter silently stops recording.
				origin: upstreamOrigin,
			},
			body: JSON.stringify({ key, session_id: sessionId }),
		});
		if (response.status === 429) return { ok: false, reason: 'rate_limited' };
		if (!response.ok) {
			accessLogger.error('upstream failed (POST /api/v1/access/hit)', {
				status: response.status,
			});
			return { ok: false, reason: 'upstream_error' };
		}
		return { ok: true };
	} catch {
		accessLogger.warn('counter write unavailable');
		return { ok: false, reason: 'upstream_error' };
	}
}

export async function getHomeCounterImpl(
	envLike: HomeAccessEnv,
	ctx: HomeAccessRequestContext,
	upstreamOrigin: string,
	fetcher: typeof fetch = fetch,
	dataSource?: DataSourceDescriptor,
): Promise<HomeCounterData> {
	const key = envLike.MY_WEB_2026_COUNTER_KEY ?? HOME_COUNTER_KEY_DEFAULT;
	const unavailable = unavailableCounter(key);
	const parse = (payload: unknown): HomeCounterData => {
		const result = z
			.object({
				count: z.number().int().nonnegative(),
				first_hit: z.number().int().nonnegative().nullable(),
				last_hit: z.number().int().nonnegative().nullable(),
			})
			.safeParse(payload);
		if (!result.success) return unavailable;
		const { count, first_hit: firstHit, last_hit: lastHit } = result.data;
		if (
			count === 0
				? firstHit !== null || lastHit !== null
				: firstHit === null || lastHit === null || lastHit < firstHit
		)
			return unavailable;
		return { key, ...result.data, enabled: true };
	};
	try {
		// The read-only preview aggregates across principals; use the same
		// checks for that result and the caller-scoped production response.
		if (dataSource?.production_binding_read) {
			return envLike.DB ? parse(await readProductionCounter(envLike.DB, key)) : unavailable;
		}
		const apiKey = envLike.MY_WEB_2026_CONSUMER_API_KEY;
		if (!apiKey) return unavailable;
		const response = await fetcher(
			`${upstreamOrigin}/api/v1/access/count/${encodeURIComponent(key)}`,
			{
				method: 'GET',
				headers: { authorization: `Bearer ${apiKey}`, accept: 'application/json' },
				signal: AbortSignal.timeout(3000),
			},
		);
		if (!response.ok) {
			accessLogger.warn('upstream failed (GET /api/v1/access/count)', { status: response.status });
			return unavailable;
		}
		return parse(await response.json());
	} catch {
		accessLogger.warn('counter read unavailable');
		return unavailable;
	}
}

function readRequestContext(): HomeAccessRequestContext {
	return {};
}

export const recordHomeHit = createServerFn({ method: 'POST' })
	.validator(HitInput)
	.handler(async ({ data }): Promise<{ ok: boolean; reason?: string }> => {
		const envLike = env as unknown as HomeAccessEnv;
		// The data-source rule is reached with a dynamic import INSIDE
		// the handler body: the architecture gate allows only
		// `home/status -> cloudflare`, and the start compiler plugin
		// removes the handler body from the client build.
		const { resolveHomeDataSource } = await import('../status/data-source.ts');
		const dataSource = await resolveHomeDataSource(envLike);
		return recordHomeHitImpl(
			envLike,
			readRequestContext(),
			data,
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
	});

export const getHomeCounter = createServerFn({ method: 'GET' })
	.validator(GetInput)
	.handler(async (): Promise<HomeCounterData> => {
		const envLike = env as unknown as HomeAccessEnv;
		const { resolveHomeDataSource } = await import('../status/data-source.ts');
		const dataSource = await resolveHomeDataSource(envLike);
		return getHomeCounterImpl(
			envLike,
			readRequestContext(),
			getRequestUrl().origin,
			undefined,
			dataSource,
		);
	});
