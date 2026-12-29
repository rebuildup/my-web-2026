import { type Page, expect, test } from '@playwright/test';
import snapshot from '../../../src/portfolio/notion/snapshot.json' with { type: 'json' };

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
		await search.fill('MultiSlicer');
		await submit.click();
		const results = page.locator('[data-portfolio-view="all"]');
		await expect(results.locator('a[href="/portfolio/multislicer"]').first()).toBeVisible();
		await expect(results.locator('a[href="/portfolio/ac-test"]')).toHaveCount(0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			width,
		);
	});
}

for (const [width, failures] of [
	[390, 1],
	[1280, 2],
] as const) {
	test(`the development work survives a failed catalogue read on Back at ${width}px`, async ({
		page,
	}) => {
		test.setTimeout(60_000);
		await page.setViewportSize({ width, height: 900 });
		// ac-test sits past the first development page in the v2 catalogue;
		// the search keeps it on page one without changing the read path.
		await ready(page, '/portfolio?view=development&q=ac-test');
		await page.getByTestId('analytics-consent-deny').click();
		const start = page.url();
		const href = '/portfolio/ac-test';
		const work = page.locator(
			'[data-portfolio-view="development"] h2 a[href="/portfolio/ac-test"]',
		);
		await expect(work).toHaveText('ac-test');
		await page.evaluate(() => document.fonts.ready);
		await work.evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
		const top = () => work.evaluate((link) => link.getBoundingClientRect().top);
		const before = await top();
		await work.click();
		await expect(page).toHaveURL(new URL(href, start).href);
		await expect(page.locator('main h1').first()).toHaveText('ac-test');
		let attempts = 0;
		const catalogue = (url: URL) =>
			url.pathname.includes('_serverFn') && decodeURIComponent(url.search).includes('cursor');
		await page.route(catalogue, async (route) => {
			expect(route.request().method()).toBe('GET');
			if (++attempts > failures) return route.continue();
			return route.fulfill({
				status: 503,
				contentType: 'text/plain',
				body: 'upstream-test-marker',
			});
		});
		const finished = page.waitForResponse(
			(response) => catalogue(new URL(response.url())) && attempts === 2,
		);
		await page.goBack({ waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(start);
		// Cached markup can briefly show the right work before a 503 replaces
		// the entire page. Inspect it only after the new request completes.
		await expect.poll(() => attempts, { timeout: 10_000 }).toBe(2);
		const response = await finished;
		expect(response.status()).toBe(failures === 1 ? 200 : 503);
		// The unavailable gateway body is deliberately cancelled. The alert
		// below is its terminal state. A successful response must finish.
		if (failures === 1) await response.finished();
		if (failures === 2) {
			const retry = page.getByRole('button', { name: '再試行する', exact: true });
			await expect(retry).toBeVisible();
			await expect(page.getByRole('main')).toHaveCount(1);
			await expect(page.locator('main h1')).toHaveText(['制作物']);
			await expect(page.locator('[data-catalogue]')).toHaveCount(0);
			await expect(page.getByRole('alert')).toContainText(
				'「開発」の作品一覧を読み込めませんでした。',
			);
			await expect(work).toHaveCount(0);
			await expect(page.locator('body')).not.toContainText('upstream-test-marker');
			await retry.press('Enter');
			await expect(work).toBeFocused();
			await expect(page.getByRole('main')).toHaveCount(1);
			await expect(page.locator('main h1')).toHaveText(['制作物']);
		}
		await expect(work).toHaveText('ac-test');
		await expect(page.locator(`${hub} a[aria-current]`).filter({ hasText: '開発' })).toBeVisible();
		await expect(page).toHaveURL(start);
		await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThanOrEqual(8);
		await expect(work).toBeInViewport();
		expect(attempts).toBe(failures === 2 ? 3 : 2);
		await work.press('Enter');
		await expect(page).toHaveURL(new URL(href, start).href);
		await expect(page.locator('main h1').first()).toHaveText('ac-test');
	});
}

for (const [width, canvas] of [
	[390, 358],
	// Home reserves a 68px companion margin in addition to its two 24px gutters.
	[834, 834 - 68 - 2 * 24],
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
			await ready(page, '/portfolio?facets=video&facets=design');
			await page.getByTestId('analytics-consent-deny').click();
			await expect(page.locator('[data-catalogue] summary')).toContainText('映像 / デザイン');
			const development = page.locator(`${hub} a`).filter({ hasText: '開発' });
			if (width === 390) await development.tap();
			else await development.press('Enter');
			await expect(page.locator('[data-portfolio-view="development"]')).toBeVisible();
			expect(new URL(page.url()).searchParams.get('facets')).toBe('video,design');
			const field = page.getByRole('searchbox', { name: '作品名' });
			const target = 'Aeスクリプト Aulymo_v03';
			await field.fill(target);
			await field.press('Enter');
			await expect(page.locator(`${gallery} > li`)).toHaveCount(1);
			const url = page.url();
			expect(new URL(url).searchParams.get('q')).toBe(target);
			await expect(page.locator(pager)).toHaveCount(0);
			const link = page
				.locator(`${gallery} a[href="/portfolio/aulymo-v03"]`)
				.filter({ hasText: target });
			const nav = await page.locator('nav[aria-label="Public"]').elementHandle();
			if (width === 390) await link.tap();
			else await link.press('Enter');
			await expect(page.locator('main h1').first()).toHaveText(target);
			expect(new URL(page.url()).pathname).toBe('/portfolio/aulymo-v03');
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
		test('controls identify the real page and restore the actual tile after detail', async ({
			page,
		}) => {
			await ready(page, '/portfolio?view=design');
			await page.getByTestId('analytics-consent-deny').click();
			const steps = page.locator(pager);
			await expect(steps.locator('[aria-current="page"]')).toHaveText('1');
			await expect(steps.getByRole('button', { name: '前のページ' })).toBeDisabled();
			const left = await steps.locator('button').first().boundingBox();
			const next = steps.getByRole('link', { name: '次のページ' });
			const right = await next.boundingBox();
			if (!left || !right) throw Error('missing arrows');
			expect(Math.abs((left.x + right.x + right.width) / 2 - width / 2)).toBeLessThan(2);
			if (width === 390) await next.tap();
			else await next.press('Enter');
			await expect(steps.locator('[aria-current="page"]')).toHaveText('2');
			expect(new URL(page.url()).searchParams.get('page')).toBe('2');
			const tile = page.locator(`${gallery} a[href^="/portfolio/"]`).last();
			const href = await tile.getAttribute('href');
			expect(href).toBeTruthy();
			const title = snapshot.records.find((work) => href === `/portfolio/${work.slug}`)?.title;
			await tile.scrollIntoViewIfNeeded();
			await page.evaluate(() => document.fonts.ready);
			// A deferred cover keeps a placeholder (with a noscript fallback)
			// until the tile nears the viewport, then swaps in the real
			// figure. `before` must be captured after that swap, or Back
			// looks like it changed the tile's images.
			await expect(tile.locator('noscript')).toHaveCount(0);
			const offset = await tile.evaluate((el) => el.getBoundingClientRect().top);
			const origin = page.url();
			const images = () =>
				tile.locator('img').evaluateAll((items) => items.map((image) => image.getAttribute('src')));
			const before = await images();
			const hit = () =>
				tile.evaluate((el) => {
					const r = el.getBoundingClientRect();
					return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
				});
			expect(await hit()).toBe(true);
			await tile.click();
			await expect(page).toHaveURL(new URL(href ?? '', origin).href);
			if (title) await expect(page.locator('main h1').first()).toHaveText(title);
			await page.goBack({ waitUntil: 'domcontentloaded' });
			await expect(page).toHaveURL(origin);
			await expect(tile).toHaveAttribute('href', href ?? '');
			await expect.poll(images).toEqual(before);
			await expect.poll(hit).toBe(true);
			// Back must identify a usable tile before any subresource finishes.
			await expect(tile).toBeInViewport();
			await expect
				.poll(() =>
					tile.evaluate((el) => el.getBoundingClientRect().top).then((y) => Math.abs(y - offset)),
				)
				.toBeLessThanOrEqual(8);
			await page.reload({ waitUntil: 'domcontentloaded' });
			await expect(tile).toHaveAttribute('href', href ?? '');
			await expect(steps.locator('[aria-current="page"]')).toHaveText('2');
			await steps.getByRole('link', { name: '前のページ' }).click();
			await expect(steps.locator('[aria-current="page"]')).toHaveText('1');
			await page.goBack({ waitUntil: 'domcontentloaded' });
			await expect(steps.locator('[aria-current="page"]')).toHaveText('2');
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
	const exhibits = page.locator(`${gallery} article`);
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
	expect(new Set(sides).size).toBe(2);
	await page.goto('/portfolio?view=development&q=ac-test');
	await expect(exhibits).toHaveCount(1);
	await expect(exhibits).toContainText('AtCoder / cargo-compete / YAML');
	await expect(exhibits.locator('a[href="https://github.com/rebuildup/ac-test"]')).toBeVisible();
	await page.goto('/portfolio?view=develop&q=AULYMO%20v0.3');
	await expect(exhibits).toHaveCount(1);
	await expect(exhibits.locator('h2 a')).toHaveAttribute('href', '/portfolio/aulymo-v03');
	await page.goto('/portfolio?view=video&q=alice');
	const detail = page.locator(`${gallery} a[href="/portfolio/alice"]`);
	await expect(detail).toHaveText(/Alice in 冷凍庫 文字pv.*動画と詳細/);
	await expect(detail).not.toContainText('▶');
	// v2 gives alice a cover frame; the contract is that the index card
	// never embeds a player, not that it has no figure at all.
	await expect(detail.locator('figure iframe')).toHaveCount(0);
	await expect(page.locator('main iframe')).toHaveCount(0);
});

// A fixed window.scrollY midway through a list cannot detect a shorter
// document clamping the saved position while a footer request is pending.
for (const width of [390, 1280]) {
	test(`returning at the end of Video keeps the last work and Share in place through a failed read at ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await ready(page, '/portfolio?view=video&page=3');
		await page.getByTestId('analytics-consent-deny').click();
		const panel = page.locator('[data-reactions-target="portfolio-list"]');
		await expect(
			panel
				.getByTestId('home-reactions-open-picker')
				.or(panel.getByText('現在、リアクションを利用できません。')),
		).toBeVisible();
		const tile = page
			.locator('[data-portfolio-view="video"] > li:last-of-type a[href^="/portfolio/"]')
			.first();
		await expect(tile).toBeVisible();
		const href = await tile.getAttribute('href');
		const title = snapshot.records.find((work) => href === `/portfolio/${work.slug}`)?.title;
		if (!href || !title) throw new Error('Unknown final video');
		const start = page.url();
		await page.evaluate(async () => {
			await document.fonts.ready;
			scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
		});
		await expect
			.poll(() =>
				page.evaluate(() => document.documentElement.scrollHeight - scrollY - innerHeight),
			)
			.toBeLessThan(2);
		const top = () => tile.evaluate((el) => el.getBoundingClientRect().top);
		const oldTop = await top();
		const onTile = await tile.evaluate((el) => {
			const r = el.getBoundingClientRect();
			return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
		});
		expect(onTile).toBe(true);
		await tile.click();
		await expect(page).toHaveURL(new URL(href, start).href);
		await expect(page.locator('main h1').first()).toHaveText(title);
		let release = () => {};
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		await page.route(
			(url) => url.search.includes('portfolio-list'),
			async (route) => {
				await gate;
				await route.abort();
			},
		);
		try {
			await page.goBack({ waitUntil: 'domcontentloaded' });
			await expect(page).toHaveURL(start);
			await expect(page.getByText('リアクションを読み込んでいます。')).toBeVisible();
			await expect(tile).toHaveAttribute('href', href);
			// Measure after layout and history restoration, before resolving the delayed request.
			await page.evaluate(
				() =>
					new Promise<void>((resolve) =>
						requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
					),
			);
			expect(Math.abs((await top()) - oldTop)).toBeLessThanOrEqual(8);
			const share = panel.getByRole('button', { name: 'リンクをコピー' });
			await share.focus();
			await expect(share).toBeFocused();
			release();
			await expect(panel.getByText('現在、リアクションを利用できません。')).toBeVisible();
			await expect(share).toBeFocused();
			await expect(panel.getByTestId('home-reactions-open-picker')).toHaveCount(0);
			const shareUrl = await panel.getByRole('link', { name: 'Xで共有' }).getAttribute('href');
			expect(new URL(shareUrl ?? '').searchParams.get('url')).toBe(start);
			expect(Math.abs((await top()) - oldTop)).toBeLessThanOrEqual(8);
		} finally {
			release();
		}
	});
}
