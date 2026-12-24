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

/** The visitor-facing purpose labels the page may print. */
const EXPECTED_PURPOSES = [
	'採用・仕事の相談',
	'技術的な話題・不具合の報告',
	'公開した作品について',
	'制作依頼の窓口',
	'その他の連絡',
] as const;

test.describe('/contact page composition', () => {
	test('renders the canonical hero and section landmarks', async ({ page }) => {
		await page.goto('/contact');

		// Single h1.
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText('連絡');

		// Three sections anchored by aria-labelledby: the entry, the
		// routes, and the two neighbouring routes.
		//
		// Scoped to the page subtree (Issue #664): root-layout chrome
		// such as the GA4 consent panel is a named `<section>` too, and
		// is not a section of this page.
		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(3);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'contact-hero-title');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'contact-routes-heading');
		await expect(sections.nth(2)).toHaveAttribute('aria-labelledby', 'contact-elsewhere-heading');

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

	test('links the two neighbouring routes', async ({ page }) => {
		await page.goto('/contact');
		await expect(page.locator('main a[href="/links"]').first()).toBeVisible();
		await expect(page.locator('main a[href="/commission"]').first()).toBeVisible();
	});

	test('every published channel reaches the page as a whole-tile link', async ({ page }) => {
		await page.goto('/contact');

		const list = page.locator('[data-testid="contact-channels"]');
		const empty = page.locator('[data-testid="contact-empty"]');
		// Wait for hydration so the populated/empty branches are read from
		// one stabilised DOM state instead of two independent count() calls
		// (Issue #220).
		await expect(list.or(empty)).toBeVisible();
		const populated = (await list.count()) > 0;
		const emptyRendered = (await empty.count()) > 0;
		expect(populated && emptyRendered).toBe(false);

		// A red here means the shipped file publishes nothing, which is a
		// record problem (src/contact/channels.json#active), not a stale
		// date — there is no date in the model any more.
		expect(populated, 'no channel reached the public /contact page').toBe(true);
		expect(emptyRendered).toBe(false);

		const tiles = list.locator('li[data-channel-id]');
		const count = await tiles.count();
		expect(count).toBeGreaterThan(0);

		for (let i = 0; i < count; i++) {
			const tile = tiles.nth(i);
			const id = await tile.getAttribute('data-channel-id');
			expect(id).toBeTruthy();

			// Purpose — one of the canonical labels.
			const tileText = await tile.innerText();
			const matchedPurpose = EXPECTED_PURPOSES.some((purpose) => tileText.includes(purpose));
			expect(matchedPurpose, `tile ${id} must state its purpose`).toBe(true);

			// The whole tile is the link, and it names what it opens.
			const link = tile.locator('a[data-testid="contact-channel-link"]');
			await expect(link).toHaveCount(1);
			const href = await link.getAttribute('href');
			expect(href).toMatch(/^https:\/\//);
			await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(link).toHaveAttribute('target', '_blank');

			// No repository as a personal contact route (owner decision
			// 2026-12-24).
			expect(href, `tile ${id} points at a repository`).not.toMatch(/github\.com/);
		}

		// How many routes: the owner publishes a handful, so the page is
		// one screen of tiles, not a directory.
		expect(count).toBeLessThanOrEqual(6);
	});
});

test.describe('home -> /contact CTA', () => {
	test('home page links to /contact', async ({ page }) => {
		await page.goto('/');
		const link = page.locator('header a[href="/contact"]');
		await expect(link).toBeVisible();
		// Click-through — actually navigate to /contact.
		await link.click();
		await expect(page).toHaveURL(/\/contact$/);
		await expect(page.locator('h1')).toHaveText('連絡');
	});
});
