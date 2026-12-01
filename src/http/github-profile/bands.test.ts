import { describe, expect, it } from 'vitest';
import {
	BAND_MOBILE_WIDTH,
	BAND_WIDTH,
	type BandStats,
	composeBand1Model,
	composeBand2Model,
	drawIdentitySection,
	renderBand1Svg,
	renderBand2Svg,
	renderTopLangsSvg,
	renderVitalsSvg,
} from './bands';
import type { ProfileCardModel } from './model';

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

	it('composes one GitHub masthead with a subordinate Discord module', () => {
		const svg = renderBand1Svg(band1());
		// Issue #1349: no peer service heads — GitHub keeps the only
		// hero name; Discord reads as an auxiliary module
		expect(svg).not.toContain('>GITHUB<');
		expect(svg).not.toContain('>DISCORD<');
		expect(svg).toContain('samuido');
		expect(svg).toContain('rebuildup');
		// proposal L: handle in `hero`, Discord name at panel-head
		// weight — never a second hero, never a fused 'Discord ·'
		// string
		expect(svg).toMatch(/font-size="30"[^>]*>rebuildup<\/text>/);
		expect(svg).toMatch(/font-size="14" font-weight="700"[^>]*>samuido<\/text>/);
		// the module is identified by the Discord brand chip, not a
		// text label — blurple rounded square + Simple Icons mark
		expect(svg).toContain('fill="#5865f2"');
		// each identity carries its own freshness stamp
		expect(plain(svg)).toContain('GitHub data synced Nov 24 · 22:00 JST'); // github observedAt 13:00Z
		expect(plain(svg)).toContain('Discord synced Nov 24 · 22:30 JST'); // presence 13:30Z
	});

	it('reserves a fixed activity zone — detail presence never reflows', () => {
		const withDetail = renderBand1Svg(
			band1({
				model: {
					...BASE_MODEL,
					discord: {
						state: 'ok',
						statusLabel: 'Online',
						detail: 'Playing: Visual Studio Code — bands.ts',
						observedAt: '2026-11-24T13:30:00Z',
					},
				},
			}),
		);
		const withoutDetail = renderBand1Svg(band1());
		// same canvas height whether or not an activity was observed —
		// the J Discord row is a single line either way
		expect(withDetail).toContain('Playing: Visual Studio Code');
		expect(withDetail.match(/viewBox="0 0 800 \d+"/)?.[0]).toBe(
			withoutDetail.match(/viewBox="0 0 800 \d+"/)?.[0],
		);
		// unmeasured activity simply does not print a detail phrase
		expect(withoutDetail).not.toContain('Playing');
		// mobile re-grid holds the same contract on its own canvas
		const mobWith = renderBand1Svg(
			band1({
				mobile: true,
				model: {
					...BASE_MODEL,
					discord: {
						state: 'ok',
						statusLabel: 'Online',
						detail: 'Playing: Visual Studio Code — bands.ts',
						observedAt: '2026-11-24T13:30:00Z',
					},
				},
			}),
		);
		const mobWithout = renderBand1Svg(band1({ mobile: true }));
		expect(mobWith.match(/viewBox="0 0 400 \d+"/)?.[0]).toBe(
			mobWithout.match(/viewBox="0 0 400 \d+"/)?.[0],
		);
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
		const svg = renderBand2Svg(band2({ activityPayload: null }));
		expect(svg).toContain('no activity snapshot');
		expect(svg).not.toContain('GITHUB ACTIVITY');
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
 * keeps base presentation at the final state, and dies instantly
 * under `prefers-reduced-motion: reduce`.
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

			it('uses both fill and never iterates', () => {
				expect(svg).not.toContain('infinite');
				// the fill mode rides the `animation-fill-mode` LONGHAND:
				// Blink's SVG-as-image CSS parser drops a shorthand carrying
				// two fill-mode keywords, so the shorthand must stay
				// fill-free. `both` is the single valid keyword covering
				// backwards (delay) + forwards (end-state) — the earlier
				// `backwards forwards` pair was an invalid declaration
				// that browsers dropped entirely (Issue #1370)
				const anims = svg.match(/animation:gp-[a-z]+[^;}"']*/g) ?? [];
				expect(anims.length).toBeGreaterThan(0);
				for (const a of anims) {
					expect(a).not.toContain('backwards');
					expect(a).not.toContain('forwards');
				}
				const fills = svg.match(/animation-fill-mode:both/g) ?? [];
				expect(fills.length).toBe(7); // one per role rule
				expect(svg).toContain('animation-fill-mode:both');
				expect(svg).not.toContain('animation-fill-mode:backwards');
			});

			it('carries the reduced-motion kill-switch for every role', () => {
				expect(svg).toContain('@media (prefers-reduced-motion:reduce)');
				expect(svg).toContain('animation:none!important');
			});

			it('keeps base presentation at the final state (§27.4)', () => {
				// animated elements never carry a hidden base — the
				// from-state exists only inside @keyframes
				expect(svg).not.toMatch(/class="gp-[a-z]+"[^>]*\sopacity="0"/);
				expect(svg).not.toMatch(/class="gp-[a-z]+"[^>]*\stransform="/);
				// and no element hides itself via inline opacity
				expect(svg).not.toContain('style="opacity:0');
			});

			it('staggers with per-element animation-delay', () => {
				expect(svg).toContain('animation-delay:');
				expect(svg).toMatch(
					/class="gp-(rise|fade|pop|settle|drawx|drawy)" style="animation-delay:/,
				);
			});
		});
	}

	it('assigns the §27.7 role mapping per surface', () => {
		expect(renderBand1Svg(band1())).toContain('gp-pop'); // avatar
		expect(renderBand1Svg(band1())).toContain('gp-settle'); // discord aux
		expect(renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS })).toContain(
			'gp-pop',
		);
		expect(renderTopLangsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS })).toContain(
			'gp-drawx',
		);
		const band2Svg = renderBand2Svg(band2());
		expect(band2Svg).toContain('gp-drawy'); // pulse bars
		expect(band2Svg).toContain('gp-rise'); // module heads + rows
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
describe('visual anatomy (§29.9 / proposal L)', () => {
	it('vitals: two instruments, a rank ring and a bound detail strip', () => {
		const svg = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		expect(svg).toContain('CURRENT STREAK');
		expect(svg).toContain('CONTRIBUTIONS');
		expect(svg).toMatch(/font-size="54"[^>]*>204<\/text>/);
		expect(svg).toMatch(/<text[^>]*>days<\/text>/);
		expect(svg).toMatch(/font-size="54"[^>]*>35,239<\/text>/);
		expect(svg).toContain('all time');
		// L: the rank is a radial instrument — the arc sweeps the
		// percentile, the level sits inside the ring, and the
		// population binds on the caption row (never an isolated
		// 'top N%' claim)
		expect(svg).toContain('class="gp-drawarc"');
		expect(svg).toContain('>B+</text>');
		expect(plain(svg)).toContain('45.2 percentile');
		expect(plain(svg)).toContain('of all-time model inputs');
		// §29.13 R4: the rank caption stack names the model's measured
		// inputs — two balanced enumeration lines beside the
		// population claim, never a bare percentile
		expect(plain(svg)).toContain('commits·PRs·issues');
		expect(plain(svg)).toContain('reviews·repos·stars·followers');
		// share meter binds numerator + denominator + unit (§29.13
		// R3): 'N in last year · P% of all-time'
		expect(plain(svg)).toContain('18,410 in last year · 52.2% of all-time');
		// §29.13 R3: the streak meter's denominator is the account's
		// own longest streak — never an arbitrary '365-day year'
		expect(plain(svg)).toContain('of longest streak · 206d');
		expect(svg).not.toContain('365-day');
		// detail strip: hairline + three number+unit cells, then
		// the stars scope as one muted phrase — §29.13 R5 binds BOTH
		// figures: owned first, participated scope after (Issue
		// #1264: never a second metric lane)
		expect(svg).toContain('>4,211</text>');
		expect(svg).toContain('>1,302</text>');
		expect(svg).toContain('>87</text>');
		expect(plain(svg)).toContain('128 stars owned · 48,120 across 26 contributed repos');
		// the 400px re-grid carries the same rank claim as a
		// compact row plus the owned/participated footnote — the
		// ring already prints 'B+', so the text line binds only
		// the percentile (no 'rank B+ ·' duplication); §29.13 R4
		// adds the same input enumeration under the population
		const mob = renderVitalsSvg({ theme: 'dark', mobile: true, stats: FULL_STATS });
		expect(plain(mob)).toContain('45.2 percentile');
		expect(mob).not.toContain('rank B+');
		expect(plain(mob)).toContain('of all-time model inputs');
		expect(plain(mob)).toContain('commits·PRs·issues');
		expect(plain(mob)).toContain('reviews·repos·stars·followers');
		expect(plain(mob)).toContain('128 stars owned · 48,120 across contributed repos');
	});

	it('vitals: unmeasured figures render labelled honest states', () => {
		const svg = renderVitalsSvg({ theme: 'dark', mobile: false, stats: EMPTY_STATS });
		expect(plain(svg)).toContain('—');
		expect(svg).not.toContain('contributed repos');
		// §29.13 R4/R6: no rank snapshot → the caption stack says the
		// inputs are unmeasured, the share caption keeps its window,
		// and the streak meter names its missing denominator —
		// never a bare dash or an implied 0%
		expect(plain(svg)).toContain('inputs unmeasured');
		expect(plain(svg)).toContain('streak unmeasured');
		expect(plain(svg)).toContain('— in last year');
		const mob = renderVitalsSvg({ theme: 'dark', mobile: true, stats: EMPTY_STATS });
		expect(plain(mob)).toContain('rank —');
		expect(plain(mob)).toContain('inputs unmeasured');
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
		// the mock's bar column starts at x196. Every scope track
		// and segment must start right of that column.
		const xs = [...svg.matchAll(/<rect x="(\d+)"[^>]*height="12"/g)].map((m) => Number(m[1]));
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
 * §29.13 review fixes — the data-typography contract (R1), the
 * Discord module's labelled activity states (R2/R6) and the mono
 * data face inside prose (R1).
 */
describe('§29.13 review fixes', () => {
	it('R1: measured runs inside prose render in the mono data face', () => {
		const svg = renderVitalsSvg({ theme: 'dark', mobile: false, stats: FULL_STATS });
		// '45.2 percentile' splits into a mono tspan — the digit run
		// wears the data face while the unit stays in the role's
		// family
		expect(svg).toMatch(
			/<tspan font-family="ui-monospace[^"]*">45\.2<\/tspan><\/text>|<tspan font-family="ui-monospace[^"]*">45\.2<\/tspan>/,
		);
		// hero numerals are mono-all via the role contract — no
		// ad-hoc per-call flag needed
		expect(svg).toMatch(/font-family="ui-monospace[^"]*" font-size="54"/);
		// identifiers keep their digits in the prose face —
		// 'my-web-2026' must NOT split '2026' into a mono run
		const id = renderBand2Svg(band2());
		expect(id).toContain('my-web-2026');
		expect(id).not.toMatch(/<tspan font-family="ui-monospace[^"]*">2026<\/tspan>/);
	});

	it('R2: the Discord module names its unmeasured activity states', () => {
		// observed presence, no detail → 'no current activity'
		const observed = renderBand1Svg(band1());
		expect(plain(observed)).toContain('no current activity');
		// absent/stale presence → 'activity not observed' — never a
		// bare dash in the activity slot (§29.13 R6)
		const stale = renderBand1Svg(
			band1({
				model: {
					...BASE_MODEL,
					discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
				},
			}),
		);
		expect(plain(stale)).toContain('activity not observed');
		expect(plain(stale)).not.toContain('no current activity');
		// mobile carries the same contract on its open row — the
		// 400px canvas may ellipsize the tail but the labelled
		// state prefix always survives
		const mobStale = renderBand1Svg(
			band1({
				mobile: true,
				model: {
					...BASE_MODEL,
					discord: { state: 'stale', observedAt: '2026-11-24T10:00:00Z' },
				},
			}),
		);
		expect(plain(mobStale)).toContain('activity not');
		expect(plain(mobStale)).not.toContain('no current activity');
	});
});
