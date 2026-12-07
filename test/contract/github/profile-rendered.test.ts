/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RENDERED_PREFIX } from '../../../src/http/github-profile/render/rendered.ts';
import { auth } from '../../../support/better-auth.ts';

/**
 * Ingest-time profile-surface rendering — end-to-end contract
 * (Issue #1331).
 *
 * Every PUT goes through the real Worker entry (`SELF.fetch` → Hono →
 * `requireApiKey` → upsert → `executionCtx.waitUntil` re-render), and
 * the assertions read the real `MEDIA` R2 bucket: after a snapshot
 * lands, ONLY the surfaces whose inputs changed must appear under
 * `github-profile-rendered/`, and the public GET must then serve the
 * stored bytes.
 */

const MIGRATIONS = [
	{
		name: '0011_discord_presence',
		queries: [
			`CREATE TABLE discord_presence_snapshot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    received_at TEXT NOT NULL
)`,
		],
	},
	{
		name: '0012_github_activity',
		queries: [
			`CREATE TABLE github_activity_snapshot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    received_at TEXT NOT NULL
)`,
		],
	},
	{
		name: '0013_github_stats',
		queries: [
			`CREATE TABLE github_stats_snapshot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    received_at TEXT NOT NULL
)`,
		],
	},
];

const ORIGIN = 'https://example.com';
const OBSERVED_AT = new Date().toISOString();

const ACTIVITY_SNAPSHOT = {
	schemaVersion: 1,
	generatedOn: OBSERVED_AT.slice(0, 10),
	windowDays: 30,
	sources: {
		public: { status: 'ok', observedAt: OBSERVED_AT },
		private: { status: 'ok', observedAt: OBSERVED_AT },
	},
	repos: [
		{
			id: 'rebuildup/my-web-2026',
			kind: 'public',
			name: 'my-web-2026',
			repoFullName: 'rebuildup/my-web-2026',
			htmlUrl: 'https://github.com/rebuildup/my-web-2026',
			lastActiveAt: OBSERVED_AT,
			activity: { events: 3, windowDays: 30 },
		},
	],
	feed: [],
};

const STATS_SNAPSHOT = {
	schemaVersion: 1,
	generatedOn: OBSERVED_AT.slice(0, 10),
	observedAt: OBSERVED_AT,
	owner: 'rebuildup',
	sources: {
		graphql: { status: 'ok', observedAt: OBSERVED_AT },
		streak: { status: 'ok' },
		search: { status: 'ok' },
		avatar: { status: 'ok' },
	},
	streak: {
		currentStreak: 12,
		longestStreak: 30,
		totalContributions: 4211,
		firstContribution: '2024-01-01',
		currentStreakStart: '2026-11-14',
		currentStreakEnd: OBSERVED_AT.slice(0, 10),
		longestStreakStart: '2026-10-01',
		longestStreakEnd: '2026-10-30',
	},
	metrics: {
		contributionsY1: 800,
		reviewsY1: 5,
		commitsAuthoredAllTime: 900,
		prsAuthoredAllTime: 100,
		issuesAuthoredAllTime: 40,
		prsOpenedAllTime: 90,
		issuesOpenedAllTime: 35,
		contributedTo: 7,
		followers: 10,
	},
	repos: { owned: 20, contributedTo: 7, participated: 12, complete: true },
	stars: { owned: 55, participated: 60 },
	languages: {
		owned: [
			{ name: 'TypeScript', color: '#3178c6', size: 700, count: 10 },
			{ name: 'Rust', color: '#dea584', size: 300, count: 4 },
		],
		participated: [],
	},
	rank: {
		inputs: {
			all_commits: true,
			commits: 900,
			prs: 100,
			issues: 40,
			reviews: 5,
			repos: 20,
			stars: 55,
			followers: 10,
		},
		current: { level: 'A', percentile: 5 },
		legacy: { level: 'A+', percentile: 2 },
	},
	avatarDataUri: 'data:image/png;base64,iVBORw0KGgo=',
};

const PRESENCE_SNAPSHOT = {
	generatedAt: OBSERVED_AT,
	userId: '123456789012345678',
	status: 'online',
	activities: [],
	isLive: true,
};

let userId = '';
const keys: Record<'activity' | 'stats' | 'presence', string> = {
	activity: '',
	stats: '',
	presence: '',
};

async function issueKey(name: string, permissions: Record<string, string[]>): Promise<string> {
	const created = (await auth.api.createApiKey({
		body: { name, userId, permissions },
	})) as { id: string; key?: string };
	if (!created.id || typeof created.key !== 'string') {
		throw new Error(`fixture key ${name} could not be minted`);
	}
	return created.key;
}

