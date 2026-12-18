import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SPLIT_TRACKS, Split } from './Grid.tsx';

/**
 * Split track clamp contract (Issue #1552).
 *
 * Every track in `SPLIT_TRACKS` must carry the `minmax(0, …)` clamp:
 * a bare `1fr` track resolves its minimum to `auto` (the item's
 * min-content), so a wide unbreakable child (the PortfolioDetail hero
 * h1, `pageTitleFlush` maxWidth 720px) inflated the mobile track past
 * the 390px viewport — horizontal overflow on all 12 portfolio detail
 * pages (docs/verification/design/issue-1293-final-check.md §3.2).
 *
 * The clamp values themselves are pinned literally so a revert to
 * `base: '1fr'` fails here; the 12-URL `scrollWidth <= clientWidth`
 * measurement against the built preview server is the runtime half of
 * the evidence (recorded on the PR).
 */

describe('Split tracks (Issue #1552)', () => {
	it('clamps the base (mobile) track to minmax(0, 1fr)', () => {
		expect(SPLIT_TRACKS.base).toBe('minmax(0, 1fr)');
	});

	it('clamps the lg tracks', () => {
		expect(SPLIT_TRACKS.lg).toBe('minmax(0, 4fr) minmax(0, 8fr)');
	});

	it('emits the clamped track into the atomic class names', () => {
		const markup = renderToStaticMarkup(
			<Split>
				<div>aside</div>
				<div>content</div>
			</Split>,
		);
		// Panda folds the declaration into the class name itself, so the
		// 0-clamp is visible in the SSR markup: `grid-tc_minmax(0,_1fr)`.
		// A revert to `base: '1fr'` would emit `grid-tc_1fr` and fail here.
		expect(markup).toContain('grid-tc_minmax(0,_1fr)');
		expect(markup).toContain('lg:grid-tc_minmax(0,_4fr)_minmax(0,_8fr)');
		expect(markup).toContain('aside');
		expect(markup).toContain('content');
	});
});
