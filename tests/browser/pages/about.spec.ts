import { expect, test } from '@playwright/test';

import snapshot from '../../../src/portfolio/notion/snapshot.json' with { type: 'json' };
test.describe('about — /about page', () => {
	test('connects the person and study to the actual works and separates plans', async ({
		page,
	}) => {
		const res = await page.goto('/about');
		expect(res?.status()).toBe(200);
		await expect(page.locator('h1#about-hero-title')).toHaveText(/木村友亮.*Yusuke Kimura/);
		const intro = page.locator('#about-section-identity');
		await expect(intro).toContainText('宇部高専 制御情報工学科 本科4年');
		await expect(intro).toContainText('samuido / 361do / rebuildup');
		await expect(intro).toContainText('After Effects');
		await expect(page.getByRole('main')).toHaveCount(1);
		const sections = page.locator('section[aria-labelledby^="about-section-"]');
		await expect(sections).toHaveCount(5);
		const headings = await sections.evaluateAll((nodes) =>
			nodes.map((node) => {
				const target = node.getAttribute('aria-labelledby');
				return node.querySelector('h2')?.id === target ? target : null;
			}),
		);
		expect(headings).toEqual(
			['experience', 'skills', 'career', 'current', 'future'].map((id) => `about-section-${id}`),
		);
		const history = page.locator('#about-record');
		await expect(history.locator('ol')).toContainText(/入学.*NullOto.*担当.*2026.09/s);
		await expect(history).not.toContainText('卒業');
		await expect(page.locator('section[aria-labelledby="about-section-future"]')).toContainText(
			/2028.03.*卒業見込み/,
		);
		await expect(page.locator('main')).not.toContainText(
			/foundation release|\/cv|このサイトです|プレビュー未登録/,
		);
	});
	test('links and legacy fragments resolve to the chapters the visitor requested', async ({
		page,
	}) => {
		await page.goto('/about');
		const anchors = await page
			.locator('#about-main a[href^="#"], [data-section-spy] a')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
		expect(anchors).toContain('#about-section-experience');
		expect(anchors).toContain('#about-section-career');
		for (const hash of new Set([
			...anchors,
			'#about-works',
			'#about-skills',
			'#about-record',
			'#about-section-identity',
			'#about-section-works',
			'#about-section-record',
			'#about-section-interests',
		])) {
			if (!hash) throw Error('Missing anchor');
			await expect(page.locator(hash)).toHaveCount(1);
		}
		await page.getByTestId('analytics-consent-deny').click();
		await page.locator('#about-section-identity').getByRole('link', { name: '経歴を見る' }).click();
		await expect(page).toHaveURL(/#about-section-career$/);
		await expect(page.locator('h2#about-section-career')).toBeInViewport();
	});
	test('each work has its own title, address and supplied cover, and MultiSlicer opens', async ({
		page,
	}) => {
		await page.goto('/about');
		const cards = page.locator('#about-works article');
		const slugs = ['my-web-2025', 'multislicer', 'aulymo-v03', 'reel-2025'];
		await expect(cards).toHaveCount(slugs.length);
		for (const [index, slug] of slugs.entries()) {
			const project = snapshot.records.find(
				(p) => p.slug === slug && p.visibility === 'public' && p.status === 'published',
			);
			if (!project) throw Error(slug);
			const card = cards.nth(index);
			const target = card.getByRole('link');
			const words = await target
				.locator(':scope > h3, :scope > span, :scope > p')
				.allTextContents();
			const visible = words
				.filter(Boolean)
				.map((text) => text.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
				.join('\\s*');
			expect(words).toContain(project.title);
			expect(words).toContain(await target.locator('p').textContent());
			await expect(target).toHaveAccessibleName(new RegExp(visible));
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
		await expect(page).toHaveURL(/\/portfolio\/multislicer$/);
		await expect(page.locator('main h1')).toHaveText('MultiSlicer');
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

	test('renders the "finds me elsewhere" footer with absolute hrefs', async ({ page }) => {
		await page.goto('/about');
		const footer = page.locator('footer[aria-labelledby="about-footer-heading"]');
		await expect(footer).toBeVisible();
		// The footer contains external handle links — every link
		// must be absolute (no `/links`-style hub route).
		const links = footer.locator('a[href^="https://"]');
		expect(await links.count()).toBeGreaterThan(0);
	});
});

test.describe('about — Home → About CTA (priority loop)', () => {
	test('Home hero renders an "About me" CTA pointing at /about', async ({ page }) => {
		await page.goto('/');
		const cta = page.locator('header a[href="/about"]:has([data-hero-portrait])');
		await expect(cta).toBeVisible();
		await expect(cta).toHaveAttribute('href', '/about');
		await expect(cta).toHaveAccessibleName('samuido Yusuke Kimura 自己紹介');
		expect((await cta.innerText()).replace(/\s+/g, ' ').trim()).toBe(
			'samuido Yusuke Kimura 自己紹介',
		);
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
