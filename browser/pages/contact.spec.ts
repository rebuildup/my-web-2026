import { expect, test } from '@playwright/test';
import { PAGE_CONTENT_SECTIONS } from '../../scripts/prod/smoke-routes.mjs';

/**
 * `/contact` route E2E (Issue #103).
 *
 * Two scopes:
 *
 *   1. Smoke — page loads, hero h1 + canonical section heading
 *      + channel list (or empty-state) render correctly.
 *   2. Channel-list contract — each rendered channel row carries
 *      label / purpose / verified-relative label / external link.
 *      No row may omit the purpose field; this enforces the
 *      "用途を明示" requirement from the Issue scope.
 *
 * The channel data layer is `src/contact/channels.json` (repo-
 * controlled). The local webServer / production origin both read
 * the same JSON, so the contract holds in both modes. This spec
 * does NOT seed any state — it relies on whatever the bundled
 * channels.json produces after the display-validity gate (Issue
 * #833: audit-due channels stay listed; only inactive or
 * unverifiable records are excluded).
 *
 * Local D1 / R2 / Channels are not required for this spec to run.
 */

const EXPECTED_PURPOSES = [
	'採用のお問い合わせ',
	'技術的な議論',
	'配布・公開について',
	'制作依頼の受け付け',
	'その他',
] as const;

test.describe('/contact page composition', () => {
	test('renders the canonical hero and section landmarks', async ({ page }) => {
		await page.goto('/contact');

		// Single h1.
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText('Contact');

		// Three sections anchored by aria-labelledby.
		//
		// Scoped to the page subtree (Issue #664): root-layout chrome
		// such as the GA4 consent panel is a named `<section>` too, and
		// is not a section of this page.
		//
		// Design-fix round (Issue #1266): the correspondence guidance
		// consolidated into the channels sheet and the 「依頼・訂正の
		// 手紙」 postcard became the page's secondary guidance — a
		// third, deliberate section. Round 12 put the pre-write checks
		// BEFORE the listing record so the contact → checks gaze is
		// continuous and the record reads as the subordinate field.
		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(3);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'contact-hero-title');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'contact-postcard-heading');
		await expect(sections.nth(2)).toHaveAttribute('aria-labelledby', 'channels-heading');

		// Skip-to-content + main landmark.
		await expect(page.locator('a[href="#main"]')).toHaveCount(1);
		await expect(page.locator('main#main')).toBeVisible();
	});

	test('does NOT expose pricing / commission / shop affordance', async ({ page }) => {
		await page.goto('/contact');
		// The decision doc and Issue #103 explicitly drop these.
		// We assert their absence in the page text.
		const body = await page.locator('body').innerText();
		expect(body).not.toMatch(/料金|price|pricing|commission fee|shop/i);
		// Contact form input is out of scope.
		expect(await page.locator('form').count()).toBe(0);
	});

	test('channel list honors the verified_at + active gate (fail-closed)', async ({ page }) => {
		await page.goto('/contact');

		// Either a populated list or the explicit empty-state.
		const list = page.locator('[data-testid="contact-channels"]');
		const empty = page.locator('[data-testid="contact-empty"]');
		// Wait for hydration so the populated/empty branches are read
		// from one stabilised DOM state instead of two independent
		// count() calls (Issue #220).
		await expect(list.or(empty)).toBeVisible();
		const populated = (await list.count()) > 0;
		const emptyRendered = (await empty.count()) > 0;
		expect(populated || emptyRendered).toBe(true);
		expect(populated && emptyRendered).toBe(false);

		// Issue #832 — the shipped channel list must actually reach the
		// public page. Before this assertion the spec returned early on the
		// empty branch, so every channel being filtered out passed CI
		// while /contact rendered nothing. Issue #833 narrowed what
		// "filtered out" means: audit-due channels now STAY listed with a
		// re-verification note, so a red here means every active channel
		// is inactive or unverifiable — a record problem, not a stale
		// date. A red here means the release needs its channels
		// re-verified, not that this assertion is too strict.
		expect(
			populated,
			'no channel reached the public /contact page: every active channel is unverifiable (src/contact/channels.json#verified_at)',
		).toBe(true);
		expect(emptyRendered).toBe(false);

		// Every channel row carries label / labelEn / purpose / url / verified.
		const rows = list.locator('li[data-channel-id]');
		const count = await rows.count();
		expect(count).toBeGreaterThan(0);

		for (let i = 0; i < count; i++) {
			const row = rows.nth(i);
			const id = await row.getAttribute('data-channel-id');
			expect(id).toBeTruthy();
			// Purpose label — must be one of the canonical purposes.
			const rowText = await row.innerText();
			const matchedPurpose = EXPECTED_PURPOSES.some((p) => rowText.includes(p));
			expect(matchedPurpose, `row ${id} must expose a purpose label`).toBe(true);
			// External link with safe rel attrs.
			const link = row.locator('a[data-testid="contact-channel-link"]');
			await expect(link).toHaveCount(1);
			const href = await link.getAttribute('href');
			expect(href).toMatch(/^https:\/\//);
			await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(link).toHaveAttribute('target', '_blank');
			// Verified-relative label.
			expect(rowText).toMatch(/verified|検証/);
		}
	});
});

test.describe('home -> /contact CTA', () => {
	test('home page links to /contact', async ({ page }) => {
		await page.goto('/');
		const link = page.locator('a[data-testid="home-contact-link"][href="/contact"]');
		await expect(link).toBeVisible();
		// Click-through — actually navigate to /contact.
		await link.click();
		await expect(page).toHaveURL(/\/contact$/);
		await expect(page.locator('h1')).toHaveText('Contact');
	});
});
