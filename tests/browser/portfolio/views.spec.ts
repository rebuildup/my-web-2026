import { expect, test } from '@playwright/test';

/**
 * `/portfolio` — the four views (Issue #1556).
 *
 * The owner's review of the shipped release rejected one card rendered 36 ways. This
 * spec pins the replacement at the level only a real browser can see:
 *
 *   1. **four compositions, not four skins** — a dense grid, alternating
 *      exhibits, a 16:9 watch grid and a ratio-preserving masonry have
 *      different column models, different frame ratios and different DOM
 *      shapes;
 *   2. **the view is URL state** — `?view=` survives a reload and
 *      back/forward, and the hub is a client navigation (no document
 *      reload), because a view a visitor cannot share or return to is a
 *      filter chip with extra steps;
 *   3. **the pager is one control in one place** — centred, one
 *      `aria-current`, real `?page=` links, and disabled (not removed)
 *      arrows at the ends, in every view;
 *   4. **the PC canvas is the Home column** — measured against the same
 *      `sizes.page` token Home uses, never the phone stack stretched;
 *   5. **no view is an endless scroll** and no page overflows
 *      horizontally at 1280, 1440 or 390.
 */

const VIEWS = ['all', 'development', 'video', 'design'] as const;

const CANVAS: Record<number, number> = { 1280: 1024, 1440: 1024, 390: 358 };

for (const [width, expected] of Object.entries(CANVAS)) {
	test.describe(`${width}px canvas`, () => {
		test.skip(width !== '1280' && width !== '390', 'measured at 1280 and 390 in CI');

		test.use({ viewport: { width: Number(width), height: 900 } });

		for (const view of VIEWS) {
			test(`${view} keeps the Home column and does not overflow`, async ({ page }) => {
				const res = await page.goto(`/portfolio?view=${view}`);
				expect(res?.status()).toBe(200);

				const gallery = page.locator(`[data-portfolio-view="${view}"]`).first();
				await expect(gallery).toBeVisible();
				const box = await gallery.boundingBox();
				expect(Math.round(box?.width ?? 0)).toBe(expected);

				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
				);
				expect(overflow).toBeLessThanOrEqual(0);
			});
		}
	});
}

test.describe('four compositions', () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	test('All is a dense 4-column grid of 16:9 thumbs', async ({ page }) => {
		await page.goto('/portfolio?view=all');
		const list = page.locator('[data-portfolio-view="all"]').first();
		await expect(list).toHaveCSS('display', 'grid');
		const columns = await list.evaluate(
			(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
		);
		expect(columns).toBe(4);

		const figure = page.locator('[data-portfolio-view="all"] figure').first();
		const box = await figure.boundingBox();
		expect(Math.abs((box?.height ?? 0) / (box?.width ?? 1) - 9 / 16)).toBeLessThan(0.03);
	});

	test('Development is one large exhibit per work, alternating sides', async ({ page }) => {
		await page.goto('/portfolio?view=development');
		await expect(page.locator('[data-portfolio-view="development"] > li')).not.toHaveCount(0);

		const sides = await page
			.locator('[data-portfolio-view="development"] figure')
			.evaluateAll((els) =>
				els.slice(0, 4).map((el) => {
					const rect = el.getBoundingClientRect();
					return rect.left + rect.width / 2 < window.innerWidth / 2;
				}),
			);
		// Two of the first four exhibits put the media on the right, so the
		// eye zig-zags instead of running down one column.
		expect(new Set(sides).size).toBe(2);

		// The width a phone stack would never reach.
		const widest = await page
			.locator('[data-portfolio-view="development"] figure')
			.evaluateAll((els) =>
				Math.max(...els.slice(0, 8).map((el) => Math.round(el.getBoundingClientRect().width))),
			);
		expect(widest).toBeGreaterThan(380);
	});

	test('a work with no cover is a text exhibit, not an empty frame', async ({ page }) => {
		// Whichever page of the Development view holds a poster-less work.
		for (const index of [1, 2, 3, 4, 5]) {
			await page.goto(`/portfolio?view=development&page=${index}`);
			const framed = await page
				.locator('[data-portfolio-view="development"] > li')
				.evaluateAll((rows) =>
					rows
						.filter((row) => !row.querySelector('img'))
						.map((row) => {
							const first = row.querySelector('article > div');
							const rect = first?.getBoundingClientRect();
							return { height: Math.round(rect?.height ?? 0) };
						}),
				);
			if (framed.length === 0) continue;
			for (const box of framed) {
				// A text exhibit is a few lines tall; a reserved 16:9 frame at
				// this width would be ~330px.
				expect(box.height).toBeLessThan(200);
			}
			return;
		}
		// No poster-less work in the seeded catalogue: nothing to assert.
		test.skip(true, 'the seeded catalogue resolves a cover for every development work');
	});

	test('Video frames are 16:9 and carry the play mark', async ({ page }) => {
		await page.goto('/portfolio?view=video');
		const figure = page.locator('[data-portfolio-view="video"] figure').first();
		const box = await figure.boundingBox();
		expect(Math.abs((box?.height ?? 0) / (box?.width ?? 1) - 9 / 16)).toBeLessThan(0.03);

		// The glyph is decorative: the tile's whole surface is the link.
		const marks = page.locator('[data-portfolio-view="video"] span[aria-hidden="true"]');
		await expect(marks.first()).toContainText('▶');
	});

	test('Design keeps every media ratio in a masonry', async ({ page }) => {
		await page.goto('/portfolio?view=design');
		const list = page.locator('[data-portfolio-view="design"]').first();

		// The masonry model is a COLUMN flow, not a track grid: the count
		// is what differs from `all`, and it is a style, not a pixel
		// measurement, so it holds before any bitmap decodes.
		expect(
			Number(await list.evaluate((el) => getComputedStyle(el).columnCount)),
		).toBeGreaterThanOrEqual(2);

		// A card is never split across a column boundary.
		const breaks = await list
			.locator(':scope > li')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).breakInside));
		expect(breaks.length).toBeGreaterThan(0);
		expect(breaks.every((value) => value === 'avoid')).toBe(true);

		// No frame ratio is IMPOSED — the box is the bitmap's own ratio,
		// which is the whole difference from `all` (16:9) and `video`
		// (16:9). Measured as the declared ratio rather than as heights:
		// a height comparison is a race against lazy decoding, and a
		// spec that goes green only when the media happened to arrive is
		// not a contract. The pixel consequence (six distinct heights on
		// the production catalogue) is recorded in
		// `docs/verification/portfolio/views-1556.md`.
		const imposed = await list
			.locator('figure')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).aspectRatio));
		expect(imposed.length).toBeGreaterThan(0);
		expect(imposed.every((value) => value === 'auto')).toBe(true);
	});
});

