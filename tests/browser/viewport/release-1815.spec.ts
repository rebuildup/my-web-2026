import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
	test(`release review at ${width}`, async ({ page }) => {
		page.setDefaultTimeout(10000);
		const height = width === 390 ? 844 : 900;
		await page.setViewportSize({ width, height });
		const shot = async (name: string) => {
			await page.evaluate(() => document.fonts.ready.then(() => undefined));
			await page.screenshot({
				path: `.tmp/viewport-screenshots/release-${width}-${name}.png`,
				animations: 'disabled',
			});
		};
		await page.goto('/tools');
		await page.getByTestId('analytics-consent-deny').click();
		const link = page.locator('a[href="/tools/text-counter"]');
		await expect(link.getByText('日本語の単語数は概算です。')).toBeInViewport();
		await shot('tools');
		await link.press('Enter');
		const frame = page.locator('iframe[title="Text Counter Tool"]');
		await expect(frame).toBeVisible();
		expect(await frame.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
		await frame.contentFrame().locator('textarea').fill('ABC 12\n\n日本');
		const row = frame
			.contentFrame()
			.getByRole('row')
			.filter({ hasText: /Byte Size \(UTF-8\)\s*14 B$/ });
		await row.scrollIntoViewIfNeeded();
		await shot('counter');
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		const trigger = page.getByTestId('home-reactions-open-picker');
		const card = page.locator('[data-reactions-target="home-page"]');
		await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible();
		await trigger.click();
		await page.locator('dialog[aria-label="Add a reaction"] [data-unified]').first().click();
		const dialog = page.getByRole('dialog', { name: 'リアクションを追加しますか？' });
		await expect(dialog).toBeVisible();
		await shot('confirm');
		await dialog.getByText('やめる').click();
		await expect(trigger).toBeFocused();
	});
}
