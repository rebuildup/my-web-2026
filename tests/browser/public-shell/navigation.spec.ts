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
		await page.locator('header a[href="/about"]').first().click();
		await expect(page).toHaveURL(/\/about$/);
		await expect(nav).toHaveCount(1);
		const header = await nav.elementHandle();
		const menu = nav.getByRole('button', { name: 'Open menu' });
		const check = async () => {
			expect(documents).toEqual([]);
			expect(await page.evaluate((d) => d === document, original)).toBe(true);
			expect(await nav.evaluate((node, first) => node === first, header)).toBe(true);
			await expect(page.getByRole('main')).toHaveCount(1);
		};
		const portfolio = page.locator('[data-reactions-target="portfolio-list"]');
		const tools = page.locator('[data-reactions-target="tools-index"]');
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
		// Cross the actual heading observed by the section index. A fixed
		// scroll distance can land between two headings on either layout.
		await page.locator('#about-section-career').evaluate((heading) => {
			window.scrollBy(0, heading.getBoundingClientRect().top - innerHeight * 0.375);
		});
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(900);
		await expect.poll(() => nav.evaluate((n) => n.getBoundingClientRect().top)).toBe(0);
		const spy = page.locator('[data-section-spy="visible"]');
		await expect(spy).toBeVisible();
		await expect
			.poll(async () => spy.evaluate((n) => n.getBoundingClientRect().top))
			.toBeGreaterThanOrEqual(await nav.evaluate((n) => n.getBoundingClientRect().bottom));
		const current = spy.locator('[aria-current="location"]');
		await expect(current).toHaveAttribute('href', '#about-section-career');
		await expect(current).toBeInViewport({ ratio: 0.99 });
		await expectReachable(current);
		await move('/portfolio', portfolio);
		await page.evaluate(async () => {
			const scrolled = new Promise<void>((resolve) => {
				document.addEventListener('scroll', () => resolve(), { once: true });
			});
			window.scrollTo(0, 540);
			await scrolled;
		});
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(540);
		await move('/tools', tools);
		await page.goBack({ waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(/\/portfolio$/);
		await expect(portfolio).toBeAttached();
		await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(committedScrollY);
		await check();
		await page.goForward({ waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(/\/tools$/);
		await expect(tools).toBeAttached();
		await check();
		const notice = page.locator('[data-privacy-notice="compact"] > p a');
		await notice.click();
		await expect(page).toHaveURL(/\/privacy#data-notice$/);
		const anchor = page.locator('#data-notice');
		await expect(anchor).toBeInViewport();
		await expect
			.poll(() => anchor.evaluate((n) => n.getBoundingClientRect().top))
			.toBeGreaterThanOrEqual((await nav.evaluate((n) => n.getBoundingClientRect().bottom)) - 1);
		await check();
		await page.reload({ waitUntil: 'domcontentloaded' });
		await expect(nav).toHaveCount(1);
		await expect(anchor).toBeInViewport();
		expect(documents).toHaveLength(1);
	});
}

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

test('a narrow section index exposes the active label without hiding keyboard focus', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto('/about', { waitUntil: 'domcontentloaded' });
	await expect(page.getByTestId('analytics-consent')).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	const spy = page.locator('[data-section-spy="visible"]');
	const section = (id: string) => spy.locator(`a[href="#about-section-${id}"]`);
	const move = async (id: string) => {
		await page.locator(`#about-section-${id}`).evaluate((heading) => {
			window.scrollBy(0, heading.getBoundingClientRect().top - innerHeight * 0.32);
		});
		await expect(section(id)).toHaveAttribute('aria-current', 'location');
		await expect(section(id)).toBeInViewport({ ratio: 0.99 });
		await expectReachable(section(id));
	};
	await move('future');
	await page.setViewportSize({ width: 320, height: 900 });
	await expect(section('future')).toBeInViewport({ ratio: 0.99 });
	await section('interests').focus();
	await page.keyboard.press('Tab');
	await expect(section('skills')).toBeFocused();
	await expectReachable(section('skills'));
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/#about-section-skills$/);
	await expect(section('skills')).toHaveAttribute('aria-current', 'location');
	await expect(page.locator('#about-section-skills')).toBeInViewport();
	await expect(page.locator('#about-section-skills')).toBeFocused();
	await page.locator('#about-section-skills').evaluate((heading) => {
		const n = heading.getBoundingClientRect();
		if (
			n.top <
			(document.querySelector('[data-section-spy]')?.getBoundingClientRect().bottom ?? 0) - 1
		)
			throw Error('Hidden section heading');
	});
	// A section begins below the title and can fill a viewport by itself.
	// Exercise the actual return to the document start.
	await page.keyboard.press('Home');
	await expect(page.locator('#about-hero-title')).toBeInViewport();
	await expect(page.locator('#about-main')).toBeFocused();
	await expect(page.locator('[data-section-spy]')).toHaveAttribute('data-section-spy', 'hidden');
	await page.keyboard.press('Tab');
	await expect(page.locator('#about-main a[href]').first()).toBeFocused();
	await page.locator('#about-footer-heading').evaluate((heading) => {
		window.scrollBy(0, heading.getBoundingClientRect().top - innerHeight * 0.29);
	});
	const elsewhere = spy.locator('a[href="#about-footer-heading"]');
	await expect(elsewhere).toHaveAttribute('aria-current', 'location');
	await expectReachable(elsewhere);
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
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Home keeps names and work actions legible throughout their entrance', async ({ page }) => {
	// Fix the asset outcome: an unavailable cover moves the description into
	// the image area and hides the caption whose contrast regressed.
	await page.route('**/media/**', (route) =>
		route.fulfill({ path: 'public/fixtures/cls-cover-1600x900.png', contentType: 'image/png' }),
	);
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/#works', { waitUntil: 'domcontentloaded' });
	const caption = page.locator('[data-work-caption]');
	await expect(caption.locator('p')).toBeVisible();
	expect(
		await page.evaluate(() => {
			const targets = document.querySelectorAll<HTMLElement>(
				'[data-hero-name], [data-hero-year], [data-hero-glyph], [data-hero-links], [data-work-caption]',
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
