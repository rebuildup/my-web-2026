import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CurrentProjectRecord, ProjectFact } from '../../home/now/data/types.ts';
import type { PortfolioMedia } from '../../portfolio/data/schema.ts';
import { NowFocusGrid } from './Focus.tsx';
import type { NowFocusItem } from './focus.ts';

/**
 * The `/now` focus roster grid (Issue #1316; grid Issue #1340).
 *
 * `renderToStaticMarkup` is the shipped SSR path, so these assertions
 * pin what a browser receives: a mapped case study renders its cover
 * as a link to `/portfolio/<slug>`, and a record without evidence
 * renders the typographic plate — never a borrowed or broken image.
 */

const TODAY = '2026-11-28';

function fact<T>(value: T): ProjectFact<T> {
	return { value, source: 'handwritten', observedOn: TODAY };
}

const RECORD: CurrentProjectRecord = {
	id: 'my-web-2026',
	name: 'my-web-2026',
	statusJa: '個人 Web Platform を再構築中。',
	startedOn: fact('2026-09-11'),
	updatedOn: fact('2026-11-20'),
	weight: { level: fact('primary') },
	link: { label: 'GitHub', href: 'https://github.com/rebuildup/my-web-2026' },
};

const COVER: PortfolioMedia = {
	id: 'm1',
	r2Key: 'portfolio/notion/cover.png',
	contentType: 'image/png',
	width: 1600,
	height: 900,
	alt: 'my-web-2026 の表紙',
	caption: null,
	isCover: true,
	displayOrder: 0,
	url: 'https://rebuildup.dev/media/portfolio/notion/cover.png',
};

function item(cover: NowFocusItem['cover']): NowFocusItem {
	return { record: RECORD, cover };
}

describe('NowFocusGrid', () => {
	it('renders nothing for an empty selection', () => {
		expect(renderToStaticMarkup(<NowFocusGrid items={[]} today={TODAY} />)).toBe('');
	});

	it('renders the cover as a link to the case study when evidence exists', () => {
		const html = renderToStaticMarkup(
			<NowFocusGrid
				items={[item({ slug: 'my-web-2026', title: 'my-web-2026', media: COVER })]}
				today={TODAY}
			/>,
		);
		expect(html).toContain('now-focus-item');
		expect(html).toContain('href="/portfolio/my-web-2026"');
		expect(html).toContain(COVER.url);
		expect(html).toContain('作品ページを見る');
		expect(html).not.toContain('now-focus-plate');
	});

	it('renders the stage figure when a coverless record carries facts', () => {
		// Round-17 review (Issue #1266): the no-cover slot is a drawn
		// figure — the record's own level gauge and observed rail —
		// not a grey text plate.
		const html = renderToStaticMarkup(<NowFocusGrid items={[item(null)]} today={TODAY} />);
		expect(html).toContain('now-focus-figure');
		expect(html).toContain('STAGE GAUGE');
		expect(html).toContain(`OBSERVED ${TODAY} → TODAY ${TODAY}`);
		expect(html).not.toContain('<img');
	});

	it('renders the typographic plate when the record has no cover and no facts', () => {
		const factless: CurrentProjectRecord = {
			id: 'factless',
			name: 'factless',
			statusJa: '観測値のない記録。',
		};
		const html = renderToStaticMarkup(
			<NowFocusGrid items={[{ record: factless, cover: null }]} today={TODAY} />,
		);
		expect(html).toContain('now-focus-plate');
		expect(html).not.toContain('now-focus-figure');
		expect(html).not.toContain('<img');
	});

	it('renders the measured facts with their sources', () => {
		const html = renderToStaticMarkup(<NowFocusGrid items={[item(null)]} today={TODAY} />);
		expect(html).toContain('now-focus-facts');
		expect(html).toContain('手書き');
		expect(html).toContain('主軸');
	});
});
