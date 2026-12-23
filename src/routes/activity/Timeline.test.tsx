import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { activityTimelineFixture, emptyActivityTimelineFixture } from '../../activity/fixtures.ts';
import { sortActivityTimelineItems } from '../../activity/merge.ts';
import {
	ARCHIVE_PAGE_SIZE,
	ActivityArchive,
	ActivityRecent,
	ActivityTimelineStateBlock,
	ArchiveView,
} from './Timeline.tsx';

const populated = {
	...activityTimelineFixture,
	items: sortActivityTimelineItems(activityTimelineFixture.items),
};

describe('ActivityTimelineStateBlock', () => {
	it('renders the unavailable state when the timeline could not be assembled', () => {
		const html = renderToStaticMarkup(<ActivityTimelineStateBlock timeline={null} />);
		expect(html).toContain('活動タイムラインを読み込めませんでした。');
		expect(html).toContain('data-testid="activity-timeline"');
	});

	it('renders the empty state without fabricating items', () => {
		const html = renderToStaticMarkup(
			<ActivityTimelineStateBlock timeline={emptyActivityTimelineFixture} />,
		);
		expect(html).toContain('掲載できる活動はまだありません。');
		expect(html).not.toContain('data-timeline-item=');
	});

	it('keeps per-source failure visible instead of claiming zero activity', () => {
		const html = renderToStaticMarkup(
			<ActivityTimelineStateBlock
				timeline={{
					generatedAt: '2026-11-17T12:00:00.000Z',
					sources: [{ id: 'github', status: 'failed' }],
					items: [],
				}}
			/>,
		);
		expect(html).toContain('取得失敗');
		expect(html).toContain('活動ソースを取得できませんでした。');
	});
});

describe('ActivityRecent — the protagonist block', () => {
	it('renders only the latest items, the first as the feature entry', () => {
		const html = renderToStaticMarkup(<ActivityRecent timeline={populated} />);
		// The fixture has 6 items; 近況 shows the latest 5 — the OLDEST
		// (portfolio:tastile, 2022) must be absent.
		expect(html).toContain('data-timeline-item=');
		expect(html).not.toContain('data-timeline-item="portfolio:tastile"');
		// The feature row renders the accent kind badge + cover.
		expect(html).toContain('data-timeline-item="github:9001"');
	});

	it('keeps kind, source, date and detail link for every recent row', () => {
		const html = renderToStaticMarkup(<ActivityRecent timeline={populated} />);
		expect(html).toContain('2026-11-10');
		expect(html).toContain('href="/portfolio/my-web-2026"');
		expect(html).toContain('href="https://github.com/rebuildup/my-web-2026"');
	});
});