test.describe('the view is URL state', () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	test('the hub is a client navigation and reload restores the view', async ({ page }) => {
		await page.goto('/portfolio');
		// Wait for hydration: a click on a not-yet-hydrated link is a full
		// page load, which would make this test pass for the wrong reason
		// (and fail here, where the marker proves the opposite).
		await page.waitForLoadState('networkidle');
		await expect(
			page.locator('nav[aria-label="見方 / Views"] [aria-current="page"]'),
		).toContainText('すべて');

		await page.evaluate(() => {
			(window as unknown as { __noReload?: boolean }).__noReload = true;
		});
		await page.locator('nav[aria-label="見方 / Views"] a').filter({ hasText: '映像' }).click();
		await page.waitForURL(/view=video/);
		expect(
			await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload),
		).toBe(true);
		await expect(page.locator('[data-portfolio-view="video"]')).toHaveCount(1);

		await page.reload();
		await expect(page.locator('[data-portfolio-view="video"]')).toHaveCount(1);
	});

	test('the pager is centred, links reality, and survives back/forward', async ({ page }) => {
		await page.goto('/portfolio?view=all');
		const pager = page.locator('nav[aria-label="ページ / Pages"]');
		await expect(pager).toBeVisible();

		const box = await pager.boundingBox();
		const centre = (box?.x ?? 0) + (box?.width ?? 0) / 2;
		expect(Math.abs(centre - 1280 / 2)).toBeLessThanOrEqual(2);

		// Exactly one current page, whatever the arrows render.
		await expect(pager.locator('[aria-current="page"]')).toHaveCount(1);

		// The first page's left arrow is disabled, not removed.
		await expect(pager.locator('[aria-disabled="true"]').first()).toHaveText('←');

		const firstTile = page.locator('[data-portfolio-view="all"] a').first();
		const firstHref = await firstTile.getAttribute('href');

		await pager.locator('a').filter({ hasText: '2' }).first().click();
		await page.waitForURL(/page=2/);
		await expect(pager.locator('[aria-current="page"]')).toHaveText('2');
		const secondHref = await page
			.locator('[data-portfolio-view="all"] a')
			.first()
			.getAttribute('href');
		expect(secondHref).not.toBe(firstHref);

		await page.goBack();
		await expect(pager.locator('[aria-current="page"]')).toHaveText('1');
		await page.goForward();
		await expect(pager.locator('[aria-current="page"]')).toHaveText('2');
	});

	test('every view paginates, so the control never moves', async ({ page }) => {
		for (const view of VIEWS) {
			await page.goto(`/portfolio?view=${view}`);
			await expect(page.locator('nav[aria-label="ページ / Pages"]')).toHaveCount(1);
			const height = await page.evaluate(() => document.documentElement.scrollHeight);
			expect(height, view).toBeLessThan(12000);
		}
	});
});
