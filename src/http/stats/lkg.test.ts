import { describe, expect, it } from 'vitest';
import { mergeStatsSnapshotLkg } from './lkg.ts';
import type { GitHubStatsSnapshotValue } from './schema.ts';

/**
 * Per-metric LKG merge contract (Issue #1457): a failed upstream leg
 * retains the previous payload's values for THAT leg's fields only;
 * successful legs contribute fresh values; `sources.*.status` keeps
 * reporting this run's outcome.
 */

const OBSERVED = '2026-12-03T00:30:07.449Z';

function makeSnapshot(overrides: Record<string, unknown> = {}): GitHubStatsSnapshotValue {
	return {
		schemaVersion: 1,
		generatedOn: '2026-12-03',
		observedAt: OBSERVED,
		owner: 'rebuildup',
		sources: {
			graphql: { status: 'ok', observedAt: OBSERVED },
			streak: { status: 'ok', observedAt: OBSERVED },
			search: { status: 'ok', observedAt: OBSERVED },
			avatar: { status: 'ok', observedAt: OBSERVED },
		},
		streak: {
			currentStreak: 213,
			longestStreak: 213,
			totalContributions: 43749,
			firstContribution: 'May 5, 2020',
			currentStreakStart: 'May 5',
			currentStreakEnd: 'Dec 3',
			longestStreakStart: 'May 5',
			longestStreakEnd: 'Dec 3',
		},
		metrics: {
			contributionsY1: 20925,
			reviewsY1: 149,
			commitsAuthoredAllTime: 29237,
			prsAuthoredAllTime: 8041,
			issuesAuthoredAllTime: 6605,
			prsOpenedAllTime: 8040,
			issuesOpenedAllTime: 6605,
			contributedTo: 33,
			followers: 20,
		},
		repos: { owned: 134, contributedTo: 33, participated: 12, complete: true },
		stars: { owned: 180, participated: 143730 },
		languages: {
			owned: [{ name: 'TypeScript', color: '#3178c6', size: 9_000_000, count: 10 }],
			participated: [{ name: 'Rust', color: '#dea584', size: 4_000_000, count: 3 }],
		},
		rank: {
			inputs: {
				all_commits: true,
				commits: 29237,
				prs: 8041,
				issues: 6605,
				reviews: 149,
				repos: 134,
				stars: 180,
				followers: 20,
			},
			current: { level: 'A+', percentile: 10.0 },
			legacy: { level: 'A', percentile: 12.5 },
		},
		avatarDataUri: 'data:image/png;base64,AAAA',
		...overrides,
	} as GitHubStatsSnapshotValue;
}

/** The 2026-12-03 degraded shape: graphql leg failed, rest ok. */
function graphqlFailedSnapshot(): GitHubStatsSnapshotValue {
	return makeSnapshot({
		sources: {
			graphql: { status: 'failed', observedAt: OBSERVED },
			streak: { status: 'ok', observedAt: OBSERVED },
			search: { status: 'ok', observedAt: OBSERVED },
			avatar: { status: 'ok', observedAt: OBSERVED },
		},
		metrics: {
			contributionsY1: null,
			reviewsY1: null,
			commitsAuthoredAllTime: 29237,
			prsAuthoredAllTime: 8041,
			issuesAuthoredAllTime: 6605,
			prsOpenedAllTime: null,
			issuesOpenedAllTime: null,
			contributedTo: null,
			followers: null,
		},
		repos: null,
		stars: { owned: null, participated: 143730 },
		languages: {
			owned: [],
			participated: [{ name: 'Rust', color: '#dea584', size: 4_000_000, count: 3 }],
		},
		rank: null,
	});
}

