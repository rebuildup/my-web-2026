import type { GitHubStatsSnapshotValue } from './schema.ts';

/**
 * GitHub stats — D1 store (Issues #1244 / #1245).
 *
 * Single-row upsert into `github_stats_snapshot` (migration 0013),
 * mirroring `src/http/activity/store.ts`. The stored `payload` is
 * the already-validated wire document serialised verbatim;
 * `received_at` is the server receipt instant. The table name is
 * written literally — the D1 binding gate
 * (`scripts/check-d1/sql-binding.mjs`) refuses interpolated SQL.
 */

export async function upsertGitHubStatsSnapshot(
	db: D1Database,
	snapshot: GitHubStatsSnapshotValue,
	receivedAt: string,
): Promise<void> {
	await db
		.prepare(
			`INSERT INTO github_stats_snapshot (id, payload, received_at)
			 VALUES (1, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
			   payload = excluded.payload,
			   received_at = excluded.received_at`,
		)
		.bind(JSON.stringify(snapshot), receivedAt)
		.run();
}

/**
 * Read the currently stored snapshot payload for the ingest-time LKG
 * merge (Issue #1457). Returns the raw parsed JSON or `null` when no
 * row exists / the payload is unusable — callers treat `null` as
 * "no Last Known Good", never as an error: a failed read must not
 * block the write (the upsert would fail on the same binding anyway).
 */
export async function readGitHubStatsSnapshotPayload(db: D1Database | undefined): Promise<unknown> {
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
