import { expect, test } from '@playwright/test';

// Exercise the deployed gallery, including the gap before hydration. A
// successful browser request alone cannot prove which work is selectable.
const asset =
	'/media/portfolio/notion/68e61e9cf17c3fcb8ff07619dd26f95fcd11001f81186ad78b298b50637c9c31.png';

for (const width of [390, 1280]) {
	for (const persistent of [false, true]) {
		test(`a ${persistent ? 'persistent' : 'temporary'} cover failure preserves ac-test at ${width}px`, async ({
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
			await page.goto('/portfolio?q=ac-test', { waitUntil: 'domcontentloaded' });
			const card = page.locator('main [data-portfolio-view] a[href="/portfolio/ac-test"]');
			await expect(card).toContainText('ac-test');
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
			await expect(page).toHaveURL(/\/portfolio\/ac-test$/);
			await expect(page.locator('main h1')).toContainText('ac-test');
		});
	}
}

// This work sits deep in the paginated gallery — which page that is
// depends on the dataset, so the spec searches for it. Check its real
// object key and its own anchor, even with scripts disabled.
const later =
	'/media/portfolio/baramoji/thumbnail/02f697a76206301d45912dcc363ea97274928076d2ba0be2f759f4bc1c0d4674.jpg';
for (const width of [390, 1280]) {
	for (const scripting of [true, false]) {
		test(`a distant work keeps its own cover at ${width}px with scripting ${scripting}`, async ({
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
				// The gallery paginates (`pageSizeForView('all')` = 24) and the
				// work's page is a property of the dataset, not the contract —
				// find the page that renders it rather than assuming page one.
				const list = page.locator('main [data-portfolio-view="all"]');
				const card = list.locator('a[href="/portfolio/baramoji"]');
				for (let pg = 1; pg <= 6; pg += 1) {
					await page.goto(pg === 1 ? '/portfolio' : `/portfolio?page=${pg}`, {
						waitUntil: 'load',
					});
					if ((await card.count()) > 0) break;
				}
				await expect(card).toContainText(/BaraMoji/i);
				await expect(card).not.toBeInViewport();
				if (scripting) {
					await page.getByTestId('analytics-consent-deny').click();
					await expect(page.getByTestId('analytics-consent-deny')).toBeHidden();
					expect(requests).not.toContain(later);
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
