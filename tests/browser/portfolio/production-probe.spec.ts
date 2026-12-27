import { type Page, expect, test } from '@playwright/test';
import {
	findRepresentativeRoute,
	resolveDefaultState,
} from '../../../scripts/prod/smoke-routes.mjs';
import { observePortfolio } from './production-probe.ts';

const route = findRepresentativeRoute('/portfolio');
const published = new Map([['/portfolio/work', 'Work']]);
const filters =
	'<div role="group" aria-label="カテゴリで絞り込み"><button aria-pressed="true">All 1</button></div>';
const card = '<a href="/portfolio/work">Work</a>';
const empty = '<p>公開作品はまだありません。</p>';
const catalogue = (contents: string) =>
	`<section aria-label="作品を探す">${filters}${contents}</section>`;
const views =
	'<nav aria-label="見方 / Views"><a aria-current="page" href="/portfolio">すべて 1</a></nav>';

// No network or D1. The release catalogue cannot simultaneously be
// empty and populated, so exercise both cases against the same probe.
async function state(page: Page, html: string, index = published, detail = 'Work', status = 200) {
	await page.route('**/*', (request) => {
		const path = new URL(request.request().url()).pathname;
		const body = path === '/portfolio' ? html : `<h1>${detail}</h1>`;
		return request.fulfill({
			status: path === '/portfolio' ? 200 : status,
			contentType: 'text/html; charset=utf-8',
			body: `<main>${body}</main>`,
		});
	});
	await page.goto('https://catalogue.example.invalid/portfolio');
	return resolveDefaultState(route, await observePortfolio(page, index));
}

test('accepts separate thumbnail and title links in a filterable catalogue', async ({ page }) => {
	const tile = '<a href="/portfolio/work" aria-label="Work"><img alt=""></a>';
	expect(await state(page, catalogue(tile + card))).toBe('catalogue-published');
});

test('accepts the All view with a single named link per work', async ({ page }) => {
	const item = '<a href="/portfolio/work"><span>Work</span><div>Design</div></a>';
	expect(await state(page, `${views}<ul data-portfolio-view="all"><li>${item}</li></ul>`)).toBe(
		'catalogue-published',
	);
});

test('accepts an explicit empty state only with an empty public index', async ({ page }) => {
	expect(await state(page, catalogue(empty).replace('All 1', 'All 0'), new Map())).toBe(
		'catalogue-empty',
	);
});

test('rejects a detail whose title belongs to another work', async ({ page }) => {
	expect(await state(page, catalogue(card), published, 'Other work')).toBeNull();
});

test('rejects a failed detail even if its heading matches', async ({ page }) => {
	expect(await state(page, catalogue(card), published, 'Work', 500)).toBeNull();
});

for (const [name, html] of [
	['false empty', catalogue(empty)],
	['missing state', catalogue('')],
	['only a featured link', card + catalogue('')],
	['wrong title', catalogue(card.replace('Work', 'Other'))],
	['hidden card', catalogue(`<div hidden>${card}</div>`)],
	['wrong count', catalogue(card).replace('All 1', 'All 0')],
	['mixed states', catalogue(card + empty)],
	['unlisted or draft entry', catalogue(`${card}<a href="/portfolio/private">Unlisted</a>`)],
	[
		'foreign origin',
		catalogue(card.replace('/portfolio', 'https://other.example.invalid/portfolio')),
	],
	['no selection', catalogue(card).replace('true', 'false')],
	[
		'different view',
		`${views.replace('すべて', '映像')}<div data-portfolio-view="all">${card}</div>`,
	],
	[
		'two active categories',
		catalogue(card).replace('</button>', '</button><button aria-pressed="true">映像</button>'),
	],
] as const) {
	test(`rejects ${name}`, async ({ page }) => {
		expect(await state(page, html)).toBeNull();
	});
}
