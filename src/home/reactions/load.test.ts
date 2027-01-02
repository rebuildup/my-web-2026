import { SELF, env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { auth } from '../../../tests/support/better-auth.ts';
import type { AdminSession } from '../../admin/auth/load.ts';
import { resolveHomeDataSource } from '../status/data-source.ts';
import {
	HOME_REACTIONS_TARGET,
	addHomeReactionImpl,
	getHomeReactionsImpl,
	removeHomeReactionImpl,
} from './load.ts';

/**
 * Home reactions integration tests (Ticket E).
 *
 * Coverage:
 *   1. `getHomeReactionsImpl` short-circuits when the consumer API
 *      key is missing.
 *   2. `addHomeReactionImpl` PUTs through to `/api/v1/reactions`
 *      end-to-end via `SELF.fetch`; the aggregate endpoint then
 *      returns the same emoji via `getHomeReactionsImpl`.
 *   3. `removeHomeReactionImpl` DELETEs through the same boundary;
 *      subsequent aggregates drop the emoji.
 *   4. The `mw_actor_id` cookie is issued on the first PUT (the
 *      caller sees `Set-Cookie` in the response) and is reused on
 *      the second PUT — the dedupe at `(target_key, principal,
 *      actor_id, kind, value)` makes the second one idempotent
 *      (`created: false`).
 *
 * Schema setup mirrors `tests/setup/betterAuthSchema.ts` for the
 * `apikey` + `user` tables, plus the reactions table from
 * `migrations/0003_reactions.sql`. The setup is duplicated inline so
 * the test is self-contained against `vitest.config.ts`
 * `setupFiles` (which already applies the Better Auth schema).
 */

const REACTIONS_SQL = `
CREATE TABLE IF NOT EXISTS reactions (
    id TEXT PRIMARY KEY,
    target_key TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    principal TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('emoji', 'image')),
    value TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE (target_key, principal, actor_id, kind, value)
);
CREATE TABLE IF NOT EXISTS reaction_images (
    id TEXT PRIMARY KEY,
    content_hash TEXT UNIQUE NOT NULL,
    content_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    r2_key TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    uploaded_at INTEGER NOT NULL
);
`;

// Ticket G (branch 39): emoji catalog is DB-backed. Seed the
// minimal vocabulary the end-to-end tests exercise so the slug
// validator accepts `thumbs_up` and `tada` before the upstream PUT.
const CATALOG_SQL = `
CREATE TABLE IF NOT EXISTS reaction_emoji_catalog (
    slug         TEXT    PRIMARY KEY,
    codepoint    TEXT    NOT NULL,
    enabled      INTEGER NOT NULL DEFAULT 1,
    created_by   TEXT,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
);
`;

// A well-formed actor id (32 lowercase hex chars) — used by tests
// that call the impls directly. Production flows always resolve an
// actor id via `resolveOrIssueActorId` inside the createServerFn
// handler (P1 review fix — see `addHomeReaction` / `removeHomeReaction`).
const TEST_ACTOR_ID = 'a'.repeat(32);

async function ensureReactionsSchema(): Promise<void> {
	for (const stmt of REACTIONS_SQL.split(';')
		.map((s) => s.trim())
		.filter(Boolean)) {
		await env.DB.prepare(stmt).run();
	}
	for (const stmt of CATALOG_SQL.split(';')
		.map((s) => s.trim())
		.filter(Boolean)) {
		await env.DB.prepare(stmt).run();
	}
}

async function seedCatalog(): Promise<void> {
	const now = Date.now();
	const seeds: Array<[string, string]> = [
		['thumbs_up', '👍'],
		['tada', '🎉'],
	];
	for (const [slug, codepoint] of seeds) {
		await env.DB.prepare(
			'INSERT OR REPLACE INTO reaction_emoji_catalog (slug, codepoint, enabled, created_by, created_at, updated_at) VALUES (?1, ?2, 1, NULL, ?3, ?3)',
		)
			.bind(slug, codepoint, now)
			.run();
	}
}

async function clearRows(): Promise<void> {
	for (const table of [
		'reactions',
		'reaction_images',
		'reaction_emoji_catalog',
		'session',
		'account',
		'verification',
		'apikey',
		'user',
	]) {
		await env.DB.prepare(`DELETE FROM ${table}`).run();
	}
}

async function bootstrapUser(input: {
	email: string;
	password: string;
	name: string;
}): Promise<string> {
	const result = await auth.api.createUser({
		body: {
			email: input.email,
			password: input.password,
			name: input.name,
			role: 'admin',
		},
	});
	return String(result.user.id);
}

async function firstAdminId(): Promise<string> {
	const row = await env.DB.prepare(
		"SELECT id FROM user WHERE role='admin' ORDER BY id ASC LIMIT 1",
	).first<{ id: string }>();
	if (!row) throw new Error('expected at least one admin user to exist');
	return row.id;
}

async function signInAndGetSession(email: string, password: string): Promise<AdminSession> {
	const signInRes = await SELF.fetch('https://example.com/api/v1/auth/sign-in/email', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, password }),
	});
	if (signInRes.status !== 200) {
		throw new Error(`sign-in failed: ${signInRes.status}`);
	}
	const setCookie = signInRes.headers.get('set-cookie') ?? '';
	const match = setCookie.match(/better-auth\.session_token=([^;]+)/);
	if (!match) throw new Error('no session cookie returned');
	const headers = new Headers({ Cookie: `better-auth.session_token=${match[1]}` });
	const sessionRes = await SELF.fetch('https://example.com/api/v1/auth/get-session', { headers });
	if (sessionRes.status !== 200) throw new Error(`get-session failed: ${sessionRes.status}`);
	const body = (await sessionRes.json()) as {
		user: { id: string; email: string; name: string; role: string | null };
		session: { id: string; expiresAt: string };
	};
	return {
		user: {
			id: body.user.id,
			email: body.user.email,
			name: body.user.name,
			role: body.user.role,
		},
		session: {
			id: body.session.id,
			expiresAt: new Date(body.session.expiresAt),
		},
	};
}

