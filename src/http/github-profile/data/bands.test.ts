import { describe, expect, it } from 'vitest';
import { TYPE } from '../render/design.ts';
import {
	BAND_MOBILE_WIDTH,
	BAND_WIDTH,
	type BandStats,
	activityHeadMeta,
	composeBand1Model,
	composeBand2Model,
	drawActivitySection,
	drawIdentitySection,
	renderBand1Svg,
	renderBand2Svg,
	renderTopLangsSvg,
	renderVitalsSvg,
} from './bands.ts';
import type { ProfileCardModel } from './model.ts';

/**
 * Visual-band contract (Issue #1216, visual doc §18): the GitHub-
 * native band design — profile head with readme-stats metrics,
 * per-repo output bars and an observation-anchored activity list.
 * Same honesty rules as the card stack: observation times inside
 * the image, `—`/empty states for failed upstreams, private data
 * aggregated anonymously, unmeasured counts never rendered as zero.
 */

const NOW = Date.parse('2026-11-24T14:00:00Z');

/** Visible character stream with tags stripped — §29.13 R1 splits
 * measured runs into mono `<tspan>`s inside prose, so text pins
 * assert on the flattened stream, not the raw markup. */
const plain = (svg: string) => svg.replace(/<[^>]+>/g, '');

const BASE_MODEL: ProfileCardModel = {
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

const FULL_STATS: BandStats = {
	currentStreak: 204,
	longestStreak: 206,
	currentStreakStart: 'Apr 4, 2026',
	contributionsY1: 18410,
	totalContributions: 35239,
	contributedTo: 27,
	rankLevel: 'B+',
	rankPercentile: 45.2,
	rankInputs: {
		commits: 4211,
		prs: 1302,
		issues: 87,
		reviews: 12,
		repos: 26,
		stars: 128,
		followers: 20,
	},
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

const EMPTY_STATS: BandStats = {
	currentStreak: null,
	longestStreak: null,
	currentStreakStart: null,
	contributionsY1: null,
	totalContributions: null,
	contributedTo: null,
	rankLevel: null,
	rankPercentile: null,
	rankInputs: null,
	topLangs: null,
	totalStars: null,
	totalCommits: null,
	totalPRs: null,
	totalIssues: null,
	participatedRepos: null,
	participatedStars: null,
	participatedLangs: null,
	combinedLangs: null,
};

const band1 = (over: Partial<Parameters<typeof composeBand1Model>[0]> = {}) =>
	composeBand1Model({
		theme: 'dark',
		mobile: false,
		model: BASE_MODEL,
		stats: FULL_STATS,
		avatarDataUri: null,
		now: NOW,
		...over,
	});

const ACTIVITY_SNAPSHOT = {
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

const band2 = (over: Partial<Parameters<typeof composeBand2Model>[0]> = {}) =>
	composeBand2Model({
		theme: 'dark',
		mobile: false,
		activityPayload: ACTIVITY_SNAPSHOT,
		now: NOW,
		...over,
	});

describe('composeBand1Model', () => {
	it('carries the Discord detail line and avatar slot honestly', () => {
		const model = band1({ avatarDataUri: 'data:image/png;base64,AAAA' });
		expect(model.avatarDataUri).toBe('data:image/png;base64,AAAA');
		expect(model.presenceDetail).toBeNull();
	});

	it('marks a stale presence honestly', () => {
		const model = band1({
			model: {
				...BASE_MODEL,
				discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
			},
		});
		expect(model.presenceOk).toBe(false);
		expect(model.presenceLabel).toBe('Offline');
	});
});

describe('renderBand1Svg', () => {
	// Issue #1286: the standalone `/identity` surface is the person
	// fragment only — vitals and the language bar belong to the
	// independent `/vitals` + `/top-languages` assets the README
	// serves alongside it, so no stats value may leak back in.
	it('renders the person masthead without account stats', () => {
		const svg = renderBand1Svg(band1());
		expect(svg).toContain(`width="${BAND_WIDTH}"`);
		expect(svg).toContain('rebuildup');
		expect(svg).toContain('Online');
		for (const leaked of [
			'streak',
			'contributions',
			'commits',
			'issues',
			'stars',
			'>128<',
			'4,211',
			'35,239',
			'45.8%',
			'TypeScript',
			'Other',
			'unavailable',
		]) {
			expect(svg).not.toContain(leaked);
		}
	});

	it('stays person-only even when the stats snapshot is empty', () => {
		const svg = renderBand1Svg(band1({ stats: EMPTY_STATS }));
		expect(svg).toContain('rebuildup');
		expect(svg).not.toContain('unavailable');
	});

	it('supports the light theme and mobile variant', () => {
		const light = renderBand1Svg(band1({ theme: 'light' }));
		expect(light).toContain('fill="#ffffff"');
		const mob = renderBand1Svg(band1({ mobile: true }));
		expect(mob).toContain(`width="${BAND_MOBILE_WIDTH}"`);
		expect(mob).toContain('rebuildup');
		expect(mob).not.toContain('streak');
	});

	it('composes one unified person left with integrated Discord activity header and aux stats right (§29.19)', () => {
		const svg = renderBand1Svg(band1());
		// Single unified person — no peer GITHUB head, no duplicated samuido
		// handle, no boxed Discord panel, no duplicate inline pill badge next to handle
		expect(svg).not.toContain('>GITHUB<');
		expect(svg).not.toContain('samuido');
		expect(svg).not.toContain('rx="11.0"');
		expect(svg).toContain('rebuildup');
		expect(svg).toMatch(new RegExp(`font-size="${TYPE.hero.size}"[^>]*>rebuildup</text>`));
		// Right activity header integrates Discord Clyde mark + DISCORD + status + independent sync stamp
		expect(svg).toContain('fill="#7983f5"'); // dark-theme Discord Clyde mark
		expect(svg).toContain('>DISCORD</text>');
		expect(plain(svg)).toContain('· Online');
		// Right bottom carries non-duplicating auxiliary stats with full scope & period
		expect(plain(svg)).toContain('owned repos');
		expect(plain(svg)).toContain('followers');
		expect(plain(svg)).toContain('reviews (1y)');
		// Mobile keeps identical period & scope labels (never drops owned / (1y))
		const mob = renderBand1Svg(band1({ mobile: true }));
		expect(mob).not.toContain('rx="10.5"');
		expect(plain(mob)).toContain('owned repos');
		expect(plain(mob)).toContain('followers');
		expect(plain(mob)).toContain('reviews (1y)');
		// Each source carries its own independent freshness stamp
		expect(plain(svg)).toContain('GitHub synced Nov 24 · 22:00 JST'); // github observedAt 13:00Z
		expect(plain(svg)).toContain('Synced Nov 24 · 22:30 JST'); // presence 13:30Z
	});

	it('keeps fixed height across all Discord states, long tokens, and multi-activity (§29.17)', () => {
		const states: readonly ProfileCardModel['discord'][] = [
			{
				state: 'ok',
				status: 'online',
				statusLabel: 'Online',
				detail: 'Playing: Visual Studio Code — bands.ts',
				activities: ['Playing: Visual Studio Code — bands.ts'],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'online',
				statusLabel: 'Online',
				detail:
					'Playing: Adobe After Effects 2026 — Rendering main composition_v32_final_approved_4k_prores4444.aep — Frame 1420/2400',
				activities: [
					'Playing: Adobe After Effects 2026 — Rendering main composition_v32_final_approved_4k_prores4444.aep — Frame 1420/2400',
				],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'online',
				statusLabel: 'Online',
				detail: 'Shipping profile update',
				activities: [
					'Shipping profile update',
					'Playing: Visual Studio Code — my-web-2026',
					'Listening: Synthwave Radio',
				],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'online',
				statusLabel: 'Online',
				detail: null,
				activities: [],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'idle',
				statusLabel: 'Idle',
				detail: null,
				activities: [],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'dnd',
				statusLabel: 'Do Not Disturb',
				detail: 'Watching: Design Review',
				activities: ['Watching: Design Review'],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{
				state: 'ok',
				status: 'offline',
				statusLabel: 'Offline',
				detail: null,
				activities: [],
				observedAt: '2026-11-24T13:30:00Z',
			},
			{ state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
			{ state: 'unavailable', observedAt: null },
		];

		for (const mobile of [false, true]) {
			const w = mobile ? BAND_MOBILE_WIDTH : BAND_WIDTH;
			const boxes = new Set<string>();
			for (const discord of states) {
				const svg = renderBand1Svg(band1({ mobile, model: { ...BASE_MODEL, discord } }));
				const vb = svg.match(new RegExp(`viewBox="0 0 ${w} \\d+"`))?.[0];
				expect(vb).toBeTruthy();
				if (vb) boxes.add(vb);
			}
			expect(boxes.size).toBe(1);
		}

		// Long unbroken filename token is preserved with character truncation instead of dropped
		const longSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[1] } }));
		expect(plain(longSvg)).toContain('composition_v32');

		// Multi-activity keeps the '+1 more' suffix intact without clipping
		const multiSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[2] } }));
		expect(plain(multiSvg)).toContain('Shipping profile update');
		expect(plain(multiSvg)).toContain('+1 more');

		// Offline, Idle, DND, and Unobserved states stay honestly distinct without repeating status words
		const idleSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[4] } }));
		expect(plain(idleSvg)).toContain('· Idle');
		const dndSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[5] } }));
		expect(plain(dndSvg)).toContain('· DND');
		const offSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[6] } }));
		expect(plain(offSvg)).toContain('· Offline');
		expect(plain(offSvg)).toContain('No live activity');
		expect(plain(offSvg)).not.toContain('Offline · no live activity');
		const staleSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[7] } }));
		expect(plain(staleSvg)).toContain('· Unobserved');
		expect(plain(staleSvg)).toContain('Activity not observed');
		const unavailSvg = renderBand1Svg(band1({ model: { ...BASE_MODEL, discord: states[8] } }));
		expect(plain(unavailSvg)).toContain('· Unobserved');
		// no observation instant → the sync stamp stays empty rather than
		// narrating pipeline state to the visitor
		expect(plain(unavailSvg)).not.toMatch(/never synced/i);
		expect(plain(unavailSvg)).not.toContain('Synced');
	});

	it('keeps the compat /profile composition intact by default', () => {
		const compat = drawIdentitySection(band1(), 0);
		expect(compat.svg).toContain('CURRENT STREAK');
		expect(compat.svg).toContain('TypeScript');
		const scoped = drawIdentitySection(band1(), 0, { accountStats: false });
		expect(scoped.svg).not.toContain('CURRENT STREAK');
		expect(scoped.bottom).toBeLessThan(compat.bottom);
	});

	it('is deterministic for the same inputs', () => {
		expect(renderBand1Svg(band1())).toBe(renderBand1Svg(band1()));
	});
});

