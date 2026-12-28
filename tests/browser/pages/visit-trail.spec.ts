import { expect, test } from '@playwright/test';

const TRAIL_KEY = 'mw_home_visit_trail_v1';

for (const prior of [null, '["/portfolio"]']) {
	test(`public navigation ${prior === null ? 'does not create' : 'leaves unchanged'} the old visit trail`, async ({
		page,
	}) => {
		await page.addInitScript(
			({ key, value }) => {
				localStorage.setItem('my-web-2026:analytics-consent', 'denied');
				if (location.pathname === '/links' && value !== null) localStorage.setItem(key, value);
			},
			{ key: TRAIL_KEY, value: prior },
		);

		await page.goto('/links');
		await expect(page.getByTestId('analytics-consent-toggle')).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), TRAIL_KEY)).toBe(prior);
		await page.getByRole('main').locator('a[href="/contact"]').click();
		await expect(page).toHaveURL(/\/contact$/);
		await expect(page.getByTestId('analytics-consent-toggle')).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), TRAIL_KEY)).toBe(prior);
		await page.getByRole('link', { name: 'samuido — Home', exact: true }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByTestId('analytics-consent-toggle')).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), TRAIL_KEY)).toBe(prior);
		await expect(page.getByTestId('visit-trail')).toHaveCount(0);
	});
}

test('public pages remain visible when the storage getter throws', async ({ page }) => {
	const message = 'Storage unavailable in this test';
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.addInitScript((errorMessage) => {
		Object.defineProperty(window, 'localStorage', {
			get() {
				throw new DOMException(errorMessage, 'SecurityError');
			},
		});
	}, message);

	for (const path of ['/links', '/contact', '/']) {
		await page.goto(path);
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		await expect(page.getByRole('main')).toBeVisible();
		await expect(page.getByTestId('visit-trail')).toHaveCount(0);
	}
	expect(errors.filter((error) => error.includes(message))).toEqual([]);
});
