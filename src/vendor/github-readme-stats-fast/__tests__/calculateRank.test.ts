import { describe, expect, it } from 'vitest';
import { calculateRank } from '../calculateRank';

/**
 * Regression suite for vendored `calculateRank` (Issue #1433).
 *
 * Pins exact parity with upstream
 * `Pranesh-2005/github-readme-stats-fast@8e2c76e59a9e2407f2c80f4e23704a04e8db21ad`
 * (`src/calculateRank.js`, identical to `anuraghazra/github-readme-stats`).
 *
 * Prior to #1433, the vendored file shipped a fabricated formula
 * (mu=5.5, sigma=1.5, lambda=0.05, weight sum 40) that downgraded the
 * live account from A+ (10.0%) to B+ (39.8%) on identical inputs.
 */
describe('calculateRank — upstream parity & #1433 regression', () => {
	it('returns C (100%) for all-zero inputs', () => {
		expect(
			calculateRank({
				all_commits: true,
				commits: 0,
				prs: 0,
				issues: 0,
				reviews: 0,
				repos: 0,
				stars: 0,
				followers: 0,
			}),
		).toEqual({ level: 'C', percentile: 100 });
	});

	it('returns B+ (50%) when every weighted metric equals its upstream median', () => {
		expect(
			calculateRank({
				all_commits: false,
				commits: 250,
				prs: 50,
				issues: 25,
				reviews: 2,
				repos: 0,
				stars: 50,
				followers: 10,
			}),
		).toEqual({ level: 'B+', percentile: 50 });

		expect(
			calculateRank({
				all_commits: true,
				commits: 1000,
				prs: 50,
				issues: 25,
				reviews: 2,
				repos: 999,
				stars: 50,
				followers: 10,
			}),
		).toEqual({ level: 'B+', percentile: 50 });
	});

	it('matches upstream on 2026-11-27 real snapshot inputs (A+ 10.2%, not fabricated B+ 40.1%)', () => {
		const res = calculateRank({
			all_commits: true,
			commits: 25221,
			prs: 5868,
			issues: 5019,
			reviews: 145,
			repos: 129,
			stars: 174,
			followers: 20,
		});
		expect(res).toEqual({ level: 'A+', percentile: 10.2 });
	});

	it('matches upstream on 2026-12-02 real snapshot inputs (A+ 10.0%, not fabricated B+ 39.8%)', () => {
		const res = calculateRank({
			all_commits: true,
			commits: 27918,
			prs: 7567,
			issues: 6295,
			reviews: 148,
			repos: 134,
			stars: 180,
			followers: 20,
		});
		expect(res).toEqual({ level: 'A+', percentile: 10 });
	});

	it('reproduces historical A tier when stars/followers were lower', () => {
		const res = calculateRank({
			all_commits: true,
			commits: 15000,
			prs: 3000,
			issues: 2000,
			reviews: 80,
			repos: 90,
			stars: 110,
			followers: 15,
		});
		expect(res.level).toBe('A');
		expect(res.percentile).toBe(13.8);
	});

	it('treats repos as unused matching upstream src/calculateRank.js', () => {
		const base = {
			all_commits: true,
			commits: 2000,
			prs: 120,
			issues: 40,
			reviews: 10,
			stars: 80,
			followers: 20,
		};
		expect(calculateRank({ ...base, repos: 0 })).toEqual(calculateRank({ ...base, repos: 500 }));
	});
});
