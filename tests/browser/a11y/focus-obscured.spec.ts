import { expect, test } from '@playwright/test';

/**
 * Focus-obscured regression spec (Issue #1616, WCAG 2.2 SC 2.4.11).
 *
 * The public bar became sticky, so it owns the top of the scrollport.
 * A sticky bar silently violates SC 2.4.11 Focus Not Obscured unless
 * the document reserves the bar's own height: the browser parks a
 * focused element — or an in-page anchor target — at the viewport
 * edge, which is exactly under the bar.
 *
 * The chain has two halves and neither is optional:
 *
 *   1. the bar MEASURES itself and publishes `--public-nav-offset`
 *      (so the reserved room follows the strip / panel swap at every
 *      breakpoint instead of restating a literal);
 *   2. the document CONSUMES it as `scroll-padding-block-start`
 *      (`src/styles.css`).
 *
 * `scripts/check-a11y/visible.mjs` checks the shape of that chain
 * statically. This spec checks it in a browser, where both halves
 * actually have to agree.
 *
 * What this spec decides (machine-checked)
 *   - the computed `scroll-padding-block-start` equals the bar's own
 *     box height (the reserved room is neither smaller nor arbitrary),
 *   - the value follows a breakpoint swap, so the reservation tracks
 *     the bar instead of a literal,
 *   - an in-page anchor target lands at or below the bar's bottom
 *     edge — the target is not obscured (SC 2.4.11),
 *   - a document WITHOUT the bar keeps the documented 5rem fallback.
 *
 * What this spec does not decide (human evaluation)
 *   - whether 5rem is enough room for a reader's own zoom / text size;
 *     the fallback is a floor, and the measured value replaces it as
 *     soon as the bar exists.
 *   - how the page LOOKS after the jump (reading position, rhythm).
 */

/** The bar's own box height, or null when the document has no bar. */
async function barHeight(page: import('@playwright/test').Page): Promise<number | null> {
	return page.evaluate(() => {
		const bar = document.querySelector('nav[aria-label="Public"]');
		return bar ? Math.round(bar.getBoundingClientRect().height) : null;
	});
}

/** The computed `scroll-padding-block-start`, in px. */
async function scrollPadding(page: import('@playwright/test').Page): Promise<number> {
	return page.evaluate(() =>
		Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
	);
}

test.describe('public shell — the sticky bar reserves its own height (Issue #1616, SC 2.4.11)', () => {
	test('the document consumes the height the bar publishes', async ({ page }) => {
		await page.goto('/about');
		const bar = await barHeight(page);
		expect(bar, 'the public bar is mounted on a public page').not.toBeNull();
		expect(bar).toBeGreaterThan(0);
		expect(
			await scrollPadding(page),
			'the reserved room must be the bar, not a literal that drifted from it',
		).toBe(bar);
	});

	test('the reservation follows a breakpoint swap instead of a literal', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/about');
		const desktop = { bar: await barHeight(page), padding: await scrollPadding(page) };
		expect(desktop.padding).toBe(desktop.bar);

		await page.setViewportSize({ width: 390, height: 844 });
		const mobile = { bar: await barHeight(page), padding: await scrollPadding(page) };
		expect(mobile.padding, 'the narrow bar is shorter, so the reservation must shrink too').toBe(
			mobile.bar,
		);
		expect(
			mobile.bar,
			'the two breakpoints must actually differ, or this test proves nothing about re-measurement',
		).not.toBe(desktop.bar);
	});

	test('an in-page anchor lands at the bar edge, not under it', async ({ page }) => {
		await page.goto('/about');
		const targetId = await page.evaluate(
			() => document.querySelector('h2[id], section[id]')?.id ?? null,
		);
		expect(targetId, 'the measured surface has an addressable section').not.toBeNull();
		if (!targetId) return;

		await page.evaluate((id) => {
			window.location.hash = `#${id}`;
		}, targetId);
		await page.waitForTimeout(400);

		const position = await page.evaluate((id) => {
			const target = document.getElementById(id);
			const bar = document.querySelector('nav[aria-label="Public"]');
			if (!target) return null;
			return {
				top: Math.round(target.getBoundingClientRect().top),
				barBottom: bar ? Math.round(bar.getBoundingClientRect().bottom) : 0,
			};
		}, targetId);
		expect(position, 'the anchor target still exists after the jump').not.toBeNull();
		if (!position) return;

		expect(
			position.top,
			'the target must not be parked under the bar (SC 2.4.11)',
		).toBeGreaterThanOrEqual(position.barBottom - 1);
	});

	test('a document without the bar keeps the documented fallback', async ({ page }) => {
		await page.goto('/');
		expect(await barHeight(page), 'Home composes its own shell, not the public bar').toBeNull();
		expect(await scrollPadding(page), 'the fallback is 5rem = 80px').toBe(80);
	});
});
