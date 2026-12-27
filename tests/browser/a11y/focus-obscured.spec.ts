import { type Page, expect, test } from '@playwright/test';

/**
 * Check both ends of the scroll compensation chain in the browser
 * (Issue #1616, SC 2.4.11). At the top of About the bar alone is
 * sticky. Once the section index appears, a focused or linked target
 * must clear both surfaces. Neither occupies any space on Home.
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
		for (const arrival of ['direct', 'introduction']) {
			test(`an About section from ${arrival} clears both bars on first arrival at ${width}px`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 900 });
				const fragment = '#about-section-career';
				await page.goto(arrival === 'direct' ? `/about${fragment}` : '/about', {
					waitUntil: 'domcontentloaded',
				});
				await expect(page.getByTestId('analytics-consent')).toBeVisible();
				if (arrival === 'introduction') {
					await expect(page.locator('[data-section-spy]')).toBeHidden();
					await page.locator(`main a[href="${fragment}"]`).first().press('Enter');
				}
				const target = page.locator(fragment);
				const strip = page.locator('[data-section-spy="visible"]');
				await expect(strip).toBeVisible();
				await expect(target).toBeFocused();
				await expect(target).toBeInViewport({ ratio: 0.99 });
				await expect
					.poll(() =>
						target.evaluate((heading) => {
							const label = heading.getBoundingClientRect();
							const top = document
								.querySelector('[data-section-spy]')
								?.getBoundingClientRect().bottom;
							return top !== undefined && label.top >= top - 1;
						}),
					)
					.toBe(true);
			});
		}

		for (const [fragment, id] of [
			['about-section-works', 'about-section-experience'],
			['about-works', 'about-section-experience'],
			['about-section-record', 'about-section-career'],
			['about-record', 'about-section-career'],
			['about-skills', 'about-section-skills'],
		]) {
			test(`legacy #${fragment} exposes the requested heading at ${width}px`, async ({ page }) => {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(`/about#${fragment}`, { waitUntil: 'domcontentloaded' });
				await expect(page.getByTestId('analytics-consent')).toBeVisible();
				await expect(page.locator('[data-section-spy="visible"]')).toBeVisible();
				const heading = page.locator(`h2#${id}`);
				await expect(heading).toBeInViewport({ ratio: 0.99 });
				await expect
					.poll(() =>
						heading.evaluate((el) => {
							const bar = document.querySelector('[data-section-spy="visible"]');
							if (!bar) return false;
							const rect = el.getBoundingClientRect();
							return (
								rect.top >= bar.getBoundingClientRect().bottom - 1 &&
								el.contains(document.elementFromPoint(rect.left + 10, rect.top + rect.height / 2))
							);
						}),
					)
					.toBe(true);
			});
		}

		test(`a section link clears the bar and section index at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/about', { waitUntil: 'domcontentloaded' });
			await expect(page.getByTestId('analytics-consent')).toBeVisible();
			const target = page.locator('#about-section-career');
			await target.evaluate((heading) => {
				window.scrollBy(0, heading.getBoundingClientRect().top - innerHeight * 0.375);
			});
			const index = page.locator('[data-section-spy="visible"]');
			await expect(index).toBeVisible();
			const edge = await index.evaluate((strip) => Math.ceil(strip.getBoundingClientRect().bottom));
			await expect.poll(() => scrollPadding(page)).toBe(edge);
			await index.locator('a[href="#about-section-career"]').press('Enter');
			await expect(page).toHaveURL(/#about-section-career$/);
			await expect
				.poll(() => target.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
				.toBeGreaterThanOrEqual(edge - 1);
			await expect(target).toBeInViewport();
			// A jump back to the hero can skip every heading. The section
			// index must release both the breadcrumbs and its reserved space.
			await page.evaluate(() => window.scrollTo(0, 0));
			await expect(index).toBeHidden();
			const bar = await barHeight(page);
			await expect.poll(() => scrollPadding(page)).toBe(bar);
			const home = page.locator('nav[aria-label="パンくず"] a').first();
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
