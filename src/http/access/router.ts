import { Hono } from 'hono';
import type { ApiKeyContext } from '../api-keys/middleware.ts';
import { requireApiKey, requireResourceAction } from '../api-keys/middleware.ts';
import { jsonBody, methodNotAllowed, parsePathInput, rejection } from '../core/validation.ts';
import { rateLimitRead, rateLimitWrite } from '../middleware/rate-limit.ts';
import { getCount, recordHit } from './counter.ts';
import { dedupeCache, isBot, isPrefetch } from './filter.ts';
import type { HitInputValue } from './schema.ts';
import { parseHitBody, validateCounterKey } from './schema.ts';

/**
 * Access counter router — `/api/v1/access/*` (Ticket F, branch 38).
 *
 * Routes:
 *   POST /api/v1/access/hit   record a page view (idempotent per
 *                             `(key, principal, session_id)` inside
 *                             `DEDUP_WINDOW_MS`)
 *   GET  /api/v1/access/count/:key  read the aggregate count
 *
 * Authentication: requires an API key with the `access_counter:read`
 * (GET) or `access_counter:write` (POST) scope. The home consumer
 * key (`mk_home_…`) carries both scopes.
 *
 * Rate limits: the existing `RATE_LIMIT_WRITE` / `RATE_LIMIT_READ`
 * bindings (branch 35) cover the write/read paths respectively.
 */

export const accessCounterRouter = new Hono<{
	Bindings: Env;
	Variables: { apiKey: ApiKeyContext };
}>();

accessCounterRouter.post(
	'/hit',
	requireApiKey,
	rateLimitWrite,
	jsonBody(parseHitBody),
	async (c) => {
		const apiKey = requireResourceAction(c, 'access_counter', 'write');
		const { key, session_id: sessionId } = c.get('boundaryBody') as HitInputValue;

		// Pre-D1 ingress filters (Issue #170) — reject non-human /
		// repeat hits before the atomic slot claim below.
		const ua = c.req.header('user-agent');
		const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
		const filterReason = preD1FilterReject(c.req.raw.headers, ua, ip, key);
		if (filterReason) {
			return c.json({ incremented: false, reason: filterReason });
		}

		const result = await recordHit(c.env.DB, {
			key,
			principal: apiKey.id,
			session_id: sessionId,
		});
		return c.json({
			incremented: result.incremented,
			count: result.count,
			first_hit: result.first_hit,
			last_hit: result.last_hit,
		});
	},
);

accessCounterRouter.get('/count/:key', requireApiKey, rateLimitRead, async (c) => {
	const apiKey = requireResourceAction(c, 'access_counter', 'read');
	const keyResult = parsePathInput(c, 'key', validateCounterKey, 'invalid_key');
	if (!keyResult.ok) return rejection(c, keyResult.failure);
	const key = keyResult.value;
	// Per-principal isolation (ADR-0012 §3): each consumer sees only
	// its own counter row for the same `key`. The principal is the
	// authenticated API key id — no client input accepted.
	const result = await getCount(c.env.DB, key, apiKey.id);
	return c.json(result);
});

/**
 * Protocol guard (Issue #450): `/hit` and `/count/:key` are the only
 * methods on this router. A `PATCH /api/v1/access/hit` used to fall
 * through to the boundary `notFound` handler and answer `404`, which
 * told the caller "no such resource" instead of "wrong verb". The
 * handler is registered last so the real routes match first.
 */
accessCounterRouter.all('/hit', methodNotAllowed(['POST']));
accessCounterRouter.all('/count/:key', methodNotAllowed(['GET']));

/**
 * Pre-D1 ingress filter chain (Issue #170). Returns a non-null
 * reason when the hit should be rejected without touching SQLite,
 * `null` when the request should proceed to `recordHit`.
 *
 * Order matters: bot / prefetch rejections are cheaper than the
 * LRU write so they run first.
 */
function preD1FilterReject(
	headers: Headers,
	ua: string | undefined,
	ip: string,
	path: string,
): 'bot' | 'prefetch' | 'dedupe' | null {
	if (isBot(ua)) return 'bot';
	if (isPrefetch(headers)) return 'prefetch';
	if (!dedupeCache.shouldRecord(Date.now(), { ip, ua, path })) return 'dedupe';
	return null;
}
