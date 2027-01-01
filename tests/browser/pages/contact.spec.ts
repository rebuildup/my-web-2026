import { expect, test } from '@playwright/test';
import { PAGE_CONTENT_SECTIONS } from '../../../scripts/prod/smoke-routes.mjs';

/**
 * `/contact` route E2E (Issue #103, rebuilt by Issue #1558).
 *
 * Two scopes:
 *
 *   1. Composition — one `h1`, the page's three named sections, a
 *      `main` landmark and the skip link.
 *   2. Route contract — every published channel reaches the page as a
 *      whole-tile external link carrying a purpose and a handle, and
 *      the page carries none of the verification-ledger vocabulary the
 *      owner retired (no 「検証」, no relative day count, no
 *      「re-verified」).
 *
 * The channel data layer is `src/contact/channels.json` (repo-
 * controlled). The local webServer and the production origin both read
 * the same file, so the contract holds in both modes. This spec seeds no
 * state.
 *
 * Local D1 / R2 / Channels are not required for this spec to run.
 */

// Owner-published accounts checked independently of the channel configuration.
// The profile may require login. No private messaging path is asserted here.
const PROFILES = [
	['x-tech', '@361do_sleep', 'https://x.com/361do_sleep', '開発・技術'],
	['x-design', '@361do_design', 'https://x.com/361do_design', '映像・デザイン'],
] as const;

