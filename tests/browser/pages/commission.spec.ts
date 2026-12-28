import { expect, test } from '@playwright/test';

/**
 * `/commission` route E2E (Issue #390; status contract per #368 /
 * #369).
 *
 * What this spec pins:
 *   1. the page renders 200 with its canonical heading;
 *   2. the intake status notice is the FIRST content claim — the
 *      commission mode is parked, so 休止中 must be visible and no
 *      request affordance (form, price list, "apply now" CTA) may
 *      exist;
 *   3. the informational sections the 2025 site published (service
 *      groups, request flow, estimate requirements, software) are
 *      present;
 *   4. canonical + Open Graph metadata are the ones the route head
 *      declares.
 */

test.describe('commission — /commission status surface', () => {
	test('renders the canonical heading and the paused status first', async ({ page }) => {
		const res = await page.goto('/commission');
		expect(res?.status()).toBe(200);

		// `PageHero` composes the h1 from `title` + `titleEn`, so the visual
		// separator between them is presentation, not text content (measured:
		// `制作依頼Commission`). Assert the bilingual claim and let the
		// separator live in the stylesheet rather than pinning it here.
		await expect(page.locator('h1')).toHaveText(/^制作依頼\s*\/?\s*Commission$/);

		const status = page.locator('[data-testid="commission-status"]');
		await expect(status).toBeVisible();
		await expect(status).toContainText('現在、制作依頼の受付は休止しています');
	});

	test('exposes no intake affordance: no form, no price, no CTA', async ({ page }) => {
		await page.goto('/commission');
		expect(await page.locator('form').count()).toBe(0);
		expect(await page.locator('input, textarea, select').count()).toBe(0);

		const body = await page.locator('body').innerText();
		// No published price figures (¥ / 円 amounts) and no estimate
		// calculator — pricing stays owner-gated per #369.
		expect(body).not.toMatch(/[¥￥]\s?[\d,]+/);
		expect(body).not.toMatch(/\d+円/);
		expect(body).not.toMatch(/受け付けられ|依頼できる|でお知らせします/);
		await expect(page.locator('body')).toContainText('料金は公開していません');
	});

	test('renders the migrated informational sections', async ({ page }) => {
		await page.goto('/commission');

		const services = page.locator('section[aria-labelledby="commission-services-heading"]');
		await expect(services.getByRole('heading', { name: /制作分野と作例/ })).toBeVisible();
		await expect(services.getByText('現在、新しい制作依頼は受け付けていません。')).toBeVisible();
		await expect(services.getByText('MV 制作', { exact: true })).toBeVisible();
		await expect(services.getByText('Web 開発', { exact: true })).toBeVisible();

		await expect(page.getByRole('heading', { name: /受付再開後の依頼の流れ/ })).toBeVisible();
		await expect(page.getByText('お問い合わせ', { exact: true }).first()).toBeVisible();
		await expect(page.getByText('納品', { exact: true }).first()).toBeVisible();

		await expect(
			page.getByRole('heading', { name: /受付再開後の見積もりに必要な情報/ }),
		).toBeVisible();
		await expect(page.getByText(/希望する納期/)).toBeVisible();

		await expect(page.getByRole('heading', { name: /使用ソフトウェア/ })).toBeVisible();
		await expect(page.getByText('AfterEffects').first()).toBeVisible();

		const closing = page.getByTestId('commission-contact');
		await expect(closing.getByRole('link')).toHaveCount(1);
		await expect(
			closing.getByRole('link', { name: '制作依頼以外のお問い合わせ', exact: true }),
		).toHaveAttribute('href', '/contact');
	});

	test('routes visitors from the paused commission link to the portfolio', async ({ page }) => {
		await page.goto('/contact');
		const commission = page.locator('section[aria-labelledby="contact-elsewhere-heading"]');
		await expect(commission).toContainText('現在、受付を休止しています。');
		await commission.getByRole('link', { name: '制作分野と作例', exact: true }).click();
		await expect(page).toHaveURL(/\/commission$/);
		await expect(page.getByTestId('commission-status')).toContainText(
			'現在、制作依頼の受付は休止しています。',
		);

		const services = page.locator('section[aria-labelledby="commission-services-heading"]');
		await services.getByRole('link', { name: '作品一覧を見る', exact: true }).click();
		await expect(page).toHaveURL(/\/portfolio$/);
	});

	test('emits the contracted canonical and Open Graph metadata', async ({ page }) => {
		await page.goto('/commission');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://rebuildup.dev/commission',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/commission',
		);
		const description =
			'現在、制作依頼の受付は休止しています。Web 開発・アプリケーション開発・映像制作の分野と作例、受付再開後の流れを紹介します。';
		await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
		await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
			'content',
			description,
		);
	});
});
