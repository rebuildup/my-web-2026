import { describe, expect, it } from 'vitest';
import type { ActivityTimelineItem } from '../../activity/contract.ts';
import { collectKinds, collectYears, filterItems, paginateItems } from './explore.ts';

const item = (
	id: string,
	kind: ActivityTimelineItem['kind'],
	at: string,
): ActivityTimelineItem => ({ id, kind, source: 'github', title: id, at });

const items: readonly ActivityTimelineItem[] = [
	item('a', 'release', '2026-07-18T00:00:00.000Z'),
	item('b', 'work', '2026-01-01T00:00:00.000Z'),
	item('c', 'work', '2025-11-08T00:00:00.000Z'),
	item('d', 'article', '2025-01-15T00:00:00.000Z'),
	item('e', 'release', '2024-09-08T00:00:00.000Z'),
];

describe('collectYears / collectKinds', () => {
	it('collects years descending, deduped', () => {
		expect(collectYears(items)).toEqual(['2026', '2025', '2024']);
	});

	it('collects kinds in the contract order, only present ones', () => {
		expect(collectKinds(items)).toEqual(['release', 'article', 'work']);
	});
});

describe('filterItems', () => {
	it('keeps everything when the selection is off', () => {
		expect(filterItems(items, { year: null, kind: null })).toHaveLength(5);
	});

	it('filters by year', () => {
		expect(filterItems(items, { year: '2025', kind: null }).map((i) => i.id)).toEqual(['c', 'd']);
	});

	it('filters by kind', () => {
		expect(filterItems(items, { year: null, kind: 'release' }).map((i) => i.id)).toEqual([
			'a',
			'e',
		]);
	});

	it('combines year and kind', () => {
		expect(filterItems(items, { year: '2026', kind: 'work' }).map((i) => i.id)).toEqual(['b']);
	});

	it('returns nothing when the combination has no items (honest empty)', () => {
		expect(filterItems(items, { year: '2024', kind: 'article' })).toHaveLength(0);
	});
});

describe('paginateItems', () => {
	it('slices with 1-based inclusive start/end', () => {
		const slice = paginateItems(items, 0, 2);
		expect(slice).toMatchObject({
			total: 5,
			pageCount: 3,
			page: 0,
			start: 1,
			end: 2,
		});
		expect(slice.items.map((i) => i.id)).toEqual(['a', 'b']);
	});

	it('slices the last short page', () => {
		const slice = paginateItems(items, 2, 2);
		expect(slice).toMatchObject({ page: 2, start: 5, end: 5, pageCount: 3 });
		expect(slice.items.map((i) => i.id)).toEqual(['e']);
	});

	it('clamps an out-of-range page into range instead of faking an empty list', () => {
		const slice = paginateItems(items, 99, 2);
		expect(slice.page).toBe(2);
		expect(slice.items).toHaveLength(1);
	});

	it('never divides by zero on an empty set', () => {
		const slice = paginateItems([], 0, 20);
		expect(slice).toMatchObject({ total: 0, pageCount: 1, page: 0, start: 0, end: 0 });
		expect(slice.items).toHaveLength(0);
	});
});