describe('ArchiveView — the selectable time structure', () => {
	const noSelections = {
		onYear: () => {},
		onKind: () => {},
		onPage: () => {},
	};

	it('renders the 年 / 区分 chip groups with aria-pressed state', () => {
		const html = renderToStaticMarkup(
			<ArchiveView timeline={populated} year={null} kind={null} page={0} {...noSelections} />,
		);
		expect(html).toContain('aria-label="年で絞り込み"');
		expect(html).toContain('aria-label="種別で絞り込み"');
		expect(html).toContain('aria-pressed="true"');
		// Every year / kind present in the data gets a chip.
		expect(html).toContain('2023');
		expect(html).toContain('2022');
	});

	it('paginates the full history and keeps the whole set reachable', () => {
		const manyItems = Array.from({ length: ARCHIVE_PAGE_SIZE + 5 }, (_, i) => ({
			id: `portfolio:p${i}`,
			kind: 'work' as const,
			source: 'portfolio' as const,
			title: `p${i}`,
			at: `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
		}));
		const timeline = { ...populated, items: manyItems };
		const html = renderToStaticMarkup(
			<ArchiveView timeline={timeline} year={null} kind={null} page={0} {...noSelections} />,
		);
		expect(html).toContain('data-testid="activity-archive-pager"');
		expect(html).toContain('1 / 2 ページ');
		expect(html).toContain('前へ');
		expect(html).toContain('次へ');
		// Page 1 of 2: item 25 (p24) is beyond the first page.
		expect(html).not.toContain('data-timeline-item="portfolio:p24"');
	});

	it('renders the filtered slice and the honest empty state', () => {
		const filtered = renderToStaticMarkup(
			<ArchiveView timeline={populated} year="2026" kind={null} page={0} {...noSelections} />,
		);
		expect(filtered).toContain('data-testid="activity-archive-count"');
		// With a year selected, the year marker pill is redundant.
		expect(filtered).not.toContain('year-2026');
		const empty = renderToStaticMarkup(
			<ArchiveView timeline={populated} year="2022" kind="release" page={0} {...noSelections} />,
		);
		expect(empty).toContain('この条件に一致する活動はありません。');
	});

	it('keeps the per-source observation line above the filters', () => {
		const html = renderToStaticMarkup(
			<ArchiveView timeline={populated} year={null} kind={null} page={0} {...noSelections} />,
		);
		expect(html).toContain('data-testid="activity-source-status"');
		expect(html).toContain('観測日');
	});
});

describe('ActivityArchive — the stateful wrapper', () => {
	it('renders the unfiltered first page on first paint (SSR)', () => {
		const html = renderToStaticMarkup(<ActivityArchive timeline={populated} />);
		expect(html).toContain('data-testid="activity-archive"');
		expect(html).toContain('aria-pressed="true"');
	});
});

describe('Kind vocabulary (Issue #1297) survives the split', () => {
	const noSelections = {
		onYear: () => {},
		onKind: () => {},
		onPage: () => {},
	};

	it('renders kind, source labels for every kind in the fixture', () => {
		const html = renderToStaticMarkup(
			<ArchiveView timeline={populated} year={null} kind={null} page={0} {...noSelections} />,
		);
		for (const label of ['リリース', '記事', '作品', 'GitHub', 'Portfolio', 'Content']) {
			expect(html).toContain(label);
		}
	});
});

// The 2026-12-23 audit HOLD: on SP the archive repeated 20 near-full-width
// covers (7854px of scroll) right after 近況 had shown the same works. The
// archive demotes its covers to small auxiliary thumbnails at `base`; the
// protagonist block keeps its strength. The Grid writes each breakpoint
// span as an inline custom property, so the static markup pins the exact
// placement contract.
describe('SP archive density (2026-12-23 audit HOLD)', () => {
	const noSelections = {
		onYear: () => {},
		onKind: () => {},
		onPage: () => {},
	};
	const coveredTimeline = {
		...populated,
		items: [
			{
				id: 'portfolio:covered',
				kind: 'work' as const,
				source: 'portfolio' as const,
				title: 'Covered work',
				at: '2024-05-01T00:00:00.000Z',
				href: '/portfolio/covered',
				cover: {
					url: 'https://media.example.test/covered.webp',
					alt: 'Covered work cover',
					width: 800,
					height: 600,
				},
			},
		],
	};

	it('archive covers demote to an auxiliary thumbnail at base, md unchanged', () => {
		const html = renderToStaticMarkup(
			<ArchiveView timeline={coveredTimeline} year={null} kind={null} page={0} {...noSelections} />,
		);
		// base: cover spans 3 of 12 tracks (small auxiliary thumbnail);
		// md keeps the passed 2/8 composition.
		expect(html).toContain('--gi-col:span 3');
		expect(html).toContain('--gi-col:span 9');
		expect(html).toContain('--gi-col-md:span 2');
		expect(html).toContain('--gi-col-md:span 8');
	});

	it('recent keeps its full-strength cover (the protagonist is untouched)', () => {
		const html = renderToStaticMarkup(<ActivityRecent timeline={coveredTimeline} />);
		expect(html).toContain('--gi-col:span 12');
		expect(html).not.toContain('--gi-col:span 3');
	});
});
