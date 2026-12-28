import { expect, test } from '@playwright/test';

/**
 * The companion overlay on a narrow viewport (Issue #1162).
 *
 * The contract (`docs/domain/pet-companion.md` §5.2, §5.3.1, §5.4)
 * says three things that only a browser can check:
 *
 *   1. The character draws itself on EVERY viewport. There is no
 *      button to summon it — the contract forbids one (§5.4), and a
 *      fixed button over the reading column is what the L-C review
 *      recorded as F-7.
 *   2. It rests at the BOTTOM-RIGHT, so what it can cover is the
 *      trailing edge of a line rather than its first characters.
 *   3. It is the companion's own footprint — one box, not a
 *      full-screen transparent layer.
 *
 * The unit tests cannot see any of this (the companion mounts after
 * hydration), so the assertions live here.
 */
const SPRITE = '[data-testid="pet-companion"]';

test.describe('companion overlay — narrow viewport (Issue #1162)', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	// Issue #1190 — the analytics-consent banner is ~341 px tall at this
	// width, and the companion's contract is to rest ABOVE it (the
	// sprite's bottom lands ~354 px from the viewport edge, not ~72 px).
	// The position assertions below are about the sprite's own resting
	// inset, so the banner is denied here and collapses to its pill.
	test.beforeEach(async ({ page }) => {
		await page.addInitScript(() => {
			try {
				localStorage.setItem('my-web-2026:analytics-consent', 'denied');
			} catch {
				// storage may be unavailable; the banner then stays and the
				// position assertions still describe the banner-free case
			}
		});
	});

	test('mounts without any summon control', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator(SPRITE)).toBeVisible({ timeout: 15_000 });
		// The contract has no button for the companion: nothing may
		// offer to summon or dismiss it.
		await expect(page.getByRole('button', { name: /コンパニオン/ })).toHaveCount(0);
	});

	test('yields the resting corner to a control scrolling under it', async ({ page }) => {
		await page.goto('/');
		const sprite = page.locator(SPRITE);
		const toggle = page.getByTestId('analytics-consent-toggle');
		await expect(sprite).toBeVisible();
		await expect(toggle).toBeAttached();
		await expect(page.locator('#github img').first()).toBeAttached();
		await page.evaluate(() => document.fonts.ready);
		const resting = await sprite.boundingBox();
		if (!resting) throw new Error('Missing companion');
		await toggle.evaluate(
			(button, y) => {
				const box = button.getBoundingClientRect();
				window.scrollBy({ top: box.top + box.height / 2 - y, behavior: 'instant' });
			},
			resting.y + resting.height / 2,
		);
		await expect
			.poll(() =>
				toggle.evaluate((button, corner) => {
					const box = button.getBoundingClientRect();
					const x = corner.x + corner.width / 2;
					const y = corner.y + corner.height / 2;
					return button.contains(document.elementFromPoint(x, y)) && box.top < y && box.bottom > y;
				}, resting),
			)
			.toBe(true);
		await toggle.click();
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		// With this panel open the resting corner can cover the gallery
		// controls even at the top. Restore the original available viewport.
		await page.getByTestId('analytics-consent-deny').click();
		await expect(toggle).toBeVisible();
		await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
		await expect(sprite).toBeVisible();
	});

	test('keeps reference images and the privacy notice readable where the companion rests', async ({
		page,
	}) => {
		for (const [path, selector] of [
			['/', '#github img[src*="/activity-map?"]'],
			['/about', '[data-privacy-notice="compact"] > p'],
		] as const) {
			await page.goto(path);
			const sprite = page.locator(SPRITE);
			const reading = page.locator(selector);
			await expect(sprite).toBeAttached({ timeout: 15000 });
			await expect(reading).toBeVisible({ timeout: 15000 });
			await page.evaluate(() => document.fonts.ready);
			// Lazy SVG dimensions can shrink after decode (empty snapshot).
			// Position the final content over the actual resting corner.
			await reading.scrollIntoViewIfNeeded();
			await reading.evaluate(async (element) => {
				if (element instanceof HTMLImageElement) await element.decode();
			});
			const corner = await sprite.evaluate((e) => {
				const b = e.getBoundingClientRect();
				return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
			});
			await reading.evaluate((e, p) => {
				const b = e.getBoundingClientRect();
				window.scrollBy({ top: b.top + b.height / 2 - p.y, behavior: 'instant' });
			}, corner);
			await expect
				.poll(() =>
					reading.evaluate((e, p) => {
						const b = e.getBoundingClientRect();
						return b.left <= p.x && b.right >= p.x && b.top <= p.y && b.bottom >= p.y;
					}, corner),
				)
				.toBe(true);
			await expect(sprite).toBeAttached();
			await expect(sprite).toBeHidden();
		}
	});

	for (const path of ['/about', '/']) {
		test(`the fixed pet leaves the reaction card to its own illustration on ${path}`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 390, height: 900 });
			await page.goto(path, { waitUntil: 'domcontentloaded' });
			const sprite = page.locator(SPRITE);
			const card = page.locator('[data-reactions-target]');
			// The heading and share link stay on the page if optional
			// reactions are unavailable. An info button does not.
			const heading = card.getByRole('heading', {
				name: 'このページへのリアクション',
				exact: true,
			});
			const info = card.getByRole('button', { name: 'リアクションの記録について', exact: true });
			const unavailable = card.getByText('現在、リアクションを利用できません。', { exact: true });
			await expect(sprite).toBeAttached({ timeout: 15000 });
			await expect(card.locator('img[src="/pets/melty/idle.webp"]')).toBeVisible();
			await page.evaluate(async () => {
				document.documentElement.style.fontSize = '200%';
				await document.fonts.ready;
			});
			await expect(heading).toBeVisible();
			await expect(info.or(unavailable)).toBeVisible();
			await heading.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
			const overlap = () =>
				sprite.evaluate((el) => {
					const panel = document.querySelector('[data-reactions-target]')?.getBoundingClientRect();
					const pet = el.getBoundingClientRect();
					return (
						!!panel &&
						pet.width > 0 &&
						pet.height > 0 &&
						pet.left < panel.right &&
						pet.right > panel.left &&
						pet.top < panel.bottom &&
						pet.bottom > panel.top
					);
				});
			// Late-loading Home images can move the whole card. Align its
			// centre with the live corner before checking the exclusion.
			await expect
				.poll(async () => {
					if (await overlap()) return true;
					const y = await sprite.evaluate((el) => {
						const b = el.getBoundingClientRect();
						return b.top + b.height / 2;
					});
					await card.evaluate((el, y) => {
						const b = el.getBoundingClientRect();
						window.scrollBy({ top: b.top + b.height / 2 - y, behavior: 'instant' });
					}, y);
					return overlap();
				})
				.toBe(true);
			await expect(sprite).toBeHidden();
			await expect(card.getByRole('link', { name: 'Xで共有', exact: true })).toBeVisible();
			await page.evaluate(() => {
				document.documentElement.style.removeProperty('font-size');
				window.scrollTo({ top: 0, behavior: 'instant' });
			});
			await expect.poll(overlap).toBe(false);
			if (path === '/') await expect(sprite).toBeVisible();
		});
	}

	test('rests at the trailing edge of the viewport', async ({ page }) => {
		await page.goto('/');
		const sprite = page.locator(SPRITE);
		await expect(sprite).toBeVisible({ timeout: 15_000 });
		const box = await sprite.boundingBox();
		const viewport = page.viewportSize();
		expect(box).not.toBeNull();
		expect(viewport).not.toBeNull();
		if (!box || !viewport) return;
		// Bottom-right: the inline-end inset is 24 px and the resting
		// box is the sprite's own 96 x 104 box.
		expect(box.x + box.width).toBeGreaterThan(viewport.width - 48);
		expect(box.y + box.height).toBeGreaterThan(viewport.height - 160);
	});

	test('does not cover the first characters of a line', async ({ page }) => {
		await page.goto('/');
		const sprite = page.locator(SPRITE);
		await expect(sprite).toBeVisible({ timeout: 15_000 });
		const box = await sprite.boundingBox();
		if (!box) throw new Error('Missing companion');
		const first = page.locator('main a[href="/about"] strong [data-btn-char]').first();
		await expect(first).toBeVisible();
		// Measure the first glyph, not the horizontal projection of a
		// multi-line link hundreds of pixels above the resting sprite.
		const coversStart = () =>
			first.evaluate((node, corner) => {
				const glyph = document.createRange();
				glyph.selectNodeContents(node);
				const rect = glyph.getBoundingClientRect();
				if (!rect.width || !rect.height) throw new Error('Missing line start');
				return (
					rect.left < corner.x + corner.width &&
					rect.right > corner.x &&
					rect.top < corner.y + corner.height &&
					rect.bottom > corner.y
				);
			}, box);
		expect(await coversStart()).toBe(false);
		// Move that same text under the resting position. The letters
		// must now intersect the box and the sprite must yield to them.
		await first.evaluate((glyph, corner) => {
			const rect = glyph.getBoundingClientRect();
			const dx = corner.x + (corner.width - rect.width) / 2 - rect.left;
			const dy = corner.y + (corner.height - rect.height) / 2 - rect.top;
			glyph.style.setProperty('animation', 'none', 'important');
			glyph.style.setProperty('transform', `translate(${dx}px, ${dy}px)`, 'important');
		}, box);
		await expect.poll(coversStart).toBe(true);
		await expect(sprite).toBeHidden();
		await first.evaluate((glyph) => {
			glyph.style.removeProperty('animation');
			glyph.style.removeProperty('transform');
		});
		await expect.poll(coversStart).toBe(false);
		await expect(sprite).toBeVisible();
	});
});