test.describe('/contact page composition', () => {
	test('renders the canonical hero and section landmarks', async ({ page }) => {
		await page.goto('/contact');

		// Single h1.
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText('お問い合わせ');

		await expect(page).toHaveTitle('お問い合わせ / Contact — rebuildup.dev');
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
			'content',
			await page.title(),
		);
		await expect(page.locator('nav[aria-label="パンくず"]')).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'samuido — Home' })).toBeVisible();
		await expect(page.locator('main a[href="/links"]')).toHaveText('その他の活動先');
		// Issue #1781 — /commission is unpublished this release, so the
		// page must not link a visitor to its 404.
		await expect(page.locator('main a[href="/commission"]')).toHaveCount(0);

		// Two sections anchored by aria-labelledby: the entry and the
		// routes.
		//
		// Scoped to the page subtree (Issue #664): root-layout chrome
		// such as the GA4 consent panel is a named `<section>` too, and
		// is not a section of this page.
		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(2);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'contact-hero-title');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'contact-routes-heading');

		// Skip-to-content + main landmark.
		await expect(page.locator('a[href="#main"]')).toHaveCount(1);
		await expect(page.locator('main#main')).toBeVisible();
	});

	test('does NOT expose pricing / commission / shop affordance or a form', async ({ page }) => {
		await page.goto('/contact');
		const body = await page.locator('body').innerText();
		expect(body).not.toMatch(/料金|price|pricing|commission fee|shop/i);
		expect(await page.locator('form').count()).toBe(0);
	});

	test('carries none of the retired verification vocabulary', async ({ page }) => {
		await page.goto('/contact');
		const body = await page.locator('body').innerText();
		for (const retired of ['verified', '検証', 're-verified', '要再検証']) {
			expect(body, `/contact still prints ${retired}`).not.toContain(retired);
		}
		expect(body).not.toMatch(/\d+\s*日前/);
	});

	test('keeps the purpose, handle and destination together when text doubles at 320px', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 900 });
		await page.goto('/contact');
		await page.evaluate(async () => {
			document.documentElement.style.fontSize = '200%';
			await document.fonts.ready;
		});
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			320,
		);
		for (const [id, handle, url, purpose] of PROFILES) {
			const tile = page.locator(`[data-channel-id="${id}"] a`);
			await expect(tile).toHaveText(purpose + handle);
			await expect(tile).toHaveAttribute('href', url);
			const fits = await tile.evaluate((link) => {
				const bounds = link.getBoundingClientRect();
				const contents = document.createRange();
				contents.selectNodeContents(link);
				return (
					bounds.left >= 0 &&
					bounds.right <= innerWidth &&
					Array.from(contents.getClientRects()).every(
						(box) => box.left >= bounds.left && box.right <= bounds.right,
					)
				);
			});
			expect(fits).toBe(true);
		}
	});

	test('links the directory route and no withheld route', async ({ page }) => {
		await page.goto('/contact');
		const nav = page.getByRole('navigation', { name: 'Public', exact: true });
		const menu = nav.getByRole('button', { name: 'Open menu' });
		if (await menu.isVisible()) await menu.click();
		await expect(nav.locator('a[href="/links"]:visible')).toBeVisible();
		await expect(page.locator('main a[href="/commission"]')).toHaveCount(0);
	});

	test('shows only the correct profile for each purpose, with no implied private intake', async ({
		page,
	}) => {
		const result = await page.goto('/contact');
		const html = await result?.text();
		expect(html).toBeTruthy();
		expect(html).not.toMatch(
			/x\.com\/samuido|verifiedDaysAgo|unverifiableCount|verified_at|channels\.json|re-verified|re-verification|x-samuido/,
		);
		const main = page.locator('main#main');
		const list = main.getByTestId('contact-channels');
		await expect(list).toBeVisible();
		await expect(main.getByTestId('contact-empty')).toHaveCount(0);
		await expect(main.getByTestId('contact-channel-link')).toHaveCount(PROFILES.length);
		await expect(main.locator('a[href^="https://"]')).toHaveCount(PROFILES.length);
		await expect(main).toContainText('公開の返信');
		await expect(main).toContainText('個人情報');
		await expect(
			main.locator('a[href*="/intent/"], a[href*="/messages/"], a[href^="mailto:"]'),
		).toHaveCount(0);
		await expect(main).not.toContainText(/採用|その他の連絡|見積もり|返信は各アカウント|DMで/);
		for (const [id, handle, url, purpose] of PROFILES) {
			const anchor = list.locator(`[data-channel-id="${id}"] a`);
			await expect(anchor).toHaveCount(1);
			await expect(anchor).toHaveText(purpose + handle);
			await expect(anchor).toHaveAccessibleName(new RegExp(`${purpose}.*${handle}`));
			await expect(anchor).toHaveAttribute('href', url);
			await expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(anchor).toHaveAttribute('target', '_blank');
			await expect(anchor.locator('svg path').first()).toHaveAttribute('d', /\S+/);
		}
		const nav = page.getByRole('navigation', { name: 'Public', exact: true });
		const menu = nav.getByRole('button', { name: 'Open menu' });
		if (await menu.isVisible()) await menu.click();
		await nav.locator('a[href="/links"]:visible').click();
		await expect(page).toHaveURL(/\/links$/);
		for (const [, , url, purpose] of PROFILES) {
			// /links rows carry the account title ("X（開発・技術）"), not the
			// bare handle — the slimmed row grammar dropped the handle line.
			await expect(page.locator(`main a[href="${url}"]`)).toContainText(purpose);
		}
		await expect(page.locator('main a[href="/contact"]')).toHaveCount(0);
		if (await menu.isVisible()) await menu.click();
		await nav.locator('a[href="/contact"]:visible').click();
		await expect(page).toHaveURL(/\/contact$/);
		await expect(list).toBeVisible();
		await expect(main.locator('a[href="/commission"]')).toHaveCount(0);
	});
});

test.describe('home -> /contact CTA', () => {
	test('home page links to /contact', async ({ page }) => {
		await page.goto('/');
		const link = page.locator('header').getByRole('link', { name: 'お問い合わせ', exact: true });
		await expect(link).toHaveAttribute('href', '/contact');
		await expect(link).toBeVisible();
		// Click-through — actually navigate to /contact.
		await link.click();
		await expect(page).toHaveURL(/\/contact$/);
		await expect(page.locator('h1')).toHaveText('お問い合わせ');
	});
});
