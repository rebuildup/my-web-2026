import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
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

afterEach(() => cleanup());

describe('CounterTile pointer behavior', () => {
	it('does not build on a non-primary pointer press and builds on a primary press', () => {
		const { container } = render(
			<CounterTile data={normal} digitEffect={DIGIT_EFFECTS.counter} reducedMotion={false} />,
		);
		const slot = container.querySelector('[data-digit]');
		expect(slot?.querySelector('svg')?.getAttribute('data-digit-construction')).toBe('false');
		if (!slot) throw new Error('digit slot did not render');
		fireEvent.pointerDown(slot, { button: 1 });
		expect(slot.querySelector('svg')?.getAttribute('data-digit-construction')).toBe('false');
		fireEvent.pointerDown(slot, { button: 0 });
		expect(slot.querySelector('svg')?.getAttribute('data-digit-construction')).toBe('true');
		expect(slot.querySelector('svg path[data-digit-face]')).not.toBeNull();
	});

	it('replays the ink sweep on hover and leaves the count readable after an update', () => {
		const { container, rerender } = render(
			<CounterTile data={normal} digitEffect={DIGIT_EFFECTS.counter} reducedMotion={false} />,
		);
		const slot = container.querySelector('[data-digit]');
		if (!slot) throw new Error('digit slot did not render');
		fireEvent.pointerEnter(slot, { pointerType: 'mouse', clientX: 1, clientY: 1 });
		expect(slot.querySelectorAll('mask').length).toBeGreaterThan(0);
		rerender(
			<CounterTile
				data={{ ...normal, count: 1235 }}
				digitEffect={DIGIT_EFFECTS.counter}
				reducedMotion={false}
			/>,
		);
		expect(screen.getByRole('img', { name: '1,235 page views' })).toBeTruthy();
		expect(container.querySelectorAll('[data-digit]').length).toBe(7);
	});
});
