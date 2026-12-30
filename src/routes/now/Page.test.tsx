import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	CurrentProjectRecord,
	ProjectFact,
	ProjectWeightLevel,
} from '../../home/now/data/types.ts';
import { NowPage } from './Page.tsx';

/**
 * `/now` page composition (Issue #1557 round-4 rebuild).
 *
 * The route (`now.tsx`) owns the loader and the chrome; this spec pins
 * the page's composition contract:
 *
 *   - the page reads on the home route's column recipe and composes as
 *     a figure set: entry band (h1 + scale sentence + the three-cell
 *     page map), the named records as 主役大 (primary card, its three
 *     measured facts ONE comparative strip) + 補助小 (ground divider
 *     rows), the GitHub-observed records as the ranked figure whose
 *     observation window is stated once and whose density follows the
 *     measured contribution;
 *   - the `gh-` id namespace partitions the published set: named and
 *     GitHub-observed records land in their own figure, and nothing
 *     is rendered twice;
 *   - measured values keep their source word; the observation day is
 *     stated, and a gap between the observation and the loader's base
 *     date is printed as the missing-data state, never hidden;
 *   - rows the measurement did not run for print 未計測, never a zero;
 *   - the closing stays a `Button` (DS-2 C-6 — the boxed control).
 */
const TODAY = '2026-11-01';

function fact<T>(value: T, source: ProjectFact<T>['source'] = 'handwritten'): ProjectFact<T> {
	return { value, source, observedOn: '2026-10-25' };
}

const PRIMARY: CurrentProjectRecord = {
	id: 'my-web-2026',
	name: 'my-web-2026',
	statusJa: '個人 Web Platform の再構築。',
	startedOn: fact('2026-09-11', 'git'),
	updatedOn: fact('2026-10-20', 'git'),
	weight: {
		level: fact<ProjectWeightLevel>('primary', 'handwritten'),
		activity: fact({ commits: 2424, windowDays: 30, commitsTotal: 2910 }, 'git'),
	},
};

const SIDE: CurrentProjectRecord = {
	id: 'tastile',
	name: 'Tastile',
	statusJa: 'scheduling を扱う product を開発中。',
	updatedOn: fact('2026-10-25', 'handwritten'),
	weight: { level: fact<ProjectWeightLevel>('side', 'handwritten') },
};

const OBSERVED_TOP: CurrentProjectRecord = {
	id: 'gh-flashbeat',
	name: 'FlashBeat',
	statusJa: 'GitHub 上で活動が観測された公開リポジトリ。',
	updatedOn: fact('2026-10-25', 'github'),
	weight: {
		activity: fact({ commits: 1889, windowDays: 30, pullRequests: 509 }, 'github'),
	},
};

const OBSERVED_SMALL: CurrentProjectRecord = {
	id: 'gh-readmark',
	name: 'readmark',
	statusJa: 'GitHub 上で活動が観測された公開リポジトリ。',
	updatedOn: fact('2026-10-20', 'github'),
	weight: {
		activity: fact({ commits: 27, windowDays: 30, pullRequests: 5 }, 'github'),
	},
};

const OBSERVED_UNMEASURED: CurrentProjectRecord = {
	id: 'gh-tail',
	name: 'tail-repo',
	statusJa: 'GitHub 上で活動が観測された公開リポジトリ。',
	updatedOn: fact('2026-10-18', 'github'),
};

const PRIVATE_AGGREGATE: CurrentProjectRecord = {
	id: 'gh-private',
	name: '非公開プロジェクト',
	statusJa: 'GitHub 上で活動が観測された非公開リポジトリ（10 件）。',
	updatedOn: fact('2026-10-25', 'github'),
	weight: {
		activity: fact({ commits: 2397, windowDays: 30, pullRequests: 674 }, 'github'),
	},
};

function render(projects: readonly CurrentProjectRecord[]): string {
	return renderToStaticMarkup(<NowPage projects={projects} today={TODAY} />);
}

function projectIds(html: string): string[] {
	return Array.from(html.matchAll(/data-project-id="([^"]+)"/g), ([, id]) => id);
}

function projectRow(html: string, id: string): string {
	return html.match(new RegExp(`<li\\b[^>]*data-project-id="${id}"[^>]*>.*?</li>`))?.[0] ?? '';
}

function summaryBand(html: string): string {
	return html.match(/<ul\b[^>]*data-testid="now-summary-band"[^>]*>.*?<\/ul>/)?.[0] ?? '';
}

