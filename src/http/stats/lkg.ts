import { calculateRank } from '../../vendor/github-readme-stats-fast/calculateRank.ts';
import type { GitHubStatsSnapshotValue } from './schema.ts';

/**
 * Per-metric Last Known Good merge for the stats ingest boundary
 * (Issue #1457, data contract `docs/domain/github-profile-data.md` §6).
 *
 * The sync producer reports each upstream leg independently in
 * `sources.*.status`. When a leg fails it still pushes the document —
 * the failed leg's fields arrive `null` — and BEFORE this merge the
 * upsert overwrote every graphql-derived metric with those nulls. A
 * single transient GitHub GraphQL 502 window (observed 2026-12-02/03,
 * ~19h of `—` display) proved that "fresh row, empty payload" is the
 * worst possible failure mode: freshness stayed green while every
 * graphql metric disappeared.
 *
 * The merge rule is deliberately narrow:
 *
 *   - A field is retained from the previous payload ONLY when the
 *     upstream leg that owns it reports `failed` this run. A leg that
 *     reports `ok` contributes its values verbatim — including
 *     legitimate `null`/`0` — because "measured as absent" must never
 *     be resurrected into a stale number.
 *   - `sources.*.status` and `observedAt` always describe THIS run:
 *     the stored document keeps reporting the failure honestly while
 *     serving retained values. Freshness, completeness and fetch
 *     outcome stay three separate signals (snapshot-health exposes
 *     the latter two).
 *   - `rank` is rebuilt from the MERGED metric fields, not retained
 *     wholesale: `rank.inputs` must equal the values the surfaces
 *     actually display, so a fresh search count and a retained
 *     graphql count can never sit side by side inside one rank card.
 *     `legacy` is comparison-only data with no reader; it is carried
 *     from the previous generation (nullable in the schema) rather
 *     than recomputed against mixed-generation inputs.
 *   - `avatarDataUri` follows §5.1: a failed fetch (`null`) retains
 *     the previous data URI; "no avatar" only renders when no LKG
 *     exists at all.
 *
 * Everything else — schema version, owner, generatedOn, sources —
 * comes from the incoming document unchanged.
 */

type Snapshot = GitHubStatsSnapshotValue;
type Previous = GitHubStatsSnapshotValue | null;

const GRAPHQL_METRIC_FIELDS = [
	'contributionsY1',
	'reviewsY1',
	'prsOpenedAllTime',
	'issuesOpenedAllTime',
	'contributedTo',
	'followers',
] as const;

const SEARCH_METRIC_FIELDS = [
	'commitsAuthoredAllTime',
	'prsAuthoredAllTime',
	'issuesAuthoredAllTime',
] as const;

function sourceFailed(snapshot: Snapshot, source: 'graphql' | 'search' | 'streak'): boolean {
	return snapshot.sources[source]?.status === 'failed';
}

function mergeMetrics(incoming: Snapshot, previous: Previous): Snapshot['metrics'] {
	const metrics = { ...incoming.metrics };
	if (!previous) return metrics;
	if (sourceFailed(incoming, 'graphql')) {
		for (const field of GRAPHQL_METRIC_FIELDS) {
			metrics[field] = previous.metrics[field];
		}
	}
	if (sourceFailed(incoming, 'search')) {
		for (const field of SEARCH_METRIC_FIELDS) {
			metrics[field] = previous.metrics[field];
		}
	}
	return metrics;
}

function mergeRepos(incoming: Snapshot, previous: Previous): Snapshot['repos'] {
	// `repos` is null exactly when the graphql directory leg failed;
	// a non-null object is always this run's measurement.
	if (incoming.repos !== null || !previous || !sourceFailed(incoming, 'graphql')) {
		return incoming.repos;
	}
	return previous.repos;
}

function mergeStars(incoming: Snapshot, previous: Previous): Snapshot['stars'] {
	if (incoming.stars === null) {
		return previous && sourceFailed(incoming, 'graphql') ? previous.stars : null;
	}
	return {
		owned:
			previous && sourceFailed(incoming, 'graphql')
				? (previous.stars?.owned ?? null)
				: incoming.stars.owned,
		participated: incoming.stars.participated,
	};
}

function mergeLanguages(incoming: Snapshot, previous: Previous): Snapshot['languages'] {
	if (incoming.languages === null) {
		return previous && sourceFailed(incoming, 'graphql') ? previous.languages : null;
	}
	return {
		owned:
			previous && sourceFailed(incoming, 'graphql')
				? (previous.languages?.owned ?? [])
				: incoming.languages.owned,
		participated: incoming.languages.participated,
	};
}

interface RankInputsCandidate {
	all_commits: true;
	commits: number | null;
	prs: number | null;
	issues: number | null;
	reviews: number | null;
	repos: number | null;
	stars: number | null;
	followers: number | null;
}

function mergeRank(
	incoming: Snapshot,
	previous: Previous,
	metrics: Snapshot['metrics'],
	repos: Snapshot['repos'],
	stars: Snapshot['stars'],
): Snapshot['rank'] {
	// A non-null incoming rank means every input was measured this run
	// (the producer nulls the whole object otherwise) — keep it verbatim.
	if (incoming.rank !== null) return incoming.rank;

	const candidate: RankInputsCandidate = {
		all_commits: true,
		commits: metrics.commitsAuthoredAllTime,
		prs: metrics.prsAuthoredAllTime,
		issues: metrics.issuesAuthoredAllTime,
		reviews: metrics.reviewsY1,
		repos: repos?.owned ?? null,
		stars: stars?.owned ?? null,
		followers: metrics.followers,
	};
	const complete = Object.values(candidate).every(
		(value) => value === true || (typeof value === 'number' && Number.isFinite(value)),
	);
	if (!complete) return null;

	const inputs = candidate as {
		all_commits: true;
		commits: number;
		prs: number;
		issues: number;
		reviews: number;
		repos: number;
		stars: number;
		followers: number;
	};
	return {
		inputs,
		current: calculateRank(inputs),
		legacy: previous?.rank?.legacy ?? null,
	};
}

/**
 * Merge an incoming stats snapshot with the previously stored one.
 * Returns the incoming document unchanged when there is no usable
 * previous payload — first-run behaviour is identical to before.
 */
export function mergeStatsSnapshotLkg(incoming: Snapshot, previous: Previous): Snapshot {
	if (previous === null) return incoming;
	const metrics = mergeMetrics(incoming, previous);
	const repos = mergeRepos(incoming, previous);
	const stars = mergeStars(incoming, previous);
	const languages = mergeLanguages(incoming, previous);
	const streak =
		incoming.streak ?? (previous && sourceFailed(incoming, 'streak') ? previous.streak : null);
	return {
		...incoming,
		metrics,
		repos,
		stars,
		languages,
		streak,
		avatarDataUri: incoming.avatarDataUri ?? previous.avatarDataUri,
		rank: mergeRank(incoming, previous, metrics, repos, stars),
	};
}
