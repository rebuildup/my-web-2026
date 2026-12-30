import type { Page, Response } from '@playwright/test';
import { CANONICAL_PRODUCTION_ORIGIN } from '../../../scripts/prod/smoke-routes.mjs';
import { parseSnapshot } from '../../../src/portfolio/notion/contract.ts';
import { publicProjects } from '../../../src/portfolio/notion/publish.ts';
import { isPublishedProject } from '../../../src/i18n/router/publication.ts';
import snapshot from '../../../src/portfolio/notion/snapshot.json' with { type: 'json' };

// A D1-only entry has a public URL but no committed title. The detail
// page must still confirm the title a visitor sees in the catalogue.
type Publication = ReadonlyMap<string, string | null>;

export async function publishedPortfolio(page: Page): Promise<Publication> {
	const parsed = parseSnapshot(snapshot);
	if (!parsed || parsed.availability !== 'public')
		throw new Error('Unavailable portfolio snapshot');
	const response = await page.request.get(new URL('/sitemap.xml', page.url()).href, {
		maxRedirects: 0,
	});
	if (response.status() !== 200) throw new Error(`Sitemap returned ${response.status()}`);
	const locations = await page.evaluate(
		(xml) => {
			const doc = new DOMParser().parseFromString(xml, 'application/xml');
			if (doc.documentElement.localName !== 'urlset') throw new Error('Invalid sitemap');
			return Array.from(doc.querySelectorAll('url > loc'), (loc) => loc.textContent?.trim() ?? '');
		},
		await response.text(),
	);
	const index = new Map<string, string | null>();
	if (!locations.includes(`${CANONICAL_PRODUCTION_ORIGIN}/portfolio`))
		throw new Error('Missing portfolio index');
	for (const location of locations) {
		const url = new URL(location);
		if (url.origin === CANONICAL_PRODUCTION_ORIGIN && /^\/portfolio\/[^/]+$/.test(url.pathname)) {
			index.set(url.pathname, null);
		}
	}
	// If both the page and the sitemap accidentally lose a published
	// work, the independent release snapshot must still fail the probe.
	// Issue #1781 — the sitemap and the index only carry the release
	// publication selection, so the independent snapshot check is
	// intersected with `publication.json` the same way the page is.
	for (const project of publicProjects(parsed).filter((entry) =>
		isPublishedProject(entry.slug),
	)) {
		const path = `/portfolio/${project.slug}`;
		if (!index.has(path)) throw new Error(`Published work missing from sitemap: ${path}`);
		index.set(path, project.title);
	}
	return index;
}

export async function observePortfolio(page: Page, index: Publication) {
	const main = page.getByRole('main');
	const filters = main.getByRole('group', { name: 'カテゴリで絞り込み' });
	const views = main.getByRole('navigation', { name: /見方|Views/ });
	const current = await filters.isVisible();
	const selected = current
		? filters.getByRole('button', { pressed: true })
		: views.getByRole('link').and(views.locator('[aria-current="page"]'));
	const label =
		(await selected.count()) === 1 && (await selected.isVisible())
			? (await selected.innerText()).trim()
			: '';
	const allSelected = Number(/^(?:All|すべて)\s*(\d+)/.exec(label)?.[1]) === index.size;
	const emptyState =
		(await main
			.getByText(/(?:このカテゴリの|この見方に該当する)?公開作品はまだありません/)
			.filter({ visible: true })
			.count()) > 0;
	const gallery = current
		? main.getByRole('region', { name: '作品を探す' })
		: main.locator('[data-portfolio-view="all"]');
	const links = gallery.getByRole('link').filter({ visible: true });
	const details = await links.evaluateAll((anchors) =>
		anchors.flatMap((el, i) => {
			const url = new URL(el.getAttribute('href') ?? '', location.href);
			return url.pathname.startsWith('/portfolio/')
				? [
						{
							i,
							path: url.pathname,
							local: url.origin === location.origin,
							text: (el as HTMLElement).innerText.trim(),
						},
					]
				: [];
		}),
	);
	const allPaths = await main.locator('a[href]').evaluateAll((anchors) =>
		anchors.flatMap((el) => {
			const url = new URL(el.getAttribute('href') ?? '', location.href);
			if (!url.pathname.startsWith('/portfolio/')) return [];
			return [url.origin === location.origin ? url.pathname : 'foreign'];
		}),
	);
	const projectCard = details.length > 0;
	const published = index.size > 0;
	const probes = {
		published,
		allSelected,
		emptyState,
		projectCard,
		titlesMatch: false,
		detailReached: false,
	};
	if (!published) return { ...probes, projectCard: allPaths.length > 0 };
	if (!allSelected || emptyState || !projectCard || allPaths.some((path) => !index.has(path)))
		return probes;

	// The current tile has separate thumbnail and title links. The new
	// gallery puts both in a single link. Group by destination so a
	// thumbnail or a featured link alone can never prove the list works.
	const paths = new Set(details.map((item) => item.path));
	let first: { i: number; path: string; title: string } | undefined;
	for (const path of paths) {
		const title = index.get(path);
		const entry = details.find(
			(item) =>
				item.path === path &&
				item.local &&
				item.text &&
				(title === null || (title && item.text.split('\n').some((line) => line.trim() === title))),
		);
		if (!entry) return probes;
		first ??= { ...entry, title: title ?? entry.text.split('\n')[0] };
	}
	if (!first) return probes;
	const destination = new URL(first.path, page.url()).href;
	// A native link must return a healthy document. Client-side links
	// reach the same URL without requesting a new top-level document.
	let documentOk = true;
	const checkNavigation = (response: Response) => {
		if (response.request().isNavigationRequest() && response.frame() === page.mainFrame()) {
			documentOk &&= response.status() === 200;
		}
	};
	page.on('response', checkNavigation);
	try {
		await links.nth(first.i).click();
		await page.waitForURL(destination);
	} finally {
		page.off('response', checkNavigation);
	}
	const heading = page.getByRole('main').getByRole('heading', { level: 1 });
	await heading.first().waitFor({ state: 'visible' });
	// Client-side navigation can commit the URL before the detail route
	// replaces the catalogue heading. Sampling the first visible h1 here
	// reads the previous page's title, so wait for the expected detail
	// heading before judging the destination.
	const expectedTitle = first.title;
	const reachedExpectedHeading = documentOk
		? await page
				.waitForFunction(
					(title) => {
						const headings = [...document.querySelectorAll('main h1')];
						return headings.length === 1 && headings[0]?.textContent?.trim() === title;
					},
					expectedTitle,
					{ timeout: 5_000 },
				)
				.then(() => true)
				.catch(() => false)
		: false;
	const detailReached =
		documentOk &&
		reachedExpectedHeading &&
		(await heading.count()) === 1 &&
		(await heading.innerText()).trim() === expectedTitle;
	return { ...probes, titlesMatch: true, detailReached };
}
