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

for (const width of [320, 390, 820, 1280])
	test(`reaction note stays beside the final control at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		await page.getByTestId('analytics-consent-deny').click();
		const info = page.getByRole('link', { name: 'リアクションの記録について' });
		await expect(info).toBeVisible();
		await expect(info).toHaveAttribute('href', '/privacy#lifecycle-actor-cookie');
		await info.evaluate((el) => {
			const field = el.closest('fieldset');
			if (!field) throw Error('Missing reaction group');
			const spacer = document.createElement('div');
			spacer.style.cssText = 'flex:0 0 100%;height:1100px';
			field.prepend(spacer);
			el.scrollIntoView({ block: 'center', behavior: 'instant' });
		});
		await info.focus();
		const note = info.locator('..').locator('span[id]');
		await expect(note).toHaveCSS('opacity', '1');
		await expect(note).toBeInViewport({ ratio: 0.99 });
		const a = await info.boundingBox();
		const b = await note.boundingBox();
		if (!a || !b) throw Error('Missing note geometry');
		expect(Math.abs(a.x + a.width - b.x - b.width)).toBeLessThanOrEqual(1);
		expect(a.y - b.y - b.height).toBeGreaterThanOrEqual(0);
		expect(a.y - b.y - b.height).toBeLessThanOrEqual(12);
	});

test.describe('reaction surfaces', () => {
	for (const [path, target] of REACTION_SURFACES) {
		for (const width of [390, 1280]) {
			test(`${path} mounts exactly one ${target} widget with share and an info link @${width}`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path, { waitUntil: 'domcontentloaded' });
				expect(isLocalOrigin(page.url())).toBe(true);
				await page.getByTestId('analytics-consent-deny').click();

				const card = page.locator('[data-reactions-target]');
				await expect(card).toHaveCount(1);
				await expect(card).toHaveAttribute('data-reactions-target', target);

				if (path === '/contact' || path === '/portfolio') {
					const summary = card.getByText(
						path === '/contact' ? 'このページを共有' : '表示中の一覧を共有',
						{ exact: true },
					);
					await expect(summary.locator('..')).not.toHaveAttribute('open');
					await expect(card.getByRole('link', { name: 'Xで共有' })).toBeHidden();
					await summary.click();
				}
				await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible();
				await expect(card.getByRole('link', { name: 'Facebookで共有' })).toBeVisible();
				await expect(card.getByRole('link', { name: 'LINEで共有' })).toBeVisible();
				await expect(card.getByRole('button', { name: 'リンクをコピー' })).toBeVisible();

				// The widget's own storage note is present on every surface.
				await expect(card.getByRole('link', { name: 'リアクションの記録について' })).toBeVisible();
				await expect(page.locator('[data-privacy-notice="compact"]')).toHaveCount(0);
				await expect(
					page.getByText('リアクションの記録には識別用の Cookie を使います。'),
				).toHaveCount(0);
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
		const mutations: string[] = [];
		page.on('request', (request) => {
			if (request.method() === 'POST' && new URL(request.url()).pathname.includes('_serverFn'))
				mutations.push(request.url());
		});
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
		const confirmation = page.getByRole('dialog', { name: 'リアクションを追加しますか？' });
		await expect(confirmation).toBeVisible();
		const offset = await confirmation.evaluate((el) => {
			const r = el.getBoundingClientRect();
			return Math.max(
				Math.abs(r.left + r.right - innerWidth),
				Math.abs(r.top + r.bottom - innerHeight),
			);
		});
		expect(offset).toBeLessThanOrEqual(2);
		expect(mutations).toHaveLength(0);
		expect(
			(await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id'),
		).toBeUndefined();
		await confirmation.getByRole('button', { name: 'やめる' }).click();
		await expect(trigger).toBeFocused();
		expect(mutations).toHaveLength(0);
		expect(
			(await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id'),
		).toBeUndefined();
		await trigger.click();
		await page.locator(emojiSelector).first().click();
		await confirmation.getByRole('button', { name: /を追加する$/ }).click();
		const pressed = card.locator('[aria-pressed="true"]');
		await expect(pressed).toHaveCount(1, { timeout: 20_000 });
		await expect(trigger).toBeFocused();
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

	test('picker picks of distinct glyphs sharing a search tag record two independent reactions', async ({
		page,
	}) => {
		// Issue #1489 reproduction: emoji-picker-react lists `eye` as
		// the first search tag of BOTH 😄 (1f604) and 😁 (1f601). The
		// old name-first slug derivation collapsed both picks onto the
		// slug `eye`, so the second pick toggled the first reaction
		// OFF instead of recording its own. The canonical
		// `u_<unified>` derivation keeps them distinct.
		await page.route('**/*', (route) =>
			isLocalOrigin(route.request().url()) ? route.continue() : route.abort(),
		);
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		expect(isLocalOrigin(page.url())).toBe(true);

		const card = page.locator('[data-reactions-target="home-page"]');
		const trigger = page.getByTestId('home-reactions-open-picker');
		await trigger.waitFor({ state: 'visible', timeout: 15_000 });
		await expect(page.getByText('現在、リアクションを利用できません。')).toHaveCount(0);
		await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible({ timeout: 20_000 });

		const pick = async (unified: string, first = false) => {
			await trigger.click();
			// Each unified value resolves twice — the grid button and
			// the hidden skin-tone variant list — so take the first
			// (the visible grid button) like the smoke path does.
			await page
				.locator(`dialog[aria-label="Add a reaction"] [data-unified="${unified}"]`)
				.first()
				.click();
			if (first) {
				await page
					.getByRole('dialog', { name: 'リアクションを追加しますか？' })
					.getByRole('button', { name: /を追加する$/ })
					.click();
			}
		};
		const pressed = card.locator('[aria-pressed="true"]');
		const titles = async () =>
			(
				await pressed.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('title')))
			).sort();

		await pick('1f604', true);
		await expect(pressed).toHaveCount(1, { timeout: 20_000 });
		await pick('1f601');
		await expect(pressed).toHaveCount(2, { timeout: 20_000 });
		// Two distinct chips — the shared `eye` search tag must not
		// collapse both glyphs onto one slug. The slug itself may be
		// `u_<unified>` or an already-registered catalog alias (the
		// isolated D1 accumulates visitor auto-registrations across
		// runs), so assert identity + distinctness, not the literal.
		const picked = await titles();
		expect(picked).toHaveLength(2);
		expect(new Set(picked).size, `two glyphs must map to two slugs: ${picked}`).toBe(2);

		// Both rows survive a reload as their own reactions.
		await page.reload({ waitUntil: 'domcontentloaded' });
		await expect(pressed).toHaveCount(2, { timeout: 20_000 });
		expect(await titles()).toEqual(picked);

		// And each cancels independently — removing one leaves the
		// other pressed.
		await expect(card.getByRole('link', { name: 'Xで共有' })).toBeVisible();
		await card.locator(`[aria-pressed="true"][title="${picked[0]}"]`).click();
		await expect(pressed).toHaveCount(1, { timeout: 20_000 });
		expect(await titles()).toEqual([picked[1]]);
		await card.locator(`[aria-pressed="true"][title="${picked[1]}"]`).click();
		await expect(pressed).toHaveCount(0, { timeout: 20_000 });
	});

	test('an existing chip also asks before issuing a new visitor cookie', async ({
		page,
		context,
	}) => {
		await page.route('**/*', (route) =>
			isLocalOrigin(route.request().url()) ? route.continue() : route.abort(),
		);
		await page.goto('/');
		await page.getByTestId('analytics-consent-deny').click();
		const card = page.locator('[data-reactions-target="home-page"]');
		const trigger = card.getByTestId('home-reactions-open-picker');
		await trigger.click();
		await page.locator('dialog[aria-label="Add a reaction"] [data-unified]').first().click();
		const dialog = page.getByRole('dialog', { name: 'リアクションを追加しますか？' });
		await dialog.getByRole('button', { name: /を追加する$/ }).click();
		const selected = card.locator('[aria-pressed="true"]');
		await expect(selected).toHaveCount(1);
		const title = await selected.getAttribute('title');
		expect(title).toBeTruthy();
		await context.clearCookies();
		await page.setViewportSize({ width: 320, height: 568 });
		await page.reload();
		await page.evaluate(async () => {
			document.documentElement.style.fontSize = '200%';
			await document.fonts.ready;
		});
		const sameChip = card.locator(`[title="${title}"]`);
		await expect(sameChip).toHaveCount(1);
		await expect(sameChip).toHaveAttribute('aria-pressed', 'false');
		const mutations: string[] = [];
		page.on('request', (request) => {
			if (request.method() === 'POST' && new URL(request.url()).pathname.includes('_serverFn'))
				mutations.push(request.url());
		});
		await sameChip.click();
		await expect(dialog).toBeVisible();
		const heading = dialog.getByRole('heading', { name: 'リアクションを追加しますか？' });
		await expect(heading).toBeFocused();
		expect(
			await dialog.evaluate((element) => {
				const heading = element.querySelector('h2');
				if (!heading) return false;
				const outer = element.getBoundingClientRect();
				const inner = heading.getBoundingClientRect();
				return element.scrollTop === 0 && inner.top >= outer.top && inner.bottom <= outer.bottom;
			}),
		).toBe(true);
		expect(mutations).toHaveLength(0);
		expect(
			(await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id'),
		).toBeUndefined();
		await page.keyboard.press('Tab');
		await expect(dialog.getByRole('link', { name: '記録について詳しく見る' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(dialog.getByRole('button', { name: /を追加する$/ })).toBeFocused();
		await page.keyboard.press('Tab');
		const cancel = dialog.getByRole('button', { name: 'やめる' });
		await expect(cancel).toBeFocused();
		expect(
			await cancel.evaluate((element) => {
				const dialog = element.closest('dialog');
				if (!dialog) return false;
				const outer = dialog.getBoundingClientRect();
				const inner = element.getBoundingClientRect();
				return inner.top >= outer.top && inner.bottom <= outer.bottom;
			}),
		).toBe(true);
		await page.keyboard.press('Enter');
		await expect(sameChip).toBeFocused();
		expect(mutations).toHaveLength(0);
		await sameChip.click();
		await page.keyboard.press('Escape');
		await expect(sameChip).toBeFocused();
		expect(mutations).toHaveLength(0);
		expect(
			(await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id'),
		).toBeUndefined();
		await sameChip.click();
		await dialog.getByRole('button', { name: /を追加する$/ }).click();
		await expect(sameChip).toHaveAttribute('aria-pressed', 'true');
		const issued = (await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id');
		expect(issued).toBeDefined();
		await sameChip.click();
		await expect(sameChip).toHaveAttribute('aria-pressed', 'false');
		expect((await context.cookies()).find((cookie) => cookie.name === 'mw_actor_id')?.value).toBe(
			issued?.value,
		);
	});
});
