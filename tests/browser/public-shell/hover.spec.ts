import { type Locator, type Page, expect, test } from '@playwright/test';

const timeline = /\/hover-timeline(?:-[^/?]+)?\.(?:ts|js)(?:\?.*)?$/;
async function open(page: Page) {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/about', { waitUntil: 'domcontentloaded' });
	await expect(page.getByTestId('analytics-consent')).toBeVisible();
	return page.getByTestId('public-nav-desktop').locator('a[href="/portfolio"]');
}

async function resting(link: Locator) {
	return link.evaluate((el) =>
		[...el.querySelectorAll<HTMLElement>('[data-btn-char]')].every((char) => {
			const y = new DOMMatrixReadOnly(getComputedStyle(char).transform).m42;
			const box = char.getBoundingClientRect();
			return (
				Math.abs(y) < 0.25 &&
				box.height > 0 &&
				box.top >= el.getBoundingClientRect().top - 2 &&
				box.bottom <= el.getBoundingClientRect().bottom + 2
			);
		}),
	);
}

test('the public bar keeps glyphs and destinations when hover arrives late', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	let release = () => {};
	const ready = new Promise<void>((resolve) => {
		release = resolve;
	});
	let requests = 0;
	await page.route(timeline, async (route) => {
		requests++;
		await ready;
		await route.continue();
	});
	try {
		const link = await open(page);
		expect(requests).toBe(0);
		await expect(link.locator('[data-btn-char]').first()).toBeVisible();
		await link.hover();
		await expect.poll(() => requests).toBe(1);
		await page.mouse.move(3, 180);
		const settled = page.waitForResponse(timeline);
		release();
		await settled;
		const next = page.getByTestId('public-nav-desktop').locator('a[href="/contact"]');
		await next.hover();
		await expect
			.poll(() =>
				next.locator('[data-btn-fill]').evaluate((e) => Number(getComputedStyle(e).opacity)),
			)
			.toBeGreaterThan(0.95);
		expect(await link.locator('[data-btn-fill]').evaluate((e) => getComputedStyle(e).opacity)).toBe(
			'0',
		);
		expect(await resting(link)).toBe(true);
		await page.mouse.move(3, 180);
		await expect
			.poll(() =>
				next.locator('[data-btn-fill]').evaluate((e) => Number(getComputedStyle(e).opacity)),
			)
			.toBe(0);
		await expect.poll(() => resting(next)).toBe(true);
		expect(requests).toBe(1);
		await next.focus();
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(/\/contact$/);
	} finally {
		release();
	}
});

test('a failed hover request leaves a usable text link', async ({ page }) => {
	let failures = 0;
	await page.route(timeline, (route) => {
		failures++;
		return route.abort();
	});
	const link = await open(page);
	await link.hover();
	await expect.poll(() => failures).toBeGreaterThan(0);
	await expect(link).toHaveText('ポートフォリオ');
	expect(await resting(link)).toBe(true);
	await link.click();
	await expect(page).toHaveURL(/\/portfolio\/?$/);
	await expect(page.locator('main h1').first()).toBeVisible();
});

test('the reaction label stays inside its clip while the pointer leaves', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto('/about');
	await page.getByTestId('analytics-consent-deny').click();
	const add = page.getByTestId('home-reactions-open-picker');
	await expect(add).toHaveText('リアクションを追加');
	await add.hover();
	await expect
		.poll(() => add.locator('[data-btn-fill]').evaluate((e) => Number(getComputedStyle(e).opacity)))
		.toBeGreaterThan(0.95);
	await add.evaluate((el) => {
		el.addEventListener(
			'pointerleave',
			() => {
				const letters = Array.from(el.querySelectorAll('[data-btn-char]'));
				const start = performance.now();
				const sample = () => {
					for (const letter of letters) {
						const clip = (letter.parentElement ?? el).getBoundingClientRect();
						const rect = letter.getBoundingClientRect();
						if (rect.top < clip.top - 1 || rect.bottom > clip.bottom + 1) {
							el.setAttribute('data-motion-result', 'clipped');
							return;
						}
					}
					if (performance.now() - start < 700) requestAnimationFrame(sample);
					else
						el.setAttribute(
							'data-motion-result',
							letters.length === 'リアクションを追加'.length ? 'visible' : 'missing',
						);
				};
				requestAnimationFrame(sample);
			},
			{ once: true },
		);
	});
	await page.mouse.move(3, 180);
	await expect(add).toHaveAttribute('data-motion-result', 'visible');
	await expect.poll(() => resting(add)).toBe(true);
});
