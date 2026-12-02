/**
 * Calculate rank for github-readme-stats-fast (Cloudflare Workers adaptation).
 *
 * Ported directly from upstream:
 * https://github.com/Pranesh-2005/github-readme-stats-fast/blob/main/src/calculateRank.js
 * Commit: 8e2c76e59a9e2407f2c80f4e23704a04e8db21ad
 *
 * Issue #1433: the initial #933 vendoring shipped a divergent formula
 * (mu=5.5 / sigma=1.5 / lambda=0.05, total weight 40) that did not match
 * upstream `src/calculateRank.js` (which is identical to
 * `anuraghazra/github-readme-stats`). Restored to exact upstream parity.
 */

export interface RankInput {
	all_commits?: boolean;
	commits: number;
	prs: number;
	reviews: number;
	issues: number;
	repos: number;
	stars: number;
	followers: number;
}

export interface RankResult {
	level: string;
	percentile: number;
}

/** Calculates the exponential CDF (upstream `exponential_cdf`). */
function exponentialCdf(x: number): number {
	return 1 - 2 ** -Math.max(0, x);
}

/** Calculates the log-normal CDF approximation (upstream `log_normal_cdf`). */
function logNormalCdf(x: number): number {
	const v = Math.max(0, x);
	return v / (1 + v);
}

/**
 * Calculate user rank based on upstream `github-readme-stats` /
 * `github-readme-stats-fast` weighted exponential and log-normal CDFs.
 */
export function calculateRank({
	all_commits = false,
	commits,
	prs,
	issues,
	reviews,
	// Accepted in input signature for upstream parity; unused in upstream formula.
	repos: _repos,
	stars,
	followers,
}: RankInput): RankResult {
	const COMMITS_MEDIAN = all_commits ? 1000 : 250;
	const COMMITS_WEIGHT = 2;
	const PRS_MEDIAN = 50;
	const PRS_WEIGHT = 3;
	const ISSUES_MEDIAN = 25;
	const ISSUES_WEIGHT = 1;
	const REVIEWS_MEDIAN = 2;
	const REVIEWS_WEIGHT = 1;
	const STARS_MEDIAN = 50;
	const STARS_WEIGHT = 4;
	const FOLLOWERS_MEDIAN = 10;
	const FOLLOWERS_WEIGHT = 1;

	const TOTAL_WEIGHT =
		COMMITS_WEIGHT +
		PRS_WEIGHT +
		ISSUES_WEIGHT +
		REVIEWS_WEIGHT +
		STARS_WEIGHT +
		FOLLOWERS_WEIGHT;

	const THRESHOLDS = [1, 12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100];
	const LEVELS = ['S', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C'];

	const rank =
		1 -
		(COMMITS_WEIGHT * exponentialCdf(commits / COMMITS_MEDIAN) +
			PRS_WEIGHT * exponentialCdf(prs / PRS_MEDIAN) +
			ISSUES_WEIGHT * exponentialCdf(issues / ISSUES_MEDIAN) +
			REVIEWS_WEIGHT * exponentialCdf(reviews / REVIEWS_MEDIAN) +
			STARS_WEIGHT * logNormalCdf(stars / STARS_MEDIAN) +
			FOLLOWERS_WEIGHT * logNormalCdf(followers / FOLLOWERS_MEDIAN)) /
			TOTAL_WEIGHT;

	// Issue #1435: return the exact unrounded upstream percentile (`rank * 100`)
	// so threshold classification and gauge arc geometry never suffer double
	// rounding; display surfaces own 1-decimal formatting (`toFixed(1)`).
	const percentile = rank * 100;
	const level = LEVELS[THRESHOLDS.findIndex((t) => percentile <= t)] ?? 'C';

	return {
		level,
		percentile,
	};
}
