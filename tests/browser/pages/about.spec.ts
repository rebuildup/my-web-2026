import { expect, test } from '@playwright/test';

import snapshot from '../../../src/portfolio/notion/snapshot.json' with { type: 'json' };

/**
 * `/about` route E2E (Issue #102, slimmed by Issue #1781).
 *
 * The release selection publishes a minimal page: identity hero,
 * the `experienceSlugs` work cards that still resolve to published
 * projects, the skills list, and the contact/link directory links.
 * The career / current / future / interests chapters and the
 * "finds me elsewhere" footer are withheld with the rest of the
 * unreleased surface.
 */

/** `ABOUT_DATA.experienceSlugs` — the narrative-ordered work subset. */
const EXPERIENCE_SLUGS = ['ube-kosen-map', 'reel-2025'] as const;

test.describe('about — /about page', () => {
	for (const width of [390, 1280]) {
		test(`legacy fragments reach the retained chapters at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			for (const [id, heading] of [
				['about-section-identity', 'about-hero-title'],
				['about-section-works', 'about-section-experience'],
				['about-footer-heading', 'about-contact'],
			]) {
				await page.goto(`/about#${id}`);
				await expect(page.locator(`#${id} #${heading}`)).toBeInViewport();
			}
		});
	}
	test('connects the person to the published works and lists the skills', async ({ page }) => {
		const res = await page.goto('/about');
		expect(res?.status()).toBe(200);
		await expect(page.locator('h1#about-hero-title')).toHaveText(/木村友亮.*Yusuke Kimura/);
		const main = page.locator('main#about-main');
		await expect(main).toContainText('宇部高専 制御情報工学科 本科4年');
		await expect(main).toContainText('After Effects');
		await expect(page.getByRole('main')).toHaveCount(1);

		// Two named chapters survive the release selection: the works
		// (`about-section-experience`) and the skills
		// (`about-section-skills`). The contact chapter is labelled
		// `about-contact` and sits outside this prefix.
		const sections = page.locator('section[aria-labelledby^="about-section-"]');
		await expect(sections).toHaveCount(2);
		const headings = await sections.evaluateAll((nodes) =>
			nodes.map((node) => {
				const target = node.getAttribute('aria-labelledby');
				return node.querySelector('h2')?.id === target ? target : null;
			}),
		);
		expect(headings).toEqual(['about-section-experience', 'about-section-skills']);
		await expect(page.locator('h2#about-section-experience')).toHaveText('つくったもの');
		await expect(page.locator('h2#about-section-skills')).toHaveText('使った技術');

		// The withheld chapters must not render.
		await expect(main).not.toContainText(/卒業|現在|今後|興味/);
	});

	test('section anchors resolve and the works link reaches /portfolio', async ({ page }) => {
		await page.goto('/about');
		for (const hash of ['#about-works', '#about-skills', '#about-main']) {
			await expect(page.locator(hash)).toHaveCount(1);
		}
		const allWorks = page.locator('#about-works a[href="/portfolio"]');
		await expect(allWorks).toHaveCount(1);
		await expect(allWorks).toContainText('すべての作品を見る');
	});

	test('each published work has its own title, address and supplied cover', async ({ page }) => {
		await page.goto('/about');
		const cards = page.locator('#about-works article');
		await expect(cards).toHaveCount(EXPERIENCE_SLUGS.length);
		for (const [index, slug] of EXPERIENCE_SLUGS.entries()) {
			const project = snapshot.records.find(
				(p) => p.slug === slug && p.visibility === 'public' && p.status === 'published',
			);
			if (!project) throw Error(slug);
			const card = cards.nth(index);
			const target = card.getByRole('link');
			await expect(target).toHaveAttribute('href', `/portfolio/${slug}`);
			await expect(target.locator('h3')).toHaveText(project.title);
			const cover = project.media.find((m) => m.isCover) ?? project.media[0];
			if (cover) {
				// Check the SSR reference even when local storage cannot serve the file.
				const html = await (await page.request.get('/about')).text();
				const start = html.indexOf('id="about-works"');
				const article =
					html.slice(start).split('<article')[index + 1]?.split('</article>')[0] ?? '';
				expect(article).toContain(cover.r2Key);
			} else await expect(card.locator('img, figure')).toHaveCount(0);
		}

		// A work card navigates inside the SPA — no document request,
		// no header remount.
		const header = page.locator('nav[aria-label="Public"]');
		const bar = await header.elementHandle();
		const doc = await page.evaluateHandle(() => document);
		const requests: string[] = [];
		page.on('request', (request) => {
			if (request.resourceType() === 'document' && request.frame() === page.mainFrame())
				requests.push(request.url());
		});
		const sample = cards.nth(1).getByRole('link');
		await page.getByTestId('analytics-consent-deny').click();
		await sample.evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await sample.press('Enter');
		await expect(page).toHaveURL(/\/portfolio\/reel-2025$/);
		await expect(page.locator('main h1')).toHaveText('REEL 2025');
		expect(requests).toEqual([]);
		expect(await header.evaluate((node, first) => node === first, bar)).toBe(true);
		await page.goBack();
		await expect(sample).toBeInViewport();
		await expect(page.locator('#about-hero-title')).toContainText('木村友亮');
		expect(await page.evaluate((first) => first === document, doc)).toBe(true);
		expect(await header.evaluate((node, first) => node === first, bar)).toBe(true);
		expect(requests).toEqual([]);
	});

	test('emits canonical + OGP + profile metadata derived from the loader', async ({ page }) => {
		await page.goto('/about');
		const canonical = page.locator('link[rel="canonical"]');
		await expect(canonical).toHaveAttribute('href', 'https://rebuildup.dev/about');
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'profile');
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /About/);
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/about',
		);
	});

	test('links the published contact and directory routes only', async ({ page }) => {
		await page.goto('/about');
		await expect(page.getByRole('navigation', { name: '連絡先', exact: true })).toHaveAttribute(
			'id',
			'about-contact',
		);
		const contact = page.locator('main a[href="/contact"]');
		await expect(contact).toHaveCount(1);
		await expect(contact).toContainText('お問い合わせ');
		const links = page.locator('main a[href="/links"]');
		await expect(links).toHaveCount(1);
		// Withheld routes must never be linked from a published page.
		for (const withheld of ['/commission', '/activity', '/stack', '/now', '/keyboard']) {
			await expect(page.locator(`main a[href="${withheld}"]`)).toHaveCount(0);
		}
	});
});

