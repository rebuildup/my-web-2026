import { type Locator, expect, test } from '@playwright/test';

const surfaces = [
	['/', 'home-page'],
	['/portfolio', 'portfolio-list'],
	['/contact', 'contact-page'],
	['/tools', 'tools-index'],
	['/projects/dotfiles', 'projects-dotfiles'],
	['/about', 'about-page'],
] as const;

// The painted content, not just the outside of a padded wrapper.
async function edges(element: Locator) {
	return element.evaluate((el) => {
		const box = el.getBoundingClientRect();
		const style = getComputedStyle(el);
		return [
			Math.round(box.left + Number.parseFloat(style.paddingLeft)),
			Math.round(box.right - Number.parseFloat(style.paddingRight)),
		];
	});
}

for (const width of [390, 768, 834, 1280, 1440]) {
	test(`public pages keep Home's reading column and reaction controls at ${width}px`, async ({
		page,
	}) => {
		test.setTimeout(60_000);
		await page.setViewportSize({ width, height: 900 });
		let home: number[] = [];
		for (const [path, target] of surfaces) {
			await test.step(path, async () => {
				const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
				expect(response?.status()).toBe(200);
				const widget = page.locator('[data-reactions-target]');
				await expect(widget).toHaveCount(1);
				await expect(widget).toHaveAttribute('data-reactions-target', target);
				await page.evaluate(() => document.fonts.ready);
				await expect(page.getByRole('main')).toHaveCount(1);
				if (path === '/') {
					home = await edges(page.locator('#github'));
					const available = await page.evaluate(() => document.documentElement.clientWidth);
					// Tablet widths retain Home's 68px companion corridor (Issue #767).
					const tablet = width >= 768 && width < 1024;
					const gutter = width === 390 ? 16 : tablet ? 24 : 32;
					expect(home[1] - home[0]).toBe(Math.min(800, available - 2 * gutter - (tablet ? 68 : 0)));
				} else {
					// The works heading includes the search form for the wide index.
					// Read the painted elements, independent of their wrapper type.
					const column =
						path === '/portfolio'
							? page.locator('[data-catalogue] > header')
							: page
									.locator('main h1')
									.first()
									.locator('xpath=ancestor::*[@data-container-variant or self::section][1]');
					const heading = await edges(column);
					if (path === '/portfolio') {
						expect(heading).toEqual(await edges(page.locator('[data-portfolio-view="all"]')));
						expect((await edges(page.locator('main h1').first()))[0]).toBe(heading[0]);
					} else {
						expect(heading).toEqual(home);
					}
					expect(
						await edges(page.locator('nav[aria-label="Public"] [data-container-variant]').first()),
					).toEqual(home);
					expect(await edges(page.locator('nav[aria-label="パンくず"] ol'))).toEqual(home);
					const closing = page.locator('[data-page-closing]');
					await expect(closing.locator('[data-reactions-target]')).toHaveCount(1);
					expect(await edges(closing.locator('[data-privacy-notice="compact"]'))).toEqual(home);
					if (path === '/portfolio' || path === '/tools') {
						const gallery =
							path === '/portfolio'
								? page.locator('[data-portfolio-view="all"]')
								: page.locator('main [data-container-variant="wide"]').first();
						const [left, right] = await edges(gallery);
						expect(right - left).toBe(width >= 1280 ? 1024 : home[1] - home[0]);
						expect(left + right).toBe(home[0] + home[1]);
					}
				}
				const box = await widget.boundingBox();
				if (!box) throw new Error(`No reaction controls on ${path}`);
				expect([Math.round(box.x), Math.round(box.x + box.width)]).toEqual(home);
				expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
					width,
				);
			});
		}
	});
}

test('the public header keeps every destination reachable at the tablet boundary and enlarged text', async ({
	page,
}) => {
	await page.goto('/contact', { waitUntil: 'domcontentloaded' });
	const nav = page.getByRole('navigation', { name: 'Public', exact: true });
	const strip = nav.getByTestId('public-nav-desktop');
	for (const [width, size, desktop] of [
		[767, 100, false],
		[768, 100, true],
		[834, 100, true],
		[1280, 100, true],
		[1280, 125, false],
		[1280, 200, false],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await page.evaluate((percent) => {
			document.documentElement.style.fontSize = `${percent}%`;
		}, size);
		await page.evaluate(() => document.fonts.ready);
		await expect(strip).toBeVisible({ visible: desktop });
		await expect(nav.getByRole('button', { name: 'Open menu' })).toBeVisible({ visible: !desktop });
		if (desktop) {
			await expect(strip.getByRole('link')).toHaveCount(6);
			expect(
				await nav
					.locator('a:visible')
					.evaluateAll((links) => links.every((link) => link.scrollWidth <= link.clientWidth + 1)),
			).toBe(true);
			const column = nav.locator('[data-container-variant]').first();
			expect(await column.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			width,
		);
	}
});