async function issueConsumerApiKey(referenceId: string): Promise<string> {
	// Use Better Auth's createApiKey directly — it owns the
	// keyId/keySecret split + hashing, so the validation path can
	// round-trip the returned plaintext against /api/v1/reactions.
	const created = (await auth.api.createApiKey({
		body: {
			name: 'home-self-consumption',
			userId: referenceId,
			prefix: 'mk_home_',
			permissions: { reactions: ['read', 'write'] },
		},
	})) as { id: string; key: string };
	if (!created.key) throw new Error('createApiKey did not return a plaintext key');
	return created.key;
}

describe('reactions are optional page content (#1741)', () => {
	const target = 'home-page';
	const chip = { kind: 'emoji', value: 'tada', count: 2 };
	const selected = { kind: 'emoji', value: 'tada' };
	const configured = { MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' };
	const visitor = 'mw_actor_id=0123456789abcdef0123456789abcdef';
	const unavailable = {
		target_key: target,
		enabled: false,
		aggregates: [],
		viewer_reactions: [],
		catalog: [],
	};
	const read = (fetcher: typeof fetch, cookie?: string) =>
		getHomeReactionsImpl(
			configured,
			{ proto: 'https', cookie },
			target,
			'https://example.com',
			fetcher,
		);

	it.each([
		['invalid JSON', 'invalid'],
		['null', 'null'],
		['missing fields', '{}'],
		['another page', JSON.stringify({ target_key: 'contact', aggregates: [] })],
		['missing counts', JSON.stringify({ target_key: target, aggregates: [selected] })],
		[
			'fractional count',
			JSON.stringify({ target_key: target, aggregates: [{ ...chip, count: 1.5 }] }),
		],
		[
			'invalid kind',
			JSON.stringify({ target_key: target, aggregates: [{ ...chip, kind: 'text' }] }),
		],
		['duplicate rows', JSON.stringify({ target_key: target, aggregates: [chip, chip] })],
		[
			'unrequested selection',
			JSON.stringify({ target_key: target, aggregates: [chip], viewer_reactions: [selected] }),
		],
	])('keeps %s distinct from an empty page', async (_, body) => {
		await expect(read(async () => new Response(body))).resolves.toEqual(unavailable);
	});

	it('requires a coherent viewer selection when a visitor identifier was sent', async () => {
		for (const payload of [
			{ aggregates: [chip] },
			{ aggregates: [chip], viewer_reactions: {} },
			{ aggregates: [], viewer_reactions: [selected] },
			{ aggregates: [chip], viewer_reactions: [selected, selected] },
		]) {
			await expect(
				read(async () => Response.json({ target_key: target, ...payload }), visitor),
			).resolves.toEqual(unavailable);
		}
		await expect(
			read(
				async () =>
					Response.json({
						target_key: target,
						aggregates: [chip],
						viewer_reactions: [selected],
					}),
				visitor,
			),
		).resolves.toMatchObject({
			enabled: true,
			aggregates: [chip],
			viewer_reactions: [selected],
			hasActor: true,
		});
		const withActor = await read(
			async () => Response.json({ target_key: target, aggregates: [], viewer_reactions: [] }),
			visitor,
		);
		expect(withActor).toMatchObject({ enabled: true, hasActor: true, viewer_reactions: [] });
		expect(JSON.stringify(withActor)).not.toContain(visitor.slice('mw_actor_id='.length));
	});

	it('keeps a real zero after the same service recovers', async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(new Response('private failure', { status: 503 }))
			.mockResolvedValueOnce(Response.json({ target_key: target, aggregates: [] }));
		await expect(read(fetcher)).resolves.toEqual(unavailable);
		await expect(read(fetcher)).resolves.toEqual({
			...unavailable,
			enabled: true,
			hasActor: false,
		});
	});

	it('bounds requests even if the transport ignores abort', async () => {
		vi.useFakeTimers();
		try {
			let attempt: AbortSignal | null | undefined;
			const result = read((_input, init) => {
				attempt = init?.signal;
				return new Promise<Response>(() => {});
			});
			await vi.advanceTimersByTimeAsync(5000);
			expect(attempt?.aborted).toBe(true);
			await expect(result).resolves.toEqual(unavailable);
		} finally {
			vi.useRealTimers();
		}
	});

	it('does not claim a successful change for a broken acknowledgement', async () => {
		for (const mutate of [addHomeReactionImpl, removeHomeReactionImpl]) {
			for (const body of ['invalid', 'null', '{}', '{"created":"yes","deleted":0}']) {
				await expect(
					mutate(
						configured,
						{ proto: 'https', cookie: undefined },
						{ target, kind: 'image', value: 'demo' },
						'0123456789abcdef0123456789abcdef',
						'https://example.com',
						async () => new Response(body),
					),
				).resolves.toEqual({ ok: false, reason: 'upstream_error' });
			}
		}
	});
});