describe('composeBand2Model', () => {
	it('keeps public repos sorted by commits and aggregates the rest', () => {
		const model = band2();
		expect(model.rows[0].name).toBe('my-web-2026');
		expect(model.rows.map((r) => r.name)).toContain('Private repos');
		const priv = model.rows.find((r) => r.name === 'Private repos');
		expect(priv?.commits).toBe(1500);
	});

	it('keeps unmeasured counts null — never a fake zero', () => {
		const model = band2();
		const unmeasured = model.rows.find((r) => r.name === 'unmeasured');
		expect(unmeasured?.commits).toBeNull();
		expect(unmeasured?.prs).toBeNull();
	});

	it('filters the 72h feed to public events inside the window', () => {
		const model = band2();
		expect(model.feed72).toHaveLength(2);
		expect(model.feed72.every((e) => e.repoId.startsWith('rebuildup/'))).toBe(true);
	});

	it('renders human verbs for every feed event type — never the raw API name (Issue #1286)', () => {
		const payload = {
			...ACTIVITY_SNAPSHOT,
			feed: [
				{
					id: 'x1',
					kind: 'public',
					repoId: 'rebuildup/my-web-2026',
					type: 'IssuesEvent',
					at: '2026-11-24T12:00:00Z',
				},
				{
					id: 'x2',
					kind: 'public',
					repoId: 'rebuildup/my-web-2026',
					type: 'SomeFutureEvent',
					at: '2026-11-24T11:00:00Z',
				},
			],
		};
		const svg = renderBand2Svg(band2({ activityPayload: payload }));
		// L rows lead with the bare verb — the '· ' separator is gone
		expect(svg).toContain('>issue</text>');
		expect(svg).toContain('>activity</text>');
		expect(svg).not.toContain('IssuesEvent');
		expect(svg).not.toContain('SomeFutureEvent');
	});

	it('fails closed on an invalid snapshot', () => {
		const model = band2({ activityPayload: { bogus: true } });
		expect(model.snapshotAvailable).toBe(false);
		expect(model.rows).toHaveLength(0);
		expect(model.feed72).toHaveLength(0);
	});
});

