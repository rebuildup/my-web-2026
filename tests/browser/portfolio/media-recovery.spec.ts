import { expect, test } from '@playwright/test';

// Exercise the deployed gallery, including the gap before hydration. A
// successful browser request alone cannot prove which work is selectable.
const asset =
	'/media/portfolio/notion/68e61e9cf17c3fcb8ff07619dd26f95fcd11001f81186ad78b298b50637c9c31.png';

for (const width of [390, 1280]) {
	for (const persistent of [false, true]) {
		test(`a ${persistent ? 'persistent' : 'temporary'} cover failure preserves ac-test at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			let requests = 0;
			await page.route(`**${asset}`, async (route) => {
				requests += 1;
				if (persistent || requests === 1) {
					await route.fulfill({ status: 503, headers: { 'cache-control': 'no-store' }, body: '' });
					return;
				}
				await route.fulfill({
					contentType: 'image/svg+xml',
					body: '<svg xmlns="http://www.w3.org/2000/svg" width="37" height="67"><rect width="37" height="67" fill="green"/></svg>',
				});
			});
			await page.goto('/portfolio?q=ac-test', { waitUntil: 'domcontentloaded' });
			const card = page.locator('main [data-portfolio-view] a[href="/portfolio/ac-test"]');
			await expect(card).toContainText('ac-test');
			await card.scrollIntoViewIfNeeded();
			await expect.poll(() => requests).toBe(2);
			if (persistent) {
				await expect(card).toContainText('画像を表示できません');
				await expect(card.locator('img')).toHaveCount(0);
			} else {
				const recovered = card.locator('img');
				await expect(recovered).toHaveAttribute('src', new RegExp(`${asset}$`));
				await expect
					.poll(() => recovered.evaluate((img: HTMLImageElement) => img.naturalWidth))
					.toBe(37);
				await expect(recovered).toHaveCSS('object-fit', 'contain');
			}
			await page.getByTestId('analytics-consent-deny').click();
			expect(requests).toBe(2);
			await card.press('Enter');
			await expect(page).toHaveURL(/\/portfolio\/ac-test$/);
			await expect(page.locator('main h1')).toContainText('ac-test');
		});
	}
}
