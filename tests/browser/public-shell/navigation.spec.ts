import { type Locator, expect, test } from '@playwright/test';

async function expectReachable(control: Locator) {
	await expect(control).toBeVisible();
	await expect
		.poll(() =>
			control.evaluate((element) => {
				const box = element.getBoundingClientRect();
				const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
				return Boolean(hit && element.contains(hit));
			}),
		)
		.toBe(true);
}

for (const width of [1280, 390]) {
	test(`Home, public routes and history keep one document and one header at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 850 });
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		const nav = page.locator('nav[aria-label="Public"]');
		await expect(nav).toHaveCount(0);
		const documents: string[] = [];
		page.on('request', (request) => {
			if (request.resourceType() === 'document' && request.frame() === page.mainFrame()) {
				documents.push(request.url());
			}
		});
		const original = await page.evaluateHandle(() => document);
		await page.locator('header a[href="/portfolio"]').first().click();
		await expect(page).toHaveURL(/\/portfolio$/);
		await expect(nav).toHaveCount(1);
		const header = await nav.elementHandle();
		const menu = nav.getByRole('button', { name: 'Open menu' });
		const check = async () => {
			expect(documents).toEqual([]);
			expect(await page.evaluate((d) => d === document, original)).toBe(true);
			expect(await nav.evaluate((node, first) => node === first, header)).toBe(true);
			await expect(page.getByRole('main')).toHaveCount(1);
		};
		const about = page.locator('#about-hero-title');
		const tools = page.locator('#tools-hero-title');
		// The position the history entry must restore is the scroll offset at
		// navigation commit, not the offset the test asked for: opening the
		// mobile menu makes the driver scroll-into-view the toggle, which can
		// legitimately move the page a few pixels first.
		let committedScrollY = 0;
		const move = async (destination: string, content: Locator) => {
			if (await menu.isVisible()) await menu.click();
			const target = nav.locator(`a[href="${destination}"]:visible`);
			await expectReachable(target);
			committedScrollY = await page.evaluate(() => Math.round(window.scrollY));
			await target.press('Enter');
			await expect.poll(() => new URL(page.url()).pathname).toBe(destination);
			// The URL changes before the loader resolves. Wait for the new
			// surface and its initial scroll, not the outgoing page's h1.
			await expect(content).toBeAttached();
			await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
			await expect(nav.getByTestId('public-nav-mobile-panel')).toBeHidden();
			await expect(nav.locator(`a[href="${destination}"][aria-current="page"]`)).not.toHaveCount(0);
			await check();
		};
		await check();
		// The published portfolio index fits the viewport, so the scroll
		// restoration check runs on /about — the only nav destination that
		// still overflows at this viewport.
		await move('/about', about);
		await page.evaluate(async () => {
			const scrolled = new Promise<void>((resolve) => {
				document.addEventListener('scroll', () => resolve(), { once: true });
			});
			window.scrollTo(0, document.documentElement.scrollHeight);
			await scrolled;
		});
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
		await move('/tools', tools);
		await page.goBack({ waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(/\/about$/);
		await expect(about).toBeAttached();
		await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(committedScrollY);
		await check();
		await page.goForward({ waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(/\/tools$/);
		await expect(tools).toBeAttached();
		await check();
		await page.reload({ waitUntil: 'domcontentloaded' });
		await expect(nav).toHaveCount(1);
		expect(documents).toHaveLength(1);
	});
}

test('About keeps its document height when pending reactions resolve', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 850 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	let release = () => {};
	const pending = new Promise<void>((resolve) => {
		release = resolve;
	});
	let held = 0;
	await page.route('**/_serverFn/**', async (route) => {
		const request = route.request();
		if (request.method() === 'GET' && new URL(request.url()).search.includes('about-page')) {
			held++;
			await pending;
		}
		await route.continue();
	});
	try {
		await page.goto('/portfolio', { waitUntil: 'domcontentloaded' });
		await page.getByTestId('analytics-consent-deny').click();
		await page.evaluate(() => document.fonts.ready);
		const nav = page.locator('nav[aria-label="Public"]');
		await nav.getByRole('button', { name: 'Open menu' }).click();
		await nav.locator('a[href="/about"]:visible').click();
		await expect(page).toHaveURL(/\/about$/);
		const card = page.locator('[data-reactions-target="about-page"]');
		await expect(card.getByText('リアクションを読み込んでいます。', { exact: true })).toBeVisible();
		await expect.poll(() => held).toBeGreaterThan(0);
		const before = await page.evaluate(() => document.documentElement.scrollHeight);
		release();
		await expect(
			card.getByRole('button', { name: 'リアクションを追加', exact: true }),
		).toBeVisible();
		const after = await page.evaluate(() => document.documentElement.scrollHeight);
		expect(after).toBe(before);
	} finally {
		release();
		await page.unrouteAll({ behavior: 'wait' });
	}
});

test('the open compact menu clears consent at short height and restores focus on Escape', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 400 });
	await page.goto('/tools', { waitUntil: 'domcontentloaded' });
	await page.evaluate(() => {
		document.documentElement.style.fontSize = '125%';
	});
	const consent = page.getByTestId('analytics-consent');
	await expect(consent).toBeVisible();
	const nav = page.locator('nav[aria-label="Public"]');
	const trigger = nav.getByRole('button', { name: 'Open menu' });
	await trigger.press('Enter');
	const panel = nav.getByTestId('public-nav-mobile-panel');
	await expect(panel).toBeVisible();
	const last = panel.getByRole('link').last();
	await last.focus();
	await expectReachable(last);
	await expectReachable(consent.getByTestId('analytics-consent-deny'));
	await last.press('Escape');
	await expect(panel).toBeHidden();
	await expect(trigger).toBeFocused();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('enlarged visitors can read the purpose, open the menu and decline without losing a choice', async ({
	page,
}) => {
	test.setTimeout(90000);
	await page.setViewportSize({ width: 320, height: 568 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/about', { waitUntil: 'domcontentloaded' });
	const surface = page.getByTestId('analytics-consent');
	await expect(surface).toBeVisible();
	await page.evaluate(() => {
		document.documentElement.style.fontSize = '200%';
	});
	await page.evaluate(() => document.fonts.ready);
	const column = await surface.boundingBox();
	expect(column?.height).toBeLessThanOrEqual(284);
	await expect(surface).toContainText('Google アナリティクス');
	const decline = page.getByTestId('analytics-consent-deny');
	const accept = page.getByTestId('analytics-consent-grant');
	for (const button of [accept, decline]) {
		await expect(button).toBeInViewport({ ratio: 0.99 });
		expect(
			await button.evaluate((el) => {
				const r = el.getBoundingClientRect();
				return (
					el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) &&
					Array.from(el.querySelectorAll('[data-btn-char]')).every((c) => {
						const b = c.getBoundingClientRect();
						return (
							b.left >= r.left - 1 &&
							b.right <= r.right + 1 &&
							b.top >= r.top - 1 &&
							b.bottom <= r.bottom + 1
						);
					})
				);
			}),
		).toBe(true);
	}
	const info = surface.getByRole('button', { name: 'アクセス解析について' });
	await info.press('Enter');
	const details = page.locator('#analytics-consent-detail');
	await expect(details).toBeInViewport({ ratio: 0.99 });
	await expect(details).toHaveRole('dialog');
	const close = details.getByRole('button', { name: '閉じる', exact: true });
	await expect(close).toBeFocused();
	await expectReachable(close);
	await close.click();
	await expect(info).toBeFocused();
	await info.press('Enter');
	await expect(details).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(details).toBeHidden();
	await expect(info).toBeFocused();
	const nav = page.getByRole('navigation', { name: 'Public', exact: true });
	await nav.getByRole('button', { name: 'Open menu' }).click();
	const last = nav.getByTestId('public-nav-mobile-panel').getByRole('link').last();
	await last.focus();
	await expectReachable(last);
	await page.keyboard.press('Escape');
	await decline.click();
	await expect(surface).toBeHidden();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	// Longer Latin words must also fit when the visitor uses a wider font.
	for (const font of ['Arial', 'Verdana', 'monospace']) {
		const override = await page.addStyleTag({ content: `* {font-family: ${font} !important}` });
		await page.evaluate(() => document.fonts.ready);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
			font,
		).toBeLessThanOrEqual(320);
		await override.evaluate((element) => element.remove());
	}
});

test('enlarged Home keeps the footer destinations in reach', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await page.getByTestId('analytics-consent-deny').click();
	await page.evaluate(async () => {
		document.documentElement.style.fontSize = '200%';
		await document.fonts.ready;
	});
	const links = page.getByRole('navigation', { name: 'SNS・ショップ' }).getByRole('link');
	expect(await links.count()).toBeGreaterThan(0);
	for (const link of await links.all()) {
		await link.focus();
		await expectReachable(link);
	}
	const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
	const overflowing =
		scrollWidth > 320
			? await page.evaluate(() =>
					Array.from(document.body.querySelectorAll<HTMLElement>('*'))
						.filter((element) => {
							if (element.getBoundingClientRect().right <= 320) return false;
							for (
								let parent = element.parentElement;
								parent && parent !== document.body;
								parent = parent.parentElement
							) {
								if (
									['hidden', 'clip', 'scroll', 'auto'].includes(getComputedStyle(parent).overflowX)
								)
									return false;
							}
							return true;
						})
						.map((element) => {
							const rect = element.getBoundingClientRect();
							return {
								tagName: element.tagName,
								testid: element.getAttribute('data-testid'),
								width: rect.width,
								x: rect.x,
								sectionId: element.closest('section[id]')?.id ?? null,
							};
						}),
				)
			: [];
	expect(scrollWidth, JSON.stringify(overflowing)).toBeLessThanOrEqual(320);
});

test('Home keeps the hero legible throughout its entrance', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	expect(
		await page.evaluate(() => {
			const targets = document.querySelectorAll<HTMLElement>(
				'[data-hero-name], [data-hero-year], [data-hero-glyph], [data-hero-links]',
			);
			if (!targets.length) return ['no visible content'];
			const faded: string[] = [];
			for (const el of targets) {
				const initial = el.style.animation;
				el.style.animation = 'none';
				void el.offsetHeight;
				el.style.animation = initial;
				for (const motion of el.getAnimations()) {
					motion.pause();
					for (const time of [0, 85]) {
						motion.currentTime = time;
						if (Number.parseFloat(getComputedStyle(el).opacity) < 1) {
							faded.push(el.innerText.slice(0, 32));
							break;
						}
					}
					motion.finish();
				}
			}
			return faded;
		}),
	).toEqual([]);
});
