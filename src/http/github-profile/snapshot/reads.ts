/**
 * D1 snapshot readers shared by the github-profile GET handlers and
 * the ingest-time renderer (`./rendered.ts`, Issue #1331).
 *
 * Every reader fails closed: a missing binding, a missing row, or an
 * unparseable payload yields `null` / an all-`null` projection — the
 * honest "unavailable" / "unmeasured" variant — never a thrown error
 * and never a guessed value. The payload TEXT is returned raw; each
 * consumer re-validates through its own ingest schema
 * (`../activity/schema`, `../presence/schema`, `../stats/schema`),
 * the same contract the WRITE boundary enforced.
 *
 * Table names are literals: the D1 binding gate refuses interpolated
 * SQL.
 */

import type { BandStats } from '../data/bands.ts';
import {
	avatarFromSnapshot,
	bandStatsFromSnapshot,
	parseStatsSnapshot,
} from '../works/stats-source.ts';
import type { SnapshotRow } from './health.ts';

export interface SnapshotEnv {
	DB?: D1Database;
}

export interface ProfileSnapshotEnv extends SnapshotEnv {
	MEDIA?: R2Bucket;
	DISCORD_PRESENCE_USER_ID?: string;
}

export async function readActivityPayload(db: D1Database | undefined): Promise<unknown> {
	if (!db) return null;
	try {
		const row = await db
			.prepare('SELECT payload FROM github_activity_snapshot WHERE id = 1')
			.first<{ payload: string }>();
		return typeof row?.payload === 'string' ? JSON.parse(row.payload) : null;
	} catch {
		return null;
	}
}

export async function readPresencePayload(db: D1Database | undefined): Promise<unknown> {
	if (!db) return null;
	try {
		const row = await db
			.prepare('SELECT payload FROM discord_presence_snapshot WHERE id = 1')
			.first<{ payload: string }>();
		return typeof row?.payload === 'string' ? JSON.parse(row.payload) : null;
	} catch {
		return null;
	}
}

export interface ProfileSnapshotRow {
	activityPayload: unknown;
	presencePayload: unknown;
}

export async function readProfileSnapshots(env: SnapshotEnv): Promise<ProfileSnapshotRow> {
	const [activityPayload, presencePayload] = await Promise.all([
		readActivityPayload(env.DB),
		readPresencePayload(env.DB),
	]);
	return { activityPayload, presencePayload };
}

export async function readStatsPayload(db: D1Database | undefined): Promise<unknown> {
	if (!db) return null;
	try {
		const row = await db
			.prepare('SELECT payload FROM github_stats_snapshot WHERE id = 1')
			.first<{ payload: string }>();
		return typeof row?.payload === 'string' ? JSON.parse(row.payload) : null;
	} catch {
		return null;
	}
}

/**
 * Strict variant for the ingest-time renderer (Issue #1370): the
 * lenient readers above collapse "the SELECT failed" and "no row
 * exists" into the same `null`, which is correct for GET (both
 * render the honest degraded variant) but wrong for PERSISTENCE —
 * a transient read failure must not overwrite good stored SVGs with
 * an "unmeasured" render that carries no `fresh-until` expiry.
 *
 * `status: 'ok'` means the read itself succeeded; `payload` may still
 * be `null` (absent row / unusable payload — the honest empty state
 * is then correct to store). `status: 'error'` means the SELECT or
 * payload parse threw: callers must NOT persist renders derived
 * from it.
 */
export type StrictSnapshotRead =
	| { readonly status: 'ok'; readonly payload: unknown }
	| { readonly status: 'error' };

async function readPayloadRowStrict(
	statement: D1PreparedStatement | undefined,
): Promise<StrictSnapshotRead> {
	if (!statement) return { status: 'ok', payload: null };
	try {
		const row = await statement.first<{ payload: string }>();
		if (typeof row?.payload !== 'string') return { status: 'ok', payload: null };
		return { status: 'ok', payload: JSON.parse(row.payload) };
	} catch {
		return { status: 'error' };
	}
}

export function readActivityPayloadStrict(db: D1Database | undefined): Promise<StrictSnapshotRead> {
	return readPayloadRowStrict(
		db?.prepare('SELECT payload FROM github_activity_snapshot WHERE id = 1'),
	);
}

export function readPresencePayloadStrict(db: D1Database | undefined): Promise<StrictSnapshotRead> {
	return readPayloadRowStrict(
		db?.prepare('SELECT payload FROM discord_presence_snapshot WHERE id = 1'),
	);
}

export function readStatsPayloadStrict(db: D1Database | undefined): Promise<StrictSnapshotRead> {
	return readPayloadRowStrict(
		db?.prepare('SELECT payload FROM github_stats_snapshot WHERE id = 1'),
	);
}

/**
 * Per-source snapshot freshness rows for `/snapshot-health`
 * (Issue #1254). Literal table names — the D1 binding gate refuses
 * interpolated SQL, so each spec's table is queried by name here.
 */
export async function readSnapshotHealthRows(db: D1Database | undefined): Promise<SnapshotRow[]> {
	if (!db) return [];
	interface SnapshotDbRow {
		payload: string;
		received_at: string;
	}
	const read = async (
		source: string,
		statement: Promise<SnapshotDbRow | null>,
	): Promise<SnapshotRow> => {
		try {
			const row = await statement;
			return {
				source,
				receivedAt: typeof row?.received_at === 'string' ? row.received_at : null,
				payload: typeof row?.payload === 'string' ? safeJsonParse(row.payload) : null,
			};
		} catch {
			return { source, receivedAt: null, payload: null };
		}
	};
	return Promise.all([
		read(
			'github-activity',
			db
				.prepare('SELECT payload, received_at FROM github_activity_snapshot WHERE id = 1')
				.first<SnapshotDbRow>(),
		),
		read(
			'github-stats',
			db
				.prepare('SELECT payload, received_at FROM github_stats_snapshot WHERE id = 1')
				.first<SnapshotDbRow>(),
		),
		read(
			'discord-presence',
			db
				.prepare('SELECT payload, received_at FROM discord_presence_snapshot WHERE id = 1')
				.first<SnapshotDbRow>(),
		),
	]);
}

function safeJsonParse(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/**
 * Band 1 vitals + avatar data (Issue #1244): the `github_stats_snapshot`
 * row, written by the async `scripts/sync/github-stats.mjs --push`
 * pipeline. NO request-time GitHub call remains on this router — an
 * absent / invalid snapshot yields all-`null` fields that render the
 * honest `—` variant.
 */
export async function readBandStats(
	db: D1Database | undefined,
): Promise<{ stats: BandStats; avatarDataUri: string | null }> {
	const snapshot = parseStatsSnapshot(await readStatsPayload(db));
	return {
		stats: bandStatsFromSnapshot(snapshot),
		avatarDataUri: avatarFromSnapshot(snapshot),
	};
}
