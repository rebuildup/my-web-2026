import { Hono } from 'hono';
import type { ApiKeyContext } from '../api-keys/middleware.ts';
import { requireApiKey, requireResourceAction } from '../api-keys/middleware.ts';
import { scheduleRenderedRefresh } from '../github-profile/render/rendered.ts';
import { rateLimitWrite } from '../middleware/rate-limit.ts';
import { jsonBody, methodNotAllowed } from '../core/validation.ts';
import { mergeStatsSnapshotLkg } from './lkg.ts';
import { GitHubStatsSnapshotBody, type GitHubStatsSnapshotValue } from './schema.ts';
import { readGitHubStatsSnapshotPayload, upsertGitHubStatsSnapshot } from './store.ts';

/**
 * GitHub stats ingest router — `/api/v1/stats/*` (Issues #1244 / #1245).
 *
 * Routes:
 *   PUT /api/v1/stats/github  store the latest stats snapshot pushed
 *                            by the operator-side sync job
 *                            (`scripts/sync/github-stats.mjs --push`)
 *
 * Authentication: requires an API key with the `github_stats:write`
 * scope. The ingest key is provisioned once per environment; the
 * public surface reads D1 directly at request time, never through
 * this boundary.
 *
 * The body is validated by `GitHubStatsSnapshotBody` (strict
 * allowlist; aggregates and public repo totals only) before it
 * reaches D1; the public reader re-validates independently. This
 * endpoint lets the snapshot refresh WITHOUT a commit, PR merge or
 * site release: the operator job pushes, the Worker serves the new
 * document on the next request.
 */

// The stats snapshot carries `avatarDataUri` (schema ceiling 800 KiB)
// plus aggregates, so the shared 16 KiB JSON cap cannot hold a
// schema-valid document — the first production push measured ~21.7 KB
// and was refused with 413 (Issue #1251). The cap here is sized to the
// schema's own worst case (800 KiB avatar + document overhead) so a
// valid payload can never be rejected on size alone; the global
// default stays untouched for every other ingest route.
const STATS_SNAPSHOT_MAX_BODY_BYTES = 1024 * 1024;

export const statsRouter = new Hono<{
	Bindings: Env;
	Variables: { apiKey: ApiKeyContext };
}>();

statsRouter.put(
	'/github',
	requireApiKey,
	rateLimitWrite,
	jsonBody(GitHubStatsSnapshotBody, { maxBytes: STATS_SNAPSHOT_MAX_BODY_BYTES }),
	async (c) => {
		requireResourceAction(c, 'github_stats', 'write');
		const snapshot = c.get('boundaryBody') as GitHubStatsSnapshotValue;
		const receivedAt = new Date().toISOString();
		// Issue #1457: a failed upstream leg arrives as `null` fields —
		// retain the previous payload's values for THAT leg's metrics
		// (per-metric LKG) instead of letting one transient outage erase
		// every graphql-derived display value. `sources.*.status` still
		// records this run's fetch outcome honestly.
		const previousPayload = await readGitHubStatsSnapshotPayload(c.env.DB);
		const previous = GitHubStatsSnapshotBody.safeParse(previousPayload);
		const stored = mergeStatsSnapshotLkg(snapshot, previous.success ? previous.data : null);
		const mergedCheck = GitHubStatsSnapshotBody.safeParse(stored);
		await upsertGitHubStatsSnapshot(
			c.env.DB,
			(mergedCheck.success ? mergedCheck.data : snapshot) as GitHubStatsSnapshotValue,
			receivedAt,
		);
		// Issue #1331: the stats snapshot feeds `/vitals`,
		// `/top-languages` and the identity band's metric strip +
		// avatar — re-render those surfaces in the background so GETs
		// serve stored bytes. A render failure never fails the ingest.
		await scheduleRenderedRefresh(c, ['vitals', 'top-languages', 'identity']);
		return c.json({ stored: true, receivedAt });
	},
);

// Protocol guard: PUT is the only method on this router.
statsRouter.all('/github', methodNotAllowed(['PUT']));
