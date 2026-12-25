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
		expect(html).toContain('計測窓 2026-09-26 → 2026-10-25');
		expect(html).not.toContain('観測 2026-10-25 時点');
		expect(html).not.toContain('出所 GitHub');
		// The ranking rule stays visible; how the rows are drawn is a
		// consequence of the data, not a sentence.
		expect(html).toContain('計測窓の貢献量（commits + PR）が多い順。');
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

	it('prints 未計測 for rows the measurement did not run for, never a zero', () => {
		const html = render([OBSERVED_TOP, OBSERVED_UNMEASURED]);
		expect(html).toContain('未計測');
		expect(html).toContain('data-project-id="gh-tail"');
		expect(html.match(/data-testid="now-activity-bar"/g)?.length).toBe(1);
	});

	it('prints the missing-data state when no observation is available', () => {
		// No observed records: the map's 計測窓 cell names the欠測 state.
		const html = render([PRIMARY]);
		expect(html).toContain('未計測（欠測）');
		expect(html).not.toContain('data-testid="now-observed-rows"');
	});

	it('keeps the private aggregate as one 非公開-badged row inside the ranking', () => {
		const html = render([OBSERVED_SMALL, PRIVATE_AGGREGATE]);
		expect(html).toContain('data-project-id="gh-private"');
		expect(html).toContain('非公開');
		expect(html.match(/data-project-id="gh-private"/g)?.length).toBe(1);
	});

	it('closes with Button transitions to contact and portfolio', () => {
		const html = render([PRIMARY]);
		expect(html).toContain('href="/contact"');
		expect(html).toContain('Contact を見る');
		expect(html).toContain('href="/portfolio"');
	});
});
