import { type Page, expect, test } from '@playwright/test';

/**
 * Check both ends of the scroll compensation chain in the browser
 * (Issue #1616, SC 2.4.11). On a reading page the sticky bar alone is
 * the obstruction; a focused or linked target must clear it. Neither
 * the bar nor any reserved space exists on Home.
 *
 * Issue #1781 removed the About section index, so the section-spy
 * strip this spec used to measure no longer exists — the contract
 * under test is now the `--public-nav-offset` reservation alone.
 */
async function barHeight(page: Page) {
	return page.evaluate(() => {
		const bar = document.querySelector('nav[aria-label="Public"]');
		return bar ? Math.ceil(bar.getBoundingClientRect().height) : null;
	});
}

async function scrollPadding(page: Page) {
	return page.evaluate(() =>
		Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
	);
}

test.describe('public shell scroll compensation (Issue #1616)', () => {
	test('the document reserves the measured bar height across reflow', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/about', { waitUntil: 'domcontentloaded' });
		await expect(page.getByTestId('public-nav-desktop')).toBeVisible();
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		const desktop = await barHeight(page);
		expect(desktop).toBeGreaterThan(0);
		await expect.poll(() => scrollPadding(page)).toBe(desktop);

		await page.setViewportSize({ width: 390, height: 844 });
		await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
		const mobile = await barHeight(page);
		expect(mobile).toBeGreaterThan(0);
		await expect.poll(() => scrollPadding(page)).toBe(mobile);
		await page.evaluate(() => {
			document.documentElement.style.fontSize = '150%';
		});
		await expect.poll(() => barHeight(page)).toBeGreaterThan(mobile ?? 0);
		const enlarged = await barHeight(page);
		await expect.poll(() => scrollPadding(page)).toBe(enlarged);
	});

	for (const width of [1280, 390]) {
		for (const fragment of ['about-section-experience', 'about-section-skills']) {
			test(`#${fragment} clears the sticky bar on first arrival at ${width}px`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(`/about#${fragment}`, { waitUntil: 'domcontentloaded' });
				await expect(page.getByTestId('analytics-consent')).toBeVisible();
				const target = page.locator(`#${fragment}`);
				await expect(target).toBeFocused();
				await expect(target).toBeInViewport({ ratio: 0.99 });
				await expect
					.poll(() =>
						target.evaluate((heading) => {
							const label = heading.getBoundingClientRect();
							const bar = document
								.querySelector('nav[aria-label="Public"]')
								?.getBoundingClientRect();
							return bar !== undefined && label.top >= bar.bottom - 1;
						}),
					)
					.toBe(true);
			});
		}

		test(`a same-document fragment jump keeps the heading clear of the bar at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/about#about-section-experience', { waitUntil: 'domcontentloaded' });
			await expect(page.getByTestId('analytics-consent')).toBeVisible();
			const target = page.locator('#about-section-skills');
			await page.evaluate(() => {
				location.hash = '#about-section-skills';
			});
			await expect(page).toHaveURL(/#about-section-skills$/);
			await expect(target).toBeInViewport();
			await expect
				.poll(() =>
					target.evaluate((heading) => {
						const label = heading.getBoundingClientRect();
						const bar = document.querySelector('nav[aria-label="Public"]')?.getBoundingClientRect();
						return bar !== undefined && label.top >= bar.bottom - 1;
					}),
				)
				.toBe(true);
			// The reservation tracks the bar, not the fragment: jumping back
			// to the hero keeps the same measured offset.
			await page.evaluate(() => window.scrollTo(0, 0));
			const bar = await barHeight(page);
			await expect.poll(() => scrollPadding(page)).toBe(bar);
			await expect(page.locator('nav[aria-label="パンくず"]')).toHaveCount(0);
			const home = page.getByRole('link', { name: 'samuido — Home', exact: true });
			await expect(home).toBeInViewport();
			await home.click({ trial: true, timeout: 5000 });
		});
	}

	test('Home releases the reserved space after leaving a reading page', async ({ page }) => {
		await page.goto('/about', { waitUntil: 'domcontentloaded' });
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		await page.locator('nav[aria-label="Public"] a[href="/"]').first().click();
		await expect(page).toHaveURL(/\/$/);
		expect(await barHeight(page)).toBeNull();
		await expect.poll(() => scrollPadding(page)).toBe(0);
	});
});
