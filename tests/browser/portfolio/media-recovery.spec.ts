import { expect, test } from '@playwright/test';

// Exercise the deployed gallery, including the gap before hydration. A
// successful browser request alone cannot prove which work is selectable.
// Issue #1781 — the fixtures name published works only; an unpublished
// slug's card never reaches the DOM.
const asset =
	'/media/portfolio/ugoita/thumbnail/43fa852ac69fbd2aef2cf2d7709e596f2aa2b6d744c05067fa126721f149e128.jpg';

for (const width of [390, 1280]) {
	for (const persistent of [false, true]) {
		test(`a ${persistent ? 'persistent' : 'temporary'} cover failure preserves ugoita at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			let requests = 0;
			await page.route(`**${asset}`, async (route) => {
				requests += 1;
				if (persistent || requests === 1) {
					await route.fulfill({ status: 503, headers: { 'cache-control': 'no-store' }, body: '' });
					return;
				}
				await route.fulfill({
					contentType: 'image/svg+xml',
					body: '<svg xmlns="http://www.w3.org/2000/svg" width="37" height="67"><rect width="37" height="67" fill="green"/></svg>',
				});
			});
			await page.goto('/portfolio', { waitUntil: 'domcontentloaded' });
			const card = page.locator('main [data-portfolio-view] a[href="/portfolio/ugoita"]');
			await expect(card).toContainText('動いたっ');
			await card.scrollIntoViewIfNeeded();
			await expect.poll(() => requests).toBe(2);
			if (persistent) {
				await expect(card).toContainText('画像を表示できません');
				await expect(card.locator('img')).toHaveCount(0);
			} else {
				const recovered = card.locator('img');
				await expect(recovered).toHaveAttribute('src', new RegExp(`${asset}$`));
				await expect
					.poll(() => recovered.evaluate((img: HTMLImageElement) => img.naturalWidth))
					.toBe(37);
				await expect(recovered).toHaveCSS('object-fit', 'contain');
			}
			await page.getByTestId('analytics-consent-deny').click();
			expect(requests).toBe(2);
			await card.press('Enter');
			await expect(page).toHaveURL(/\/portfolio\/ugoita$/);
			await expect(page.locator('main h1')).toContainText('動いたっ');
		});
	}
}

// The release selection lists four works, so every card sits on the
// first page — but the offscreen-cover contract still applies: a cover
// whose slot is outside the viewport plus the observer margin is not
// requested until the visitor approaches it. Check the real object key
// and its own anchor, even with scripts disabled.
const later =
	'/media/portfolio/ugoita/thumbnail/43fa852ac69fbd2aef2cf2d7709e596f2aa2b6d744c05067fa126721f149e128.jpg';
for (const width of [390, 1280]) {
	for (const scripting of [true, false]) {
		test(`a published work keeps its own cover at ${width}px with scripting ${scripting}`, async ({
			browser,
			baseURL,
		}) => {
			const context = await browser.newContext({
				baseURL,
				javaScriptEnabled: scripting,
				viewport: { width, height: 900 },
				hasTouch: width === 390,
			});
			try {
				const page = await context.newPage();
				const requests: string[] = [];
				await page.route('**/media/portfolio/**', (route) => {
					const path = new URL(route.request().url()).pathname;
					requests.push(path);
					const size = path === later ? 71 : 37;
					return route.fulfill({
						contentType: 'image/svg+xml',
						body: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="32"><rect width="${size}" height="32" fill="green"/></svg>`,
					});
				});
				await page.goto('/portfolio', { waitUntil: 'load' });
				const list = page.locator('main [data-portfolio-view="all"]');
				const card = list.locator('a[href="/portfolio/ugoita"]');
				await expect(card).toContainText(/動いたっ/);
				// Whether the slot starts outside the observer margin is a
				// property of the rendered geometry, so measure it instead
				// of assuming a dataset position.
				const box = await card.boundingBox();
				const deferred = box !== null && box.y > 900 + 180;
				if (scripting) {
					await page.getByTestId('analytics-consent-deny').click();
					await expect(page.getByTestId('analytics-consent-deny')).toBeHidden();
					if (deferred) expect(requests).not.toContain(later);
					const before = await card.boundingBox();
					if (width === 390) await card.scrollIntoViewIfNeeded();
					else await card.focus();
					await expect(card.locator('img')).toHaveAttribute('src', new RegExp(`${later}$`));
					await expect
						.poll(async () => Math.round((await card.boundingBox())?.height ?? 0))
						.toBe(Math.round(before?.height ?? -1));
				} else await card.scrollIntoViewIfNeeded();
				const image = card.locator('img');
				await expect(image).toHaveAttribute('src', new RegExp(`${later}$`));
				await expect.poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(71);
				await expect(image).toHaveCSS('object-fit', 'contain');
				if (scripting) {
					await list.locator('li').first().scrollIntoViewIfNeeded();
					await card.scrollIntoViewIfNeeded();
					await expect(image).toBeInViewport();
					expect(requests.filter((path) => path === later)).toHaveLength(1);
				}
			} finally {
				await context.close();
			}
		});
	}
}
