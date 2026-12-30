import { type Page, expect, test } from '@playwright/test';

const gallery = '[data-portfolio-view]';
const hub = 'nav[aria-label="見方 / Views"]';
const pager = 'nav[aria-label="ページ / Pages"]';

async function ready(page: Page, path = '/portfolio') {
	const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
	expect(response?.status()).toBe(200);
	await expect(page.getByTestId('analytics-consent')).toBeVisible();
}

for (const width of [320, 390]) {
	test(`a visitor can read and submit the enlarged search at ${width}px`, async ({ page }) => {
		test.setTimeout(90000);
		await page.setViewportSize({ width, height: 900 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await ready(page);
		await page.getByTestId('analytics-consent-deny').click();
		await page.evaluate(() => {
			document.documentElement.style.fontSize = '200%';
		});
		await page.evaluate(() => document.fonts.ready);
		const search = page.getByRole('searchbox', { name: '作品名' });
		const submit = page.getByRole('button', { name: '検索', exact: true });
		await expect(search).toBeInViewport({ ratio: 0.99 });
		await expect(submit).toBeInViewport({ ratio: 0.99 });
		expect(await submit.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		await search.fill('REEL');
		await submit.click();
		const results = page.locator('[data-portfolio-view="all"]');
		await expect(results.locator('a[href="/portfolio/reel-2025"]').first()).toBeVisible();
		// Issue #1781 — withheld works never reach the catalogue, not
		// even as a search hit.
		await expect(results.locator('a[href="/portfolio/multislicer"]')).toHaveCount(0);
		await expect(results.locator('a[href="/portfolio/ac-test"]')).toHaveCount(0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			width,
		);
	});
}

for (const [width, canvas] of [
	[390, 358],
	// Issue #1781 removed the pet-companion corridor, so the tablet
	// canvas keeps only the two 24px gutters.
	[834, 834 - 2 * 24],
	[1280, 1024],
	[1440, 1024],
] as const) {
	test(`visible choices and correct selection across all four galleries at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await ready(page);
		const views = page.locator(hub);
		const doc = await page.evaluateHandle(() => document);
		const links = views.locator('a');
		await expect(links).toHaveCount(4);
		for (const [index, word] of ['すべて', '開発', '映像', 'デザイン'].entries()) {
			const link = links.nth(index);
			const count = (await link.innerText()).match(/\d+/)?.[0];
			expect(count).toBeTruthy();
			await expect(link).toHaveAccessibleName(new RegExp(`^${word}\\s*${count}\\s*件`));
		}
		for (const [view, name] of [
			['all', 'すべて'],
			['development', '開発'],
			['video', '映像'],
			['design', 'デザイン'],
			['all', 'すべて'],
		] as const) {
			const link = links.filter({ hasText: name });
			await expect(link).toBeInViewport();
			expect(
				await link.evaluate((el) => {
					const b = el.getBoundingClientRect();
					return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
				}),
			).toBe(true);
			await link.click();
			await expect(views.locator('[aria-current="page"]')).toHaveCount(1);
			await expect(link).toHaveAttribute('aria-current', 'page');
			await expect(page.getByRole('searchbox', { name: '作品名' })).toHaveValue('');
			await expect(page.locator(`[data-portfolio-view="${view}"]`)).toBeVisible();
			expect(await page.evaluate((d) => document === d, doc)).toBe(true);
			const size = await page.locator(gallery).boundingBox();
			expect(Math.round(size?.width ?? 0)).toBe(canvas);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
			).toBeLessThanOrEqual(0);
			await expect(page.locator(`${gallery} > li`).first()).toContainText(
				/開発|映像|デザイン|その他/,
			);
		}
	});
}
for (const width of [390, 1280]) {
	test.describe(`task completion at ${width}px`, () => {
		test.use({ viewport: { width, height: 900 }, hasTouch: width === 390 });
		test('search by full title, open the same work and return with the same filters', async ({
			page,
		}) => {
			// Issue #1781 — the published selection is one page per view,
			// so the search/filter round-trip runs inside `development`.
			await ready(page, '/portfolio?view=development');
			await page.getByTestId('analytics-consent-deny').click();
			await expect(page.locator('[data-portfolio-view="development"]')).toBeVisible();
			const field = page.getByRole('searchbox', { name: '作品名' });
			const target = '宇部高専キャンパスマップ';
			await field.fill(target);
			await field.press('Enter');
			await expect(page.locator(`${gallery} > li`)).toHaveCount(1);
			const url = page.url();
			expect(new URL(url).searchParams.get('q')).toBe(target);
			await expect(page.locator(pager)).toHaveCount(0);
			const link = page
				.locator(`${gallery} a[href="/portfolio/ube-kosen-map"]`)
				.filter({ hasText: target });
			const nav = await page.locator('nav[aria-label="Public"]').elementHandle();
			if (width === 390) await link.tap();
			else await link.press('Enter');
			await expect(page.locator('main h1').first()).toHaveText(target);
			expect(new URL(page.url()).pathname).toBe('/portfolio/ube-kosen-map');
			await page.goBack({ waitUntil: 'domcontentloaded' });
			await expect(page).toHaveURL(url);
			await expect(field).toHaveValue(target);
			await expect(link).toBeVisible();
			expect(
				await page.locator('nav[aria-label="Public"]').evaluate((el, old) => el === old, nav),
			).toBe(true);
			await page.reload({ waitUntil: 'domcontentloaded' });
			await expect(link).toBeVisible();
			await page.getByRole('link', { name: '条件を解除' }).click();
			await expect(field).toHaveValue('');
			await expect(page).toHaveURL(/\/portfolio\?view=development$/);
		});
	});
}
test('mistyped and repeated inputs keep the index usable without inventing a result', async ({
	page,
}) => {
	for (const query of [
		'view=missing&page=1000',
		'view=video%26design',
		'view=design&view=video',
		'q=alice&q=dev',
		'q=%7B%22slug%22%3A%22ac-test%22%7D',
		'page=oops&facets=a&facets=b',
	]) {
		await ready(page, `/portfolio?${query}`);
		await expect(page.locator('[data-portfolio-view="all"]')).toBeVisible();
		await expect(page.getByRole('searchbox', { name: '作品名' })).toHaveValue('');
		await expect(page.locator('[data-portfolio-filter]')).toHaveCount(0);
		await expect(page.locator(`${hub} a[href*="view=development"]`)).toHaveAttribute(
			'href',
			'/portfolio?view=development',
		);
	}
	await expect(page.locator(`${gallery} > li`).first()).toBeVisible();
	const response = await page.goto('/portfolio?view=develop&q=no-work-in-this-collection-9842');
	expect(response?.status()).toBe(200);
	await expect(page.locator('[data-portfolio-empty="development"]')).toContainText(
		'条件に合う作品',
	);
	await expect(page.locator(gallery)).toHaveCount(0);
	await page.getByRole('link', { name: 'すべての作品に戻る' }).click();
	await expect(page.locator('[data-portfolio-view="all"]')).toBeVisible();
});

test('Development shows identifiable sources, Video distinguishes a detail from a play control', async ({
	page,
}) => {
	await ready(page, '/portfolio?view=development');
	const exhibits = page.locator('[data-portfolio-view="development"] article');
	// Measure after the grid has settled: font swap and lazy cover decode
	// can move figure boxes, and a zero-size rect reads as "left side".
	await page.evaluate(() => document.fonts.ready);
	await expect(exhibits.locator('figure').first()).toBeVisible();
	const sides = await exhibits.locator('figure').evaluateAll((els) =>
		els.slice(0, 6).map((el) => {
			const b = el.getBoundingClientRect();
			return b.left + b.width / 2 < innerWidth / 2;
		}),
	);
	// Issue #1781 — the published development view holds two works; the
	// figure-side contract is unchanged.
	expect(sides).toHaveLength(2);
	expect(new Set(sides).size).toBe(2);
	await page.goto('/portfolio?view=development&q=ido-bata');
	await expect(exhibits).toHaveCount(1);
	await expect(exhibits).toContainText('Discord');
	await expect(
		exhibits.locator('a[href="https://github.com/ido-bata/ido-bata-server-bot"]'),
	).toBeVisible();
	await page.goto('/portfolio?view=video&q=REEL');
	const detail = page.locator(`${gallery} a[href="/portfolio/reel-2025"]`);
	await expect(detail).toContainText('REEL 2025');
	await expect(detail).not.toContainText('▶');
	// The contract is that the index card never embeds a player, not
	// that it has no figure at all.
	await expect(detail.locator('figure iframe')).toHaveCount(0);
	await expect(page.locator('main iframe')).toHaveCount(0);
});
