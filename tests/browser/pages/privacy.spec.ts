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
		const items = notice.locator('details[data-lifecycle-id]');
		expect(await items.count()).toBeGreaterThan(0);
		await expect(notice.locator('details[data-lifecycle-language="en"]')).toHaveCount(
			await items.count(),
		);
		await expect(
			notice.locator('details[data-lifecycle-id] details[data-lifecycle-id]'),
		).toHaveCount(0);
		await expect(notice.locator('a[href="#lifecycle-reaction-rows"]')).toHaveCount(1);
	});

	test('deep links open the requested storage entries', async ({ page }) => {
		await page.goto('/privacy#lifecycle-actor-cookie');
		await expect(page.locator('#lifecycle-actor-cookie')).toHaveAttribute('open', '');
		await expect(page.locator('#lifecycle-reaction-rows')).toHaveAttribute('open', '');
		await expect(page.locator('#lifecycle-analytics-events')).not.toHaveAttribute('open');
		await page.locator('#lifecycle-actor-cookie a[href="#lifecycle-reaction-rows"]').click();
		await expect(page).toHaveURL(/#lifecycle-reaction-rows$/);
	});

	test('analytics detail links directly to its lifecycle without choosing consent', async ({
		page,
	}) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'アクセス解析について' }).click();
		const dialog = page.getByRole('dialog', { name: 'アクセス解析について' });
		const link = dialog.getByRole('link', { name: '解析データと保持期間の詳細' });
		await expect(link).toHaveAttribute('href', '/privacy#lifecycle-analytics-events');
		await link.click();
		await expect(page).toHaveURL(/\/privacy#lifecycle-analytics-events$/);
		await expect(page.locator('#lifecycle-analytics-events')).toHaveAttribute('open', '');
		expect(
			await page.evaluate(() => localStorage.getItem('my-web-2026:analytics-consent')),
		).toBeNull();
	});

	test('one keyboard action reveals retention from the notice link', async ({ page }) => {
		await page.goto('/privacy#data-notice');
		const item = page.locator('#lifecycle-analytics-events');
		await expect(item.getByRole('heading', { level: 3 })).toBeVisible();
		await item.locator(':scope > summary').focus();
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
		await expect(toggle).toBeVisible();
		await toggle.click();
		await expect(page.getByTestId('analytics-consent')).toContainText('アクセス解析は有効です。');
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
