import { expect, test } from '@playwright/test';
import { isLocalOrigin } from '../../scripts/_local/origin.mjs';

/**
 * Issue #1489 — the restored PageReactions widget on the five public
 * surfaces that carry it.
 *
 * The mutation case exercises the real write path: the preview
 * bootstrap (`scripts/tasks/bootstrap.mjs`) provisions a synthetic
 * scoped consumer key against the migrated local D1, so the run is
 * fully local — no production data or credential is involved. The
 * `page.route` guard below additionally refuses every non-local
 * request so the spec cannot drift onto a deployed origin.
 */

const REACTION_SURFACES = [
	['/', 'home-page'],
	['/about', 'about-page'],
	['/contact', 'contact-page'],
	['/portfolio', 'portfolio-list'],
	['/tools', 'tools-index'],
] as const;

test.describe('reaction surfaces', () => {
	for (const [path, target] of REACTION_SURFACES) {
		for (const width of [390, 1280]) {
			test(`${path} mounts exactly one ${target} widget with share + notice @${width}`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path, { waitUntil: 'domcontentloaded' });
				expect(isLocalOrigin(page.url())).toBe(true);

				const card = page.locator('[data-reactions-target]');
				await expect(card).toHaveCount(1);
				await expect(card).toHaveAttribute('data-reactions-target', target);

				// Share controls appear once `thisPage` resolves at hydration;
				// before that the row is `aria-hidden` by design.
				await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible();
				await expect(card.getByRole('link', { name: 'Facebookで共有' })).toBeVisible();
				await expect(card.getByRole('link', { name: 'LINEで共有' })).toBeVisible();
				await expect(card.getByRole('button', { name: 'リンクをコピー' })).toBeVisible();

				// The widget's own storage note is present on every surface.
				await expect(
					card.getByRole('button', { name: 'リアクションの記録について' }),
				).toBeVisible();

				const notice = page.locator('[data-privacy-notice="compact"]');
				if (path === '/') {
					// Home carries the full privacy strip elsewhere on the page;
					// a second compact notice next to the card is intentionally
					// not repeated.
					await expect(notice).toHaveCount(0);
				} else {
					await expect(notice).toHaveCount(1);
					await expect(notice.getByRole('link').first()).toHaveAttribute(
						'href',
						'/privacy#data-notice',
					);
				}
			});
		}
	}
});

test.describe('reaction mutation', () => {
	test('add a reaction, it persists across reload, pressing the chip cancels it', async ({
		page,
		context,
	}) => {
		// Everything this spec does is local: refuse any request that
		// would leave the loopback origin before navigating at all.
		await page.route('**/*', (route) =>
			isLocalOrigin(route.request().url()) ? route.continue() : route.abort(),
		);
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		expect(isLocalOrigin(page.url())).toBe(true);

		// No identity exists before the first write: the actor cookie is
		// minted by the mutation, not by the page load, and it is the ONLY
		// cookie the reactions flow is allowed to introduce.
		const cookiesBefore = await context.cookies();
		expect(
			cookiesBefore.find((cookie) => cookie.name === 'mw_actor_id'),
			'mw_actor_id must not exist before the first mutation',
		).toBeUndefined();
		const otherCookieNames = cookiesBefore.map((cookie) => cookie.name);

		const card = page.locator('[data-reactions-target="home-page"]');
		const trigger = page.getByTestId('home-reactions-open-picker');
		await trigger.waitFor({ state: 'visible', timeout: 15_000 });
		// The keyed local server must offer an ENABLED picker; an
		// unavailable widget surfaces the documented message instead.
		await expect(page.getByText('現在、リアクションを利用できません。')).toHaveCount(0);

		// The share row only becomes ready once hydration binds the page
		// address, so a visible share anchor proves the widget's handlers
		// — including the trigger's — are attached. Clicking before that
		// point is swallowed silently.
		await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible({ timeout: 20_000 });
		await trigger.click();

		// The picker content is a lazily loaded chunk inside the dialog.
		const emojiSelector = 'dialog[aria-label="Add a reaction"] [data-unified]';
		await page.waitForSelector(emojiSelector, { timeout: 15_000 });

		await page.locator(emojiSelector).first().click();
		const pressed = card.locator('[aria-pressed="true"]');
		await expect(pressed).toHaveCount(1, { timeout: 20_000 });
		// The absolute count depends on rows left in the shared local D1
		// by earlier runs — assert only that our own add is visible.
		await expect(pressed.first()).toHaveAttribute('aria-label', /[1-9]\d*件/);

		// The first anonymous mutation issues `mw_actor_id` — an opaque
		// HttpOnly identity cookie distinct from the analytics consent
		// storage. It must be the ONLY new cookie.
		const cookiesAfter = await context.cookies();
		const actorCookie = cookiesAfter.find((cookie) => cookie.name === 'mw_actor_id');
		expect(actorCookie, 'expected `mw_actor_id` after the first add').toBeDefined();
		expect(actorCookie?.httpOnly, 'the actor cookie must be HttpOnly').toBe(true);
		expect(actorCookie?.sameSite, 'the actor cookie must be SameSite=Lax').toBe('Lax');
		expect(
			cookiesAfter.filter((cookie) => cookie.name !== 'mw_actor_id').map((c) => c.name),
			'no other cookie may be introduced by the reaction flow (no analytics change)',
		).toEqual(otherCookieNames);

		// The stored row survives a full reload; the same actor cookie
		// identifies the visitor — it is not re-minted.
		await page.reload({ waitUntil: 'domcontentloaded' });
		expect(isLocalOrigin(page.url())).toBe(true);
		await expect(card.locator('[aria-pressed="true"]')).toHaveCount(1, { timeout: 20_000 });
		const cookiesReloaded = await context.cookies();
		expect(
			cookiesReloaded.find((cookie) => cookie.name === 'mw_actor_id')?.value,
			'the actor cookie must be the same after reload',
		).toBe(actorCookie?.value);

		await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible();
		await pressed.click();
		await expect(card.locator('[aria-pressed="true"]')).toHaveCount(0, { timeout: 20_000 });
		await page.reload();
		await expect(trigger).toBeVisible();
		await expect(pressed).toHaveCount(0);
		const cookiesFinal = await context.cookies();
		expect(
			cookiesFinal.find((cookie) => cookie.name === 'mw_actor_id')?.value,
			'cancelling must not rotate or drop the actor cookie',
		).toBe(actorCookie?.value);
		expect(
			cookiesFinal.filter((cookie) => cookie.name !== 'mw_actor_id').map((c) => c.name),
		).toEqual(otherCookieNames);
	});
});
