import { type Page, expect, test } from '@playwright/test';
import { PAGE_CONTENT_SECTIONS } from '../../scripts/prod/smoke-routes.mjs';
import snapshot from '../../src/portfolio/notion/snapshot.json' with { type: 'json' };

const homeWorks = (['ube-kosen-map', 'reel-2025', 'ugoita'] as const).map((slug) => {
	const record = snapshot.records.find((record) => record.slug === slug);
	const cover = record?.media.find((media) => media.isCover) ?? record?.media[0];
	if (!record || !cover) throw new Error(`Missing public cover: ${slug}`);
	return { title: record.title, href: `/portfolio/${slug}`, src: `/media/${cover.r2Key}` };
});

const profileIds = ['identity', 'vitals', 'top-languages', 'activity-map', 'stack'] as const;
const metricIds = ['vitals', 'top-languages', 'activity-map'] as const;
const availableProfileSvg =
	'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="180"><rect width="800" height="180" fill="green"/></svg>';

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
 * band, reactions, footer — plus the footer landmark and the single
 * `<h1>` invariant. Skips assertions on exact prose so Japanese /
 * English copy can land in any ticket without breaking this smoke.
 */
function homeGallery(page: Page) {
	const works = page.locator('#works');
	const gallery = works.getByRole('region', { name: '作品ギャラリー' });
	const captions = works.locator('[data-work-caption]');
	const title = captions.locator('a').first();
	const thumbs = works.getByRole('region', { name: '作品を選択' });
	return { works, gallery, captions, title, thumbs };
}

