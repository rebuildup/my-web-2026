/**
 * github-profile-motion-entry — render driver for
 * `scripts/capture-github/profile-motion.mjs` (Issue #1359 evidence).
 *
 * Bundled by `vite build --ssr` and executed with node; writes the 16
 * standalone profile SVGs (4 surfaces × 2 themes × 2 layouts) to the
 * directory given as argv[2]. Fixture data mirrors
 * `src/http/github-profile/data/bands.test.ts` (FULL_STATS / BASE_MODEL /
 * ACTIVITY_SNAPSHOT / NOW) so the evidence renders the same shapes the
 * unit tests pin.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	type BandStats,
	composeBand1Model,
	composeBand2Model,
	renderBand1Svg,
	renderBand2Svg,
	renderTopLangsSvg,
	renderVitalsSvg,
} from '../../src/http/github-profile/data/bands';
import type { ProfileCardModel } from '../../src/http/github-profile/data/model';

export const NOW = Date.parse('2026-11-24T14:00:00Z');

export const BASE_MODEL: ProfileCardModel = {
	works: [],
	github: {
		state: 'ok',
		publicRepos: 28,
		privateRepos: 8,
		windowDays: 30,
		latest: { repoId: 'rebuildup/my-web-2026', type: 'PushEvent', at: '2026-11-24T01:00:00Z' },
		observedAt: '2026-11-24T13:00:00Z',
	},
	discord: {
		state: 'ok',
		statusLabel: 'Online',
		detail: null,
		observedAt: '2026-11-24T13:30:00Z',
	},
	generatedAt: '2026-11-24T14:00:00.000Z',
};

export const FULL_STATS: BandStats = {
	currentStreak: 204,
	longestStreak: 206,
	currentStreakStart: 'Apr 4, 2026',
	contributionsY1: 18410,
	totalContributions: 35239,
	contributedTo: 27,
	rankLevel: 'A+',
	rankPercentile: 10.0,
	rankInputs: {
		commits: 4211,
		prs: 1302,
		issues: 87,
		reviews: 12,
		repos: 26,
		stars: 128,
		followers: 20,
	},
	ownedRepos: 26,
	followers: 20,
	reviewsY1: 12,
	topLangs: [
		{ name: 'TypeScript', pct: 45.8, color: '#3178c6' },
		{ name: 'C#', pct: 40.9, color: '#178600' },
		{ name: 'C++', pct: 7.9, color: '#f34b7d' },
		{ name: 'HTML', pct: 2.5, color: '#e34c26' },
	],
	totalStars: 128,
	totalCommits: 4211,
	totalPRs: 1302,
	totalIssues: 87,
	participatedRepos: 26,
	participatedStars: 48120,
	participatedLangs: [
		{ name: 'Rust', pct: 38.2, color: '#dea584' },
		{ name: 'TypeScript', pct: 21.4, color: '#3178c6' },
		{ name: 'Go', pct: 12.1, color: '#00add8' },
	],
	combinedLangs: [
		{ name: 'TypeScript', pct: 40.1, color: '#3178c6' },
		{ name: 'Rust', pct: 33.4, color: '#dea584' },
		{ name: 'C#', pct: 15.2, color: '#178600' },
	],
};

export const ACTIVITY_SNAPSHOT = {
	schemaVersion: 1,
	generatedOn: '2026-11-24',
	windowDays: 30,
	sources: {
		public: { status: 'ok', observedAt: '2026-11-24T13:00:00Z' },
		private: { status: 'ok', observedAt: '2026-11-24T12:00:00Z' },
	},
	repos: [
		{
			id: 'rebuildup/my-web-2026',
			kind: 'public',
			name: 'rebuildup/my-web-2026',
			activity: { events: 40, commits: 1800, prs: 352, windowDays: 30 },
		},
		{
			id: 'rebuildup/dotfiles',
			kind: 'public',
			name: 'rebuildup/dotfiles',
			activity: { events: 10, commits: 240, prs: 96, windowDays: 30 },
		},
		{
			id: 'rebuildup/unmeasured',
			kind: 'public',
			name: 'rebuildup/unmeasured',
			activity: { events: 3, windowDays: 30 },
		},
		{
			id: 'private-a1b2c3d4e5f6',
			kind: 'private',
			name: '非公開プロジェクト',
			activity: { events: 5, commits: 1500, prs: 540, windowDays: 30 },
		},
	],
	feed: [
		{
			id: 'e1',
			kind: 'public',
			repoId: 'rebuildup/my-web-2026',
			type: 'PushEvent',
			at: '2026-11-24T10:00:00Z',
		},
		{
			id: 'e2',
			kind: 'public',
			repoId: 'rebuildup/dotfiles',
			type: 'PullRequestEvent',
			at: '2026-11-23T20:00:00Z',
		},
		{
			id: 'e3',
			kind: 'private',
			repoId: 'private-a1b2c3d4e5f6',
			type: 'PushEvent',
			at: '2026-11-24T11:00:00Z',
		},
		{
			id: 'e4',
			kind: 'public',
			repoId: 'rebuildup/my-web-2026',
			type: 'PushEvent',
			at: '2026-11-10T10:00:00Z',
		},
	],
};

const THEMES = ['dark', 'light'] as const;
const LAYOUTS = [
	{ layout: 'desktop', mobile: false, width: 800 },
	{ layout: 'mobile', mobile: true, width: 400 },
] as const;

export function renderSurface(
	surface: string,
	theme: (typeof THEMES)[number],
	mobile: boolean,
	stats: BandStats = FULL_STATS,
): string {
	switch (surface) {
		case 'identity':
			return renderBand1Svg(
				composeBand1Model({
					theme,
					mobile,
					model: BASE_MODEL,
					stats,
					avatarDataUri: null,
					now: NOW,
				}),
			);
		case 'vitals':
			return renderVitalsSvg({ theme, mobile, stats });
		case 'top-langs':
			return renderTopLangsSvg({ theme, mobile, stats });
		case 'activity-map':
			return renderBand2Svg(
				composeBand2Model({ theme, mobile, activityPayload: ACTIVITY_SNAPSHOT, now: NOW }),
			);
		default:
			throw new Error(`unknown surface: ${surface}`);
	}
}

const outDir = process.argv[2];
if (!outDir) {
	console.error('usage: entry.js <output-dir>');
	process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const surfaces = ['identity', 'vitals', 'top-langs', 'activity-map'];
for (const surface of surfaces) {
	for (const theme of THEMES) {
		for (const { layout, mobile } of LAYOUTS) {
			const name = `${surface}-${theme}-${layout}.svg`;
			writeFileSync(join(outDir, name), renderSurface(surface, theme, mobile));
		}
	}
}
console.log(`wrote ${surfaces.length * THEMES.length * LAYOUTS.length} SVGs to ${outDir}`);
