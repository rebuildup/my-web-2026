import { expect, test } from '@playwright/test';
import { PAGE_CONTENT_SECTIONS } from '../../scripts/prod/smoke-routes.mjs';

/**
 * Deployed Worker smoke.
 *
 * Same checks work for the local `pnpm dev` server and a real
 * Cloudflare Worker deployment. The only difference is the base
 * URL — see playwright.config.ts#use.baseURL. When PLAYWRIGHT_BASE_URL
 * points at the deployed Worker (post-`pnpm deploy`), these tests
 * are the real-resource smoke that #009 requires.
 *
 * The D1 / R2 endpoints return 200/404 respectively; the test asserts
 * the documented status codes and JSON shapes from src/http/hono.ts.
 */
test.describe('deployed Worker smoke', () => {
	test('GET / responds 200 HTML', async ({ request }) => {
		const res = await request.get('/');
		expect(res.status()).toBe(200);
		const body = await res.text();
		expect(body).toContain('my-web-2026');
	});

	test('GET /api/v1/health responds 200 JSON ping', async ({ request }) => {
		const res = await request.get('/api/v1/health');
		expect(res.status()).toBe(200);
		const body = await res.json();
		expect(body.status).toBe('ok');
	});

	test('GET /api/v1/db/ping responds 200 with one=1', async ({ request }) => {
		const res = await request.get('/api/v1/db/ping');
		expect(res.status()).toBe(200);
		const body = await res.json();
		expect(body.one).toBe(1);
	});

	test('GET /api/v1/media/ping responds 404 key_not_found', async ({ request }) => {
		const res = await request.get('/api/v1/media/ping');
		// R2 bucket is reachable but the probe key is intentionally absent.
		expect(res.status()).toBe(404);
		const body = await res.json();
		expect(body.status).toBe('key_not_found');
	});

	test('a plaintext origin does not answer with HSTS (Issue #446)', async ({
		baseURL,
		request,
	}, testInfo) => {
		// `pnpm preview` serves `http://127.0.0.1:3000`, so this suite's
		// default base URL is plaintext. RFC 6797 §7.2 requires a user
		// agent to IGNORE an HSTS header received over insecure transport,
		// so a header here would be inert — and, worse, it would read as
		// "HTTPS is configured here" for a response that proves nothing.
		const origin = baseURL ?? testInfo.project.use.baseURL ?? '';
		test.skip(
			!origin,
			'no base URL is configured, so there is no origin to make a statement about',
		);
		test.skip(
			new URL(origin).protocol !== 'http:',
			'an HTTPS base URL was supplied; the positive case is covered by tests/contract/edge/transport-security.test.ts and the production smoke',
		);
		const res = await request.get('/');
		expect(res.headers()['strict-transport-security']).toBeUndefined();
	});
});

/**
 * Home page composition (Issue #21, compressed by Issue #884;
 * rebuilt by Issue #1474).
 *
 * Verifies the rebuilt surface — hero, works gallery, GitHub profile
 * band, footer — plus the footer landmark and the single
 * `<h1>` invariant. Skips assertions on exact prose so Japanese /
 * English copy can land in any ticket without breaking this smoke.
 */