describe('home reactions — server-fn impls', () => {
	// Fetcher bound to the worker under test. The home impls call
	// `fetch(url)` internally — that global goes out to the real
	// internet in workerd tests. We inject a SELF.fetch-backed
	// fetcher so the request lands on our local router.
	const selfFetch: typeof fetch = ((input, init) =>
		SELF.fetch(
			typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url,
			init,
		)) as typeof fetch;
	beforeEach(async () => {
		await ensureReactionsSchema();
		await clearRows();
		await seedCatalog();
	});
	afterEach(async () => {
		await clearRows();
	});

	it('getHomeReactionsImpl returns enabled=false when the consumer API key is not configured', async () => {
		const result = await getHomeReactionsImpl(
			{},
			{ proto: 'https', cookie: undefined },
			HOME_REACTIONS_TARGET,
			'https://example.com',
			selfFetch,
		);
		expect(result).toEqual({
			target_key: HOME_REACTIONS_TARGET,
			aggregates: [],
			viewer_reactions: [],
			catalog: [],
			enabled: false,
		});
	});

	it('end-to-end: bootstrap user + key → addHomeReaction → aggregate shows up → removeHomeReaction drops it', async () => {
		await bootstrapUser({ email: 'admin@test.local', password: 'correct-horse', name: 'Admin' });
		await signInAndGetSession('admin@test.local', 'correct-horse');
		const keyPlaintext = await issueConsumerApiKey(await firstAdminId());

		const envLike = {
			MY_WEB_2026_CONSUMER_API_KEY: keyPlaintext,
			MY_WEB_2026_REACTIONS_TARGET: HOME_REACTIONS_TARGET,
			DB: env.DB,
		};
		const ctx = { proto: 'https', cookie: undefined };
		const upstreamOrigin = 'https://example.com';

		// 1. add 👍 (slug: thumbs_up) — first time, expect created: true.
		//    Production flow: handler resolves actorId via cookie +
		//    resolveOrIssueActorId and passes it to the impl. In the
		//    test we pass an explicit actorId so the PUT body and the
		//    DB row are tied to a deterministic value (P1 #2 regression).
		const add = await addHomeReactionImpl(
			envLike,
			ctx,
			{
				target: HOME_REACTIONS_TARGET,
				kind: 'emoji',
				value: 'thumbs_up',
			},
			TEST_ACTOR_ID,
			upstreamOrigin,
			selfFetch,
		);
		expect(add.ok).toBe(true);
		expect(add.created).toBe(true);

		// 2. read aggregates via the upstream endpoint. Now that the
		//    cookie carries our actor id, the loader forwards it as
		//    `?actor_id=...` and the upstream returns `viewer_reactions`
		//    alongside `aggregates` (P1 #1 regression).
		const ctxWithActor = { proto: 'https', cookie: `mw_actor_id=${TEST_ACTOR_ID}` };
		const aggregates = await getHomeReactionsImpl(
			envLike,
			ctxWithActor,
			HOME_REACTIONS_TARGET,
			upstreamOrigin,
			selfFetch,
		);
		expect(aggregates.enabled).toBe(true);
		expect(aggregates.aggregates).toHaveLength(1);
		expect(aggregates.aggregates[0]).toEqual({ kind: 'emoji', value: 'thumbs_up', count: 1 });
		// Viewer state is now populated because the cookie carried the
		// actor id from step 1.
		expect(aggregates.viewer_reactions).toEqual([{ kind: 'emoji', value: 'thumbs_up' }]);
		// The DB-backed catalog (Ticket G) is primed at read time and
		// exposed via `catalog` so the widget renders the active set.
		expect(aggregates.catalog.map((c) => c.slug).sort()).toEqual(['tada', 'thumbs_up']);

		// 3. remove 👍 — expect deleted: true. Re-use the same actor id
		//    the cookie already carries (production flow: the handler
		//    resolves once and passes it to the impl).
		const remove = await removeHomeReactionImpl(
			envLike,
			ctxWithActor,
			{
				target: HOME_REACTIONS_TARGET,
				kind: 'emoji',
				value: 'thumbs_up',
			},
			TEST_ACTOR_ID,
			upstreamOrigin,
			selfFetch,
		);
		expect(remove.ok).toBe(true);
		expect(remove.deleted).toBe(true);

		// 4. aggregates empty again; viewer_reactions empty too.
		const after = await getHomeReactionsImpl(
			envLike,
			ctxWithActor,
			HOME_REACTIONS_TARGET,
			upstreamOrigin,
			selfFetch,
		);
		expect(after.aggregates).toHaveLength(0);
		expect(after.viewer_reactions).toEqual([]);
	});

	it('dedup: same actor (re-using the cookie) double-PUTs do not double-count', async () => {
		await bootstrapUser({ email: 'admin@test.local', password: 'correct-horse', name: 'Admin' });
		await signInAndGetSession('admin@test.local', 'correct-horse');
		const keyPlaintext = await issueConsumerApiKey(await firstAdminId());

		const envLike = {
			MY_WEB_2026_CONSUMER_API_KEY: keyPlaintext,
			MY_WEB_2026_REACTIONS_TARGET: HOME_REACTIONS_TARGET,
			DB: env.DB,
		};
		const upstreamOrigin = 'https://example.com';
		// First call: no cookie → server issues one
		const ctx1 = { proto: 'https', cookie: undefined };
		const first = await addHomeReactionImpl(
			envLike,
			ctx1,
			{
				target: HOME_REACTIONS_TARGET,
				kind: 'emoji',
				value: 'tada',
			},
			TEST_ACTOR_ID,
			upstreamOrigin,
			selfFetch,
		);
		expect(first.ok).toBe(true);

		// Production flow: the handler resolves the actor id once and
		// forwards the same value to both the PUT body and the
		// Set-Cookie. Here we simulate the returning-visitor case by
		// reusing `TEST_ACTOR_ID` directly.
		const actorId = TEST_ACTOR_ID;

		// Second call: same actor via cookie → PUT is idempotent
		const ctx2 = { proto: 'https', cookie: `mw_actor_id=${actorId}` };
		const second = await addHomeReactionImpl(
			envLike,
			ctx2,
			{
				target: HOME_REACTIONS_TARGET,
				kind: 'emoji',
				value: 'tada',
			},
			actorId,
			upstreamOrigin,
			selfFetch,
		);
		expect(second.ok).toBe(true);
		expect(second.created).toBe(false);

		// Aggregate still 1, not 2
		const aggregates = await getHomeReactionsImpl(
			envLike,
			ctx1,
			HOME_REACTIONS_TARGET,
			upstreamOrigin,
			selfFetch,
		);
		expect(aggregates.aggregates).toEqual([{ kind: 'emoji', value: 'tada', count: 1 }]);
	});

	it('uses an injected fetcher (no SELF.fetch)', async () => {
		const fetcher = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ target_key: 'home-page', aggregates: [] }), {
				status: 200,
				headers: { 'content-type': 'application/json' },
			}),
		);
		const result = await getHomeReactionsImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
			{ proto: 'https', cookie: undefined },
			'home-page',
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result.enabled).toBe(true);
		expect(result.aggregates).toEqual([]);
		expect(fetcher).toHaveBeenCalledOnce();
	});

	// Issue #456 — consumer side of the write rate limit. The upstream
	// answers 429 `{ error: 'rate_limited' }` plus `Retry-After`; the
	// widget surfaces the reason, so the mapping has to survive every
	// burst. A generic `upstream_error` here would hide the one error
	// the visitor can actually act on (wait, then retry).
	const throttled = () =>
		vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ error: 'rate_limited' }), {
				status: 429,
				headers: { 'content-type': 'application/json', 'Retry-After': '60' },
			}),
		);

	it('addHomeReactionImpl maps an upstream 429 to reason="rate_limited"', async () => {
		const fetcher = throttled();
		const result = await addHomeReactionImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x', DB: env.DB },
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'rate_limited' });
		expect(fetcher).toHaveBeenCalledOnce();
	});

	it('removeHomeReactionImpl maps an upstream 429 to reason="rate_limited"', async () => {
		const fetcher = throttled();
		const result = await removeHomeReactionImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x', DB: env.DB },
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'rate_limited' });
	});

	it('getHomeReactionsImpl reports unavailable on a 429 read', async () => {
		const result = await getHomeReactionsImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
			{ proto: 'https', cookie: undefined },
			'home-page',
			'https://example.com',
			throttled() as unknown as typeof fetch,
			null,
		);
		expect(result).toEqual({
			target_key: 'home-page',
			aggregates: [],
			viewer_reactions: [],
			catalog: [],
			enabled: false,
		});
	});
	// Issue #457: `/` is the highest-traffic public screen. A storage
	// or transport failure on either leg of the widget's read must
	// degrade the widget, not throw the route loader (whose error
	// message TanStack Start renders verbatim).
	describe('degradation on a failed dependency (Issue #457)', () => {
		it('getHomeReactionsImpl reports unavailable when the catalog table is missing', async () => {
			const fetcher = vi.fn().mockResolvedValue(
				new Response(JSON.stringify({ target_key: 'home-page', aggregates: [] }), {
					status: 200,
					headers: { 'content-type': 'application/json' },
				}),
			);
			await env.DB.prepare('DROP TABLE reaction_emoji_catalog').run();
			try {
				const result = await getHomeReactionsImpl(
					{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x', DB: env.DB },
					{ proto: 'https', cookie: undefined },
					'home-page',
					'https://example.com',
					fetcher as unknown as typeof fetch,
				);
				expect(result.catalog).toEqual([]);
				expect(result.enabled).toBe(false);
			} finally {
				await ensureReactionsSchema();
			}
		});

		it('addHomeReactionImpl reports upstream_error instead of throwing on a missing catalog table', async () => {
			const fetcher = vi.fn();
			await env.DB.prepare('DROP TABLE reaction_emoji_catalog').run();
			try {
				const result = await addHomeReactionImpl(
					{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x', DB: env.DB },
					{ proto: 'https', cookie: undefined },
					{ target: 'home-page', kind: 'emoji', value: 'thumbs_up', codepoint: 'U+1F44D' },
					TEST_ACTOR_ID,
					'https://example.com',
					fetcher as unknown as typeof fetch,
				);
				expect(result).toEqual({ ok: false, reason: 'upstream_error' });
			} finally {
				await ensureReactionsSchema();
			}
		});

		it('getHomeReactionsImpl degrades when the upstream call rejects', async () => {
			const fetcher = vi.fn().mockRejectedValue(new Error('D1_ERROR: upstream unreachable'));
			const result = await getHomeReactionsImpl(
				{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
				{ proto: 'https', cookie: undefined },
				'home-page',
				'https://example.com',
				fetcher as unknown as typeof fetch,
			);
			expect(result).toEqual({
				target_key: 'home-page',
				aggregates: [],
				viewer_reactions: [],
				catalog: [],
				enabled: false,
			});
		});

		it('removeHomeReactionImpl reports upstream_error instead of throwing on a rejected fetch', async () => {
			const fetcher = vi.fn().mockRejectedValue(new Error('fetch failed'));
			// `kind: 'image'` skips the catalog lookup, so the only
			// dependency in this path is the upstream call.
			const result = await removeHomeReactionImpl(
				{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
				{ proto: 'https', cookie: undefined },
				{ target: 'home-page', kind: 'image', value: 'img' },
				TEST_ACTOR_ID,
				'https://example.com',
				fetcher as unknown as typeof fetch,
			);
			expect(result).toEqual({ ok: false, reason: 'upstream_error' });
			expect(fetcher).toHaveBeenCalledOnce();
		});
	});

	it('addHomeReactionImpl rejects an unknown emoji slug with reason="invalid_body"', async () => {
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'unknown_slug' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('removeHomeReactionImpl rejects a malformed emoji slug with reason="invalid_body"', async () => {
		const fetcher = vi.fn();
		const result = await removeHomeReactionImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'with-dash' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('addHomeReactionImpl rejects a slug that is in the catalog but disabled', async () => {
		// Disable `thumbs_up` for the duration of this test.
		await env.DB.prepare('UPDATE reaction_emoji_catalog SET enabled = 0 WHERE slug = ?1')
			.bind('thumbs_up')
			.run();
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
		// The disabled glyph must not come back under a NEW key either:
		// auto-registering the picker's canonical `u_1f44d` alias for
		// 👍 is the same refusal, one hop later.
		const alias = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'u_1f44d', codepoint: '👍' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(alias).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
		const aliasRow = await env.DB.prepare('SELECT slug FROM reaction_emoji_catalog WHERE slug = ?1')
			.bind('u_1f44d')
			.first();
		expect(aliasRow).toBeNull();
		// The picker emits `❤️` as `U+2764 U+FE0F` while a curated row
		// may store the bare codepoint — a disabled glyph must not
		// re-register under a variation-selector slug either.
		const vsAlias = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'u_1f44d_fe0f', codepoint: '👍\uFE0F' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(vsAlias).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
		const vsRow = await env.DB.prepare('SELECT slug FROM reaction_emoji_catalog WHERE slug = ?1')
			.bind('u_1f44d_fe0f')
			.first();
		expect(vsRow).toBeNull();
	});

	it('addHomeReactionImpl rejects a catalogued slug when the supplied codepoint names a different glyph', async () => {
		// Issue #1489 guard: the picker derives slugs from shared
		// search tags, so a click on 😄 (1f604) and one on 😁 (1f601)
		// can arrive claiming the same slug. When the catalog row
		// already binds that slug to a different glyph, the write is
		// an alias for the wrong emoji and must be refused — a slug
		// denotes exactly one codepoint or nothing.
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up', codepoint: '😄' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('addHomeReactionImpl accepts a catalogued slug whose supplied codepoint matches', async () => {
		// The same guard must not break the legitimate path: a picker
		// re-click of a catalogued emoji carries its own glyph.
		const fetcher = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ created: true }), {
				status: 200,
				headers: { 'content-type': 'application/json' },
			}),
		);
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up', codepoint: '👍' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result.ok).toBe(true);
		expect(fetcher).toHaveBeenCalledOnce();
		const forwarded = JSON.parse((fetcher.mock.calls[0]?.[1]?.body as string) ?? '{}');
		expect(forwarded.value).toBe('thumbs_up');
	});

	it('addHomeReactionImpl auto-registers an unknown slug when codepoint is supplied', async () => {
		// Branch 43: visitor-driven catalog growth. The widget
		// surfaces whatever the picker resolves to; the home loader
		// inserts it into reaction_emoji_catalog before forwarding
		// the reaction to /api/v1/reactions.
		const fetcher = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ created: true }), {
				status: 200,
				headers: { 'content-type': 'application/json' },
			}),
		);
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{
				target: 'home-page',
				kind: 'emoji',
				value: 'unicorn',
				codepoint: '🦄',
			},
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result.ok).toBe(true);
		expect(result.created).toBe(true);
		expect(fetcher).toHaveBeenCalledOnce();
		const forwarded = JSON.parse((fetcher.mock.calls[0]?.[1]?.body as string) ?? '{}');
		expect(forwarded.value).toBe('unicorn');
		// P1 #2 regression: the actor id the handler resolves is the
		// same id that ends up in the upstream PUT body. Before the
		// fix the impl minted its own id internally, diverging from
		// the Set-Cookie the handler later attached.
		expect(forwarded.actor_id).toBe(TEST_ACTOR_ID);
		// And the catalog row now exists, enabled, with the visitor
		// provenance tag.
		const row = await env.DB.prepare(
			'SELECT slug, codepoint, enabled, created_by FROM reaction_emoji_catalog WHERE slug = ?1',
		)
			.bind('unicorn')
			.first<{ slug: string; codepoint: string; enabled: number; created_by: string | null }>();
		expect(row).toEqual({ slug: 'unicorn', codepoint: '🦄', enabled: 1, created_by: 'visitor' });
	});

	it('addHomeReactionImpl rejects an unknown slug when codepoint is missing (no auto-register)', async () => {
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'unicorn' },
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
		// Catalog untouched.
		const row = await env.DB.prepare('SELECT slug FROM reaction_emoji_catalog WHERE slug = ?1')
			.bind('unicorn')
			.first();
		expect(row).toBeNull();
	});

	it('addHomeReactionImpl rejects an unknown slug when codepoint is malformed', async () => {
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{
				MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
				DB: env.DB,
			},
			{ proto: 'https', cookie: undefined },
			{
				target: 'home-page',
				kind: 'emoji',
				value: 'bad_codepoint',
				codepoint: ' ',
			},
			TEST_ACTOR_ID,
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
	});

	// Issue #998 contract: while the runtime is bound to production
	// data (read-only), BOTH reaction mutations must refuse before any
	// write — the upstream PUT/DELETE AND the visitor auto-register
	// `INSERT INTO reaction_emoji_catalog` that `addHomeReactionImpl`
	// performs directly against D1.
	describe('production-readonly write refusal (Issue #998)', () => {
		it('addHomeReactionImpl refuses and writes no catalog row', async () => {
			const dataSource = await resolveHomeDataSource({
				MY_WEB_2026_DATA_SOURCE: 'production-readonly',
			});
			expect(dataSource.write_policy).toBe('read-only');
			const fetcher = vi.fn();
			const result = await addHomeReactionImpl(
				{
					MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
					DB: env.DB,
				},
				{ proto: 'https', cookie: undefined },
				{
					target: 'home-page',
					kind: 'emoji',
					value: 'unicorn',
					codepoint: '🦄',
				},
				TEST_ACTOR_ID,
				'https://example.com',
				fetcher as unknown as typeof fetch,
				dataSource,
			);
			expect(result).toEqual({ ok: false, reason: 'production_readonly' });
			expect(fetcher).not.toHaveBeenCalled();
			// The direct D1 write must not have happened either.
			const row = await env.DB.prepare('SELECT slug FROM reaction_emoji_catalog WHERE slug = ?1')
				.bind('unicorn')
				.first();
			expect(row).toBeNull();
		});

		it('removeHomeReactionImpl refuses', async () => {
			const dataSource = await resolveHomeDataSource({
				MY_WEB_2026_DATA_SOURCE: 'production-readonly',
			});
			const fetcher = vi.fn();
			const result = await removeHomeReactionImpl(
				{
					MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x',
					DB: env.DB,
				},
				{ proto: 'https', cookie: undefined },
				{ target: 'home-page', kind: 'emoji', value: 'thumbs_up' },
				TEST_ACTOR_ID,
				'https://example.com',
				fetcher as unknown as typeof fetch,
				dataSource,
			);
			expect(result).toEqual({ ok: false, reason: 'production_readonly' });
			expect(fetcher).not.toHaveBeenCalled();
		});
	});

	it('addHomeReactionImpl rejects a malformed actor id with reason="invalid_body"', async () => {
		// P1 #2 regression — the impl must reject any actor id that is
		// not the canonical 32-hex shape. Production resolves it via
		// `resolveOrIssueActorId` in the handler; tests pass a literal
		// here so we exercise the defensive guard.
		const fetcher = vi.fn();
		const result = await addHomeReactionImpl(
			{ MY_WEB_2026_CONSUMER_API_KEY: 'mk_home_x' },
			{ proto: 'https', cookie: undefined },
			{ target: 'home-page', kind: 'emoji', value: 'thumbs_up' },
			'not-hex',
			'https://example.com',
			fetcher as unknown as typeof fetch,
		);
		expect(result).toEqual({ ok: false, reason: 'invalid_body' });
		expect(fetcher).not.toHaveBeenCalled();
	});
});