test('a second companion must not appear beside the card on desktop', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/about', { waitUntil: 'domcontentloaded' });
	const sprite = page.locator(SPRITE);
	const guest = page.locator('[data-reactions-target] img[src="/pets/melty/idle.webp"]');
	await expect(sprite).toBeAttached({ timeout: 15000 });
	await page.evaluate(async () => {
		document.documentElement.style.fontSize = '200%';
		await document.fonts.ready;
	});
	await guest.evaluate((e) =>
		e.parentElement?.scrollIntoView({ block: 'center', behavior: 'instant' }),
	);
	await expect(guest).toBeInViewport();
	await expect(sprite).toBeHidden();
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
	await expect(guest).not.toBeInViewport();
	await expect(sprite).toBeVisible();
});

test.describe('companion overlay — desktop (Issue #1162)', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test('rests inside the reserved corridor', async ({ page }) => {
		await page.goto('/');
		const sprite = page.locator(SPRITE);
		await expect(sprite).toBeVisible({ timeout: 15_000 });
		const box = await sprite.boundingBox();
		expect(box).not.toBeNull();
		if (!box) return;
		// `inset-inline-end: 24px` — the sprite keeps its own margin
		// from the viewport edge.
		expect(box.x + box.width).toBeLessThanOrEqual(1440 - 24 + 1);
	});
});