describe('renderBand2Svg', () => {
	it('renders repo rows, the event strip and the observation stamp', () => {
		const svg = renderBand2Svg(band2());
		expect(svg).toContain(`width="${BAND_WIDTH}"`);
		expect(svg).toContain('GITHUB ACTIVITY');
		expect(plain(svg)).toContain('LAST 72 HOURS');
		expect(svg).toContain('RECENT EVENTS');
		// L rows lead with the bare verb; the absolute stamp carries the
		// full JST date ('Nov 24 19:00'), never a bare HH:MM
		expect(svg).toContain('>pushed</text>');
		expect(plain(svg)).toContain('Nov 24 19:00');
		// units bind to the numbers — '{n} commits' / '{n} PRs' per row
		expect(plain(svg)).toContain('1.8k commits');
		expect(plain(svg)).toContain('352 PRs');
		expect(svg).toContain('my-web-2026');
	});

	it('says the snapshot is unavailable instead of drawing zeros', () => {
		for (const mobile of [false, true]) {
			const svg = renderBand2Svg(band2({ mobile, activityPayload: null }));
			expect(svg).toContain('Activity unavailable');
			expect(svg).not.toContain('GITHUB ACTIVITY');
			expect(svg).not.toContain('LAST 72 HOURS');
			expect(svg).not.toContain('RECENT EVENTS');
			expect(Number(svg.match(/<svg[^>]+height="(\d+)"/)?.[1])).toBeLessThanOrEqual(64);
			// visitor-facing copy never narrates the sync pipeline
			expect(svg).not.toContain('snapshot');
			expect(svg).not.toContain('pipeline');
		}
	});

	it('positions an unavailable activity row below the preceding section', () => {
		const section = drawActivitySection(band2({ activityPayload: null }), 200, {
			sectioned: true,
		});
		const y = Number(section.svg.match(/<text[^>]+y="(\d+)"/)?.[1]);
		expect(section.svg).toContain('Activity unavailable');
		expect(y).toBeGreaterThan(200);
		expect(section.bottom).toBeGreaterThan(y);
	});

	it('marks a degraded source as partial data — never pipeline jargon', () => {
		const degraded = band2({
			activityPayload: {
				...ACTIVITY_SNAPSHOT,
				sources: {
					public: { status: 'failed', observedAt: '2026-11-24T13:00:00Z' },
					private: { status: 'ok', observedAt: '2026-11-24T12:00:00Z' },
				},
			},
		});
		const svg = renderBand2Svg(degraded);
		expect(plain(svg)).toContain('partial data');
		expect(plain(svg)).not.toContain('not ok');
		expect(plain(svg)).not.toContain('source ');
		// mobile head meta swaps the timestamp for the degraded marker
		expect(activityHeadMeta(degraded, true)).toBe('30d · partial data');
		expect(activityHeadMeta(degraded, false)).toContain('partial data');
		// a healthy snapshot keeps the observation stamp and no marker
		expect(activityHeadMeta(band2(), true)).toContain('Nov 24');
		expect(activityHeadMeta(band2(), false)).not.toContain('partial data');
	});

	it('supports light theme and mobile variant', () => {
		expect(renderBand2Svg(band2({ theme: 'light' }))).toContain('fill="#ffffff"');
		const mob = renderBand2Svg(band2({ mobile: true }));
		expect(mob).toContain(`width="${BAND_MOBILE_WIDTH}"`);
		expect(mob).toContain('GITHUB ACTIVITY');
	});

	it('keeps mobile aggregate repo labels fully readable (#1393)', () => {
		const publicRepos = Array.from({ length: 13 }, (_, i) => ({
			id: `rebuildup/repo-${i}`,
			kind: 'public',
			name: `rebuildup/repo-${i}`,
			activity: { events: 0, commits: i + 1, prs: i, windowDays: 30 },
		}));
		const payload = {
			...ACTIVITY_SNAPSHOT,
			repos: [...ACTIVITY_SNAPSHOT.repos.filter((r) => r.kind !== 'public'), ...publicRepos],
			feed: [],
		};
		const svg = renderBand2Svg(band2({ mobile: true, activityPayload: payload }));
		expect(plain(svg)).toContain('Other public (10)');
		expect(svg).not.toContain('Other public (1…');
	});
});

