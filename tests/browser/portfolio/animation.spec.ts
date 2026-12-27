import { expect, test } from '@playwright/test';

const pairs = [
	['icon-tegaki-anime', '20260408_gif_30ms_103.png', '20260408_gif.gif'],
	['tegaki-anime', 'vlcsnap-2025-07-30-10h28m02s858.png', 'gifanim_m.gif'],
] as const;
for (const [slug, still, animated] of pairs) {
	test(`the visitor starts and stops the matching animation of ${slug}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		const requested: string[] = [];
		await page.route('**/media/portfolio/**', async (route) => {
			requested.push(route.request().url());
			await route.fulfill({
				contentType: 'image/svg+xml',
				body: '<svg xmlns="http://www.w3.org/2000/svg" width="351" height="248" />',
			});
		});
		await page.goto(`/portfolio/${slug}`);
		const start = page.getByRole('button', { name: 'アニメーションを再生' });
		const end = page.getByRole('button', { name: '静止画に戻す' });
		const picture = page.locator('main figure img[src*="/media/portfolio/"]').first();
		await expect(start).toBeVisible();
		expect((await picture.getAttribute('src'))?.endsWith(still)).toBe(true);
		expect(requested.some((s) => s.endsWith(animated))).toBe(false);
		await page.getByTestId('analytics-consent-deny').click();
		await start.press('Enter');
		await expect(end).toBeFocused();
		expect((await picture.getAttribute('src'))?.endsWith(animated)).toBe(true);
		await expect.poll(() => requested.some((s) => s.endsWith(animated))).toBe(true);
		await end.press('Space');
		await expect(start).toBeFocused();
		expect((await picture.getAttribute('src'))?.endsWith(still)).toBe(true);
	});

	test(`a direct visit without scripts keeps the original GIF of ${slug} reachable`, async ({
		browser,
		baseURL,
	}) => {
		const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
		try {
			const page = await context.newPage();
			await page.route('**/media/portfolio/**', (r) => r.abort());
			await page.goto(`/portfolio/${slug}`, { waitUntil: 'domcontentloaded' });
			const link = page.getByRole('link', { name: 'アニメーションを開く（GIF）' });
			await expect(link).toBeVisible();
			expect((await link.getAttribute('href'))?.endsWith(animated)).toBe(true);
		} finally {
			await context.close();
		}
	});
}
