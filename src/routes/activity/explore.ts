import type { ActivityTimelineItem, ActivityTimelineKind } from '../../activity/contract.ts';
import { ACTIVITY_TIMELINE_KINDS } from '../../activity/contract.ts';

/**
 * Pure selection logic for the /activity page's exploration controls
 * (Issue #1567 round 4).
 *
 * The audit's remaining condition: 74 same-type rows on one axis gave
 * the chronology no scanability and no way to control exploration. The
 * page now splits into 近況 (the protagonist — the latest items, fixed)
 * and an archive the reader filters by 年 / 区分 and pages through,
 * while the full history stays reachable (「すべて」+ paging; the whole
 * set arrives from the route loader — nothing is re-fetched or
 * re-derived here).
 *
 * PURE: no clock, no state, no React. The stateful wrapper lives in
 * `Timeline.tsx`; the unit tests drive this module directly.
 */

/** `null` means the selector is off (「すべて」). */
export interface ActivitySelection {
	readonly year: string | null;
	readonly kind: ActivityTimelineKind | null;
}

/** Years present in the item set, descending. */
export function collectYears(items: readonly ActivityTimelineItem[]): string[] {
	const years: string[] = [];
	for (const item of items) {
		const year = item.at.slice(0, 4);
		if (!years.includes(year)) years.push(year);
	}
	return years;
}

/** Kinds actually present, in the contract's closed-union order. */
export function collectKinds(items: readonly ActivityTimelineItem[]): ActivityTimelineKind[] {
	const present = new Set(items.map((item) => item.kind));
	return ACTIVITY_TIMELINE_KINDS.filter((kind) => present.has(kind));
}

/** Apply the selection. An item's year is its sort key's year (`at`). */
export function filterItems(
	items: readonly ActivityTimelineItem[],
	selection: ActivitySelection,
): readonly ActivityTimelineItem[] {
	return items.filter(
		(item) =>
			(selection.year === null || item.at.slice(0, 4) === selection.year) &&
			(selection.kind === null || item.kind === selection.kind),
	);
}

/** One page of the paginated archive. `start` / `end` are 1-based, inclusive. */
export interface ActivityPageSlice {
	readonly items: readonly ActivityTimelineItem[];
	/** 0-based page index, clamped into range. */
	readonly page: number;
	readonly pageCount: number;
	readonly total: number;
	/** 1-based position of the page's first item, 0 when empty. */
	readonly start: number;
	/** 1-based position of the page's last item, 0 when empty. */
	readonly end: number;
}

/**
 * Slice `items` into page `page` (0-based). An out-of-range page (the
 * data shrank after a filter change) clamps to the last page instead
 * of showing an empty list that would read as "no activity".
 */
export function paginateItems(
	items: readonly ActivityTimelineItem[],
	page: number,
	size: number,
): ActivityPageSlice {
	const total = items.length;
	const pageCount = Math.max(1, Math.ceil(total / size));
	const safePage = Math.min(Math.max(0, page), pageCount - 1);
	const start0 = safePage * size;
	const slice = items.slice(start0, start0 + size);
	return {
		items: slice,
		page: safePage,
		pageCount,
		total,
		start: total === 0 ? 0 : start0 + 1,
		end: start0 + slice.length,
	};
}
