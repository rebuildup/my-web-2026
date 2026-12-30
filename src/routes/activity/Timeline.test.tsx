import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { activityTimelineFixture, emptyActivityTimelineFixture } from '../../activity/fixtures.ts';
import { sortActivityTimelineItems } from '../../activity/merge.ts';
import { ActivityPage } from './Page.tsx';
import {
	ARCHIVE_PAGE_SIZE,
	ActivityArchive,
	ActivityRecent,
	ActivityTimelineStateBlock,
	ArchiveView,
	RECENT_COUNT,
} from './Timeline.tsx';

const populated = {
	...activityTimelineFixture,
	items: sortActivityTimelineItems(activityTimelineFixture.items),
};

describe('ActivityTimelineStateBlock', () => {
	it('renders the unavailable state when the timeline could not be assembled', () => {
		const html = renderToStaticMarkup(<ActivityTimelineStateBlock timeline={null} />);
		expect(html).toContain('活動記録を読み込めませんでした。');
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

describe('ActivityPage source status', () => {
	it('shows the failed source with one remaining item and no archive', () => {
		const html = renderToStaticMarkup(
			<ActivityPage
				timeline={{
					...populated,
					sources: [
						{ id: 'github', status: 'failed' },
						{ id: 'portfolio', status: 'ok', observedAt: '2026-11-17T09:00:00Z' },
					],
					items: populated.items.filter(({ id }) => id === 'portfolio:tastile'),
				}}
			/>,
		);
		expect(html).toContain('data-timeline-item="portfolio:tastile"');
		expect(html).toMatch(/>GitHub<\/span><span[^>]*>取得失敗<\/span>/);
		expect(html).toContain('<time dateTime="2026-11-17T09:00:00Z">2026-11-17</time>');
		expect(html).not.toContain('data-testid="activity-archive"');
	});

	it('renders source status only once when the archive is also present', () => {
		const html = renderToStaticMarkup(
			<ActivityPage
				timeline={{
					...populated,
					sources: [
						{ id: 'github', status: 'ok', observedAt: '2026-11-15T09:00:00Z' },
						{ id: 'portfolio', status: 'ok', observedAt: '2026-11-17T09:00:00Z' },
					],
				}}
			/>,
		);
		expect(html).toContain('data-testid="activity-archive"');
		expect(html.match(/data-testid="activity-source-status"/g)).toHaveLength(1);
		expect(html).toMatch(/>GitHub<\/span><span[^>]*>観測中 · 観測日 <time[^>]*>2026-11-15/);
		expect(html).toMatch(/>Portfolio<\/span><span[^>]*>観測中 · 観測日 <time[^>]*>2026-11-17/);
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
		// The archive's domain is the history BEFORE 近況: the fixture's
		// six items leave only tastile (2022) for the archive, so 2023 —
		// which lives inside the recent window — gets no chip.
		expect(html).toContain('2022');
		expect(html).not.toContain('>2023<');
	});

	it('paginates the archive domain and keeps the whole set reachable', () => {
		// RECENT_COUNT filler items sit inside the 近況 window; the
		// archive domain is everything after them.
		const fillers = Array.from({ length: RECENT_COUNT }, (_, i) => ({
			id: `github:f${i}`,
			kind: 'release' as const,
			source: 'github' as const,
			title: `f${i}`,
			at: `2026-12-0${i + 1}T00:00:00.000Z`,
		}));
		const archiveItems = Array.from({ length: ARCHIVE_PAGE_SIZE + 5 }, (_, i) => ({
			id: `portfolio:p${i}`,
			kind: 'work' as const,
			source: 'portfolio' as const,
			title: `p${i}`,
			at: `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
		}));
		const timeline = { ...populated, items: [...fillers, ...archiveItems] };
		const html = renderToStaticMarkup(
			<ArchiveView timeline={timeline} year={null} kind={null} page={0} {...noSelections} />,
		);
		expect(html).toContain('data-testid="activity-archive-pager"');
		// The centred group carries arrows, every page number and the
		// current page marked aria-current — 前へ is disabled on page 1.
		expect(html).toContain('aria-label="前へ（前のページ）"');
		expect(html).toContain('aria-label="次へ（次のページ）"');
		expect(html).toContain('aria-current="page"');
		expect(html).toContain('disabled');
		// The 近況 window's own items never enter the archive — the
		// initial view cannot repeat them.
		expect(html).not.toContain('data-timeline-item="github:f0"');
		// Page 1 of 2: the archive's last item is beyond the first page.
		expect(html).not.toContain(`data-timeline-item="portfolio:p${ARCHIVE_PAGE_SIZE + 4}"`);
	});

	it('renders the filtered slice and the honest empty state', () => {
		const filtered = renderToStaticMarkup(
			<ArchiveView timeline={populated} year="2022" kind={null} page={0} {...noSelections} />,
		);
		expect(filtered).toContain('data-testid="activity-archive-count"');
		// With a year selected, the year marker pill is redundant.
		expect(filtered).not.toContain('year-2022');
		const empty = renderToStaticMarkup(
			<ArchiveView timeline={populated} year="2022" kind="release" page={0} {...noSelections} />,
		);
		expect(empty).toContain('この条件に一致する活動はありません。');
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

	it('renders kind, source labels for every kind in the archive domain', () => {
		// Five fillers fill the 近況 window; the archive domain carries
		// one item of every kind/source pair.
		const fillers = Array.from({ length: RECENT_COUNT }, (_, i) => ({
			id: `github:f${i}`,
			kind: 'release' as const,
			source: 'github' as const,
			title: `f${i}`,
			at: `2026-12-1${i}T00:00:00.000Z`,
		}));
		const archiveItems = [
			{
				id: 'github:a1',
				kind: 'release' as const,
				source: 'github' as const,
				title: 'archive release',
				at: '2025-06-01T00:00:00.000Z',
			},
			{
				id: 'articles:a1',
				kind: 'article' as const,
				source: 'articles' as const,
				title: 'archive article',
				at: '2024-06-01T00:00:00.000Z',
			},
			{
				id: 'portfolio:a1',
				kind: 'work' as const,
				source: 'portfolio' as const,
				title: 'archive work',
				at: '2023-06-01T00:00:00.000Z',
			},
		];
		const timeline = { ...populated, items: [...fillers, ...archiveItems] };
		const html = renderToStaticMarkup(
			<ArchiveView timeline={timeline} year={null} kind={null} page={0} {...noSelections} />,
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
			// Five fillers fill the 近況 window so the covered work lands
			// inside the archive domain (`items.slice(RECENT_COUNT)`).
			...Array.from({ length: RECENT_COUNT }, (_, i) => ({
				id: `github:f${i}`,
				kind: 'release' as const,
				source: 'github' as const,
				title: `f${i}`,
				at: `2026-12-1${i}T00:00:00.000Z`,
			})),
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
		// The covered work sits INSIDE the 近況 window here — recent
		// renders `items.slice(0, RECENT_COUNT)`.
		const recentTimeline = {
			...populated,
			items: [coveredTimeline.items[RECENT_COUNT], ...coveredTimeline.items.slice(0, RECENT_COUNT)],
		};
		const html = renderToStaticMarkup(<ActivityRecent timeline={recentTimeline} />);
		expect(html).toContain('--gi-col:span 12');
		expect(html).not.toContain('--gi-col:span 3');
	});
});
