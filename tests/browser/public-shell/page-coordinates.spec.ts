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

for (const width of [390, 834, 1280, 1440]) {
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
					// 834px retains Home's 68px companion corridor (Issue #767).
					const gutter = width === 390 ? 16 : width === 834 ? 24 : 32;
					expect(home[1] - home[0]).toBe(
						Math.min(800, available - 2 * gutter - (width === 834 ? 68 : 0)),
					);
				} else {
					const column = page
						.locator('main h1')
						.first()
						.locator('xpath=ancestor::*[@data-container-variant or self::section][1]');
					expect(await edges(column)).toEqual(home);
					expect(
						await edges(page.locator('nav[aria-label="Public"] [data-container-variant]').first()),
					).toEqual(home);
					expect(await edges(page.locator('nav[aria-label="パンくず"] ol'))).toEqual(home);
					const closing = page.locator('[data-page-closing]');
					await expect(closing.locator('[data-reactions-target]')).toHaveCount(1);
					expect(await edges(closing.locator('[data-privacy-notice="compact"]'))).toEqual(home);
					if (path === '/portfolio' || path === '/tools') {
						const gallery = page.locator('main [data-container-variant="wide"]').first();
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
