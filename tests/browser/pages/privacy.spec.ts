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

		const notice = page.locator('#data-notice');
		await expect(notice).toBeVisible();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('データと保持期間');
		await expect(notice.locator('details details')).toHaveCount(0);
		await expect(notice.locator('a[href^="#lifecycle-"]')).toHaveCount(0);
	});

	test('one keyboard action reveals retention from the notice link', async ({ page }) => {
		await page.goto('/privacy#data-notice');
		const item = page.locator('#lifecycle-analytics-events');
		await expect(item.getByRole('heading', { level: 3 })).toBeVisible();
		await item.locator('summary').focus();
		await page.keyboard.press('Enter');
		await expect(item).toHaveAttribute('open', '');
		await expect(item).toContainText('保持期間:');
		await expect(item.getByText('保持期間:', { exact: true })).toBeVisible();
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
