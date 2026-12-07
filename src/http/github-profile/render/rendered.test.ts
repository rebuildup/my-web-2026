import { describe, expect, it } from 'vitest';
import { GITHUB_PROFILE_RENDER_CONTRACT } from './render-contract.ts';
import {
	RENDERED_PREFIX,
	readRenderedSurface,
	refreshRenderedSurfaces,
	renderedKey,
	scheduleRenderedRefresh,
	variantsFor,
} from './rendered.ts';

/**
 * Ingest-time rendered store contract (Issue #1331): deterministic
 * keys, stored-bytes hit path, `fresh-until` honesty expiry, miss →
 * live-render fallback, and failure isolation (a render/put failure
 * never fails the ingest and never throws). Issue #1451 adds the
 * render-contract half: stored bytes must carry the CURRENT
 * `data-render-contract` generation or they read as a miss.
 */

const CONTRACT_SVG = (body: string) =>
	`<svg data-render-contract="${GITHUB_PROFILE_RENDER_CONTRACT}">${body}</svg>`;

const USER_ID = '123456789012345678';

function fakeDb(payloads: Record<string, unknown>, failTables: readonly string[] = []): D1Database {
	return {
		prepare(sql: string) {
			return {
				bind() {
					return this;
				},
				async first() {
					const table = sql.includes('github_activity_snapshot')
						? 'github_activity_snapshot'
						: sql.includes('discord_presence_snapshot')
							? 'discord_presence_snapshot'
							: sql.includes('github_stats_snapshot')
								? 'github_stats_snapshot'
								: null;
					if (table && failTables.includes(table)) throw new Error('d1 unavailable');
					const payload = table ? payloads[table] : undefined;
					return payload === undefined
						? null
						: { payload: JSON.stringify(payload), received_at: new Date().toISOString() };
				},
			};
		},
	} as unknown as D1Database;
}

interface StoredObject {
	svg: string;
	customMetadata?: Record<string, string>;
	httpMetadata?: { contentType?: string };
}

function fakeBucket() {
	const objects = new Map<string, StoredObject>();
	const puts: string[] = [];
	const bucket = {
		async get(key: string) {
			const object = objects.get(key);
			if (!object) return null;
			return {
				text: async () => object.svg,
				customMetadata: object.customMetadata,
			};
		},
		async put(
			key: string,
			value: string,
			options?: {
				customMetadata?: Record<string, string>;
				httpMetadata?: { contentType?: string };
			},
		) {
			puts.push(key);
			objects.set(key, {
				svg: value,
				customMetadata: options?.customMetadata,
				httpMetadata: options?.httpMetadata,
			});
			return { key };
		},
	} as unknown as R2Bucket;
	return { bucket, objects, puts };
}

const ACTIVITY = {
	schemaVersion: 1,
	generatedOn: '2026-11-22',
	windowDays: 7,
	sources: {
		public: { status: 'ok', observedAt: '2026-11-22T05:00:00Z' },
		private: { status: 'ok' },
	},
	repos: [{ id: 'rebuildup/tool-pomodoro', kind: 'public', name: 'tool-pomodoro' }],
	feed: [],
};

const PRESENCE = {
	generatedAt: new Date().toISOString(),
	userId: USER_ID,
	status: 'online',
	activities: [],
	isLive: true,
};