test.describe('home page composition', () => {
	// A labelled but empty section passed the heading check until #1742.
	for (const width of [390, 1280]) {
		test(`direct GitHub link exposes the owner and profile before startup at ${width}px`, async ({
			browser,
			baseURL,
		}) => {
			const context = await browser.newContext({
				baseURL,
				javaScriptEnabled: false,
				viewport: { width, height: 900 },
			});
			try {
				const page = await context.newPage();
				await page.goto('/#github', { waitUntil: 'domcontentloaded' });
				const section = page.locator('#github');
				await expect(section.getByRole('link', { name: /samuido.*@rebuildup/ })).toHaveAttribute(
					'href',
					'https://github.com/rebuildup',
				);
				await expect(section.getByRole('link')).toBeInViewport();
				const pictures = section.locator('picture img');
				const ids = ['identity', 'vitals', 'top-languages', 'activity-map', 'stack'];
				await expect(pictures).toHaveCount(ids.length);
				for (const [index, id] of ids.entries()) {
					const image = pictures.nth(index);
					await expect(image).toBeVisible();
					await expect(image).toHaveAttribute('src', `/api/v1/github-profile/${id}?theme=light`);
					await expect(image).toHaveAttribute('alt', /\S/);
					const { src, width: naturalWidth } = await image.evaluate(
						async (img: HTMLImageElement) => {
							await img.decode();
							return { src: img.currentSrc, width: img.naturalWidth };
						},
						undefined,
						{ timeout: 5000 },
					);
					expect(naturalWidth).toBeGreaterThan(0);
					const url = new URL(src);
					expect(url.pathname).toBe(`/api/v1/github-profile/${id}`);
					expect(url.searchParams.get('layout')).toBe(width < 768 ? 'mobile' : null);
				}
			} finally {
				await context.close();
			}
		});
	}

	// A decoded SVG may still paint no numbers. Compare the same response
	// with its entrance paused and with its final, animation-free geometry.
	test('the first profile frame preserves its data when motion stalls', async ({ page }) => {
		for (const layout of ['', '&layout=mobile']) {
			for (const id of ['vitals', 'top-languages', 'activity-map']) {
				const response = await page.request.get(
					`/api/v1/github-profile/${id}?theme=light${layout}`,
				);
				expect(response.ok()).toBe(true);
				const svg = await response.text();
				expect(svg).toContain('<svg');
				const [paused, stationary] = await page.evaluate(async (source) => {
					const ink = async (rule: string) => {
						const asset = source.replace('</svg>', `<style>*{${rule}!important}</style></svg>`);
						const image = new Image();
						const url = URL.createObjectURL(new Blob([asset], { type: 'image/svg+xml' }));
						try {
							image.src = url;
							await image.decode();
							const canvas = document.createElement('canvas');
							canvas.width = image.naturalWidth;
							canvas.height = image.naturalHeight;
							const context = canvas.getContext('2d');
							if (!context) throw Error('missing canvas');
							context.fillStyle = '#fff';
							context.fillRect(0, 0, canvas.width, canvas.height);
							context.drawImage(image, 0, 0);
							const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
							let weight = 0;
							for (let i = 0; i < pixels.length; i += 4) {
								const sum = (pixels[i] ?? 255) + (pixels[i + 1] ?? 255) + (pixels[i + 2] ?? 255);
								// Exclude hairlines and pale panel backgrounds.
								weight += Math.max(0, 600 - sum);
							}
							return weight;
						} finally {
							URL.revokeObjectURL(url);
						}
					};
					return Promise.all([ink('animation-play-state:paused'), ink('animation:none')]);
				}, svg);
				expect(stationary, id).toBeGreaterThan(0);
				// Changes to transients are expected. A mostly blank panel is not.
				expect(paused, id + layout).toBeGreaterThan(stationary * 0.8);
			}
		}
	});

	for (const failure of ['identity', 'all']) {
		test(`keeps the profile usable after ${failure} images fail`, async ({ page }) => {
			await page.setViewportSize({ width: 390, height: 900 });
			await page.route('**/api/v1/github-profile/**', (route) =>
				failure === 'all' || new URL(route.request().url()).pathname.endsWith('/identity')
					? route.abort()
					: route.continue(),
			);
			await page.goto('/#github');
			const section = page.locator('#github');
			await expect(section.getByRole('status')).toHaveText(/画像.*表示できません/);
			await expect(section.getByRole('link', { name: /samuido.*@rebuildup/ })).toBeInViewport();
			const images = section.locator('picture img');
			await expect(images).toHaveCount(failure === 'all' ? 0 : 4);
			if (failure === 'all') {
				expect(await section.evaluate((e) => e.offsetHeight)).toBeLessThan(240);
			} else {
				await expect(images.first()).toHaveAttribute('src', /\/vitals\?/);
				await expect
					.poll(() => images.first().evaluate((e) => (e as HTMLImageElement).naturalWidth))
					.toBeGreaterThan(0);
			}
		});
	}

	test('without scripts the visible cover opens the work described below it', async ({
		browser,
		baseURL,
	}) => {
		const context = await browser.newContext({
			baseURL,
			javaScriptEnabled: false,
			viewport: { width: 390, height: 900 },
		});
		try {
			const page = await context.newPage();
			await page.goto('/#works', { waitUntil: 'domcontentloaded' });
			const works = page.locator('#works');
			const track = works.getByRole('region', { name: '作品ギャラリー' });
			const first = track.locator('a').first();
			// Issue #1781 — the gallery lists the release selection in
			// `publication.json` order; `ube-kosen-map` leads it.
			const label = '宇部高専キャンパスマップ';
			const url = '/portfolio/ube-kosen-map';
			await expect(first).toHaveAttribute('href', url);
			await expect(first).toHaveAccessibleName(label);
			await expect(first).toBeInViewport({ ratio: 0.95 });
			await expect(works.locator('[data-work-caption] a').first()).toHaveAttribute('href', url);
			await expect(works.getByRole('button')).toHaveCount(0);
			const titles = works.getByRole('region', { name: '作品を選択' }).getByRole('link');
			const count = await titles.count();
			expect(count).toBeGreaterThan(3);
			for (const width of [390, 320, 1280]) {
				await page.setViewportSize({ width, height: 900 });
				await titles.first().focus();
				for (let index = 0; index < count; index++) {
					if (index) await page.keyboard.press('Tab');
					const target = titles.nth(index);
					await expect(target).toBeFocused();
					await expect(target).toBeInViewport({ ratio: 0.99 });
				}
			}
			await expect(works.getByRole('link', { name: '動いたっ！ イラストアニメーション' }).first()).toHaveAttribute(
				'href',
				'/portfolio/ugoita',
			);
		} finally {
			await context.close();
		}
	});

	test('keyboard focus selects the work before Tab enters its destinations', async ({ page }) => {
		await page.goto('/#works');
		const works = page.locator('#works');
		await expect(works.getByRole('button', { name: 'REEL 2025' })).toBeVisible();
		const gallery = works.getByRole('region', { name: '作品ギャラリー' });
		const last = gallery.getByRole('link').last();
		const title = works.locator('[data-work-caption] a').first();
		const href = await last.getAttribute('href');
		expect(href).toBeTruthy();
		await gallery.focus();
		await page.keyboard.press('Tab');
		// Suppress native scrolling to exercise the path where a scroll event
		// hasn't yet delivered the new selection before the next Tab.
		await last.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
		await expect(last).toBeFocused();
		await expect(last).toHaveAttribute('data-current-work', 'true');
		expect(
			await last.evaluate((el) => {
				const bounds = el.getBoundingClientRect();
				const track = el.parentElement?.getBoundingClientRect();
				return !!track && bounds.left >= track.left - 1 && bounds.right <= track.right + 1;
			}),
		).toBe(true);
		await page.keyboard.press('Tab');
		await expect(title).toBeFocused();
		expect(await title.getAttribute('href')).toBe(href);
		await page.keyboard.press('Tab');
		await expect(works.locator('[data-work-caption] a[target="_blank"]').first()).toBeFocused();
	});

	for (const width of [1280, 390]) {
		test(`the campus map distinguishes the demo from its GitHub repository at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/#works');
			const works = page.locator('#works');
			const caption = works.locator('[data-work-caption]');
			await works.getByRole('button', { name: '宇部高専キャンパスマップ', exact: true }).click();
			await expect(caption.locator('a').first()).toHaveAttribute(
				'href',
				'/portfolio/ube-kosen-map',
			);
			const demo = caption.getByRole('link', { name: '操作デモ', exact: true });
			const repo = caption.getByRole('link', { name: 'GitHub', exact: true });
			await expect(demo).toHaveAttribute(
				'href',
				'https://github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/campus3d-demo.gif',
			);
			await expect(demo.locator('span').filter({ hasText: '操作デモ' }).first()).toBeVisible();
			await expect(repo).toHaveAttribute('href', 'https://github.com/rebuildup/ube-kosen-map');
			await expect(repo).toHaveCount(1);
		});
	}

	test('sliding a work keeps its title, destinations and keyboard focus together', async ({
		page,
	}) => {
		await page.goto('/#works', { waitUntil: 'domcontentloaded' });
		const works = page.locator('#works');
		const caption = works.locator('[data-work-caption]');
		const gallery = works.getByRole('region', { name: '作品ギャラリー' });
		const title = caption.locator('a').first();
		// Issue #1781 — the selection order is `publication.json`:
		// `ube-kosen-map` leads and `ido-bata-server-bot` follows it.
		await expect(works.getByRole('button', { name: '宇部高専キャンパスマップ' })).toBeVisible();
		await expect(title).toHaveAttribute('href', '/portfolio/ube-kosen-map');
		await caption.locator('a[target="_blank"]').last().focus();
		await gallery.hover();
		const distance = await gallery.evaluate((row) =>
			Math.round(
				(row.firstElementChild?.getBoundingClientRect().width ?? 0) +
					Number.parseFloat(getComputedStyle(row).columnGap),
			),
		);
		await page.mouse.wheel(distance, 0);
		const selected = gallery.getByRole('link', { name: 'ido-bata-server-bot', exact: true });
		await expect(selected).toBeInViewport({ ratio: 0.9 });
		await expect(title).toHaveAttribute('href', '/portfolio/ido-bata-server-bot');
		await expect(title).toBeFocused();
		await expect(caption.getByRole('link', { name: 'GitHub' })).toHaveCount(1);
		// The track's height follows the selected work's cover form (a
		// title-only cover collapses the stage), so the pointer parked at
		// the old centre can land outside the scroller. Re-aim it before
		// scrolling back.
		await gallery.hover();
		await page.mouse.wheel(-distance, 0);
		await expect(title).toHaveAttribute('href', '/portfolio/ube-kosen-map');
		await expect(title).toBeFocused();
		await expect(caption.getByRole('link', { name: '操作デモ' })).toBeVisible();
	});

	test('missing covers leave readable work links and no broken decoration over the introduction', async ({
		page,
	}) => {
		await page.route('**/media/portfolio/**', (route) => route.abort());
		await page.goto('/');
		const main = page.getByRole('main');
		const works = page.locator('#works');
		const next = works.getByRole('button', { name: 'REEL 2025', exact: true });
		await expect(next).toBeVisible();
		const broken = async () =>
			main.evaluate(
				(root) =>
					[...root.querySelectorAll<HTMLImageElement>('header img, #works img')].filter(
						(img) =>
							img.complete &&
							!img.naturalWidth &&
							img.getBoundingClientRect().width > 0 &&
							getComputedStyle(img).visibility !== 'hidden',
					).length,
			);
		await expect.poll(broken).toBe(0);
		await next.click();
		await expect(next).toHaveAttribute('aria-current', 'true');
		await expect(works.locator('[data-work-caption] a').first()).toHaveAttribute(
			'href',
			'/portfolio/reel-2025',
		);
		const cover = works
			.getByRole('region', { name: '作品ギャラリー' })
			.getByRole('link', { name: 'REEL 2025', exact: true });
		await expect(cover).toContainText('REEL 2025');
		await expect(cover).toHaveAccessibleName('REEL 2025');
		// Move down to read the frame, without correcting the gallery's
		// horizontal position on behalf of the visitor.
		await works.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect(cover).toBeInViewport({ ratio: 0.95 });
		await expect.poll(broken).toBe(0);
	});

	test('keeps the linked profile in view as consent appears and when recording is blocked', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 900 });
		let blocked = 0;
		await page.route('**/_serverFn/**', (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			blocked++;
			return route.abort();
		});
		await page.goto('/#github');
		const banner = page.getByTestId('analytics-consent');
		await expect(banner).toBeVisible();
		await expect
			.poll(() =>
				banner.evaluate(
					(e) =>
						Number.parseInt(
							getComputedStyle(document.documentElement).getPropertyValue(
								'--analytics-consent-offset',
							),
						) >= e.offsetHeight,
				),
			)
			.toBe(true);
		const identity = page.locator('#github a[href="https://github.com/rebuildup"]');
		await expect(identity).toBeInViewport({ ratio: 0.95 });
		await page.getByTestId('analytics-consent-deny').click();
		await expect(banner).toBeHidden();
		await expect(identity).toBeInViewport({ ratio: 0.95 });
		await page.locator('header a[href="/about"]').first().click();
		await expect(page.locator('#about-hero-title')).toBeVisible();
		await page.goBack();
		await expect.poll(() => blocked).toBeGreaterThan(0);
		await expect(page.locator('#github img')).toHaveCount(5);
		await expect(identity).toBeVisible();
		await expect(page.locator('[data-error-state]')).toHaveCount(0);
	});

	test('renders the rebuilt surface sections and the canonical h1', async ({ page }) => {
		await page.goto('/');

		// Single h1 invariant — Issue #1474 made the hero phrase the
		// canonical heading; the platform name lives in the title.
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText('時間を溶かしています🫠');
		await expect(h1).toHaveAccessibleName('時間を溶かしています🫠');

		// Issue #1474 replaced the old labelled-section page with the
		// recovered snapshot: two top-level content sections — the
		// works gallery and the GitHub profile band — each named by its own heading.
		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(2);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'works-heading');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'github-heading');

		// The works gallery publishes at least one project link —
		// the pinned-first selection is the page's proof band.
		await expect(page.locator('section#works a[href^="/portfolio/"]').first()).toBeVisible();

		// The hero keeps a one-click path to /about and the footer
		// keeps /portfolio reachable; the predecessor domain stays
		// absent.
		await expect(page.locator('header a[href="/about"]')).toHaveCount(1);
		await expect(page.locator('footer a[href="/portfolio"]')).toHaveCount(1);
		await expect(page.locator('a[href*="yusuke-kim.com"]')).toHaveCount(0);

		// Landmarks: banner / main / contentinfo.
		await expect(page.locator('main#main')).toBeVisible();
		await expect(page.locator('footer')).toBeVisible();

		// Skip-to-content link is rendered before <main>.
		await expect(page.locator('a[href="#main"]')).toHaveCount(1);
	});
});