describe('mergeStatsSnapshotLkg', () => {
	it('returns the incoming document when there is no previous payload', () => {
		const incoming = graphqlFailedSnapshot();
		expect(mergeStatsSnapshotLkg(incoming, null)).toEqual(incoming);
	});

	it('retains graphql-scope fields on graphql failure while keeping fresh search values', () => {
		const previous = makeSnapshot();
		const incoming = graphqlFailedSnapshot();
		const merged = mergeStatsSnapshotLkg(incoming, previous);

		// graphql-derived metrics → LKG
		expect(merged.metrics.contributionsY1).toBe(20925);
		expect(merged.metrics.reviewsY1).toBe(149);
		expect(merged.metrics.prsOpenedAllTime).toBe(8040);
		expect(merged.metrics.issuesOpenedAllTime).toBe(6605);
		expect(merged.metrics.contributedTo).toBe(33);
		expect(merged.metrics.followers).toBe(20);
		expect(merged.repos).toEqual(previous.repos);
		expect(merged.stars?.owned).toBe(180);
		expect(merged.languages?.owned).toEqual(previous.languages?.owned);

		// search-derived metrics → this run's fresh values
		expect(merged.metrics.commitsAuthoredAllTime).toBe(29237);
		expect(merged.metrics.prsAuthoredAllTime).toBe(8041);
		expect(merged.metrics.issuesAuthoredAllTime).toBe(6605);

		// participated aggregates are this run's measurement
		expect(merged.stars?.participated).toBe(143730);
		expect(merged.languages?.participated).toEqual(incoming.languages?.participated);

		// the failure is still reported honestly
		expect(merged.sources.graphql.status).toBe('failed');
		expect(merged.observedAt).toBe(OBSERVED);
	});

	it('rebuilds rank inputs from merged fields — never a stale wholesale rank', () => {
		const previous = makeSnapshot();
		const incoming = graphqlFailedSnapshot();
		// Fresh search counts differ from the previous generation.
		incoming.metrics.commitsAuthoredAllTime = 30000;
		const merged = mergeStatsSnapshotLkg(incoming, previous);

		expect(merged.rank).not.toBeNull();
		expect(merged.rank?.inputs).toEqual({
			all_commits: true,
			commits: 30000, // fresh search value
			prs: 8041,
			issues: 6605,
			reviews: 149, // retained graphql value
			repos: 134,
			stars: 180,
			followers: 20,
		});
		expect(merged.rank?.current).not.toBeNull();
		expect(merged.rank?.legacy).toEqual(previous.rank?.legacy);
	});

	it('retains search-scope fields on search failure', () => {
		const previous = makeSnapshot();
		const incoming = makeSnapshot({
			sources: {
				graphql: { status: 'ok', observedAt: OBSERVED },
				streak: { status: 'ok', observedAt: OBSERVED },
				search: { status: 'failed', observedAt: OBSERVED },
				avatar: { status: 'ok', observedAt: OBSERVED },
			},
			metrics: {
				...makeSnapshot().metrics,
				commitsAuthoredAllTime: null,
				prsAuthoredAllTime: null,
				issuesAuthoredAllTime: null,
			},
			rank: null,
		});
		const merged = mergeStatsSnapshotLkg(incoming, previous);
		expect(merged.metrics.commitsAuthoredAllTime).toBe(29237);
		expect(merged.metrics.prsAuthoredAllTime).toBe(8041);
		expect(merged.metrics.issuesAuthoredAllTime).toBe(6605);
		// graphql fields stay this run's values
		expect(merged.metrics.followers).toBe(20);
		expect(merged.metrics.contributionsY1).toBe(20925);
		// rank inputs mix fresh graphql + retained search consistently
		expect(merged.rank?.inputs.commits).toBe(29237);
		expect(merged.rank?.inputs.followers).toBe(20);
	});

	it('retains the streak object on streak failure only', () => {
		const previous = makeSnapshot();
		const incoming = makeSnapshot({
			sources: {
				graphql: { status: 'ok', observedAt: OBSERVED },
				streak: { status: 'failed', observedAt: OBSERVED },
				search: { status: 'ok', observedAt: OBSERVED },
				avatar: { status: 'ok', observedAt: OBSERVED },
			},
			streak: null,
		});
		const merged = mergeStatsSnapshotLkg(incoming, previous);
		expect(merged.streak).toEqual(previous.streak);
		expect(merged.metrics.followers).toBe(20);
	});

	it('retains the avatar data URI when the fetch produced none', () => {
		const previous = makeSnapshot();
		const incoming = makeSnapshot({ avatarDataUri: null });
		const merged = mergeStatsSnapshotLkg(incoming, previous);
		expect(merged.avatarDataUri).toBe(previous.avatarDataUri);
	});

	it('never resurrects a measured-absent value: ok legs keep their nulls', () => {
		const previous = makeSnapshot();
		// graphql ok but a field legitimately null (sub-field missing).
		const incoming = makeSnapshot({
			metrics: { ...makeSnapshot().metrics, contributedTo: null },
		});
		const merged = mergeStatsSnapshotLkg(incoming, previous);
		expect(merged.metrics.contributedTo).toBeNull();
		expect(merged.metrics.followers).toBe(20);
	});

	it('keeps an incoming complete rank verbatim', () => {
		const previous = makeSnapshot();
		const incoming = makeSnapshot();
		const merged = mergeStatsSnapshotLkg(incoming, previous);
		expect(merged.rank).toEqual(incoming.rank);
	});

	it('returns null rank when merged inputs are still incomplete', () => {
		const previous = makeSnapshot({
			metrics: { ...makeSnapshot().metrics, followers: null },
			rank: null,
		});
		const merged = mergeStatsSnapshotLkg(graphqlFailedSnapshot(), previous);
		// followers LKG is itself null → rank cannot be formed honestly.
		expect(merged.rank).toBeNull();
	});
});