test.describe('about — Home → About CTA (priority loop)', () => {
	test('Home hero renders an "About me" CTA pointing at /about', async ({ page }) => {
		await page.goto('/');
		const cta = page.locator('header a[href="/about"]:has([data-hero-portrait])');
		await expect(cta).toBeVisible();
		await expect(cta).toHaveAttribute('href', '/about');
		await expect(cta).toHaveAccessibleName('samuido Yusuke Kimura 自己紹介');
		expect((await cta.innerText()).replace(/\s+/g, ' ').trim()).toBe('samuido Yusuke Kimura');
	});

	test('clicking the Home CTA navigates to /about', async ({ page }) => {
		await page.goto('/');
		const cta = page.locator('header a[href="/about"]:has([data-hero-portrait])').first();
		await cta.click();
		await expect(page).toHaveURL(/\/about$/);
		await expect(page.locator('h1#about-hero-title')).toBeVisible();
	});
});

test.describe('about — anti-resurrection guard (decision §Why)', () => {
	// The decision §「Why not bring back /about/_AI or /links」
	// explicitly forbids these as siblings of `/about`. The
	// following routes MUST 404 — they are not part of this release
	// contract and must never silently render.
	test('/about/_AI → 404', async ({ page }) => {
		const res = await page.goto('/about/_AI');
		expect(res?.status()).toBe(404);
	});

	test('/about/links → 404', async ({ page }) => {
		const res = await page.goto('/about/links');
		expect(res?.status()).toBe(404);
	});

	test('/about/card/real → 404', async ({ page }) => {
		const res = await page.goto('/about/card/real');
		expect(res?.status()).toBe(404);
	});

	test('/about/profile/handle → 404', async ({ page }) => {
		const res = await page.goto('/about/profile/handle');
		expect(res?.status()).toBe(404);
	});

	test('/about/commission/video → 404', async ({ page }) => {
		const res = await page.goto('/about/commission/video');
		expect(res?.status()).toBe(404);
	});
});