test.describe('home page composition', () => {
	// A labelled but empty section passed the heading check until #1742.
	for (const width of [390, 1280]) {
		test(`direct GitHub link exposes the owner before startup at ${width}px`, async ({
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
				await expect(pictures).toHaveCount(profileIds.length);
				await expect(pictures.first()).toHaveAttribute('alt', /\S/);
			} finally {
				await context.close();
			}
		});

		test(`profile bands reflect the real snapshot at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			const unavailable = new Set<string>();
			const layout = width < 768 ? '&layout=mobile' : '';
			for (const id of metricIds) {
				const url = `/api/v1/github-profile/${id}?theme=light${layout}`;
				const ordinary = await page.request.get(url);
				expect(ordinary.status(), id).toBe(200);
				const svg = await ordinary.text();
				expect(svg, id).toContain('<svg');
				const missing = svg.includes('data-profile-unavailable=""');
				const home = await page.request.get(`${url}&surface=home`);
				expect(home.status(), id).toBe(missing ? 204 : 200);
				if (missing) {
					unavailable.add(id);
					expect(home.headers()['cache-control']).toContain('no-store');
					expect(await home.text()).toBe('');
				} else {
					const homeSvg = await home.text();
					expect(homeSvg).toContain('<svg');
					expect(homeSvg).not.toContain('data-profile-unavailable=""');
				}
			}

			await page.goto('/#github', { waitUntil: 'domcontentloaded' });
			const section = page.locator('#github');
			await expect(section.getByRole('link', { name: /samuido.*@rebuildup/ })).toHaveAttribute(
				'href',
				'https://github.com/rebuildup',
			);
			await expect(section.getByRole('link')).toBeInViewport();
			for (const id of profileIds) {
				const image = section.locator(`img[src^="/api/v1/github-profile/${id}?"]`);
				if (unavailable.has(id)) {
					await page.evaluate((id) => {
						document
							.querySelector(`img[src^="/api/v1/github-profile/${id}?"]`)
							?.scrollIntoView({ block: 'center', behavior: 'instant' });
					}, id);
					await expect(image).toHaveCount(0);
					continue;
				}
				await image.scrollIntoViewIfNeeded();
				await expect(image).toBeVisible();
				await expect(image).toHaveAttribute('alt', /\S/);
				const { src, width: naturalWidth } = await image.evaluate(async (img: HTMLImageElement) => {
					await img.decode();
					return { src: img.currentSrc, width: img.naturalWidth };
				});
				expect(naturalWidth, id).toBeGreaterThan(0);
				const url = new URL(src);
				expect(url.pathname).toBe(`/api/v1/github-profile/${id}`);
				expect(url.searchParams.get('layout')).toBe(width < 768 ? 'mobile' : null);
				expect(url.searchParams.get('surface')).toBe(
					(metricIds as readonly string[]).includes(id) ? 'home' : null,
				);
			}
			await expect(section.locator('picture img')).toHaveCount(
				profileIds.length - unavailable.size,
			);
			if (unavailable.size) {
				await expect(section.getByRole('status')).toContainText('一部の画像を表示できませんでした');
			} else {
				await expect(section.getByRole('status')).toHaveCount(0);
			}
		});
	}

	test('seeded profile responses display all five healthy bands', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 900 });
		const requested = new Set<string>();
		await page.route('**/api/v1/github-profile/**', (route) => {
			requested.add(new URL(route.request().url()).pathname.split('/').pop() ?? '');
			return route.fulfill({
				status: 200,
				contentType: 'image/svg+xml',
				body: availableProfileSvg,
			});
		});
		await page.goto('/#github', { waitUntil: 'domcontentloaded' });
		const section = page.locator('#github');
		await expect(section.getByRole('status')).toHaveCount(0);
		for (const id of profileIds) {
			const image = section.locator(`img[src^="/api/v1/github-profile/${id}?"]`);
			await image.scrollIntoViewIfNeeded();
			const { src, width } = await image.evaluate(async (img: HTMLImageElement) => {
				await img.decode();
				return { src: img.currentSrc, width: img.naturalWidth };
			});
			expect(width, id).toBe(800);
			const url = new URL(src);
			expect(url.searchParams.get('layout')).toBe('mobile');
			expect(url.searchParams.get('surface')).toBe(
				(metricIds as readonly string[]).includes(id) ? 'home' : null,
			);
		}
		await expect(section.locator('picture img')).toHaveCount(profileIds.length);
		await expect(section.getByRole('status')).toHaveCount(0);
		expect([...requested].sort()).toEqual([...profileIds].sort());
	});

	// A decoded SVG may still paint no numbers. Compare the same response
	// with its entrance paused and with its final, animation-free geometry.
	test('profile frames preserve metrics or failure text when motion stalls', async ({ page }) => {
		let available = 0;
		for (const layout of ['', '&layout=mobile']) {
			for (const id of metricIds) {
				const response = await page.request.get(
					`/api/v1/github-profile/${id}?theme=light${layout}`,
				);
				expect(response.ok()).toBe(true);
				const svg = await response.text();
				expect(svg).toContain('<svg');
				if (!svg.includes('data-profile-unavailable=""')) available += 1;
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
		if (available === 0) {
			test.info().annotations.push({
				type: 'snapshot',
				description: 'No real metric data was available for the motion comparison.',
			});
		}
	});

	for (const failure of ['identity', 'all']) {
		test(`keeps the profile usable after ${failure} images fail`, async ({ page }) => {
			await page.setViewportSize({ width: 390, height: 900 });
			await page.route('**/api/v1/github-profile/**', (route) =>
				failure === 'all' || new URL(route.request().url()).pathname.endsWith('/identity')
					? route.abort()
					: route.fulfill({ status: 200, contentType: 'image/svg+xml', body: availableProfileSvg }),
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

	test('Home handles an unavailable metrics response without duplicating the GitHub link', async ({
		page,
	}) => {
		await page.route('**/api/v1/github-profile/vitals?**', (route) =>
			route.fulfill({ status: 204, headers: { 'cache-control': 'no-store' }, body: '' }),
		);
		await page.goto('/#github');
		const section = page.locator('#github');
		await expect(section.getByRole('status')).toContainText('一部の画像を表示できませんでした');
		await expect(section.getByRole('link', { name: /samuido.*@rebuildup/ })).toHaveCount(1);
		await expect(section.locator('img[src*="/vitals?"]')).toHaveCount(0);
	});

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
			const { works, gallery, title, thumbs } = homeGallery(page);
			const [first] = homeWorks;
			const cover = gallery.getByRole('link', { name: first.title, exact: true });
			await expect(cover).toHaveAttribute('href', first.href);
			await expect(cover.locator('[data-cover-pending]')).toHaveCount(1);
			await expect(cover.locator('[data-cover-pending]')).toBeHidden();
			const image = cover.locator('img[alt]').first();
			await expect(image).toHaveAttribute('loading', 'lazy');
			await expect
				.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
				.toBeGreaterThan(0);
			await expect(cover).toBeInViewport({ ratio: 0.95 });
			await expect(title).toHaveAttribute('href', first.href);
			await expect(works.getByRole('button')).toHaveCount(0);
			const links = thumbs.getByRole('link');
			await expect(links).toHaveCount(homeWorks.length);
			for (const width of [390, 320, 1280]) {
				await page.setViewportSize({ width, height: 900 });
				await links.first().focus();
				for (const [index, work] of homeWorks.entries()) {
					if (index) await page.keyboard.press('Tab');
					const link = links.nth(index);
					await expect(link).toHaveAttribute('href', work.href);
					await expect(link).toBeFocused();
					await expect(link).toBeInViewport({ ratio: 0.99 });
				}
			}
		} finally {
			await context.close();
		}
	});

	for (const [width, textSize] of [
		[390, 100],
		[320, 200],
	] as const) {
		test(`pending covers keep gallery geometry at ${width}px and ${textSize}% text`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
			await page.emulateMedia({ reducedMotion: 'reduce' });
			let release = () => {};
			const delayed = new Promise<void>((resolve) => {
				release = resolve;
			});
			await page.route('**/media/portfolio/**', async (route) => {
				await delayed;
				await route.fulfill({
					status: 200,
					contentType: 'image/svg+xml',
					body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="green"/></svg>',
				});
			});
			try {
				await page.goto('/#works', { waitUntil: 'domcontentloaded' });
				await page.evaluate(async (size) => {
					document.documentElement.style.fontSize = `${size}%`;
					await document.fonts.ready;
				}, textSize);
				const { works, gallery, thumbs } = homeGallery(page);
				const [first] = homeWorks;
				const thumbnail = thumbs.getByRole('button', { name: first.title, exact: true });
				const pending = thumbnail.locator('[data-cover-pending]');
				for (const [index, work] of homeWorks.entries()) {
					const button = thumbs.getByRole('button', { name: work.title, exact: true });
					const label = button.locator('[data-cover-pending]');
					await expect(label).toBeVisible();
					await expect(label).toHaveText(String(index + 1));
					await expect(label).toHaveAttribute('aria-hidden', 'true');
					await expect(button).toHaveAttribute('title', work.title);
					await expect(button.locator('[data-cover-title]')).toHaveCount(0);
				}
				await expect(
					gallery
						.getByRole('link', { name: first.title, exact: true })
						.locator('[data-cover-pending]'),
				).toHaveText(String(homeWorks.indexOf(first) + 1));
				await works.evaluate(async (element) => {
					const finite = element
						.getAnimations({ subtree: true })
						.filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
					await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
				});
				const geometry = () =>
					works.evaluate((element) => {
						const rail = element.querySelector('[aria-label="作品を選択"]');
						const caption = element.querySelector('[data-work-caption]');
						if (!rail || !caption) throw new Error('Missing gallery geometry');
						const measure = (node: Element) => {
							const rect = node.getBoundingClientRect();
							return { top: rect.top + window.scrollY, height: rect.height };
						};
						return { rail: measure(rail), caption: measure(caption) };
					});
				const before = await thumbnail.evaluate((element) => element.getBoundingClientRect().width);
				expect(before).toBeGreaterThan(0);
				const beforeGeometry = await geometry();
				expect(
					await thumbs.locator('[data-cover-pending]').evaluateAll((labels) =>
						labels.every((label) => {
							const frame = label.closest('[data-work-frame]')?.getBoundingClientRect();
							const range = document.createRange();
							range.selectNodeContents(label);
							return (
								!!frame &&
								Array.from(range.getClientRects()).every(
									(rect) =>
										rect.left >= frame.left - 1 &&
										rect.right <= frame.right + 1 &&
										rect.top >= frame.top - 1 &&
										rect.bottom <= frame.bottom + 1,
								)
							);
						}),
					),
				).toBe(true);
				release();
				await expect(pending).toHaveCount(0);
				await expect
					.poll(() =>
						thumbnail
							.locator('img[alt]')
							.first()
							.evaluate((img: HTMLImageElement) => img.naturalWidth),
					)
					.toBe(80);
				const after = await thumbnail.evaluate((element) => element.getBoundingClientRect().width);
				expect(after).toBeCloseTo(before, 1);
				const afterGeometry = await geometry();
				for (const part of ['rail', 'caption'] as const) {
					for (const dimension of ['top', 'height'] as const) {
						expect(
							Math.abs(afterGeometry[part][dimension] - beforeGeometry[part][dimension]),
							`${part} ${dimension} must remain stable`,
						).toBeLessThanOrEqual(1);
					}
				}
			} finally {
				release();
				await page.unrouteAll({ behavior: 'wait' });
			}
		});
	}

	test('a failed cover retains the full title fallback', async ({ page }) => {
		const [first] = homeWorks;
		await page.route(`**${first.src}`, (route) =>
			route.fulfill({ status: 503, headers: { 'cache-control': 'no-store' }, body: '' }),
		);
		await page.goto('/#works', { waitUntil: 'domcontentloaded' });
		const { gallery, thumbs } = homeGallery(page);
		const thumbnail = thumbs.getByRole('button', { name: first.title, exact: true });
		await expect(thumbnail.locator('[data-cover-title]')).toBeVisible();
		await expect(thumbnail.locator('[data-cover-title]')).toHaveText(first.title);
		await expect(thumbnail.locator('[data-cover-pending]')).toHaveCount(0);
		await expect(
			gallery.getByRole('link', { name: first.title, exact: true }).locator('[data-cover-title]'),
		).toHaveText(first.title);
	});

	test('keyboard focus selects the work before Tab enters its destinations', async ({ page }) => {
		await page.goto('/#works');
		const { gallery, captions, title, thumbs } = homeGallery(page);
		const work = homeWorks[2];
		await expect(thumbs.getByRole('button', { name: work.title })).toBeVisible();
		const last = gallery.getByRole('link', { name: work.title, exact: true });
		await gallery.focus();
		await page.keyboard.press('Tab');
		await last.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
		await expect(last).toBeFocused();
		await expect(last).toHaveAttribute('data-current-work', 'true');
		await expect(last).toBeInViewport({ ratio: 0.95 });
		await page.keyboard.press('Tab');
		await expect(title).toBeFocused();
		await expect(title).toHaveAttribute('href', work.href);
		await page.keyboard.press('Tab');
		await expect(captions.locator('a[target="_blank"]').first()).toBeFocused();
	});

	test('clicks, arrow wrapping and resize keep the visible cover and its controls in sync', async ({
		page,
	}) => {
		await page.route('**/media/portfolio/**', (route) =>
			route.fulfill({ path: 'public/fixtures/cls-cover-1600x900.png', contentType: 'image/png' }),
		);
		await page.setViewportSize({ width: 390, height: 900 });
		await page.goto('/#works');
		const { gallery, title, thumbs } = homeGallery(page);
		const thumb = (work: (typeof homeWorks)[number]) =>
			thumbs.getByRole('button', { name: work.title, exact: true });
		const expectSelection = async (work: (typeof homeWorks)[number]) => {
			await expect
				.poll(() =>
					gallery.evaluate((row) => {
						const bounds = row.getBoundingClientRect();
						const center = (bounds.left + bounds.right) / 2;
						const distance = (slide: Element) => {
							const box = slide.getBoundingClientRect();
							return Math.abs((box.left + box.right) / 2 - center);
						};
						const slide = Array.from(row.children).sort((a, b) => distance(a) - distance(b))[0];
						const image = slide?.querySelector<HTMLImageElement>('img:not([aria-hidden])');
						return {
							centered: !!slide && distance(slide) <= 2,
							href: slide?.getAttribute('href'),
							src: image && new URL(image.src).pathname,
						};
					}),
				)
				.toEqual({ centered: true, href: work.href, src: work.src });
			await expect(title).toHaveText(work.title);
			await expect(title).toHaveAttribute('href', work.href);
			await expect(thumbs.locator('[aria-current="true"]')).toHaveCount(1);
			await expect(thumb(work)).toHaveAttribute('aria-current', 'true');
			expect(
				await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
				),
			).toBeLessThanOrEqual(0);
		};
		const [map, reel, ugoita] = homeWorks;
		await expect(thumbs.getByRole('button')).toHaveCount(homeWorks.length);
		await expectSelection(map);
		await thumb(reel).click();
		await expectSelection(reel);
		await thumb(ugoita).click();
		await expectSelection(ugoita);
		await thumb(map).click();
		await expectSelection(map);
		await gallery.press('ArrowLeft');
		await expectSelection(ugoita);
		await expect(gallery).toBeFocused();
		await gallery.press('ArrowRight');
		await expectSelection(map);
		await thumb(map).press('ArrowLeft');
		await expectSelection(ugoita);
		await expect(thumb(ugoita)).toBeFocused();
		for (const width of [1280, 320]) {
			await page.setViewportSize({ width, height: 900 });
			await expectSelection(ugoita);
		}
		await thumb(ugoita).press('ArrowRight');
		await expectSelection(map);
		await expect(thumb(map)).toBeFocused();
	});

	for (const width of [1280, 390]) {
		test(`the campus map distinguishes its demo from its repository at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/#works');
			const { captions, title } = homeGallery(page);
			await expect(title).toHaveAttribute('href', homeWorks[0].href);
			const demo = captions.getByRole('link', { name: '実機操作の録画（GIF）', exact: true });
			const repo = captions.getByRole('link', { name: 'GitHub', exact: true });
			await expect(demo).toHaveAttribute(
				'href',
				'https://github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/campus3d-demo.gif',
			);
			await expect(
				demo.locator('span').filter({ hasText: '実機操作の録画（GIF）' }).first(),
			).toBeVisible();
			await expect(repo).toHaveAttribute('href', 'https://github.com/rebuildup/ube-kosen-map');
			await expect(repo).toHaveCount(1);
		});
	}

	test('native horizontal scrolling keeps the caption and its keyboard focus with the work', async ({
		page,
	}) => {
		await page.goto('/#works');
		const { gallery, captions, title, thumbs } = homeGallery(page);
		const [map, reel] = homeWorks;
		await expect(thumbs.getByRole('button', { name: map.title })).toBeVisible();
		await expect(title).toHaveAttribute('href', map.href);
		await captions.locator('a[target="_blank"]').last().focus();
		await gallery.hover();
		const distance = await gallery.evaluate(
			(row) =>
				row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left,
		);
		await page.mouse.wheel(distance, 0);
		await expect(gallery.getByRole('link', { name: reel.title, exact: true })).toBeInViewport({
			ratio: 0.9,
		});
		await expect(title).toHaveAttribute('href', reel.href);
		await expect(title).toBeFocused();
		await expect(captions.getByRole('link', { name: 'YouTube' })).toHaveCount(1);
		await gallery.hover();
		await page.mouse.wheel(-distance, 0);
		await expect(title).toHaveAttribute('href', map.href);
		await expect(title).toBeFocused();
		await expect(captions.getByRole('link', { name: '実機操作の録画（GIF）' })).toBeVisible();
	});

	test('missing covers leave readable work links and no broken images', async ({ page }) => {
		await page.route('**/media/portfolio/**', (route) => route.abort());
		await page.goto('/');
		const { works, gallery, title, thumbs } = homeGallery(page);
		const reel = homeWorks[1];
		const next = thumbs.getByRole('button', { name: reel.title, exact: true });
		await next.click();
		await expect(next).toHaveAttribute('aria-current', 'true');
		await expect(title).toHaveAttribute('href', reel.href);
		const cover = gallery.getByRole('link', { name: reel.title, exact: true });
		await expect(cover).toContainText(reel.title);
		await expect(cover).toHaveAccessibleName(reel.title);
		await works.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect(cover).toBeInViewport({ ratio: 0.95 });
		await expect
			.poll(() =>
				page
					.locator('main')
					.evaluate(
						(root) =>
							[...root.querySelectorAll<HTMLImageElement>('header img, #works img')].filter(
								(img) =>
									img.complete &&
									!img.naturalWidth &&
									img.getBoundingClientRect().width > 0 &&
									getComputedStyle(img).visibility !== 'hidden',
							).length,
					),
			)
			.toBe(0);
	});

	test('keeps the linked profile in view as consent appears and when recording is blocked', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 900 });
		// Bands whose snapshot reports unavailable answer `surface=home`
		// with 204 and are honestly removed (same contract as
		// 'profile bands reflect the real snapshot' above), so the
		// surviving count is data-dependent, not a fixed five.
		let unavailableBands = 0;
		for (const id of metricIds) {
			const res = await page.request.get(`/api/v1/github-profile/${id}?theme=light&layout=mobile`);
			if ((await res.text()).includes('data-profile-unavailable=""')) unavailableBands += 1;
		}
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
		await expect(page.locator('#github img')).toHaveCount(profileIds.length - unavailableBands);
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

		const sections = page.locator(PAGE_CONTENT_SECTIONS);
		await expect(sections).toHaveCount(2);
		await expect(sections.nth(0)).toHaveAttribute('aria-labelledby', 'works-heading');
		await expect(sections.nth(1)).toHaveAttribute('aria-labelledby', 'github-heading');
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
