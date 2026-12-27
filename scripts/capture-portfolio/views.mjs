#!/usr/bin/env node
/**
 * Re-read the four public galleries on an isolated preview (#1556).
 * Run: node scripts/capture-portfolio/views.mjs http://127.0.0.1:3000
 *   [--out .tmp/portfolio-views.json]
 *
 * One fresh context per width and view. This reports observations, not
 * an acceptance score. Images must match the same work's detail. Keep
 * differences from the public snapshot visible (D1 can add covers).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { parseSnapshot } from '../../src/portfolio/notion/contract.ts';
import { publicProjects } from '../../src/portfolio/notion/publish.ts';
import snapshot from '../../src/portfolio/notion/snapshot.json' with { type: 'json' };

const args = process.argv.slice(2);
const output = args.indexOf('--out');
const out = resolve(output === -1 ? '.tmp/portfolio-views.json' : args[output + 1]);
const address = args.find(
	(value, i) => !value.startsWith('--') && (output < 0 || i !== output + 1),
);
const base = new URL(address ?? 'http://127.0.0.1:3000');
if (
	!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) ||
	base.protocol !== 'http:' ||
	base.username ||
	base.password
)
	throw new Error('Use a local preview');
const works = publicProjects(parseSnapshot(snapshot));
if (!works.length) throw new Error('Missing public reference');
const catalogue = Object.fromEntries(
	works.map((work) => {
		const cover = work.media.find((m) => m.isCover) ?? work.media[0];
		return [work.slug, { title: work.title, facets: work.facets, key: cover?.r2Key ?? null }];
	}),
);
const views = ['all', 'development', 'video', 'design'];
const measured = { measuredAt: new Date().toISOString(), height: 900, results: [] };
const references = new Map();

// Avoid trusting the candidate's labels, CSS column count, requested
// images or declaration of a video player as evidence of a result.
async function detail(page, slug) {
	if (!references.has(slug)) {
		const response = await page.request.get(new URL(`/portfolio/${slug}`, base).href, {
			maxRedirects: 0,
		});
		if (response.status() !== 200) throw new Error(`Unreachable public detail: ${slug}`);
		const data = await page.evaluate(
			(html) => {
				const doc = new DOMParser().parseFromString(html, 'text/html');
				const image = doc.querySelector('main img[src*="/media/portfolio/"]');
				return {
					title: doc.querySelector('main h1')?.textContent?.trim(),
					cover: image?.getAttribute('src') ?? null,
				};
			},
			await response.text(),
		);
		const cover = data.cover ? new URL(data.cover, base) : null;
		references.set(slug, {
			title: data.title,
			image: cover?.origin === base.origin ? decodeURIComponent(cover.pathname) : null,
		});
		await response.dispose();
	}
	return references.get(slug);
}

async function read(gallery) {
	return gallery.evaluate((root, catalogue) => {
		const fits = (element) => {
			if (!element) return false;
			const b = element.getBoundingClientRect();
			if (
				!(b.width && b.height) ||
				b.left < 0 ||
				b.top < 0 ||
				b.right > innerWidth ||
				b.bottom > innerHeight ||
				element.scrollHeight > element.clientHeight + 1 ||
				element.scrollWidth > element.clientWidth + 1
			)
				return false;
			return [0.1, 0.5, 0.9].every((x) =>
				[0.08, 0.5, 0.92].every((y) => {
					const hit = document.elementFromPoint(b.x + b.width * x, b.y + b.height * y);
					return !!hit && (hit.contains(element) || element.contains(hit));
				}),
			);
		};
		const kinds = { develop: '開発', design: 'デザイン', video: '映像', other: 'その他' };
		return [...root.children].map((item) => {
			const link = item.querySelector('a[href^="/portfolio/"]');
			const slug = link?.getAttribute('href')?.split('/')[2];
			const source = Object.hasOwn(catalogue, slug) ? catalogue[slug] : null;
			const img = item.querySelector('img');
			const labels = [...item.querySelectorAll('h2,span')];
			const title = labels.find((e) => e.innerText.trim() === source?.title);
			const kind = labels.find(
				(e) =>
					!e.contains(title) &&
					source?.facets.every((f) => e.innerText.split(' · ').includes(kinds[f])),
			);
			const url = img?.src ? new URL(img.currentSrc || img.src) : null;
			const image = url?.origin === location.origin ? decodeURIComponent(url.pathname) : null;
			const pixels = Boolean(img?.complete && img.naturalWidth && img.naturalHeight);
			const titleLink = title?.closest('a') ?? title?.querySelector('a');
			const sameLink =
				titleLink?.href === link?.href && (!img || img.closest('a')?.href === link?.href);
			const matches = Boolean(source && title && kind && sameLink);
			return {
				slug,
				matches,
				image,
				pixels,
				visible: matches && pixels && fits(title) && fits(kind) && fits(img),
			};
		});
	}, catalogue);
}

async function observe(page, view, after) {
	await page.evaluate(() => document.fonts.ready);
	const gallery = page.locator(`[data-portfolio-view="${view}"]`);
	await gallery.waitFor();
	await gallery
		.locator('img')
		.evaluateAll((images) =>
			Promise.all(
				images
					.filter((i) => i.getBoundingClientRect().top < innerHeight)
					.map((i) => i.decode().catch(() => null)),
			),
		);
	const before = await read(gallery);
	const { width } = page.viewportSize();
	const shot = `${view}-${width}-${after ? 'denied' : 'first'}.png`;
	await page.screenshot({ path: resolve(dirname(out), shot), animations: 'disabled' });
	const rows = await read(gallery);
	const seen = new Set();
	const items = [];
	for (const [i, row] of rows.entries()) {
		const { slug, image, pixels, visible, matches } = row;
		const declared = Object.hasOwn(catalogue, slug) ? catalogue[slug] : null;
		const expected = declared ? await detail(page, slug) : null;
		const unique = !seen.has(slug);
		seen.add(slug);
		const cover = expected?.image ?? null;
		const sourceMatch = Boolean(expected && expected.title === declared.title && image === cover);
		const consistent = JSON.stringify(before[i]) === JSON.stringify(row);
		items.push({
			slug: declared ? slug : null,
			unique,
			consistent,
			matches,
			sourceMatch,
			snapshotCoverChanged: cover !== (declared?.key ? `/media/${declared.key}` : null),
			preview: !cover
				? 'no-cover'
				: !image
					? 'not-displayed'
					: !pixels
						? 'pending-or-failed'
						: !sourceMatch
							? 'mismatch'
							: 'decoded',
			visibleMatch: unique && visible && consistent && sourceMatch && !!cover,
		});
	}
	measured.results.push({
		view,
		width,
		shot,
		after,
		items,
		visibleMatch: items.filter((item) => item.visibleMatch).length,
	});
	writeFileSync(out, `${JSON.stringify(measured, null, '\t')}\n`);
}

mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch();
try {
	for (const width of [390, 1280, 1440, 834])
		for (const view of views) {
			const page = await browser.newPage({
				viewport: { width, height: 900 },
				locale: 'ja-JP',
				hasTouch: width < 600,
				deviceScaleFactor: 1,
				colorScheme: 'light',
				serviceWorkers: 'block',
			});
			await page.route('**/*', (route) => {
				const request = route.request();
				return new URL(request.url()).origin === base.origin &&
					['GET', 'HEAD'].includes(request.method())
					? route.continue()
					: route.abort();
			});
			const response = await page.goto(
				new URL(view === 'all' ? '/portfolio' : `/portfolio?view=${view}`, base).href,
				{ waitUntil: 'domcontentloaded', timeout: 90000 },
			);
			if (response?.status() !== 200) throw new Error('Unexpected index response');
			const deny = page.getByTestId('analytics-consent-deny');
			await deny.waitFor();
			await observe(page, view, false);
			if (width < 600) await deny.tap();
			else await deny.click();
			await deny.waitFor({ state: 'hidden' });
			await observe(page, view, true);
			await page.close();
		}
} finally {
	await browser.close();
}
