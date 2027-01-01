import { type Locator, expect, test } from '@playwright/test';

// Issue #1781 — the roster is the release selection only;
// `/projects/dotfiles` is withheld and answers 404.
const surfaces = [
	['/', 'home-page'],
	['/portfolio', 'portfolio-list'],
	['/contact', 'contact-page'],
	['/tools', 'tools-index'],
	['/about', 'about-page'],
] as const;

// The painted content, not just the outside of a padded wrapper.
async function edges(element: Locator) {
	return element.evaluate((el) => {
		const box = el.getBoundingClientRect();
		const style = getComputedStyle(el);
		return [
			Math.round(box.left + Number.parseFloat(style.paddingLeft)),
			Math.round(box.right - Number.parseFloat(style.paddingRight)),
		];
	});
}

for (const width of [390, 768, 834, 1280, 1440]) {
	test(`public pages align reading and directory headings with their content at ${width}px`, async ({
		page,
	}) => {
		test.setTimeout(60_000);
		await page.setViewportSize({ width, height: 900 });
		let home: number[] = [];
		for (const [path, target] of surfaces) {
			await test.step(path, async () => {
				const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
				expect(response?.status()).toBe(200);
				const widget = page.locator('[data-reactions-target]');
				await expect(widget).toHaveCount(1);
				await expect(widget).toHaveAttribute('data-reactions-target', target);
				// The streamed element can exist inside a hidden React boundary.
				// Neither it nor a blank wrapper is a visible response to a visitor.
				await expect(widget).toBeVisible();
				await expect(
					widget
						.getByRole('button', { name: 'リアクションを追加', exact: true })
						.or(widget.getByText('現在、リアクションを利用できません。', { exact: true })),
				).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				await expect(page.getByRole('main')).toHaveCount(1);
				if (path === '/') {
					home = await edges(page.locator('#github'));
					const available = await page.evaluate(() => document.documentElement.clientWidth);
					// Issue #1781 removed the tablet companion corridor, so
					// Home's content column spans the full gutter width at
					// every viewport.
					const tablet = width >= 768 && width < 1024;
					const gutter = width === 390 ? 16 : tablet ? 24 : 32;
					expect(home[1] - home[0]).toBe(Math.min(800, available - 2 * gutter));
				} else {
					// Works and Tools both group their controls and results in a wide directory.
					// Read the painted elements, independent of their wrapper type.
					const column =
						path === '/portfolio'
							? page.locator('[data-catalogue] > header')
							: page
									.locator('main h1')
									.first()
									.locator('xpath=ancestor::*[@data-container-variant or self::section][1]');
					const heading = await edges(column);
					if (path === '/portfolio') {
						expect(heading).toEqual(await edges(page.locator('[data-portfolio-view="all"]')));
						expect((await edges(page.locator('main h1').first()))[0]).toBe(heading[0]);
					} else if (path === '/tools') {
						const collections = page.locator('main ul:has([data-tool-slug] a)');
						expect(await collections.count()).toBeGreaterThan(0);
						for (const group of await collections.all()) {
							expect(await edges(group)).toEqual(heading);
						}
						expect((await edges(page.locator('main h1').first()))[0]).toBe(heading[0]);
						const counter = page.locator('[data-tool-slug="text-counter"] a');
						await expect(counter).toHaveAttribute('href', '/tools/text-counter');
						await expect(counter.locator('[data-tool-title]')).toHaveText('Text Counter');
						await expect(counter).toBeInViewport({ ratio: 1 });
					} else {
						expect(heading).toEqual(home);
					}
					expect(
						await edges(page.locator('nav[aria-label="Public"] [data-container-variant]').first()),
					).toEqual(home);
					await expect(page.locator('nav[aria-label="パンくず"]')).toHaveCount(0);
					const closing = page.locator('[data-page-closing]');
					await expect(closing.locator('[data-reactions-target]')).toHaveCount(1);
					const notice = closing.locator('[data-privacy-notice="compact"]');
					const details = notice.getByRole('link', { name: 'データと保持期間', exact: true });
					await expect(details).toBeVisible();
					await expect(details).toHaveAttribute('href', '/privacy#data-notice');
					expect(await edges(notice)).toEqual(home);
					if (path === '/portfolio' || path === '/tools') {
						const gallery =
							path === '/portfolio'
								? page.locator('[data-portfolio-view="all"]')
								: page.locator('main ul:has([data-tool-slug] a)').first();
						const [left, right] = await edges(gallery);
						expect(right - left).toBe(width >= 1280 ? 1024 : home[1] - home[0]);
						expect(left + right).toBe(home[0] + home[1]);
					}
				}
				const box = await widget.boundingBox();
				if (!box) throw new Error(`No reaction controls on ${path}`);
				expect([Math.round(box.x), Math.round(box.x + box.width)]).toEqual(home);
				expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
					width,
				);
			});
		}
		await page.goto('/portfolio/reel-2025', { waitUntil: 'domcontentloaded' });
		expect(await edges(page.locator('nav[aria-label="パンくず"] ol'))).toEqual(home);
		await expect(page.locator('nav[aria-label="パンくず"] a[href="/portfolio"]')).toBeVisible();
	});
}