const STATS = {
	schemaVersion: 1,
	generatedOn: '2026-11-25',
	observedAt: '2026-11-25T00:00:00Z',
	owner: 'rebuildup',
	sources: {
		graphql: { status: 'ok', observedAt: '2026-11-25T00:00:00Z' },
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
		currentStreakEnd: '2026-11-25',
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

function envWith(payloads: Record<string, unknown>, bucket: R2Bucket) {
	return {
		DB: fakeDb(payloads),
		MEDIA: bucket,
		DISCORD_PRESENCE_USER_ID: USER_ID,
	};
}

describe('rendered key scheme', () => {
	it('is deterministic per surface+variant with nothing time-varying', () => {
		expect(renderedKey('vitals', { theme: 'dark', mobile: false })).toBe(
			`${RENDERED_PREFIX}vitals/dark-desktop.svg`,
		);
		expect(renderedKey('identity', { theme: 'light', mobile: true })).toBe(
			`${RENDERED_PREFIX}identity/light-mobile.svg`,
		);
		expect(renderedKey('presence', { theme: 'dark', mobile: false })).toBe(
			`${RENDERED_PREFIX}presence/default.svg`,
		);
		expect(variantsFor('vitals')).toHaveLength(4);
		expect(variantsFor('presence')).toHaveLength(1);
	});
});

describe('refreshRenderedSurfaces', () => {
	it('stores every variant of only the requested surfaces', async () => {
		const { bucket, objects } = fakeBucket();
		const env = envWith(
			{
				github_activity_snapshot: ACTIVITY,
				discord_presence_snapshot: PRESENCE,
				github_stats_snapshot: STATS,
			},
			bucket,
		);
		const result = await refreshRenderedSurfaces(env, ['vitals', 'top-languages']);
		expect(result.failed).toEqual([]);
		expect(result.stored).toBe(8);
		for (const key of objects.keys()) {
			expect(
				key.startsWith(`${RENDERED_PREFIX}vitals/`) ||
					key.startsWith(`${RENDERED_PREFIX}top-languages/`),
			).toBe(true);
		}
		// Snapshot figures made it into the stored bytes.
		const vitals = objects.get(`${RENDERED_PREFIX}vitals/dark-desktop.svg`);
		expect(vitals?.svg).toContain('4,211');
		expect(vitals?.httpMetadata?.contentType).toBe('image/svg+xml; charset=utf-8');
		// Issue #1451: every stored object carries the current
		// render-contract generation.
		expect(vitals?.svg).toContain(`data-render-contract="${GITHUB_PROFILE_RENDER_CONTRACT}"`);
	});

	it('renders identity + presence with a fresh-until honesty boundary', async () => {
		const { bucket, objects } = fakeBucket();
		const env = envWith(
			{ discord_presence_snapshot: PRESENCE, github_stats_snapshot: STATS },
			bucket,
		);
		await refreshRenderedSurfaces(env, ['identity', 'presence']);
		const presence = objects.get(`${RENDERED_PREFIX}presence/default.svg`);
		expect(presence?.svg).toContain('Online');
		// Presence is `ok` at render time → the object expires exactly
		// when the live path would flip it to stale.
		const freshUntil = presence?.customMetadata?.['fresh-until'];
		expect(freshUntil).toBeTruthy();
		const expected = new Date(Date.parse(PRESENCE.generatedAt) + 15 * 60 * 1000).toISOString();
		expect(freshUntil).toBe(expected);
		const identity = objects.get(`${RENDERED_PREFIX}identity/dark-desktop.svg`);
		expect(identity?.customMetadata?.['fresh-until']).toBe(expected);
	});

	it('stores honest unavailable states when snapshots are absent', async () => {
		const { bucket, objects } = fakeBucket();
		const env = envWith({}, bucket);
		const result = await refreshRenderedSurfaces(env, ['vitals', 'presence']);
		expect(result.failed).toEqual([]);
		const vitals = objects.get(`${RENDERED_PREFIX}vitals/dark-desktop.svg`);
		expect(vitals?.svg).toContain('<svg');
		// No presence payload → unavailable is time-independent → no expiry.
		const presence = objects.get(`${RENDERED_PREFIX}presence/default.svg`);
		expect(presence?.svg).toContain('presence unavailable');
		expect(presence?.customMetadata?.['fresh-until']).toBeUndefined();
	});

	it('never throws when the bucket write fails — the ingest stays green', async () => {
		const failing = {
			async get() {
				return null;
			},
			async put(): Promise<never> {
				throw new Error('r2 unavailable');
			},
		} as unknown as R2Bucket;
		const env = envWith({ github_stats_snapshot: STATS }, failing);
		const result = await refreshRenderedSurfaces(env, ['vitals']);
		expect(result.stored).toBe(0);
		expect(result.failed).toEqual(['vitals']);
	});

	it('skips surfaces whose snapshot READ failed instead of storing degraded bytes (Issue #1370)', async () => {
		const { bucket, objects } = fakeBucket();
		const env = {
			DB: fakeDb(
				{
					github_activity_snapshot: ACTIVITY,
					discord_presence_snapshot: PRESENCE,
					github_stats_snapshot: STATS,
				},
				['github_stats_snapshot'],
			),
			MEDIA: bucket,
			DISCORD_PRESENCE_USER_ID: USER_ID,
		};
		const result = await refreshRenderedSurfaces(env, [
			'vitals',
			'top-languages',
			'activity-map',
			'identity',
			'presence',
		]);
		// stats read failed → its dependents skip; activity/presence reads
		// succeeded → activity-map + presence still store.
		expect([...result.failed].sort()).toEqual(['identity', 'top-languages', 'vitals']);
		expect(result.stored).toBe(5); // activity-map ×4 + presence ×1
		expect(objects.has(`${RENDERED_PREFIX}activity-map/dark-desktop.svg`)).toBe(true);
		expect(objects.has(`${RENDERED_PREFIX}presence/default.svg`)).toBe(true);
		expect(objects.has(`${RENDERED_PREFIX}vitals/dark-desktop.svg`)).toBe(false);
		expect(objects.has(`${RENDERED_PREFIX}identity/dark-desktop.svg`)).toBe(false);
	});

	it('is a no-op without a usable MEDIA binding', async () => {
		const result = await refreshRenderedSurfaces({ DB: fakeDb({}), MEDIA: {} as R2Bucket }, [
			'vitals',
		]);
		expect(result).toEqual({ stored: 0, failed: [] });
	});
});

describe('readRenderedSurface', () => {
	it('returns stored bytes on a hit', async () => {
		const { bucket, objects } = fakeBucket();
		objects.set(`${RENDERED_PREFIX}vitals/dark-desktop.svg`, {
			svg: CONTRACT_SVG('stored'),
		});
		const svg = await readRenderedSurface(bucket, 'vitals', { theme: 'dark', mobile: false });
		expect(svg).toBe(CONTRACT_SVG('stored'));
	});

	it('misses on absent object, absent binding, and expired fresh-until', async () => {
		const { bucket, objects } = fakeBucket();
		expect(
			await readRenderedSurface(bucket, 'vitals', { theme: 'dark', mobile: false }),
		).toBeNull();
		expect(
			await readRenderedSurface(undefined, 'vitals', { theme: 'dark', mobile: false }),
		).toBeNull();
		expect(
			await readRenderedSurface({} as R2Bucket, 'vitals', { theme: 'dark', mobile: false }),
		).toBeNull();

		objects.set(`${RENDERED_PREFIX}presence/default.svg`, {
			svg: CONTRACT_SVG('fresh'),
			customMetadata: { 'fresh-until': new Date(Date.now() + 60_000).toISOString() },
		});
		expect(await readRenderedSurface(bucket, 'presence', { theme: 'dark', mobile: false })).toBe(
			CONTRACT_SVG('fresh'),
		);

		objects.set(`${RENDERED_PREFIX}presence/default.svg`, {
			svg: CONTRACT_SVG('stale'),
			customMetadata: { 'fresh-until': new Date(Date.now() - 1_000).toISOString() },
		});
		expect(
			await readRenderedSurface(bucket, 'presence', { theme: 'dark', mobile: false }),
		).toBeNull();
	});

	// Issue #1451 regression: bytes rendered before the render-contract
	// generation existed (or by an older renderer) must NOT pass as the
	// current surface — they read as a miss so the live path serves the
	// current generation and the next ingest overwrites the object.
	it('misses stored bytes without the current render-contract marker', async () => {
		const { bucket, objects } = fakeBucket();
		const key = `${RENDERED_PREFIX}identity/dark-desktop.svg`;

		objects.set(key, { svg: '<svg>pre-contract bytes</svg>' });
		expect(
			await readRenderedSurface(bucket, 'identity', { theme: 'dark', mobile: false }),
		).toBeNull();

		objects.set(key, {
			svg: '<svg data-render-contract="v0-0000000000000000">older generation</svg>',
		});
		expect(
			await readRenderedSurface(bucket, 'identity', { theme: 'dark', mobile: false }),
		).toBeNull();
	});
});

describe('scheduleRenderedRefresh', () => {
	it('runs through executionCtx.waitUntil when a context exists', async () => {
		const { bucket, objects } = fakeBucket();
		const env = envWith({ github_stats_snapshot: STATS }, bucket);
		const waited: Promise<unknown>[] = [];
		await scheduleRenderedRefresh(
			{
				env,
				executionCtx: {
					waitUntil: (p: Promise<unknown>) => {
						waited.push(p);
					},
				},
			},
			['vitals'],
		);
		expect(waited).toHaveLength(1);
		await waited[0];
		expect(objects.has(`${RENDERED_PREFIX}vitals/dark-desktop.svg`)).toBe(true);
	});

	it('awaits inline when no ExecutionContext exists', async () => {
		const { bucket, objects } = fakeBucket();
		const env = envWith({ github_stats_snapshot: STATS }, bucket);
		await scheduleRenderedRefresh({ env }, ['vitals']);
		expect(objects.has(`${RENDERED_PREFIX}vitals/dark-mobile.svg`)).toBe(true);
	});
});