describe('NowPage (Issue #1557)', () => {
	it('opens on the entry band: one h1, the scale sentence, and the page map', () => {
		const html = render([PRIMARY, SIDE, OBSERVED_TOP]);
		expect(html.match(/<h1/g)?.length).toBe(1);
		expect(html).toContain('現在地');
		expect(html).toContain('data-testid="home-current-projects-summary"');
		// The page map: the two figures' sizes and the observation day.
		expect(html).toContain('data-testid="now-summary-band"');
		expect(html).toContain('公開中');
		expect(html).toContain('名前付き 2 ・ GitHub 観測 1');
		expect(html).toContain('直近 30 日');
		expect(html).toContain('2026-10-25 時点');
		// The observation is 7 days behind the base date — the map says so.
		expect(html).toContain('それ以降の公開観測は未取得');
	});

	it('partitions the published set by the gh- id namespace, each record once', () => {
		const html = render([PRIMARY, SIDE, OBSERVED_TOP, OBSERVED_SMALL, PRIVATE_AGGREGATE]);
		expect(html).toContain('data-testid="now-named-section"');
		expect(html).toContain('data-testid="now-observed-section"');
		for (const id of ['my-web-2026', 'tastile', 'gh-flashbeat', 'gh-readmark', 'gh-private']) {
			expect(html.match(new RegExp(`data-project-id="${id}"`, 'g'))?.length).toBe(1);
		}
	});

	it('splits the named records into the primary card and compact rows', () => {
		const html = render([PRIMARY, SIDE]);
		// 主役大: the 主軸 record is the emphasized card.
		expect(html).toContain('data-testid="now-primary-card"');
		expect(html).toContain('主軸');
		expect(html.match(new RegExp(`data-project-id="${PRIMARY.id}"`, 'g'))?.length).toBe(1);
		// 補助小: the remaining named records are compact divider rows.
		expect(html).toContain('data-testid="now-named-rows"');
		expect(html).toContain('data-project-id="tastile"');
	});

	it('renders the primary card facts as one comparative strip with source words', () => {
		const html = render([PRIMARY]);
		expect(html).toContain('開始');
		expect(html).toContain('2026-09-11');
		expect(html).toContain('最終更新');
		expect(html).toContain('直近 30 日');
		expect(html).toContain('2,424');
		// Every measured cell carries its source word in its footnote.
		expect(html.match(/・git/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
	});

	it('states the GitHub figure window once and ranks rows by measured share', () => {
		const html = render([OBSERVED_TOP, OBSERVED_SMALL, PRIVATE_AGGREGATE]);
		// The window DATES, stated once in the figure's meta line. The
		// duration, the observation day, the gap note and the source are
		// the entry band's cells and the section heading's job (Issue
		// #1557 re-audit): restating them here was four repeated facts
		// ahead of the first row.
		expect(html).toContain('計測窓 2026-09-26 → 2026-10-25（UTC）');
		expect(html).not.toContain('観測 2026-10-25 時点');
		expect(html).not.toContain('出所 GitHub');
		// The ranking rule stays visible; how the rows are drawn is a
		// consequence of the data, not a sentence.
		expect(html).toContain('コミットと期間中に更新された本人の PR の合計が多い順です。');
		// Density follows content: the two substantial rows render full
		// with bars (the busiest fills the track); the small row
		// compresses into the compact grid, its rank continuing.
		expect(html.match(/data-testid="now-activity-bar"/g)?.length).toBe(2);
		expect(html).toContain('width:100%');
		expect(html).toContain('1,889 commits');
		expect(html).toContain('PR 509');
		expect(html).toContain('data-testid="now-observed-compact"');
		expect(html).toContain('27 commits');
		expect(html).toContain('data-project-id="gh-readmark"');
	});

	it('ranks all 12 observed totals across full and compact rows', () => {
		const totals = [1689, 3784, 1061, 1073, 777, 901, 364, 436, 595, 567, 728, 645];
		const records = totals.map((total, index) => {
			const commits = index === 1 ? 1000 : total - 1;
			return {
				...OBSERVED_TOP,
				id: `gh-repo-${index}`,
				name: `Repo ${index}`,
				weight: {
					activity: fact({ commits, pullRequests: total - commits, windowDays: 30 }, 'github'),
				},
			};
		});
		const html = render(records);
		expect(html).toContain('data-testid="now-observed-rows"');
		expect(html).toContain('data-testid="now-observed-compact"');
		expect(projectIds(html)).toEqual(
			[1, 0, 3, 2, 5, 4, 10, 11, 8, 9, 7, 6].map((index) => `gh-repo-${index}`),
		);
		expect(projectRow(html, 'gh-repo-1')).toContain('PR 2,784');
	});

	it('breaks contribution ties by update day then ID and puts missing after measured zero', () => {
		const tied = [
			{ ...OBSERVED_TOP, id: 'gh-first-id', name: 'Zulu' },
			{ ...OBSERVED_TOP, id: 'gh-second-id', name: 'Alpha' },
			{ ...OBSERVED_TOP, id: 'gh-earliest-id', updatedOn: fact('2026-10-24', 'github') },
		];
		const zero = {
			...OBSERVED_SMALL,
			id: 'gh-zero',
			weight: { activity: fact({ commits: 0, pullRequests: 0, windowDays: 30 }, 'github') },
		};
		const html = render([OBSERVED_UNMEASURED, zero, ...tied]);
		expect(projectIds(html)).toEqual([
			'gh-first-id',
			'gh-second-id',
			'gh-earliest-id',
			'gh-zero',
			'gh-tail',
		]);
		expect(projectRow(html, 'gh-zero')).toContain('0 commits / PR 0');
		expect(projectRow(html, 'gh-zero')).toContain('aria-hidden="true">04');
		const missing = projectRow(html, 'gh-tail');
		expect(missing).toContain('未計測');
		expect(missing).not.toMatch(/aria-hidden="true"|\d+ commits|PR \d+/);
	});

	it('uses the activity observation even when another fact was observed later', () => {
		const html = render([
			{
				...OBSERVED_TOP,
				updatedOn: { ...fact('2026-10-28', 'github'), observedOn: '2026-10-31' },
			},
		]);
		expect(html).toContain('計測窓 2026-09-26 → 2026-10-25（UTC）');
		expect(html).toContain('2026-10-25 時点');
		expect(html).not.toContain('2026-10-31');
	});

	it.each([
		{ observedOn: '2026-10-24', windowDays: 7 },
		{ observedOn: '2026-10-25', windowDays: 7 },
		{ observedOn: '2026-10-24', windowDays: 30 },
	])(
		'does not rank or show bars for different windows ($observedOn/$windowDays)',
		({ observedOn, windowDays }) => {
			const html = render([
				OBSERVED_TOP,
				{
					...OBSERVED_SMALL,
					updatedOn: { ...fact('2026-10-26', 'github'), observedOn: '2026-10-27' },
					weight: {
						activity: {
							...fact({ commits: 27, pullRequests: 5, windowDays }, 'github'),
							observedOn,
						},
					},
				},
			]);
			expect(html).toContain('集計期間が異なるため、順位は表示していません。');
			expect(html).toContain('data-testid="now-observed-compact"');
			expect(html).not.toContain('data-testid="now-observed-rows"');
			expect(html).not.toContain('data-testid="now-activity-bar"');
			expect(html).not.toContain('合計が多い順');
			const summary = summaryBand(html);
			expect(summary).toContain('リポジトリごと');
			expect(summary).not.toContain('直近 30 日');
			expect(projectIds(html)).toEqual(['gh-readmark', 'gh-flashbeat']);
			expect(projectRow(html, 'gh-flashbeat')).toContain('2026-10-25 時点・30 日（UTC）');
			expect(projectRow(html, 'gh-readmark')).toContain(
				`${observedOn} 時点・${windowDays} 日（UTC）`,
			);
			expect(projectRow(html, 'gh-readmark')).not.toContain('aria-hidden="true"');
		},
	);

	it('prints the missing-data state when no observation is available', () => {
		// No observed records: the map's 計測窓 cell names the欠測 state.
		const html = render([PRIMARY]);
		const summary = summaryBand(html);
		expect(summary).toContain('未計測（欠測）');
		expect(summary).not.toContain('2026-10-25 時点');
		expect(html).not.toContain('合計が多い順');
		expect(html).not.toContain('data-testid="now-observed-rows"');
	});

	it('keeps the private aggregate as one 非公開-badged row inside the ranking', () => {
		const html = render([OBSERVED_SMALL, PRIVATE_AGGREGATE]);
		expect(html).toContain('data-project-id="gh-private"');
		expect(html).toContain('非公開');
		expect(html.match(/data-project-id="gh-private"/g)?.length).toBe(1);
	});

	it('links named and observed rows only when a publishable link is provided', () => {
		const html = render([
			PRIMARY,
			{ ...SIDE, link: { label: '作品', href: '/portfolio/tastile' } },
			{
				...OBSERVED_TOP,
				link: { label: 'GitHub', href: 'https://github.com/rebuildup/flashbeat' },
			},
			{
				...OBSERVED_SMALL,
				link: { label: 'GitHub', href: 'https://github.com/rebuildup/readmark' },
			},
			OBSERVED_UNMEASURED,
			{
				...PRIVATE_AGGREGATE,
				link: { label: 'GitHub', href: 'https://example.test/private' },
				weight: { activity: fact({ commits: 0, windowDays: 30 }, 'github') },
			},
		]);
		expect(projectRow(html, SIDE.id)).toMatch(/href="\/portfolio\/tastile"[^>]*>Tastile<\/a>/);
		expect(projectRow(html, OBSERVED_TOP.id)).toMatch(
			/href="[^"]+\/flashbeat"[^>]*>FlashBeat<\/a>/,
		);
		expect(projectRow(html, OBSERVED_SMALL.id)).toMatch(
			/href="[^"]+\/readmark"[^>]*>readmark<\/a>/,
		);
		expect(projectRow(html, OBSERVED_UNMEASURED.id)).not.toContain('href=');
		expect(projectRow(html, PRIVATE_AGGREGATE.id)).toContain('>非公開<');
		expect(projectRow(html, PRIVATE_AGGREGATE.id)).not.toContain('href=');
	});

	it('closes with Button transitions to the activity record, portfolio and contact', () => {
		const html = render([PRIMARY]);
		expect(html).toContain('href="/activity"');
		expect(html).toContain('活動記録を見る');
		expect(html).toContain('href="/contact"');
		expect(html).toContain('お問い合わせを見る');
		expect(html).toContain('href="/portfolio"');
		expect(html).not.toContain('仕事の相談');
	});
});