/**
 * Entrance-motion contract (Issue #1359, visual doc §27): every
 * standalone profile surface embeds one `<style>` + `@keyframes`
 * block, animates each element once with `both` fill (backwards +
 * forwards — the only valid single keyword covering both phases),
 * keeps base presentation at the final state, and plays every
 * entrance and ambient role unconditionally — Issue #1534 removed
 * the `prefers-reduced-motion` kill-switch platform-wide.
 */
describe('entrance motion (§27)', () => {
	const surfaces: Record<string, () => string> = {
		identity: () => renderBand1Svg(band1()),
		vitals: () => renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }),
		'top-langs': () => renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }),
		'activity-map': () => renderBand2Svg(band2()),
	};

	for (const [name, render] of Object.entries(surfaces)) {
		describe(name, () => {
			const svg = render();

			it('embeds the shared <style> + @keyframes block inside the SVG root', () => {
				expect(svg).toContain('<style>');
				expect(svg).toContain('</style>');
				expect(svg.indexOf('<style>')).toBeGreaterThan(svg.indexOf('<svg'));
				expect(svg.indexOf('</style>')).toBeLessThan(svg.indexOf('</svg>'));
				for (const role of ['rise', 'fade', 'pop', 'settle', 'drawx', 'drawy']) {
					expect(svg).toContain(`@keyframes gp-${role}`);
				}
			});

			it('uses both fill on entrance roles and never loops entrance animations', () => {
				// Entrance roles (`gp-rise`..`gp-drawarc`) must NEVER iterate —
				// they play once and settle into the final state via longhand
				// `animation-fill-mode:both` (Issue #1370). Local ambient roles
				// (`gp-halo`, `gp-breath`, `gp-sheen`, `gp-arcgleam`, §29.20)
				// are the sole classes allowed to loop calmly after settle.
				const entranceRules =
					svg.match(/\.gp-(?:rise|fade|pop|settle|drawx|drawy|drawarc)\{[^}]+\}/g) ?? [];
				expect(entranceRules.length).toBe(7);
				for (const r of entranceRules) {
					expect(r).not.toContain('infinite');
					expect(r).toContain('animation-fill-mode:both');
				}
				const anims = svg.match(/animation:gp-[a-z]+[^;}"']*/g) ?? [];
				expect(anims.length).toBeGreaterThan(0);
				for (const a of anims) {
					expect(a).not.toContain('backwards');
					expect(a).not.toContain('forwards');
				}
				const fills = svg.match(/animation-fill-mode:both/g) ?? [];
				expect(fills.length).toBe(7); // one per entrance role rule
				expect(svg).toContain('animation-fill-mode:both');
			});

			it('keeps text visible and measured lengths intact even during an entrance delay', () => {
				for (const role of ['rise', 'fade', 'pop', 'settle', 'drawx', 'drawy', 'drawarc']) {
					const from = svg.split(`@keyframes gp-${role}{from{`)[1]?.split('}')[0];
					expect(from).toBeTruthy();
					expect(from).not.toMatch(/opacity:\s*0(?:;|$)|scale\w?\(0\)/);
					if (role.startsWith('draw')) expect(from).not.toMatch(/scale|dashoffset/);
				}
			});

			it('emits no prefers-reduced-motion kill-switch (Issue #1534)', () => {
				expect(svg).not.toContain('prefers-reduced-motion');
			});

			it('keeps base presentation at the final state and emits valid XML without duplicate attributes (§27.4 / §29.20)', () => {
				// Entrance-animated data elements never carry a hidden base —
				// the from-state exists only inside @keyframes. Additive ambient
				// overlays (`gp-halo`, `gp-sheen`, `gp-arcgleam`) intentionally
				// carry base `opacity="0"` so CSS-less renders remain clean
				// and identical to the static design.
				expect(svg).not.toMatch(
					/<[a-z]+[^>]*opacity="0"[^>]*class="gp-(?:rise|fade|pop|settle|drawx|drawy|drawarc)"/,
				);
				expect(svg).not.toMatch(
					/class="gp-(?:rise|fade|pop|settle|drawx|drawy|drawarc)"[^>]*\sopacity="0"/,
				);
				expect(svg).not.toMatch(/class="gp-[a-z]+"[^>]*\stransform="/);
				// and no element hides itself via inline opacity
				expect(svg).not.toContain('style="opacity:0');
				// Additive ambient overlays (`gp-halo`, `gp-sheen`, `gp-arcgleam`) must start
				// at `opacity:0` at 0% so `animation-fill-mode:backwards` never leaks an
				// unlanded mark during the entrance delay window.
				expect(svg).toContain('@keyframes gp-halo{0%{opacity:0');
				expect(svg).toContain('@keyframes gp-sheen{0%{opacity:0');
				expect(svg).toContain('@keyframes gp-arcgleam{0%{opacity:0');
				// Sheen overlays must be clipped by an UNTRANSFORMED outer `<g clip-path=...>`
				// so CSS `translateX()` never shifts the clip region outside the filled bar.
				expect(svg).not.toMatch(/<rect[^>]*clip-path="url\(#[^"]+\)"[^>]*class="gp-sheen"/);
				const sheenCount = svg.match(/class="gp-sheen"/g)?.length ?? 0;
				const clippedSheenCount =
					svg.match(/<g clip-path="url\(#[^"]+\)"><rect[^>]*class="gp-sheen"/g)?.length ?? 0;
				expect(clippedSheenCount).toBe(sheenCount);
				// XML well-formedness guard: no element tag may repeat `class=` or `style=`
				for (const tag of svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
					expect(tag.match(/\sclass="/g)?.length ?? 0, tag).toBeLessThanOrEqual(1);
					expect(tag.match(/\sstyle="/g)?.length ?? 0, tag).toBeLessThanOrEqual(1);
				}
			});

			it('staggers with per-element animation-delay', () => {
				expect(svg).toContain('animation-delay:');
				expect(svg).toMatch(
					/class="gp-(rise|fade|pop|settle|drawx|drawy)" style="animation-delay:/,
				);
			});
		});
	}

	it('assigns the §27.7 entrance and §29.20 state-gated ambient role mapping per surface', () => {
		const idOnline = renderBand1Svg(band1());
		expect(idOnline).toContain('gp-pop'); // avatar
		expect(idOnline).toContain('gp-settle'); // discord aux
		expect(idOnline).toContain('class="gp-halo"'); // live online status ring
		// Inactive / unobserved Discord states must NOT pulse a live halo
		const idOffline = renderBand1Svg(
			band1({
				model: {
					...BASE_MODEL,
					discord: {
						state: 'ok',
						status: 'offline',
						statusLabel: 'Offline',
						detail: null,
						activities: [],
						observedAt: '2026-11-24T10:00:00Z',
					},
				},
			}),
		);
		expect(idOffline).not.toContain('class="gp-halo"');
		expect(idOffline).not.toContain('class="gp-breath"');
		const idStale = renderBand1Svg(
			band1({
				model: {
					...BASE_MODEL,
					discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
				},
			}),
		);
		expect(idStale).not.toContain('class="gp-halo"');

		// Vitals: active flame breath + bar sheen + rank arc gleam; all suppressed on EMPTY_STATS
		const vitalsFull = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(vitalsFull).toContain('gp-pop');
		expect(vitalsFull).toContain('class="gp-breath"');
		expect(vitalsFull).toContain('class="gp-sheen"');
		expect(vitalsFull).toContain('class="gp-arcgleam"');
		const vitalsEmpty = renderVitalsSvg({ theme: 'dark', mobile: false, stats: EMPTY_STATS });
		expect(vitalsEmpty).not.toContain('class="gp-breath"');
		expect(vitalsEmpty).not.toContain('class="gp-sheen"');
		expect(vitalsEmpty).not.toContain('class="gp-arcgleam"');

		// Top languages: sheen on primary ALL REPOS bar ONLY (1 instance)
		const topLangs = renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(topLangs).toContain('gp-drawx');
		expect(topLangs.match(/class="gp-sheen"/g)?.length).toBe(1);

		// Activity map: peak halo + top active named repo sheen ONLY
		const band2Svg = renderBand2Svg(band2());
		expect(band2Svg).toContain('gp-drawy'); // pulse bars
		expect(band2Svg).toContain('gp-rise'); // module heads + rows
		expect(band2Svg.match(/class="gp-halo"/g)?.length).toBe(1);
		expect(band2Svg.match(/class="gp-sheen"/g)?.length).toBe(1);
	});

	it('leaves the composed /profile fragments static (motion is opt-in)', () => {
		const compat = drawIdentitySection(band1(), 0);
		expect(compat.svg).not.toContain('gp-');
	});

	it('keeps viewBox geometry identical to the static contract', () => {
		for (const [name, render, w] of [
			['identity', () => renderBand1Svg(band1()), 800],
			['vitals', () => renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }), 800],
			[
				'top-langs',
				() => renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }),
				800,
			],
			['activity-map', () => renderBand2Svg(band2()), 800],
		] as const) {
			expect(render(), `${name} viewBox`).toMatch(new RegExp(`viewBox="0 0 ${w} \\d+"`));
		}
	});
});

