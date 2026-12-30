import { expect, test } from '@playwright/test';

// Independent owner evidence in #1739. Pin each purpose to its account.
// A set comparison alone would allow the two X links to be swapped.
const profiles = [
	['X（開発・技術）', 'https://x.com/361do_sleep'],
	['X（映像・デザイン）', 'https://x.com/361do_design'],
	['BOOTH', 'https://361do.booth.pm/'],
	['AtCoder', 'https://atcoder.jp/users/rebuild'],
] as const;

for (const path of ['/', '/contact', '/links'] as const) {
	test(`${path} directs visitors to the owner's accounts before and after hydration`, async ({
		page,
	}) => {
		const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
		expect(response?.status()).toBe(200);
		if (!response) throw new Error('Expected the initial HTML');
		const source = await response.text();
		if (path === '/') {
			// Home links ONE chooser to /contact; the two identical X marks
			// it replaced could not say which account each opened (#1788).
			// Parse the SSR document once — evaluating after the SPA
			// click-throughs below can race a navigation.
			const parsed = await page.evaluate(
				({ source, selectors }) =>
					Object.fromEntries(
						selectors.map((selector) => [
							selector,
							[
								...new DOMParser()
									.parseFromString(source, 'text/html')
									.querySelectorAll(`${selector} a`),
							].map((a) => ({
								label: a.getAttribute('aria-label') ?? a.textContent ?? '',
								href: a.getAttribute('href'),
							})),
						]),
					),
				{
					source,
					selectors: ['nav[aria-label="SNS"]', 'nav[aria-label="SNS・ショップ"]'],
				},
			);
			for (const selector of ['nav[aria-label="SNS"]', 'nav[aria-label="SNS・ショップ"]']) {
				const html = parsed[selector] ?? [];
				expect(html.filter((a) => a.href === '/contact')).toHaveLength(1);
				expect(html.find((a) => a.href === '/contact')?.label).toMatch(/^X/);
				expect(html.filter((a) => a.href?.startsWith('https://x.com/'))).toHaveLength(0);

				const group = page.locator(selector);
				await expect(group).toBeVisible();
				const hrefs = selector.includes('ショップ')
					? [
							'/contact',
							'https://github.com/rebuildup',
							'https://www.youtube.com/@361do_sleep',
							'https://361do.booth.pm/',
						]
					: ['/contact', 'https://github.com/rebuildup'];
				expect(html.map((a) => a.href)).toEqual(hrefs);
				expect(
					await group.locator('a').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href'))),
				).toEqual(hrefs);
				const chooser = group.getByRole('link', { name: /^X/ });
				await expect(chooser).toHaveCount(1);
				await expect(chooser).toHaveAttribute('href', '/contact');
				await expect(chooser).toHaveAccessibleName(/アカウントを選択/);
				await chooser.click();
				await expect(page).toHaveURL(/\/contact$/);
				for (const [, href] of profiles.slice(0, 2)) {
					const profile = page.locator(`main a[href="${href}"]`);
					await expect(profile).toHaveCount(1);
					await expect(profile).toBeVisible();
				}
				await page.goBack();
			}
			return;
		}

		const expected = path === '/contact' ? profiles.slice(0, 2) : profiles;
		const html = await page.evaluate((source) => {
			const doc = new DOMParser().parseFromString(source, 'text/html');
			return [...doc.querySelectorAll('main a')].map((a) => ({
				label: a.getAttribute('aria-label') ?? a.textContent ?? '',
				href: a.getAttribute('href'),
			}));
		}, source);
		const main = page.locator('main');
		if (path === '/contact') {
			// The contact tiles carry purpose + handle text, not the full
			// profile label — match by destination and count instead.
			expect(html.filter((a) => a.href?.startsWith('https://x.com/')).map((a) => a.href)).toEqual(
				profiles.slice(0, 2).map(([, href]) => href),
			);
			const links = main.locator('a[href^="https://x.com/"]');
			await expect(links).toHaveCount(2);
			for (const [index, [, href]] of profiles.slice(0, 2).entries()) {
				await expect(links.nth(index)).toHaveAttribute('href', href);
				await expect(links.nth(index)).toBeVisible();
			}
			return;
		}
		for (const [purpose, href] of expected) {
			expect(html.filter((a) => a.label.includes(purpose)).map((a) => a.href)).toEqual([href]);
			const link = main.getByRole('link', { name: purpose });
			await expect(link).toHaveAttribute('href', href);
			await expect(link).toBeVisible();
		}
		expect(html.filter((a) => a.href?.startsWith('https://x.com/'))).toHaveLength(2);
		await expect(main.locator('a[href^="https://x.com/"]')).toHaveCount(2);
	});
}

