import { expect, test } from '@playwright/test';

// Independent owner evidence in #1739. Pin each purpose to its account.
// A set comparison alone would allow the two X links to be swapped.
const profiles = [
	['X（開発・技術）', 'https://x.com/361do_sleep'],
	['X（映像・デザイン）', 'https://x.com/361do_design'],
	['BOOTH', 'https://361do.booth.pm/'],
	['AtCoder', 'https://atcoder.jp/users/rebuild'],
] as const;

for (const path of ['/', '/links'] as const) {
	test(`${path} directs visitors to the owner's accounts before and after hydration`, async ({
		page,
	}) => {
		const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
		expect(response?.status()).toBe(200);
		if (!response) throw new Error('Expected the initial HTML');
		const scopes =
			path === '/'
				? ([
						['nav[aria-label="SNS"]', 2],
						['nav[aria-label="SNS・ショップ"]', 3],
					] as const)
				: ([['main', 4]] as const);
		for (const [selector, count] of scopes) {
			const expected = profiles.slice(0, count);
			const html = await page.evaluate(
				({ source, selector }) => {
					const doc = new DOMParser().parseFromString(source, 'text/html');
					return [...doc.querySelectorAll(`${selector} a`)].map((a) => ({
						label: a.getAttribute('aria-label') ?? a.textContent ?? '',
						href: a.getAttribute('href'),
					}));
				},
				{ source: await response.text(), selector },
			);
			const group = page.locator(selector);
			await expect(group).toBeVisible();
			for (const [purpose, href] of expected) {
				expect(html.filter((a) => a.label.includes(purpose)).map((a) => a.href)).toEqual([href]);
				const link = group.getByRole('link', { name: purpose });
				await expect(link).toHaveAttribute('href', href);
				await expect(link).toBeVisible();
				if (purpose.startsWith('X')) {
					await expect(link).toContainText(purpose.includes('開発') ? '開発' : '映像');
					if (path === '/')
						await expect(link).toHaveAccessibleName(
							new RegExp(`^${purpose.includes('開発') ? '開発' : '映像'}`),
						);
				}
			}
			expect(html.filter((a) => a.href?.startsWith('https://x.com/'))).toHaveLength(2);
			await expect(group.locator('a[href^="https://x.com/"]')).toHaveCount(2);
		}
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

		const footer = page.locator('main footer');
		const socials = footer.getByRole('navigation', { name: 'SNS・ショップ' }).getByRole('link');
		await expect(socials).toHaveCount(5);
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
					iconY: icon?.y,
					iconSize: [icon?.width, icon?.height],
					title: link.getAttribute('title'),
					label: link.getAttribute('aria-label'),
				};
			}),
		);
		for (const control of controls) {
			expect([control.width, control.height]).toEqual([40, 40]);
			expect(control.y).toBe(controls[0].y);
			expect(control.iconY).toBe(controls[0].iconY);
			expect(control.iconSize).toEqual([20, 20]);
			expect(control.title).toBe(control.label);
			expect(control.label).toMatch(/\S+\s+\S+/);
			expect(control.x).toBeGreaterThanOrEqual(0);
			expect(control.right).toBeLessThanOrEqual(width);
		}
		const avatar = await footer.getByRole('link', { name: 'ホーム', exact: true }).boundingBox();
		const owner = await footer.getByRole('link', { name: 'samuido', exact: true }).boundingBox();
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
		await expect(footer.getByTestId('home-access-tile')).toBeVisible();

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