/**
 * §29.9 visual anatomy — proposal L "GAUGE": instrument-panel
 * composition. Vitals = two measuring instruments (streak flame +
 * 365-day meter, contributions hero + last-year share meter) with a
 * radial rank ring and a hairline detail strip; top-langs = three
 * scope bands of segmented hue bars; activity-map = repo meter
 * records, a 24×3h pulse strip and an event ledger. These pins
 * keep the L composition from silently regressing.
 */
describe('visual anatomy (§29.15 unified sans instruments + icons)', () => {
	it('vitals: two instruments, dedicated rank column and icon-led detail strip', () => {
		const svg = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(svg).toContain('CURRENT STREAK');
		expect(svg).toContain('CONTRIBUTIONS');
		expect(svg).toContain('GITHUB RANK');
		expect(svg).toMatch(new RegExp(`font-size="${TYPE.heroNum.size}"[^>]*>204</text>`));
		expect(svg).toMatch(/<text[^>]*>days<\/text>/);
		expect(svg).toMatch(new RegExp(`font-size="${TYPE.heroNum.size}"[^>]*>35,239</text>`));
		expect(svg).toContain('all time');
		// Dedicated enlarged GITHUB RANK instrument (§29.17–§29.19) —
		// ring itself enlarged to r=37 (desktop) / r=28 (mobile), honest
		// mixed-window label ('weighted standing', never false 'all-time').
		expect(svg).toContain('class="gp-drawarc"');
		expect(svg).toContain('r="37"');
		expect(svg).toMatch(new RegExp(`font-size="${TYPE.rankGrade.size}"[^>]*>B\\+</text>`));
		expect(plain(svg)).toContain('Top 45.2%');
		expect(plain(svg)).toContain('weighted standing');
		expect(plain(svg)).not.toContain('all-time GitHub');
		// Display layer owns 1-decimal rounding for raw unrounded percentile floats
		const rawRankSvg = renderVitalsSvg({
			theme: 'dark',
			mobile: false,
			stats: { ...FULL_STATS, rankLevel: 'A+', rankPercentile: 10.03197 },
		});
		expect(plain(rawRankSvg)).toContain('Top 10.0%');
		// share meter binds numerator + denominator + unit (§29.13 R3)
		expect(plain(svg)).toContain('18,410 last year · 52.2% of all-time');
		// streak meter denominator is the account's own longest streak
		expect(plain(svg)).toContain('of 206d longest');
		expect(svg).not.toContain('365-day');
		// icon-led primary metric cells (commits / PRs / issues / stars owned)
		// + axis-aligned participated scope
		expect(svg).toContain('>4,211</text>');
		expect(svg).toContain('>1,302</text>');
		expect(svg).toContain('>87</text>');
		expect(svg).toContain('>128</text>');
		expect(svg).toContain('>stars owned</text>');
		expect(svg).toContain('>48,120</text>');
		expect(plain(svg)).toContain('across 26 contributed repos');
		// mobile re-grid enlarges rank ring itself (r=28) with crisp hierarchy
		const mob = renderVitalsSvg({ theme: 'dark', mobile: true, stats: FULL_STATS });
		expect(mob).toContain('r="28"');
		expect(mob).toMatch(/font-size="22"[^>]*>B\+<\/text>/);
		expect(plain(mob)).toContain('GITHUB RANK');
		expect(plain(mob)).toContain('Top 45.2%');
		expect(plain(mob)).toContain('weighted standing');
		expect(plain(mob)).not.toContain('all-time GitHub');
		expect(mob).toContain('>128</text>');
		expect(mob).toContain('>stars owned</text>');
		expect(mob).toContain('>48,120</text>');
		expect(mob).toContain('>stars across 26 contributed repos</text>');
	});

	it('vitals: fully unavailable stats show one compact message', () => {
		for (const mobile of [false, true]) {
			const svg = renderVitalsSvg({ theme: 'dark', mobile, stats: EMPTY_STATS });
			expect(plain(svg)).toContain('GitHub statistics unavailable');
			expect(plain(svg)).not.toContain('—');
			expect(plain(svg)).not.toContain('unmeasured');
			expect(svg).not.toContain('CURRENT STREAK');
			expect(svg).not.toContain('CONTRIBUTIONS');
			expect(svg).not.toContain('GITHUB RANK');
			expect(svg).not.toContain('<circle');
			expect(Number(svg.match(/<svg[^>]+height="(\d+)"/)?.[1])).toBeLessThanOrEqual(64);
		}
	});

	it('vitals: every individually measured value keeps the normal instruments', () => {
		const measurements: Array<Partial<BandStats>> = [
			{ currentStreak: 0 },
			{ longestStreak: 0 },
			{ totalContributions: 0 },
			{ contributionsY1: 0 },
			{ rankLevel: 'B+' },
			{ rankPercentile: 0 },
			{ rankInputs: FULL_STATS.rankInputs },
			{ totalCommits: 0 },
			{ totalPRs: 0 },
			{ totalIssues: 0 },
			{ totalStars: 0 },
			{ participatedRepos: 0 },
			{ participatedStars: 0 },
		];
		for (const mobile of [false, true]) {
			for (const measurement of measurements) {
				const svg = renderVitalsSvg({
					theme: 'dark',
					mobile,
					stats: { ...EMPTY_STATS, ...measurement },
				});
				expect(svg).not.toContain('GitHub statistics unavailable');
				expect(svg).toContain('CURRENT STREAK');
			}
			const zero = renderVitalsSvg({
				theme: 'dark',
				mobile,
				stats: { ...EMPTY_STATS, totalCommits: 0 },
			});
			expect(zero).toContain('>0</text>');
			expect(zero).toContain('>commits</text>');
		}
	});

	it('empty language scopes render a compact label while partial scopes remain visible', () => {
		for (const mobile of [false, true]) {
			const empty = renderTopLangsSvg({ theme: 'dark', mobile, stats: EMPTY_STATS });
			expect(plain(empty)).toContain('Language breakdown unavailable');
			expect(plain(empty)).not.toContain('—');
			expect(empty).not.toContain('OWNED');
			expect(Number(empty.match(/<svg[^>]+height="(\d+)"/)?.[1])).toBeLessThanOrEqual(64);
			const partial = renderTopLangsSvg({
				theme: 'dark',
				mobile,
				stats: { ...EMPTY_STATS, topLangs: FULL_STATS.topLangs },
			});
			expect(partial).toContain('OWNED');
			expect(partial).toContain('TypeScript');
			expect(partial).not.toContain('Language breakdown unavailable');
		}
	});

	it('keeps unavailable account rows below the identity in the combined surface', () => {
		const model = band1({ stats: EMPTY_STATS });
		const mast = drawIdentitySection(model, 0, { accountStats: false });
		const combined = drawIdentitySection(model, 0);
		const vitalsY = Number(
			combined.svg.match(/<text[^>]+y="(\d+)"[^>]*>GitHub statistics unavailable<\/text>/)?.[1],
		);
		const langsY = Number(
			combined.svg.match(/<text[^>]+y="(\d+)"[^>]*>Language breakdown unavailable<\/text>/)?.[1],
		);
		expect(vitalsY).toBeGreaterThan(mast.bottom);
		expect(langsY).toBeGreaterThan(vitalsY);
		expect(combined.bottom).toBeGreaterThan(langsY);
	});

	it('vitals: hues are semantic — every fill is a measured mark', () => {
		const svg = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		// L instruments colour by meaning: orange streak flame,
		// accent contribution meter, purple rank arc, green issues
		// dot — the palette is the skin's semantic set, nothing
		// decorative
		for (const c of ['#d29922', '#58a6ff', '#bc8cff', '#3fb950']) {
			expect(svg).toContain(c);
		}
	});

	it('top-langs: each scope is one labelled band with a legend row', () => {
		const svg = renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(svg).toContain('ALL REPOS');
		expect(svg).toContain('OWNED');
		expect(svg).toContain('PARTICIPATED');
		expect(svg).toContain('share of repository language bytes');
		// legend binds share to the name — same mix the bar draws
		expect(plain(svg)).toContain('TypeScript 40.1%');
	});

	it('top-langs: bars sit in a visible meter track', () => {
		const svg = renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		// hero + owned + participated tracks — the dedicated track
		// tone (#2d333f), NOT panel2: on the dark canvas panel2 sat
		// ~1.3:1 on bg and the empty lane was nearly invisible
		expect(svg.match(/fill="#2d333f"/g)?.length).toBeGreaterThanOrEqual(3);
	});

	it('top-langs: the scope label column clears the widest label', () => {
		const svg = renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		// 'PARTICIPATED' + tracking needs ~130px from the margin;
		// bar column starts at x196. Every scope track (12px primary,
		// 10px comparison) must start right of that column.
		const xs = [...svg.matchAll(/<rect x="(\d+)"[^>]*height="(?:10|12)"/g)].map((m) =>
			Number(m[1]),
		);
		expect(xs.length).toBeGreaterThanOrEqual(3);
		expect(Math.min(...xs)).toBeGreaterThanOrEqual(190);
	});

	it('activity-map: module heads name their instruments', () => {
		const svg = renderBand2Svg(band2());
		expect(svg).toContain('GITHUB ACTIVITY');
		expect(plain(svg)).toContain('LAST 72 HOURS');
		expect(plain(svg)).toContain('RECENT EVENTS');
		// L removed the §28 head icons — the modules separate by
		// whitespace and weight, not decoration
		expect(svg).not.toContain('lucide');
	});

	it('activity-map: the pulse is a 24×3h bucket strip with honest captions', () => {
		const svg = renderBand2Svg(band2());
		// fixture feed = 2 public events in 72h → '2 events · per
		// 3h bucket' caption + absolute axis stamps
		expect(plain(svg)).toContain('2 events');
		expect(plain(svg)).toContain('per 3h bucket');
		expect(plain(svg)).toContain('72h ago');
		expect(svg).toContain('>now</text>');
		// 24 bucket cells on one baseline — the strip is a meter,
		// not a calendar grid
		expect(
			svg.match(/<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" rx="1\.5"/g)?.length,
		).toBe(2);
	});

	it('activity-map: repo records bind units to numbers on meter tracks', () => {
		const svg = renderBand2Svg(band2());
		// L rows: '{n} commits' right-aligned, '{n} PRs' beside it,
		// proportional accent meter on a panel track between name
		// and figures
		expect(plain(svg)).toContain('1.8k commits');
		expect(plain(svg)).toContain('240 commits');
		expect(plain(svg)).toContain('352 PRs');
		expect(plain(svg)).toContain('bar = commits · max 1.8k');
		// the Total row closes the module with window + scale
		expect(svg).toContain('Total —');
		expect(svg).toContain('active repos');
	});

	it('activity-map: event verbs are neutral ink — no feed-type hue', () => {
		const svg = renderBand2Svg(band2());
		expect(svg).toContain('>pushed</text>');
		expect(svg).toContain('>PR</text>');
		// the verb column renders in foreground ink — feed-type hue
		// never leaks into the ledger (the accent fill belongs to
		// the repo meter bars, a different module)
		const verb = svg.match(/<text[^>]*>pushed<\/text>/)?.[0] ?? '';
		expect(verb).toContain('fill="#e6edf3"');
	});

	it('labels unmeasured repo counts instead of bare dashes (§29.13 R6)', () => {
		const svg = renderBand2Svg(band2());
		// 'rebuildup/unmeasured' carries null commits/PRs — each dash
		// keeps its unit bound so the reader knows WHICH field is
		// unmeasured
		expect(plain(svg)).toContain('commits —');
		expect(plain(svg)).toContain('PRs —');
	});
});

/**
 * §29.15 evaluation fixes — R1 unified sans typography (no monospace
 * expansion; tabular-nums where numeric alignment matters), icon-led
 * metric/event identification, and labelled Discord states.
 */
describe('§29.15 review fixes', () => {
	it('R1: unifies all profile surfaces on the single sans family with tabular-nums (no monospace)', () => {
		const all = [
			renderBand1Svg(band1()),
			renderBand1Svg(band1({ mobile: true })),
			renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }),
			renderVitalsSvg({ theme: 'light', mobile: true, stats: FULL_STATS }),
			renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS }),
			renderBand2Svg(band2()),
			renderBand2Svg(band2({ mobile: true })),
		];
		for (const svg of all) {
			expect(svg).not.toContain('ui-monospace');
			expect(svg).not.toContain('<tspan');
		}
		const vitals = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(vitals).toContain('font-variant-numeric:tabular-nums');
		expect(vitals).toMatch(
			new RegExp(`font-family="-apple-system[^"]*" font-size="${TYPE.heroNum.size}"`),
		);
	});

	it('R2: the Discord activity slot honestly distinguishes inactive vs unobserved states (§29.17)', () => {
		// observed online presence, no detail → 'No active activity'
		const observed = renderBand1Svg(band1());
		expect(plain(observed)).toContain('No active activity');
		// absent/stale presence → 'Activity not observed' — never conflated
		// with active/online or confirmed offline (§29.13 R6 / §29.17 C3)
		const stale = renderBand1Svg(
			band1({
				model: {
					...BASE_MODEL,
					discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
				},
			}),
		);
		expect(plain(stale)).toContain('Activity not observed');
		expect(plain(stale)).not.toContain('No active activity');
		const mobStale = renderBand1Svg(
			band1({
				mobile: true,
				model: {
					...BASE_MODEL,
					discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
				},
			}),
		);
		expect(plain(mobStale)).toContain('Activity not observed');
		expect(plain(mobStale)).not.toContain('No active activity');
	});
});
