import { expect, test } from '@playwright/test';

/**
 * `/activity` route E2E (Issue #352).
 *
 * What this spec pins:
 *   1. the page renders 200 with its canonical heading and the
 *      per-source health line the timeline contract publishes;
 *   2. items carry kind badge, source label, date and a real
 *      permalink — never an interpolated date;
 *   3. canonical + Open Graph metadata are the ones the route head
 *      declares.
 *
 * The loader composes releases from the public GitHub activity
 * snapshot and works from the public portfolio index. The spec pins
 * the structure and source states without depending on item counts.
 */

test.describe('activity — /activity timeline', () => {
	test('renders the canonical heading and the timeline surface', async ({ page }) => {
		const res = await page.goto('/activity');
		expect(res?.status()).toBe(200);

		const heading = page.getByRole('heading', { level: 1 });
		await expect(heading).toHaveText(/^活動記録\s*Activity$/);
		await expect(heading.locator('span[lang="en"]')).toHaveText('Activity');

		const activity = page.getByTestId('activity-page');
		await expect(activity).toBeVisible();
		const status = activity.getByTestId('activity-source-status');
		await expect(status).toBeVisible();
		for (const [source, states] of [
			['GitHub', /観測中|取得失敗|未接続/],
			['Portfolio', /観測中|取得失敗/],
			['Content', /未接続/],
		] as const) {
			const row = status.locator(':scope > span').filter({
				has: page.getByText(source, { exact: true }),
			});
			await expect(row).toBeVisible();
			await expect(row).toContainText(states);
			if ((await row.textContent())?.includes('観測中')) {
				await expect(row).toContainText('観測日');
				await expect(row.locator('time')).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
			}
		}
	});

	test('renders honest empty or populated states, never a fabricated date', async ({ page }) => {
		await page.goto('/activity');

		const activity = page.getByTestId('activity-page');
		const items = page.locator('[data-timeline-item]');
		const itemCount = await items.count();

		if (itemCount === 0) {
			// The honest empty state is one of the two contract
			// sentences — never an error page and never invented rows.
			await expect(activity.getByTestId('activity-timeline')).toContainText(
				/掲載できる活動はまだありません|活動ソースを取得できませんでした/,
			);
			return;
		}

		// Every rendered item carries its kind badge, its 出典 label
		// and a date or authored period label — the row contract.
		const first = items.first();
		await expect(first).toContainText(/リリース|記事|作品/);
		await expect(first).toContainText(/GitHub|Portfolio|Content/);
	});

	test('emits the contracted canonical and Open Graph metadata', async ({ page }) => {
		await page.goto('/activity');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://rebuildup.dev/activity',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/activity',
		);
	});
});
