import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DIGIT_EFFECTS } from './digit-effects';
import { DIGIT_OUTLINES } from './digit-outlines';
import type { HomeCounterData } from './load';
import { CounterTile, DigitStrip } from './tiles';

/**
 * CounterTile — SSR smoke tests. Pure-render, no DOM.
 *
 * Branch 43 — Dashboard KPI shape. The "04 — Access counter" eyebrow
 * and the section description now live on the SectionHeading spread
 * in `composer.tsx`; the tile itself only renders the KPI value
 * (count), delta, period, and last-hit timestamp. Tests assert the
 * new shape — no more "04 — Access counter" or "hits / home-page"
 * inside the tile.
 *
 * Odometer-style digit-strip stabilisation. The count
 * is rendered as a *fixed-width* sequence of digit glyphs (7 slots,
 * leading zeros), not as text. The glyphs are hand-drawn closed
 * contours — each slot is one inline `<svg>` whose figures trace
 * their outlines and then fill — see `./digit-outlines.ts` for the
 * authored geometry. Tests assert the ordered outlines and
 * the screen-reader `aria-label` carrying the un-padded number with
 * locale formatting.
 *
 * Locale rendering (Issue #430). The tile renders its period date,
 * its relative "last hit" span, and its grouped count through the
 * home format adapter, so the same instant reads per locale. The
 * digit strip itself stays locale-independent: the odometer is a
 * fixed-width sequence of glyphs and a grouping separator would
 * break its geometry, so only the accessible label and the delta
 * label carry the grouped form.
 */

const SLOT_COUNT = 7;

describe('DigitStrip', () => {
	it('keeps lightweight and hover-only assets free of construction geometry', () => {
		for (const effect of [DIGIT_EFFECTS.light, DIGIT_EFFECTS.hover]) {
			const html = renderToStaticMarkup(<DigitStrip digits="046" effect={effect} />);
			expectDigits(html, '046');
			expect(countOccurrences(html, '<path')).toBe(3);
			expect(html).not.toContain('<mask');
		}
	});

	it('builds on mount only for auto construction and waits for a click otherwise', () => {
		const auto = renderToStaticMarkup(
			<DigitStrip digits="0" effect={DIGIT_EFFECTS.construction} reducedMotion={false} />,
		);
		expect(auto).toContain('data-digit-construction="true"');
		expect(auto).toContain('<mask');
		const manual = renderToStaticMarkup(
			<DigitStrip digits="0" effect={DIGIT_EFFECTS.counter} reducedMotion={false} />,
		);
		expect(manual).toContain('data-digit-construction="false"');
		expect(manual).not.toContain('<mask');
		expect(manual).not.toContain('--digit-motion');
	});

	it('keeps the delayed ink color and final color without motion', () => {
		const effect = {
			construction: { auto: true, durationMs: 400 },
			fill: { color: 'red', delayMs: 50, durationMs: 300, trail: { color: 'blue', delayMs: 80 } },
		};
		const html = renderToStaticMarkup(
			<DigitStrip digits="0" effect={effect} reducedMotion={false} />,
		);
		expect(html).toContain('counterFill 300ms linear 450ms');
		expect(html).toContain('counterFill 300ms linear 530ms');
		const still = renderToStaticMarkup(<DigitStrip digits="0" effect={effect} reducedMotion />);
		expect(still).toContain('fill="blue"');
		expect(still).not.toContain('red" fill-rule');
		expect(still).not.toContain('<mask');
	});
});

function expectDigits(html: string, digits: string) {
	const paths = [...html.matchAll(/<path data-digit-face="" d="([^"]+)"/g)];
	expect(paths.map((match) => match[1])).toEqual([...digits].map((char) => DIGIT_OUTLINES[char]));
}

function countOccurrences(html: string, needle: string): number {
	return html.split(needle).length - 1;
}

