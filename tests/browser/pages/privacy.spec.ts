import { expect, test } from '@playwright/test';

/**
 * `/privacy` — the dedicated data-lifecycle notice surface (Issue #1490,
 * parent #1486).
 *
 * What this spec pins:
 *   - the route renders 200 and serves the published notice projection;
 *   - the canonical URL and the document title are the published
 *     contract;
 *   - the Home footer carries the short link that points at
 *     `/privacy` (Issue #1781 dropped the `#data-notice` deep link
 *     with the rest of the closing band).
 */

const CANONICAL = 'https://rebuildup.dev/privacy';

test.describe('/privacy — data and retention notice (#1490)', () => {
	test('renders the published notice with canonical metadata', async ({ page }) => {
		const response = await page.goto('/privacy');
		expect(response?.status()).toBe(200);

		await expect(page).toHaveTitle('Data and retention — rebuildup.dev');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL);

		const notice = page.locator('details#data-notice');
		await expect(notice).toBeVisible();
		// The notice is one outer `details` whose body lists a nested
		// `details` per store, so the heading summary is the direct child.
		await expect(notice.locator('> summary')).toContainText('データと保持期間');
	});

	test('a failed withdrawal write does not resurrect a removable grant on reload', async ({
		page,
	}) => {
		await page.goto('/privacy');
		await page.getByTestId('analytics-consent-grant').click();
		const toggle = page.getByTestId('analytics-consent-toggle');
		await expect(toggle).toContainText('有効');
		await page.evaluate(() => {
			const set = Storage.prototype.setItem;
			Storage.prototype.setItem = function (key, value) {
				if (key === 'my-web-2026:analytics-consent') {
					throw new DOMException('Full', 'QuotaExceededError');
				}
				set.call(this, key, value);
			};
		});
		await toggle.click();
		await page.getByTestId('analytics-consent-deny').click();
		await expect(page.getByTestId('analytics-consent-status')).toContainText('計測を停止');
		await page.reload();
		await expect(page.getByTestId('analytics-consent-grant')).toBeVisible();
		await expect(toggle).toHaveCount(0);
	});

	test('home footer links to the dedicated notice', async ({ page }) => {
		const response = await page.goto('/');
		expect(response?.status()).toBe(200);

		const link = page.locator('footer a[href="/privacy"]');
		await expect(link).toBeVisible();
		await expect(link).toContainText('プライバシー');
	});
});