test('the public header keeps every destination reachable at the tablet boundary and enlarged text', async ({
	page,
}) => {
	await page.goto('/contact', { waitUntil: 'domcontentloaded' });
	const nav = page.getByRole('navigation', { name: 'Public', exact: true });
	const strip = nav.getByTestId('public-nav-desktop');
	for (const [width, size, desktop] of [
		[767, 100, false],
		[768, 100, true],
		[834, 100, true],
		[1280, 100, true],
		[1280, 125, false],
		[1280, 200, false],
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		await page.evaluate((percent) => {
			document.documentElement.style.fontSize = `${percent}%`;
		}, size);
		await page.evaluate(() => document.fonts.ready);
		await expect(strip).toBeVisible({ visible: desktop });
		await expect(nav.getByRole('button', { name: 'Open menu' })).toBeVisible({ visible: !desktop });
		if (desktop) {
			// Issue #1781 — the strip lists the release selection only:
			// five destinations, `/design-system` is withheld.
			await expect(strip.getByRole('link')).toHaveCount(5);
			expect(
				await nav
					.locator('a:visible')
					.evaluateAll((links) => links.every((link) => link.scrollWidth <= link.clientWidth + 1)),
			).toBe(true);
			const column = nav.locator('[data-container-variant]').first();
			expect(await column.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			width,
		);
	}
});
test('enlarged reactions keep the picker usable or explain why only sharing is available', async ({
	page,
}) => {
	test.setTimeout(90000);
	await page.setViewportSize({ width: 320, height: 900 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/about', { waitUntil: 'domcontentloaded' });
	await page.getByTestId('analytics-consent-deny').click();
	await page.evaluate(() => {
		document.documentElement.style.fontSize = '200%';
	});
	await page.evaluate(() => document.fonts.ready);
	const target = page.locator('[data-reactions-target="about-page"]');
	const trigger = target.getByRole('button', { name: 'リアクションを追加', exact: true });
	// An unconfigured reader receives an explicit unavailable state. A
	// missing widget, a false zero or a vanished trigger is never sufficient.
	const unavailable = target.getByText('現在、リアクションを利用できません。', { exact: true });
	await expect(trigger.or(unavailable)).toBeVisible();
	if (await unavailable.isVisible()) {
		await expect(trigger).toHaveCount(0);
		await expect(target.getByText('まだ反応はありません。')).toHaveCount(0);
		const copy = target.getByRole('button', { name: 'リンクをコピー', exact: true });
		await expect(copy).toBeVisible();
		await copy.focus();
		await expect(copy).toBeFocused();
		await expect(copy).toBeInViewport({ ratio: 0.99 });
		await expect(unavailable).toBeInViewport({ ratio: 0.99 });
		expect(
			await target.evaluate((e) => {
				const { left, right } = e.getBoundingClientRect();
				return (
					left >= 0 &&
					right <= innerWidth &&
					Array.from(e.querySelectorAll('p, button, a')).every((item) => {
						const r = item.getBoundingClientRect();
						return r.left >= left - 1 && r.right <= right + 1;
					})
				);
			}),
		).toBe(true);
		return;
	}
	await expect(unavailable).toHaveCount(0);
	await trigger.scrollIntoViewIfNeeded();
	await expect(trigger).toBeInViewport({ ratio: 0.99 });
	expect(
		await trigger.evaluate((el) => {
			const column = el.closest('[data-reactions-target]')?.getBoundingClientRect();
			const r = el.getBoundingClientRect();
			const letters = Array.from(el.querySelectorAll('[data-btn-char]')).map((c) =>
				c.getBoundingClientRect(),
			);
			return (
				column &&
				r.left >= column.left - 1 &&
				r.right <= column.right + 1 &&
				letters.length > 0 &&
				letters.every(
					(c) =>
						c.left >= r.left - 1 &&
						c.right <= r.right + 1 &&
						c.top >= r.top - 1 &&
						c.bottom <= r.bottom + 1,
				)
			);
		}),
	).toBe(true);
	await trigger.press('Enter');
	const picker = page.getByRole('dialog', { name: 'Add a reaction' });
	await expect(picker).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(picker).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('Home keeps keyboard focus on the same reaction while scripts arrive', async ({ page }) => {
	test.setTimeout(60_000);
	await page.setViewportSize({ width: 390, height: 900 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	let release = () => {};
	const scripts = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await scripts;
		await route.continue();
	});
	const card = page.locator('[data-reactions-target="home-page"]');
	const trigger = card.getByRole('button', { name: 'リアクションを追加', exact: true });
	const unavailable = card.getByText('現在、リアクションを利用できません。', { exact: true });
	let enabled = false;
	try {
		await page.goto('/', { waitUntil: 'commit' });
		await expect(trigger.or(unavailable)).toBeVisible({ timeout: 15_000 });
		enabled = await trigger.isVisible();
		if (enabled) {
			await trigger.focus();
			await expect(trigger).toBeFocused();
		}
	} finally {
		release();
	}
	// Sharing depends on the hydrated address. A visible SSR button alone
	// cannot prove that the visitor can keep using their keyboard.
	await expect(card.getByRole('button', { name: 'リンクをコピー' })).toBeVisible({
		timeout: 20_000,
	});
	if (!enabled) {
		await expect(unavailable).toBeVisible();
		await expect(trigger).toHaveCount(0);
		return;
	}
	await expect(trigger).toBeFocused();
	await page.keyboard.press('Enter');
	const picker = page.getByRole('dialog', { name: 'Add a reaction' });
	await expect(picker).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(picker).toBeHidden();
	await expect(trigger).toBeFocused();
});

for (const path of ['/privacy', '/portfolio/reel-2025']) {
	test(`${path} reflows at 320px with doubled type`, async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 844 });
		await page.goto(path);
		await page.addStyleTag({ content: 'html {font-size:200%!important}' });
		await page.evaluate(() => document.fonts.ready);
		await expect(page.locator('main h1').first()).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			320,
		);
	});
}
