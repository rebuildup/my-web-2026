import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';

const require = createRequire(import.meta.url);
const directory = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(directory, '../../..');
const source = await readFile(path.join(directory, 'index.html'), 'utf8');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const snapshot = JSON.parse(await readFile(path.join(repository, 'src/portfolio/notion/generated/snapshot.json'), 'utf8'));
const entry = '/docs/visual/editorial-study/index.html';
const types = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
	const pathname = new URL(request.url, 'http://localhost').pathname;
	const allowed = /^\/docs\/visual\/editorial-study\/(?:index\.html|multislicer-artwork\.webp|festival-ticket\.webp|slicing-model\.svg|festival-LICENSE)$/.test(pathname)
		|| /^\/public\/fonts\/[\w.-]+\.woff2$/.test(pathname)
		|| /^\/public\/github-profile\/works\/[\w-]+\.webp$/.test(pathname)
		|| /^\/public\/pets\/melty\/[\w-]+\.webp$/.test(pathname);
	if (!allowed) { response.writeHead(404).end(); return; }
	try {
		const body = await readFile(path.join(repository, pathname));
		response.writeHead(200, { 'Content-Type': types[path.extname(pathname)] ?? 'text/plain; charset=utf-8' }).end(body);
	} catch { response.writeHead(404).end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
const errors = [];
const captures = [];
const interactions = [];
const settle = async (page) => page.evaluate(async () => {
	await document.fonts.ready;
	await Promise.all([...document.images].map((image) => image.decode()));
});
try {
	for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
		const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
		for (const proposal of ['j', 'k', 'l']) {
			await page.goto(`${origin}${entry}#${proposal}/home`);
			const declaredFacets = JSON.parse(source.match(/const facets=(.+);\n/)[1].replaceAll("'", '"'));
			for (const [slug, actual] of Object.entries(declaredFacets)) {
				const record = snapshot.records.find((record) => record.slug === slug);
				assert.ok(record, slug);
				assert.equal(record.status, 'published');
				assert.equal(record.visibility, 'public');
				assert.deepEqual(actual, record.facets, slug);
			}
			for (const route of ['home', 'portfolio', 'detail/multislicer']) {
				for (const theme of ['light', 'dark']) {
					await page.goto(`${origin}${entry}#${proposal}/${route}${route === 'portfolio' ? '/multislicer' : ''}`);
					await page.locator('#theme').selectOption(theme);
					await settle(page);
					const expectedHeading = route === 'home' ? 'ソフトウェアと映像・デザイン。' : route === 'portfolio' ? '作品を見る。' : 'MultiSlicer';
					await page.waitForFunction((text) => document.querySelector('h1')?.textContent === text, expectedHeading);
					if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
					const a11y = await page.evaluate(async () => window.axe.run(document, { runOnly: ['color-contrast', 'link-name', 'button-name', 'label'] }));
					assert.deepEqual(a11y.violations.map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target) })), [], `${proposal}/${route}/${theme}/${viewport.name}: accessibility`);
					if (route === 'portfolio') assert.equal(await page.locator('[data-select="multislicer"]').getAttribute('aria-pressed'), 'true');
					const observation = await page.evaluate(() => ({
						overflow: document.documentElement.scrollWidth - innerWidth,
						brokenImages: [...document.images].filter((image) => !image.complete || !image.naturalWidth).length,
						heading: document.querySelector('h1').textContent,
						primaryTargets: [...document.querySelectorAll('main a')].map((link) => ({ text: link.textContent.trim(), href: link.getAttribute('href') })),
					}));
					assert.equal(observation.overflow, 0, `${proposal}/${route}/${theme}/${viewport.name}: overflow`);
					assert.equal(observation.brokenImages, 0);
					const filename = `${proposal}-${route.split('/')[0]}-${viewport.name}${theme === 'dark' ? '-dark' : ''}.png`;
					await page.screenshot({ path: path.join(directory, filename) });
					captures.push({ proposal, route, viewport, theme, motion: 'no-preference', filename, ...observation });
				}
			}
			await page.goto(`${origin}${entry}#${proposal}/home`);
			await page.locator(`main a[href="#${proposal}/detail/multislicer"]`).first().click();
			await page.waitForURL(`**#${proposal}/detail/multislicer`);
			await page.locator('h1').filter({ hasText: 'MultiSlicer' }).waitFor();
			assert.equal(await page.locator('h1').textContent(), 'MultiSlicer');
			await page.locator('a.back').click();
			await page.waitForURL(`**#${proposal}/portfolio`);
			if (viewport.name === 'mobile') await page.locator('.work-choice').selectOption('kosen-fes-2025');
			else await page.locator('[data-select="kosen-fes-2025"]').click();
			assert.equal(await page.locator('[data-select="kosen-fes-2025"]').getAttribute('aria-pressed'), 'true');
			assert.ok(await page.locator(`a[href="#${proposal}/detail/kosen-fes-2025"]`).count());
			await page.locator('#search').fill('Aulymo');
			assert.equal(await page.locator('.catalogue article').count(), 1);
			await page.locator('#facet').selectOption('video');
			assert.equal(await page.locator('.catalogue article').count(), 0);
			await page.locator('#search').fill('');
			assert.equal(await page.locator('.catalogue article').count(), 3);
			await page.locator('#facet').selectOption('all');
			assert.equal(await page.locator('.catalogue article').count(), 6);
			await page.keyboard.press('Tab');
			assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'BODY');
			await page.locator('a.sr-only').focus();
			await page.keyboard.press('Enter');
			assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.goto(`${origin}${entry}#${proposal}/home`);
			await settle(page);
			assert.equal(await page.locator('h1').count(), 1);
			const reducedTransform = await page.locator(proposal === 'j' ? '.screen' : proposal === 'l' ? '.l-product' : '.work-spread').evaluate((element) => getComputedStyle(element).transform);
			assert.equal(reducedTransform, 'none');
			interactions.push({ proposal, viewport: viewport.name, homeToDetail: true, backToPortfolio: true, selectionMediaLinkSynchronized: true, searchAndFacet: true, keyboardFocus: true, skipLink: true, reducedMotionTransform: reducedTransform });
			await page.emulateMedia({ reducedMotion: 'no-preference' });
		}
		await page.close();
	}
	assert.deepEqual(errors, []);
	const files = ['index.html', 'festival-ticket.webp', 'festival-LICENSE', 'multislicer-artwork.webp', 'slicing-model.svg'];
	const sources = [];
	for (const file of files) sources.push({ path: file, sha256: digest(await readFile(path.join(directory, file))) });
	const manifest = {
		schema: 'editorial-study-verification.v1',
		canonicalGoal: 'c4f79c8de0589160c9e44acdeabc69f53bf994c9',
		status: 'prototype-self-check-only',
		independentVisualReview: 'not-run',
		fullSiteAcceptance: 'not-assessed',
		capturedAt: new Date().toISOString(),
		browser: `Chromium ${browser.version()}`,
		platform: process.platform,
		deviceScaleFactor: 1,
		sourceSha256: digest(source),
		snapshotContentDigest: snapshot.contentDigest,
		sources,
		captures,
		interactions,
		errors,
	};
	await writeFile(path.join(directory, 'verification.json'), `${JSON.stringify(manifest, null, 2)}\n`);
	console.log(`Editorial study: ${captures.length} captures, ${interactions.length} interaction paths; self-check only.`);
} finally {
	await browser.close();
	await new Promise((resolve) => server.close(resolve));
}
