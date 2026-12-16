import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DIGIT_EFFECTS } from './digit-effects';
import type { HomeCounterData } from './load.ts';
import { CounterTile } from './tiles.tsx';

const now = Date.UTC(2026, 0, 5, 9, 0, 0);
const normal: HomeCounterData = {
	key: 'home-page',
	count: 1234,
	first_hit: Date.UTC(2026, 0, 1, 0, 0, 0),
	last_hit: now - 5 * 60_000,
	enabled: true,
};

describe('CounterTile SVG digit strip', () => {
	it('renders seven labelled inline SVG paths with leading zeros', () => {
		const html = renderToStaticMarkup(<CounterTile data={normal} now={() => now} reducedMotion />);
		const svgCount = html.match(/<svg\b/g)?.length;
		expect(svgCount).toBe(7);
		expect(html).toContain('viewBox="0 0 100 140"');
		expect(html).toContain('aria-label="1,234 page views"');
		expect(html).toContain('role="img"');
		expect(html).toContain('data-motion="counter-draw"');
		expect(html).toContain('data-motion-state="reduced"');
		expect(html).toContain('data-digit="1"');
		expect(html).toContain('data-digit="2"');
		expect(html).toContain('data-digit="3"');
		expect(html).toContain('data-digit="4"');
		expect(html).not.toContain('<img');
	});

	it('uses the natural digit count above seven slots and renders zero as seven zeroes', () => {
		const overflow = renderToStaticMarkup(
			<CounterTile data={{ ...normal, count: 12_345_678 }} reducedMotion />,
		);
		const zero = renderToStaticMarkup(
			<CounterTile data={{ ...normal, count: 0, first_hit: null, last_hit: null }} reducedMotion />,
		);
		expect(overflow.match(/<svg\b/g)?.length).toBe(8);
		expect(overflow).toContain('aria-label="12,345,678 page views"');
		expect(zero.match(/<svg\b/g)?.length).toBe(7);
		expect(zero).toContain('aria-label="0 page views"');
		expect(zero).not.toContain('since ');
	});

	it('keeps disabled and compact states accessible', () => {
		const disabled = renderToStaticMarkup(
			<CounterTile
				data={{ ...normal, count: 0, first_hit: null, last_hit: null, enabled: false }}
				reducedMotion
			/>,
		);
		const compact = renderToStaticMarkup(<CounterTile data={normal} compact reducedMotion />);
		expect(disabled).toContain('aria-label="counter disabled"');
		expect(disabled).toContain('Page views are unavailable in this environment.');
		expect(disabled).not.toContain('<svg');
		expect(compact.match(/<svg\b/g)?.length).toBe(7);
		expect(compact).toContain('aria-label="1,234 page views"');
	});

	it('preserves localized metadata and the grouped accessible count', () => {
		const english = renderToStaticMarkup(
			<CounterTile data={normal} locale="en" now={() => now} reducedMotion />,
		);
		const japanese = renderToStaticMarkup(
			<CounterTile data={normal} locale="ja" now={() => now} reducedMotion />,
		);
		expect(english).toContain('since Jan 1, 2026');
		expect(english).toContain('5 minutes ago');
		expect(japanese).toContain('since 2026/01/01');
		expect(japanese).toContain('aria-label="1,234 page views"');
	});
});

describe('CounterTile reduced-motion contract', () => {
	it('renders construction paths only when motion is allowed', () => {
		const animated = renderToStaticMarkup(
			<CounterTile data={normal} digitEffect={DIGIT_EFFECTS.construction} reducedMotion={false} />,
		);
		const reduced = renderToStaticMarkup(
			<CounterTile data={normal} digitEffect={DIGIT_EFFECTS.construction} reducedMotion />,
		);
		expect(animated.match(/data-digit-construction="true"/g)?.length).toBe(7);
		expect(animated).toContain('counterDraw');
		expect(animated).toContain('counterVertex');
		expect(animated).toContain('counterFill');
		expect(reduced.match(/data-digit-construction="false"/g)?.length).toBe(7);
		expect(reduced).not.toContain('counterDraw ');
		expect(reduced).not.toContain('counterVertex ');
		expect(reduced).toContain('data-motion="counter-draw"');
		expect(reduced).toContain('data-motion-state="reduced"');
	});

	it('keeps the value and metadata identical when motion is reduced', () => {
		const animated = renderToStaticMarkup(
			<CounterTile
				data={normal}
				digitEffect={DIGIT_EFFECTS.construction}
				now={() => now}
				reducedMotion={false}
			/>,
		);
		const reduced = renderToStaticMarkup(
			<CounterTile
				data={normal}
				digitEffect={DIGIT_EFFECTS.construction}
				now={() => now}
				reducedMotion
			/>,
		);
		const accessibleFacts = (html: string) => ({
			slotCount: html.match(/<svg\b/g)?.length,
			label: html.match(/aria-label="([^"]+ page views)"/)?.[1],
			period: html.includes('since Jan 1, 2026'),
			lastHit: html.includes('5 minutes ago'),
		});
		expect(accessibleFacts(reduced)).toEqual(accessibleFacts(animated));
	});
});