describe('CounterTile', () => {
	it('renders 7 digit slots with leading zeros when count < 10^7', () => {
		const data: HomeCounterData = {
			key: 'home-page',
			count: 1234,
			first_hit: Date.now() - 86_400_000,
			last_hit: Date.now() - 30_000,
			enabled: true,
		};
		const html = renderToStaticMarkup(<CounterTile data={data} />);
		// "0001234" — three zeros followed by 1, 2, 3, 4.
		expect(countOccurrences(html, '<svg')).toBe(SLOT_COUNT);
		expectDigits(html, '0001234');
		// Screen-reader label uses the *un-padded* number with locale
		// formatting so the user hears "1,234 page views", not
		// "zero zero zero one two three four".
		expect(html).toContain('aria-label="1,234 page views"');
		// Secondary metadata is unaffected.
		expect(html).toContain('page views');
		expect(html).toContain('since');
		expect(html).toContain('home-page');
		expect(html).toContain('+1,234 since launch');
		expect(html).toContain('last hit:');
	});

	it('renders the natural decimal expansion (no padding) when count ≥ 10^7', () => {
		const data: HomeCounterData = {
			key: 'home-page',
			count: 12_345_678,
			first_hit: Date.now() - 86_400_000,
			last_hit: Date.now() - 30_000,
			enabled: true,
		};
		const html = renderToStaticMarkup(<CounterTile data={data} />);
		// Eight digit slots visible (no leading zeros, layout grows).
		expect(countOccurrences(html, '<svg')).toBe(8);
		expectDigits(html, '12345678');
		expect(html).toContain('aria-label="12,345,678 page views"');
	});

	it('renders 7 zero slots when count is 0', () => {
		const data: HomeCounterData = {
			key: 'home-page',
			count: 0,
			first_hit: null,
			last_hit: null,
			enabled: true,
		};
		const html = renderToStaticMarkup(<CounterTile data={data} />);
		// Every slot is "0" — 7 glyphs × 1 ring figure each.
		expect(countOccurrences(html, '<svg')).toBe(SLOT_COUNT);
		expectDigits(html, '0000000');
		// No "since" period when first_hit is null.
		expect(html).not.toContain('since ');
		expect(html).toContain('aria-label="0 page views"');
	});

	it('renders the disabled placeholder (em-dash, no digit glyphs) when enabled=false', () => {
		const data: HomeCounterData = {
			key: 'home-page',
			count: 0,
			first_hit: null,
			last_hit: null,
			enabled: false,
		};
		const html = renderToStaticMarkup(<CounterTile data={data} />);
		expect(html).toContain('counter disabled');
		expect(html).toContain('Page views are unavailable in this environment.');
		expect(html).toContain('—');
		// No digit glyphs and no outline-build hook in the disabled path.
		expect(html).not.toContain('<svg');
		expect(html).not.toContain('data-motion="counter-draw"');
	});

	it('omits the "last hit" line when last_hit is null', () => {
		const data: HomeCounterData = {
			key: 'home-page',
			count: 5,
			first_hit: null,
			last_hit: null,
			enabled: true,
		};
		const html = renderToStaticMarkup(<CounterTile data={data} />);
		expect(html).not.toContain('last hit:');
	});
});

describe('CounterTile — locale rendering (Issue #430)', () => {
	/** Fixed clock so the relative span is deterministic. */
	const now = Date.UTC(2026, 0, 5, 9, 0, 0);
	const data: HomeCounterData = {
		key: 'home-page',
		count: 1234,
		first_hit: Date.UTC(2026, 0, 1, 0, 0, 0),
		last_hit: now - 5 * 60_000,
		enabled: true,
	};

	it('reads the same instant per locale', () => {
		const en = renderToStaticMarkup(<CounterTile data={data} locale="en" now={() => now} />);
		const ja = renderToStaticMarkup(<CounterTile data={data} locale="ja" now={() => now} />);
		const ko = renderToStaticMarkup(<CounterTile data={data} locale="ko" now={() => now} />);
		// The period date is the locale's own date order.
		expect(en).toContain('since Jan 1, 2026');
		expect(ja).toContain('since 2026/01/01');
		expect(ko).toContain('since 2026. 1. 1.');
		// The relative span is worded by the locale, with the unit.
		expect(en).toContain('5 minutes ago');
		expect(ja).toMatch(/5[\s　]分前/);
		expect(ko).toMatch(/5분\s전/);
	});

	it('defaults to the shipped English rendering when no locale is passed', () => {
		const html = renderToStaticMarkup(<CounterTile data={data} now={() => now} />);
		expect(html).toContain('since Jan 1, 2026');
		expect(html).toContain('5 minutes ago');
	});

	it('groups the count for the screen-reader label without changing the digit strip', () => {
		const html = renderToStaticMarkup(<CounterTile data={data} locale="ja" now={() => now} />);
		// The accessible label carries the grouped number.
		expect(html).toContain('aria-label="1,234 page views"');
		// The strip is unchanged: the same seven glyph slots and the
		// same figure total as the English rendering ("0001234" —
		// three leading zeros). (The strip is glyphs, so the grouped
		// form only ever appears in the accessible label — never as a
		// visible separator.)
		expect(countOccurrences(html, '<svg')).toBe(SLOT_COUNT);
		expectDigits(html, '0001234');
	});
});

