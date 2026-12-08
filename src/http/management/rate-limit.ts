import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { MGMT_ERROR_STATUS } from './contract.ts';

/**
 * Management-specific rate limiting (Issue #1462, spec §6).
 *
 * Three dedicated bindings, isolated from the public-feature buckets:
 *
 *   RATE_LIMIT_MANAGEMENT_READ     120/min — record + order reads
 *   RATE_LIMIT_MANAGEMENT_WRITE     30/min — creates / updates / deletes
 *   RATE_LIMIT_MANAGEMENT_SNAPSHOT   6/min — /snapshot; a snapshot
 *                                  request also consumes the READ
 *                                  bucket ("readにも算入")
 *
 * The key is the trusted `CF-Connecting-IP` edge header — never an
 * arbitrary `X-Forwarded-For` (spec §6). When the header is absent the
 * caller shares one `unknown` bucket, so an unattributable flood is
 * still bounded. A limiter failure fails CLOSED with 503
 * `temporarily_unavailable` rather than letting writes through
 * unmetered.
 *
 * These middleware RETURN the error response instead of throwing:
 * they run before the router's handler-level `ManagementError`
 * mapping, and the boundary `onError` would otherwise surface an
 * unmapped throw as a 500.
 */

type MgmtBinding =
	| 'RATE_LIMIT_MANAGEMENT_READ'
	| 'RATE_LIMIT_MANAGEMENT_WRITE'
	| 'RATE_LIMIT_MANAGEMENT_SNAPSHOT';

const RETRY_AFTER_SECONDS = 60;

type Ctx = Context<{ Bindings: Env }>;

function errorJson(c: Ctx, limited: boolean): Response {
	if (limited) c.header('Retry-After', String(RETRY_AFTER_SECONDS));
	return c.json(
		limited
			? { error: 'rate_limited', reason: 'rate limit exceeded' }
			: { error: 'temporarily_unavailable', reason: 'rate limiter unavailable' },
		(limited
			? MGMT_ERROR_STATUS.rate_limited
			: MGMT_ERROR_STATUS.temporarily_unavailable) as ContentfulStatusCode,
	);
}

async function consume(c: Ctx, binding: MgmtBinding): Promise<'ok' | 'limited' | 'unavailable'> {
	const key = c.req.header('cf-connecting-ip') ?? 'unknown';
	const limiter = c.env[binding];
	try {
		const outcome = await limiter.limit({ key });
		return outcome.success ? 'ok' : 'limited';
	} catch {
		return 'unavailable';
	}
}

function limit(...bindings: MgmtBinding[]) {
	return createMiddleware<{ Bindings: Env }>(async (c, next) => {
		for (const binding of bindings) {
			const result = await consume(c, binding);
			if (result === 'limited') return errorJson(c, true);
			if (result === 'unavailable') return errorJson(c, false);
		}
		await next();
	});
}

export const mgmtRateLimitRead = limit('RATE_LIMIT_MANAGEMENT_READ');
export const mgmtRateLimitWrite = limit('RATE_LIMIT_MANAGEMENT_WRITE');

/**
 * Snapshot consumes BOTH its own 6/min bucket and the shared read
 * bucket, per spec §6.
 */
export const mgmtRateLimitSnapshotAndRead = limit(
	'RATE_LIMIT_MANAGEMENT_SNAPSHOT',
	'RATE_LIMIT_MANAGEMENT_READ',
);
