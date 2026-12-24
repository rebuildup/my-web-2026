import { expect, test } from '@playwright/test';
import { PAGE_CONTENT_SECTIONS } from '../../scripts/prod/smoke-routes.mjs';

/**
 * Deployed Worker smoke.
 *
 * Same checks work for the local `pnpm dev` server and a real
 * Cloudflare Worker deployment. The only difference is the base
 * URL — see playwright.config.ts#use.baseURL. When PLAYWRIGHT_BASE_URL
 * points at the deployed Worker (post-`pnpm deploy`), these tests
 * are the real-resource smoke that #009 requires.
 *
 * The D1 / R2 endpoints return 200/404 respectively; the test asserts
 * the documented status codes and JSON shapes from src/http/hono.ts.
 */
test.describe('deployed Worker smoke', () => {
	test('GET / responds 200 HTML', async ({ request }) => {
		const res = await request.get('/');
		expect(res.status()).toBe(200);
		const body = await res.text();
		expect(body).toContain('my-web-2026');
	});

	test('GET /api/v1/health responds 200 JSON ping', async ({ request }) => {
		const res = await request.get('/api/v1/health');
		expect(res.status()).toBe(200);
		const body = await res.json();
		expect(body.status).toBe('ok');
	});

	test('GET /api/v1/db/ping responds 200 with one=1', async ({ request }) => {
		const res = await request.get('/api/v1/db/ping');
		expect(res.status()).toBe(200);
		const body = await res.json();
		expect(body.one).toBe(1);
	});

	test('GET /api/v1/media/ping responds 404 key_not_found', async ({ request }) => {
		const res = await request.get('/api/v1/media/ping');
		// R2 bucket is reachable but the probe key is intentionally absent.
		expect(res.status()).toBe(404);
		const body = await res.json();
		expect(body.status).toBe('key_not_found');
	});

	test('a plaintext origin does not answer with HSTS (Issue #446)', async ({
		baseURL,
		request,
	}, testInfo) => {
		// `pnpm preview` serves `http://127.0.0.1:3000`, so this suite's
		// default base URL is plaintext. RFC 6797 §7.2 requires a user
		// agent to IGNORE an HSTS header received over insecure transport,
		// so a header here would be inert — and, worse, it would read as
		// "HTTPS is configured here" for a response that proves nothing.
		const origin = baseURL ?? testInfo.project.use.baseURL ?? '';
		test.skip(
			!origin,
			'no base URL is configured, so there is no origin to make a statement about',
		);
		test.skip(
			new URL(origin).protocol !== 'http:',
			'an HTTPS base URL was supplied; the positive case is covered by tests/contract/edge/transport-security.test.ts and the production smoke',
		);
		const res = await request.get('/');
		expect(res.headers()['strict-transport-security']).toBeUndefined();
	});
});

/**
 * Home page composition (Issue #21, compressed by Issue #884;
 * rebuilt by Issue #1474).
 *
 * Verifies the rebuilt surface — hero, works gallery, GitHub profile
 * band, reactions, footer — plus the footer landmark and the single
 * `<h1>` invariant. Skips assertions on exact prose so Japanese /
 * English copy can land in any ticket without breaking this smoke.
 */
test.describe('home page composition', () => {
	test('renders the rebuilt surface sections and the canonical h1', async ({ page }) => {
		await page.goto('/');

		// Single h1 invariant — Issue #1474 made the hero phrase the
		// canonical heading; the platform name lives in the title.
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText('時間を溶かしています🫠');
		await expect(h1).toHaveAccessibleName('時間を溶かしています🫠');

		// Issue #1474 replaced the old labelled-section page with the
		// recovered snapshot: two top-level content sections — the
		// works gallery and the GitHub profile band — each named by a
		// visually-hidden heading so the section contract still holds.
		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(2);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'works-heading');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'github-heading');

		// The works gallery publishes at least one project link —
		// the pinned-first selection is the page's proof band.
		await expect(page.locator('section#works a[href^="/portfolio/"]').first()).toBeVisible();

		// The hero keeps a one-click path to /about and the footer
		// keeps /portfolio reachable; the predecessor domain stays
		// absent.
		await expect(page.locator('header a[href="/about"]')).toHaveCount(1);
		await expect(page.locator('footer a[href="/portfolio"]')).toHaveCount(1);
		await expect(page.locator('a[href*="yusuke-kim.com"]')).toHaveCount(0);

		// Landmarks: banner / main / contentinfo.
		await expect(page.locator('main#main')).toBeVisible();
		await expect(page.locator('footer')).toBeVisible();

		// Skip-to-content link is rendered before <main>.
		await expect(page.locator('a[href="#main"]')).toHaveCount(1);
	});
});