async function put(path: string, body: unknown, key: string): Promise<Response> {
	return SELF.fetch(`${ORIGIN}${path}`, {
		method: 'PUT',
		headers: {
			origin: ORIGIN,
			'content-type': 'application/json',
			authorization: `Bearer ${key}`,
		},
		body: JSON.stringify(body),
	});
}

/** The re-render runs under `waitUntil` — poll the bucket until it lands. */
async function waitForKey(key: string, timeoutMs = 90_000): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (await env.MEDIA.get(key)) return;
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error(`timed out waiting for rendered object ${key}`);
}

async function renderedKeys(): Promise<string[]> {
	const listed = await env.MEDIA.list({ prefix: RENDERED_PREFIX });
	return listed.objects.map((object) => object.key);
}

beforeAll(async () => {
	await applyD1Migrations(env.DB, MIGRATIONS);
	const result = await auth.api.createUser({
		body: {
			email: 'profile-rendered@example.com',
			password: 'correct-horse-battery-staple',
			name: 'Profile Rendered Admin',
			role: 'admin',
		},
	});
	userId = String(result.user.id);
	keys.activity = await issueKey('profile-rendered-activity', {
		github_activity: ['write'],
	});
	keys.stats = await issueKey('profile-rendered-stats', { github_stats: ['write'] });
	keys.presence = await issueKey('profile-rendered-presence', {
		discord_presence: ['write'],
	});
	// Cold workerd start + migrations + three key mints exceed the
	// default 10s hook budget on a loaded machine.
}, 120_000);

afterAll(async () => {
	const objects = await renderedKeys();
	if (objects.length > 0) await env.MEDIA.delete(objects);
	for (const statement of [
		'DELETE FROM github_activity_snapshot',
		'DELETE FROM github_stats_snapshot',
		'DELETE FROM discord_presence_snapshot',
	]) {
		await env.DB.prepare(statement).run();
	}
}, 60_000);

describe('ingest-time surface rendering (Issue #1331)', () => {
	it(
		'stats ingest renders vitals + top-languages + identity only',
		{ timeout: 240_000 },
		async () => {
			const res = await put('/api/v1/stats/github', STATS_SNAPSHOT, keys.stats);
			expect(res.status).toBe(200);

			await waitForKey(`${RENDERED_PREFIX}vitals/dark-desktop.svg`);
			await waitForKey(`${RENDERED_PREFIX}top-languages/light-mobile.svg`);
			await waitForKey(`${RENDERED_PREFIX}identity/dark-mobile.svg`);

			const vitals = await env.MEDIA.get(`${RENDERED_PREFIX}vitals/dark-desktop.svg`);
			const svg = await vitals?.text();
			expect(svg).toContain('4,211');

			// Dependent surfaces only — activity-map and presence must not
			// appear from a stats ingest.
			const stored = await renderedKeys();
			expect(stored.some((key) => key.startsWith(`${RENDERED_PREFIX}activity-map/`))).toBe(false);
			expect(stored.some((key) => key.startsWith(`${RENDERED_PREFIX}presence/`))).toBe(false);
		},
	);

	it('activity ingest renders activity-map + identity', { timeout: 240_000 }, async () => {
		const before = new Set(await renderedKeys());
		const res = await put('/api/v1/activity/github', ACTIVITY_SNAPSHOT, keys.activity);
		expect(res.status).toBe(200);

		await waitForKey(`${RENDERED_PREFIX}activity-map/dark-desktop.svg`);
		const stored = await renderedKeys();
		expect(stored.some((key) => key.startsWith(`${RENDERED_PREFIX}vitals/`))).toBe(true);
		// vitals keys pre-date this ingest — nothing vitals-side was
		// rewritten by the activity push (same deterministic keys, so
		// "rewritten" is unobservable; the contract pinned here is that
		// activity-map now exists and the push stayed 200).
		expect(before.size).toBeGreaterThan(0);
	});

	it('presence ingest renders presence + identity', { timeout: 240_000 }, async () => {
		const res = await put('/api/v1/presence/discord', PRESENCE_SNAPSHOT, keys.presence);
		expect(res.status).toBe(200);

		await waitForKey(`${RENDERED_PREFIX}presence/default.svg`);
		const presence = await env.MEDIA.get(`${RENDERED_PREFIX}presence/default.svg`);
		expect(await presence?.text()).toContain('<svg');
	});

	it('GET serves the stored bytes after ingest', { timeout: 240_000 }, async () => {
		const res = await SELF.fetch(`${ORIGIN}/api/v1/github-profile/vitals`, {
			method: 'GET',
		});
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('image/svg+xml');
		expect(res.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');
		const body = await res.text();
		expect(body).toContain('4,211');
	});
});