describe('CounterTile — reduced motion (Issue #403)', () => {
	const data: HomeCounterData = {
		key: 'home-page',
		count: 1234,
		first_hit: Date.UTC(2026, 0, 1, 0, 0, 0),
		last_hit: Date.UTC(2026, 0, 5, 8, 55, 0),
		enabled: true,
	};
	const now = Date.UTC(2026, 0, 5, 9, 0, 0);

	it('isolates each fill sweep across repeated digits and multiple counters', () => {
		const reduced = renderToStaticMarkup(<CounterTile data={data} now={() => now} reducedMotion />);
		const animated = renderToStaticMarkup(
			<>
				<CounterTile
					data={data}
					now={() => now}
					reducedMotion={false}
					digitEffect={DIGIT_EFFECTS.construction}
				/>
				<CounterTile
					data={data}
					now={() => now}
					reducedMotion={false}
					digitEffect={DIGIT_EFFECTS.construction}
				/>
			</>,
		);
		expect(reduced).not.toContain('--digit-motion');
		expect(reduced).not.toContain('<mask');
		const masks = [...animated.matchAll(/<mask id="([^"]+)"/g)].map((match) => match[1]);
		expect(new Set(masks).size).toBe(2 * SLOT_COUNT);
		for (const id of masks) expect(countOccurrences(animated, `url(#${id})`)).toBe(1);
		const clips = [...animated.matchAll(/clip-path="url\(#([^)]+)\)"/g)];
		expect(clips.length).toBeGreaterThan(0);
		for (const [, pass] of clips) {
			expect(countOccurrences(animated, `<clipPath id="${pass}"`)).toBe(1);
		}
		expect(reduced).not.toContain('clip-path');
	});

	it('marks the applied motion state on the element the stylesheet pairs with', () => {
		const reduced = renderToStaticMarkup(<CounterTile data={data} now={() => now} reducedMotion />);
		const animated = renderToStaticMarkup(
			<CounterTile data={data} now={() => now} reducedMotion={false} />,
		);
		expect(reduced).toContain('data-motion="counter-draw"');
		expect(reduced).toContain('data-motion-state="reduced"');
		expect(animated).toContain('data-motion-state="animated"');
		// The two renders are genuinely different documents (the Panda
		// class differs), which is what makes the state attribute a fact
		// rather than a label.
		expect(reduced).not.toEqual(animated);
	});

	it('loses no value when motion is reduced', () => {
		const reduced = renderToStaticMarkup(<CounterTile data={data} now={() => now} reducedMotion />);
		const animated = renderToStaticMarkup(
			<CounterTile data={data} now={() => now} reducedMotion={false} />,
		);
		// Same slots, same figures, same accessible name, same metadata.
		expect(countOccurrences(reduced, '<svg')).toBe(SLOT_COUNT);
		expectDigits(reduced, '0001234');
		expect(reduced).toContain('aria-label="1,234 page views"');
		expect(reduced).toContain('since');
		expect(reduced).toContain('last hit:');
		expectDigits(animated, '0001234');
		const withoutMotion = (html: string) =>
			html
				.replace(/<g\b.*?<\/mask>/g, '')
				.replace(/ mask="[^"]*"/g, '')
				.replace(/class="[^"]*"/g, 'class=""')
				.replace(/ data-motion-state="[^"]*"/g, '');
		expect(withoutMotion(reduced)).toEqual(withoutMotion(animated));
	});

	it('keeps the disabled state readable without motion', () => {
		const disabled = {
			key: 'home-page',
			count: 0,
			first_hit: null,
			last_hit: null,
			enabled: false,
		};
		const reduced = renderToStaticMarkup(
			<CounterTile data={disabled} now={() => now} reducedMotion />,
		);
		// The disabled state is text, so there is no digit strip to
		// animate — and the reason the counter is unavailable still reads.
		expect(reduced).not.toContain('<svg');
		expect(reduced).toContain('counter disabled');
		expect(reduced).toContain('Page views are unavailable in this environment.');
	});

	it('keeps the empty state (count 0, no hits yet) readable without motion', () => {
		const empty = { key: 'home-page', count: 0, first_hit: null, last_hit: null, enabled: true };
		const reduced = renderToStaticMarkup(
			<CounterTile data={empty} now={() => now} reducedMotion />,
		);
		expect(reduced).toContain('aria-label="0 page views"');
		expect(countOccurrences(reduced, '<svg')).toBe(SLOT_COUNT);
		// No period label and no last-hit span: the values that do not
		// exist are still absent rather than shown as motion.
		expect(reduced).not.toContain('since');
		expect(reduced).not.toContain('last hit:');
	});
});