for (const { width, enlarged } of [
	{ width: 320, enlarged: true },
	{ width: 390, enlarged: false },
	{ width: 820, enlarged: false },
	{ width: 1280, enlarged: false },
]) {
	test(`Home footer keeps the owner, links and counter aligned at ${width}px${enlarged ? ' with enlarged text' : ''}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/');
		if (enlarged) await page.addStyleTag({ content: 'html { font-size: 200%; }' });
		await page.evaluate(() => document.fonts.ready);

		if (!enlarged) {
			const heroNav = page.locator('header nav[aria-label="SNS"]');
			await expect(heroNav.locator('svg')).toHaveCount(2);
			const heroLinks = heroNav.getByRole('link');
			await expect(heroLinks).toHaveCount(2);
			await expect(heroLinks.nth(0)).toHaveAttribute('href', '/contact');
			await expect(heroLinks.nth(0)).toHaveAccessibleName('X アカウントを選択');
			await expect(heroLinks.nth(1)).toHaveAttribute('href', 'https://github.com/rebuildup');
			await expect(heroLinks.nth(1)).toHaveAccessibleName('GitHub rebuildup');
			for (const icon of await heroNav.locator('svg').all()) {
				await expect(icon).toHaveCSS('width', '20px');
				await expect(icon).toHaveCSS('height', '20px');
			}
		}

		const footer = page.locator('main footer');
		const socials = footer.getByRole('navigation', { name: 'SNS・ショップ' }).getByRole('link');
		await expect(socials).toHaveCount(4);
		const controls = await socials.evaluateAll((links) =>
			links.map((link) => {
				const box = link.getBoundingClientRect();
				const icon = link.querySelector('svg')?.getBoundingClientRect();
				return {
					x: box.x,
					y: box.y,
					right: box.right,
					width: box.width,
					height: box.height,
					iconX: icon?.x,
					iconY: icon?.y,
					iconSize: [icon?.width, icon?.height],
					title: link.getAttribute('title'),
					label: link.getAttribute('aria-label'),
					text: link.textContent?.trim() ?? '',
				};
			}),
		);
		for (const control of controls) {
			expect([control.width, control.height]).toEqual([40, 40]);
			expect(control.y).toBe(controls[0].y);
			expect(control.iconY).toBe(controls[0].iconY);
			expect(control.iconSize).toEqual([20, 20]);
			// Icons sit centred in the 40px target and carry no visible text.
			expect(Math.abs((control.iconX ?? 0) + 10 - (control.x + 20))).toBeLessThanOrEqual(1);
			expect(control.text).toBe('');
			expect(control.title).toBe(control.label);
			expect(control.label).toMatch(/\S+\s+\S+/);
			expect(control.x).toBeGreaterThanOrEqual(0);
			expect(control.right).toBeLessThanOrEqual(width);
		}
		// Both rects in one evaluation — the suspended counter tile can
		// swap in between separate boundingBox() calls and move the row.
		const identityRects = await footer.locator('a[href="/"]').evaluateAll((links) =>
			links.map((link) => {
				const box = link.getBoundingClientRect();
				return {
					label: link.getAttribute('aria-label'),
					x: box.x,
					y: box.y,
					width: box.width,
					height: box.height,
				};
			}),
		);
		const avatar = identityRects.find((box) => box.label === 'ホーム');
		const owner = identityRects.find((box) => box.label === 'samuido');
		if (!avatar || !owner) throw new Error('Expected the footer avatar and owner link');
		expect([avatar.width, avatar.height]).toEqual(width < 768 ? [48, 48] : [64, 64]);
		expect(avatar.x + avatar.width).toBeLessThanOrEqual(owner.x);
		expect(avatar.y).toBeLessThan(owner.y + owner.height);
		expect(owner.y).toBeLessThan(avatar.y + avatar.height);

		const internal = footer.getByRole('navigation', { name: 'サイト内ページ' }).getByRole('link');
		await expect(internal).toHaveCount(6);
		const columns = await internal.evaluateAll((links) =>
			links.map((link) => Math.round(link.getBoundingClientRect().left)),
		);
		expect(new Set(columns).size).toBe(2);
		const counter = footer.getByTestId('home-access-tile');
		await expect(counter).toBeVisible();
		await expect(counter.getByText('アクセス数', { exact: true })).toBeVisible();

		const github = page.locator('#github');
		const heading = github.getByRole('heading', { level: 2, name: 'GitHub', exact: true });
		expect(
			await heading.evaluate((node) => node.getBoundingClientRect().width),
		).toBeLessThanOrEqual(1);
		const identity = github.getByRole('link', { name: /samuido.*@rebuildup/ });
		await expect(identity).toHaveAttribute('href', 'https://github.com/rebuildup');
		await expect(identity.locator('picture img')).toBeVisible();
		await identity.focus();
		await expect(identity).toBeFocused();
		await expect(identity).toHaveCSS('outline-style', 'solid');

		if (!enlarged) {
			// Dismissing consent frees the reserved offset; the thumbnail
			// rail's entrance finishes with its first and last item's
			// full height inside the viewport. Edge items may remain
			// horizontally clipped by design, so only the block axis is
			// asserted. (Mouse-first: kept after the :focus-visible check
			// above, which needs keyboard modality.)
			await page.getByTestId('analytics-consent-deny').click();
			// identity.focus() scrolled the rail out of view; restore the top.
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			const thumbs = page.getByRole('region', { name: '作品を選択' }).getByRole('button');
			for (const thumb of [thumbs.first(), thumbs.last()]) {
				await expect
					.poll(() =>
						thumb.evaluate((node) => {
							const box = node.getBoundingClientRect();
							return window.scrollY === 0 && box.top >= 0 && box.bottom <= innerHeight;
						}),
					)
					.toBe(true);
			}
		}
	});
}

test('/about keeps the Person sameAs graph without a footer roster', async ({ page }) => {
	// Issue #1781 slimmed /about to hero, works, skills and contact — the
	// footer account roster is gone, but the structured-data graph still
	// names the same accounts.
	await page.goto('/about');
	const graph = await page
		.locator('script[type="application/ld+json"]')
		.evaluateAll((scripts) => scripts.map((script) => JSON.parse(script.textContent ?? 'null')));
	expect(graph.find((node) => node?.['@type'] === 'Person')?.sameAs).toEqual([
		'https://github.com/rebuildup',
		...profiles.slice(0, 3).map(([, url]) => url),
	]);
});

/**
 * `/links` route E2E (Issue #390).
 *
 * What this spec pins:
 *   1. the page renders 200 with its canonical heading and the
 *      committed link groups;
 *   2. every external row carries `target="_blank"` +
 *      `rel="noopener noreferrer"`, internal rows do not;
 *   3. the page carries NO e-mail address and NO contact form —
 *      private channels stay owned by `/contact` (Issue #390);
 *   4. canonical + Open Graph metadata are the ones the route head
 *      declares.
 */

test.describe('links — /links inventory', () => {
	test('renders the canonical heading and the committed groups', async ({ page }) => {
		const res = await page.goto('/links');
		expect(res?.status()).toBe(200);

		await expect(page.locator('h1')).toHaveText('リンク集');

		// Every declared group renders its rows. The group identity is
		// `aria-labelledby` on the section, which both presentations
		// share: the featured on-site row (`SiteCardRow`) and the
		// external ledger (`LinkGroupSection`, which also carries a
		// `data-testid` on its `<ul>`). Reading the section keeps the
		// assertion working for whichever presentation owns the group.
		for (const group of ['site', 'accounts', 'development', 'games']) {
			const section = page.locator(`section[aria-labelledby="links-group-${group}"]`);
			await expect(section).toBeVisible();
			expect(await section.locator('li').count()).toBeGreaterThan(0);
		}

		// Spot-check migrated entries. The row renders the account
		// title as text and the anchor carries the URL, so the
		// destination href — not the link's accessible name — is the
		// stable assertion.
		await expect(page.locator('a[href="https://github.com/rebuildup"]')).toBeVisible();
		await expect(page.locator('a[href="https://github.com/rebuildup"]')).toHaveAttribute(
			'rel',
			'noopener noreferrer',
		);
	});

	test('external rows open safely; internal rows stay on-site', async ({ page }) => {
		await page.goto('/links');

		const external = page.locator('a[target="_blank"]');
		expect(await external.count()).toBeGreaterThan(0);
		for (const el of await external.all()) {
			await expect(el).toHaveAttribute('rel', 'noopener noreferrer');
		}

		// Internal links exist and carry no target=_blank.
		const portfolio = page.locator('a[href="/portfolio"]').first();
		await expect(portfolio).toBeVisible();
		await expect(portfolio).not.toHaveAttribute('target', '_blank');
	});

	test('publishes no e-mail address and no form', async ({ page }) => {
		await page.goto('/links');
		const body = await page.locator('body').innerText();
		expect(body).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/);
		expect(await page.locator('form').count()).toBe(0);
		// Contact-shaped requests route to /contact, not to an address.
		const contact = page.locator('main a[href="/contact"]');
		await expect(contact).toHaveCount(1);
		await expect(contact).toContainText('お問い合わせ');
		// Issue #1781 — /commission is unpublished this release; the
		// directory must not link a visitor to a 404.
		await expect(page.locator('main a[href="/commission"]')).toHaveCount(0);
	});

	test('emits the contracted canonical and Open Graph metadata', async ({ page }) => {
		await page.goto('/links');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://rebuildup.dev/links',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/links',
		);
	});
});
