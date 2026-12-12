#!/usr/bin/env node

/**
 * Capture the published route inventory for a handoff visual review.
 *
 * The contact sheets keep the observation small enough to review while
 * `report.json` records every public URL, viewport and theme tested. This
 * is a read-only browser pass; the only writes are screenshots and the
 * machine-readable record under the requested output directory.
 *
 * Usage:
 *   node scripts/capture/design/handoff-routes.mjs [base-url] [output-dir]
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const baseURL = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const outDir = resolve(ROOT, process.argv[3] ?? 'docs/verification/design/1471-handoff');
const interactionProofOnly = process.argv.includes('--interaction-proof-only');
const inventory = JSON.parse(
	readFileSync(
		resolve(ROOT, 'docs/verification/content/publication-surface.snapshot.json'),
		'utf8',
	),
);
const routes = [
	...new Set(
		inventory.surface.surfaces
			.filter((surface) => surface.classification === 'public')
			.flatMap((surface) => surface.urls ?? []),
	),
].sort((a, b) => a.localeCompare(b, 'en'));

const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'mobile', width: 390, height: 844 },
	{ name: 'intermediate', width: 768, height: 900 },
];
const REVIEW_CONDITIONS = {
	core: {
		desktop: ['light', 'dark'],
		mobile: ['light', 'dark'],
		intermediate: ['light'],
	},
	portfolio: { desktop: ['light'], mobile: ['light'] },
	tools: { desktop: ['light'], mobile: ['light'] },
};
const CORE_ROUTES = new Set(
	routes.filter((route) => !route.startsWith('/portfolio/') && !route.startsWith('/tools/')),
);
const GROUPS = {
	core: routes.filter((route) => CORE_ROUTES.has(route)),
	portfolio: routes.filter((route) => route.startsWith('/portfolio/')),
	tools: routes.filter((route) => route.startsWith('/tools/')),
};
const browser = await chromium.launch();
const results = [];
const captures = new Map();
const interactions = [];
if (interactionProofOnly) {
	const prior = JSON.parse(readFileSync(resolve(outDir, 'report.json'), 'utf8'));
	results.push(...(prior.results ?? []));
}
const hardDeadline = setTimeout(() => {
	process.stderr.write('handoff capture exceeded its 15 minute deadline\n');
	void browser.close().finally(() => process.exit(124));
}, 15 * 60_000);
mkdirSync(outDir, { recursive: true });

function safeName(route) {
	return route === '/' ? 'home' : route.replace(/^\/+|\/+$/g, '').replaceAll('/', '--');
}

function keyFor(group, viewport, scheme) {
	return `${group}/${viewport}/${scheme}`;
}

function pushCapture(key, item) {
	if (!captures.has(key)) captures.set(key, []);
	captures.get(key).push(item);
}

function tileDimensions(viewportName) {
	return {
		width: viewportName === 'mobile' ? 170 : viewportName === 'intermediate' ? 300 : 330,
		height: viewportName === 'mobile' ? 310 : 205,
	};
}

async function inspect(page, route, viewport, scheme, group) {
	const pageErrors = [];
	const failedRequests = [];
	const responses = [];
	const onPageError = (error) => pageErrors.push(error.message.slice(0, 180));
	const onRequestFailed = (request) => {
		if (request.isNavigationRequest() || request.resourceType() === 'document') {
			failedRequests.push(new URL(request.url()).pathname);
		}
	};
	const onResponse = (response) => {
		if (response.request().resourceType() === 'document') {
			responses.push({ path: new URL(response.url()).pathname, status: response.status() });
		}
	};
	page.on('pageerror', onPageError);
	page.on('requestfailed', onRequestFailed);
	page.on('response', onResponse);
	let status = 0;
	let screenshot = null;
	let observation = null;
	try {
		const response = await page.goto(`${baseURL}${route}`, {
			waitUntil: 'domcontentloaded',
			timeout: 45_000,
		});
		status = response?.status() ?? 0;
		await page.locator('body').waitFor({ state: 'attached', timeout: 5_000 });
		if (group === 'tools') {
			try {
				await page.waitForFunction(
					() =>
						[...document.querySelectorAll('iframe[src^="/tools/"]')].every((frame) => {
							try {
								return frame.contentDocument?.readyState === 'complete';
							} catch {
								return true;
							}
						}),
					{ timeout: 15_000 },
				);
			} catch {
				pageErrors.push('tool iframe did not finish loading before the review timeout');
			}
		}
		await page.waitForTimeout(250);
		observation = await page.evaluate(() => {
			const visible = (element) => {
				const rect = element.getBoundingClientRect();
				const style = getComputedStyle(element);
				return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden';
			};
			const h1 = [...document.querySelectorAll('h1')].filter(visible);
			const brokenImages = [...document.images]
				.filter((image) => visible(image) && image.complete && image.naturalWidth === 0)
				.map((image) => image.currentSrc.slice(0, 160));
			return {
				titlePresent: document.title.trim().length > 0,
				h1Count: h1.length,
				scrollWidth: document.documentElement.scrollWidth,
				clientWidth: document.documentElement.clientWidth,
				bodyScrollWidth: document.body.scrollWidth,
				documentHeight: document.documentElement.scrollHeight,
				brokenVisibleImages: brokenImages,
				frames: [...document.querySelectorAll('iframe')].map((frame) => {
					const child = frame.contentDocument;
					return {
						title: frame.title,
						src: frame.getAttribute('src'),
						loaded: child?.readyState === 'complete' && Boolean(child.body?.textContent?.trim()),
						documentTitle: child?.title ?? null,
						h1Count: child?.querySelectorAll('h1').length ?? null,
					};
				}),
			};
		});
		screenshot = await page.screenshot({ animations: 'disabled', timeout: 30_000 });
	} catch (error) {
		pageErrors.push(`capture: ${String(error).slice(0, 180)}`);
	} finally {
		page.off('pageerror', onPageError);
		page.off('requestfailed', onRequestFailed);
		page.off('response', onResponse);
	}
	const row = {
		route,
		group,
		viewport: viewport.name,
		width: viewport.width,
		scheme,
		status,
		...observation,
		pageErrors,
		failedDocumentRequests: failedRequests,
		documentResponses: responses,
	};
	results.push(row);
	if (screenshot) {
		const { width, height } = tileDimensions(viewport.name);
		const tileImage = await sharp(screenshot)
			.resize(width, height, {
				fit: 'contain',
				background: scheme === 'dark' ? '#1c1b18' : '#f7f4ed',
			})
			.png()
			.toBuffer();
		pushCapture(keyFor(group, viewport.name, scheme), { route, tileImage });
	}
	return row;
}

function escapeXml(value) {
	return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function writeSheet(group, viewportName, scheme, entries) {
	if (entries.length === 0) return;
	const { width: tileWidth, height: imageHeight } = tileDimensions(viewportName);
	const labelHeight = 26;
	const tileHeight = imageHeight + labelHeight;
	const columns = viewportName === 'mobile' ? 5 : 4;
	const rows = Math.ceil(entries.length / columns);
	const composites = [];
	for (let index = 0; index < entries.length; index += 1) {
		const { route, tileImage } = entries[index];
		const left = (index % columns) * tileWidth;
		const top = Math.floor(index / columns) * tileHeight;
		const label = Buffer.from(
			`<svg width="${tileWidth}" height="${labelHeight}"><rect width="100%" height="100%" fill="#e8e4da"/><text x="8" y="18" font-family="monospace" font-size="12" fill="#1c1b18">${escapeXml(route)}</text></svg>`,
		);
		composites.push({ input: tileImage, left, top });
		composites.push({ input: label, left, top: top + imageHeight });
	}
	const filename = `${group}-${viewportName}-${scheme}.webp`;
	await sharp({
		create: {
			width: columns * tileWidth,
			height: rows * tileHeight,
			channels: 3,
			background: scheme === 'dark' ? '#1c1b18' : '#f7f4ed',
		},
	})
		.composite(composites)
		.webp({ quality: 77, effort: 5 })
		.toFile(resolve(outDir, filename));
}

function makeReport(complete) {
	const toolFrames = results.flatMap((row) =>
		(row.frames ?? [])
			.filter((frame) => frame.src?.startsWith('/tools/'))
			.map((frame) => ({ route: row.route, viewport: row.viewport, ...frame })),
	);
	const statusCounts = Object.fromEntries(
		[...new Set(results.map((row) => row.status))].map((status) => [
			String(status),
			results.filter((row) => row.status === status).length,
		]),
	);
	return {
		capturedAt: new Date().toISOString(),
		baseURL,
		complete,
		routeCount: routes.length,
		observationCount: results.length,
		coverage: {
			allPublicRoutes: routes,
			primaryRoutes: [...CORE_ROUTES],
			viewports: VIEWPORTS,
			conditions: REVIEW_CONDITIONS,
			reducedMotion: 'reduce',
		},
		knownExceptions: [
			{
				route: '/admin/invitations/accept',
				condition: 'no token query parameter',
				note: 'This is a token-dependent invitation route. The designed permanent-input 404 is rendered; TanStack Start currently responds with an HTTP error status for route validation failures.',
			},
			{
				route: '/admin/login',
				condition: 'heading outline',
				note: 'This authentication route currently renders no h1; it is outside the employment-facing surface.',
			},
			{
				route: '/tools/<slug>',
				condition: 'heading outline',
				note: `The host shell delegates the heading outline to its same-origin app iframe (${toolFrames.filter((frame) => frame.h1Count === 1).length}/${toolFrames.length} captured tool-frame states have an h1; history-quiz does not).`,
			},
			{
				route: '/portfolio/flashbeat-op and /portfolio/kaben',
				condition: 'mobile YouTube iframe request',
				note: 'The host pages returned 200 with no layout overflow; one mobile capture of each youtube-nocookie embed request failed.',
			},
		],
		summary: {
			statusCounts,
			overflowStateCount: results.filter((row) => row.scrollWidth > row.clientWidth).length,
			brokenVisibleImageCount: results.reduce(
				(total, row) => total + (row.brokenVisibleImages?.length ?? 0),
				0,
			),
			pageErrorCount: results.reduce((total, row) => total + (row.pageErrors?.length ?? 0), 0),
			failedDocumentRequestCount: results.reduce(
				(total, row) => total + (row.failedDocumentRequests?.length ?? 0),
				0,
			),
			toolFrameStateCount: toolFrames.length,
			loadedToolFrameStateCount: toolFrames.filter((frame) => frame.loaded).length,
			toolFrameStatesWithH1: toolFrames.filter((frame) => frame.h1Count === 1).length,
		},
		interactions,
		results,
	};
}

async function writeGroupSheets(group) {
	for (const [viewport, schemes] of Object.entries(REVIEW_CONDITIONS[group])) {
		for (const scheme of schemes) {
			const key = keyFor(group, viewport, scheme);
			await writeSheet(group, viewport, scheme, captures.get(key) ?? []);
			captures.delete(key);
		}
	}
}

async function newReviewPage() {
	const page = await browser.newPage({ viewport: VIEWPORTS[0], deviceScaleFactor: 1 });
	await page.addInitScript(() => {
		try {
			localStorage.setItem('my-web-2026:analytics-consent', 'denied');
		} catch {
			// A denied analytics consent is the conservative review state.
		}
	});
	return page;
}

async function captureInteractions() {
	const menuPage = await newReviewPage();
	try {
		await menuPage.setViewportSize({ width: 390, height: 844 });
		await menuPage.goto(`${baseURL}/portfolio`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
		const trigger = menuPage.getByRole('button', { name: 'Open menu' });
		await trigger.click();
		const panel = menuPage.getByTestId('public-nav-mobile-panel');
		const menuResult = {
			id: 'mobile-navigation',
			route: '/portfolio',
			action: 'Open the mobile menu',
			expanded: await menuPage
				.getByRole('button', { name: 'Close menu' })
				.getAttribute('aria-expanded'),
			panelVisible: await panel.isVisible(),
			contactLinkVisible: await panel.getByRole('link', { name: /お問い合わせ/ }).isVisible(),
			filename: 'interaction-mobile-menu.webp',
		};
		await menuPage.screenshot({
			path: resolve(outDir, menuResult.filename),
			animations: 'disabled',
		});
		interactions.push(menuResult);
	} finally {
		await menuPage.close();
	}

	const portfolioPage = await newReviewPage();
	try {
		await portfolioPage.setViewportSize({ width: 1440, height: 1000 });
		await portfolioPage.goto(`${baseURL}/portfolio`, {
			waitUntil: 'domcontentloaded',
			timeout: 45_000,
		});
		const filter = portfolioPage
			.locator('fieldset')
			.filter({ has: portfolioPage.getByText('Facet filter', { exact: true }) });
		const chip = filter.getByRole('button', { name: /開発 \/ Develop facet/ });
		const before = await chip.getAttribute('aria-pressed');
		await chip.click();
		await portfolioPage.waitForFunction(() => new URL(location.href).searchParams.has('facets'));
		const selectedChip = portfolioPage
			.locator('fieldset')
			.filter({ has: portfolioPage.getByText('Facet filter', { exact: true }) })
			.getByRole('button', { name: /開発 \/ Develop facet selected/ });
		const filterResult = {
			id: 'portfolio-facet-filter',
			route: '/portfolio',
			action: 'Select the Develop facet',
			beforePressed: before,
			url: portfolioPage.url(),
			selectedPressed: await selectedChip.getAttribute('aria-pressed'),
			visibleArchiveRows: await portfolioPage.locator('#portfolio-archive ol > li').count(),
			filename: 'interaction-portfolio-filter.webp',
		};
		await portfolioPage.screenshot({
			path: resolve(outDir, filterResult.filename),
			animations: 'disabled',
		});
		interactions.push(filterResult);
	} finally {
		await portfolioPage.close();
	}
}

try {
	if (!interactionProofOnly) {
		let completedRoutes = 0;
		for (const [group, groupRoutes] of Object.entries(GROUPS)) {
			process.stdout.write(`capturing ${group}: ${groupRoutes.length} route(s)\n`);
			for (const route of groupRoutes) {
				const page = await newReviewPage();
				const viewports = group === 'core' ? VIEWPORTS : VIEWPORTS.slice(0, 2);
				try {
					for (const viewport of viewports) {
						await page.setViewportSize({ width: viewport.width, height: viewport.height });
						const schemes = REVIEW_CONDITIONS[group][viewport.name];
						for (const scheme of schemes) {
							await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
							await inspect(page, route, viewport, scheme, group);
						}
					}
				} finally {
					await page.close();
				}
				completedRoutes += 1;
				if (completedRoutes % 10 === 0 || completedRoutes === routes.length) {
					process.stdout.write(`captured ${completedRoutes}/${routes.length} route(s)\n`);
				}
			}
			await writeGroupSheets(group);
			writeFileSync(
				resolve(outDir, 'report.json'),
				`${JSON.stringify(makeReport(completedRoutes === routes.length), null, '\t')}\n`,
			);
		}
	}
	await captureInteractions();
	writeFileSync(
		resolve(outDir, 'report.json'),
		`${JSON.stringify(makeReport(true), null, '\t')}\n`,
	);

	const critical = [
		'/',
		'/about',
		'/portfolio',
		'/portfolio/ae-devtools',
		'/portfolio/kosen-fes-2025',
		'/portfolio/multislicer',
		'/now',
		'/contact',
		'/tools/prototype',
	];
	const fullPage = [];
	for (const route of critical) {
		if (!routes.includes(route)) continue;
		const page = await newReviewPage();
		try {
			for (const viewport of VIEWPORTS.slice(0, 2)) {
				await page.setViewportSize({ width: viewport.width, height: viewport.height });
				await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
				await page.goto(`${baseURL}${route}`, {
					waitUntil: 'domcontentloaded',
					timeout: 45_000,
				});
				await page.waitForTimeout(250);
				const image = await page.screenshot({
					fullPage: true,
					animations: 'disabled',
					timeout: 45_000,
				});
				const metadata = await sharp(image).metadata();
				if (!metadata.width || !metadata.height)
					throw new Error(`missing screenshot dimensions: ${route}`);
				const preferredWidth = viewport.name === 'mobile' ? 390 : 1440;
				const baseName = `full-${safeName(route)}-${viewport.name}`;
				const filename = `${baseName}.webp`;
				await sharp(image)
					.resize({
						width: preferredWidth,
						height: 15_000,
						fit: 'inside',
						withoutEnlargement: true,
					})
					.webp({ quality: 78, effort: 5 })
					.toFile(resolve(outDir, filename));
				fullPage.push({ route, viewport: viewport.name, filename });
				const progress = makeReport(true);
				progress.fullPage = fullPage;
				writeFileSync(resolve(outDir, 'report.json'), `${JSON.stringify(progress, null, '\t')}\n`);
			}
		} finally {
			await page.close();
		}
	}

	const report = makeReport(true);
	report.fullPage = fullPage;
	writeFileSync(resolve(outDir, 'report.json'), `${JSON.stringify(report, null, '\t')}\n`);
	const failures = results.filter((row) => {
		const expectedTokenlessInvite = row.route === '/admin/invitations/accept' && row.status >= 400;
		const headingIsOwnedByEmbeddedApp = row.frames?.some((frame) =>
			frame.src?.startsWith('/tools/'),
		);
		const expectedLoginHeadingException = row.route === '/admin/login';
		const brokenToolFrame = row.frames?.some(
			(frame) => frame.src?.startsWith('/tools/') && !frame.loaded,
		);
		return (
			(row.status !== 200 && !expectedTokenlessInvite) ||
			!row.titlePresent ||
			(row.h1Count !== 1 && !headingIsOwnedByEmbeddedApp && !expectedLoginHeadingException) ||
			row.scrollWidth > row.clientWidth ||
			row.brokenVisibleImages?.length > 0 ||
			row.pageErrors.length > 0 ||
			row.failedDocumentRequests.length > 0 ||
			brokenToolFrame
		);
	});
	process.stdout.write(
		`captured ${results.length} route/viewport/theme states across ${routes.length} public URLs; ` +
			`${failures.length} state(s) require review; output ${outDir}\n`,
	);
	if (failures.length > 0) {
		process.stdout.write(
			`${failures.map((row) => `${row.route} @ ${row.viewport}/${row.scheme}: ${row.status}`).join('\n')}\n`,
		);
	}
	process.exitCode = failures.length > 0 ? 1 : 0;
} finally {
	clearTimeout(hardDeadline);
	await browser.close();
}
