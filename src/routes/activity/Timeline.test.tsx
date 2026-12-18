import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { activityTimelineFixture, emptyActivityTimelineFixture } from '../../activity/fixtures.ts';
import { sortActivityTimelineItems } from '../../activity/merge.ts';
import { ActivityTimelineView } from './Timeline.tsx';

describe('ActivityTimelineView', () => {
	it('renders the unavailable state when the timeline could not be assembled', () => {
		const html = renderToStaticMarkup(<ActivityTimelineView timeline={null} />);
		expect(html).toContain('活動タイムラインを読み込めませんでした。');
		expect(html).toContain('data-testid="activity-timeline"');
	});

	it('renders kind, source, date and detail link for every item', () => {
		const timeline = {
			...activityTimelineFixture,
			items: sortActivityTimelineItems(activityTimelineFixture.items),
		};
		const html = renderToStaticMarkup(<ActivityTimelineView timeline={timeline} />);
		for (const label of ['リリース', '記事', '作品', 'GitHub', 'Portfolio', 'Content']) {
			expect(html).toContain(label);
		}
		expect(html).toContain('2026-11-10');
		expect(html).toContain('2025-09 - present');
		expect(html).toContain('href="/portfolio/my-web-2026"');
		expect(html).toContain('href="https://github.com/rebuildup/my-web-2026"');
	});

	it('renders the empty state without fabricating items', () => {
		const html = renderToStaticMarkup(
			<ActivityTimelineView timeline={emptyActivityTimelineFixture} />,
		);
		expect(html).toContain('掲載できる活動はまだありません。');
		expect(html).not.toContain('data-timeline-item=');
	});

	it('keeps per-source failure visible instead of claiming zero activity', () => {
		const html = renderToStaticMarkup(
			<ActivityTimelineView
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

describe('ActivityTimelineView — DS-2/DS-3 alignment (Issue #1522)', () => {
	it('surfaces the unavailable state as an independent state block (Panel subtle)', () => {
		const html = renderToStaticMarkup(<ActivityTimelineView timeline={null} />);
		// §4.4 — an explicit state block earns a surface; the sentence is
		// no longer a bare paragraph floating in the section.
		expect(html).toContain('data-testid="activity-timeline-unavailable"');
		expect(html).toContain('活動タイムラインを読み込めませんでした。');
	});

	it('surfaces the empty state as an independent state block (Panel subtle)', () => {
		const html = renderToStaticMarkup(
			<ActivityTimelineView timeline={emptyActivityTimelineFixture} />,
		);
		expect(html).toContain('data-testid="activity-timeline-empty"');
		expect(html).toContain('掲載できる活動はまだありません。');
	});

	it('renders item title links through TextLink and keeps the external-link contract', () => {
		const timeline = {
			...activityTimelineFixture,
			items: sortActivityTimelineItems(activityTimelineFixture.items),
		};
		const html = renderToStaticMarkup(<ActivityTimelineView timeline={timeline} />);
		// DS-2 C-6: the inline-link affordance is TextLink's, not a local
		// style block; the external href keeps `rel`/`target`.
		expect(html).toContain('data-timeline-link=');
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('target="_blank"');
	});
});
