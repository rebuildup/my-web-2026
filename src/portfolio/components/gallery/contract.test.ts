import { describe, expect, it } from 'vitest';
import type { PortfolioProject } from '../../data/schema.ts';
import {
	PORTFOLIO_VIEWS,
	PORTFOLIO_VIEW_DEFINITIONS,
	clampPage,
	countForView,
	pageCountFor,
	pageSizeForView,
	pageSlice,
	parseFacets,
	parsePortfolioSearch,
	parseView,
	projectsForView,
	readCatalogue,
	viewDefinition,
} from './contract.ts';

function project(id: string, facets: PortfolioProject['facets'], slug = id): PortfolioProject {
	return {
		id,
		slug,
		title: id,
		summary: 'summary',
		role: null,
		periodStart: Date.UTC(2026, 0, 1),
		periodEnd: null,
		periodLabel: null,
		motivationMd: '',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets,
		technologies: [],
		visibility: 'public',
		status: 'published',
		evidenceStatus: 'unreviewed',
		pinned: false,
		displayOrder: 0,
		createdAt: 0,
		updatedAt: 0,
		links: [],
		media: [],
	};
}

const CATALOGUE: readonly PortfolioProject[] = [
	project('develop-a', ['develop']),
	project('video-a', ['video']),
	project('design-a', ['design']),
	// The multi-facet work the owner asked not to lose: it belongs to
	// both category views.
	project('mixed', ['video', 'design']),
	project('other-a', ['other']),
];

describe('portfolio view roster', () => {
	it('publishes exactly four views, in reading order', () => {
		expect(PORTFOLIO_VIEWS).toEqual(['all', 'development', 'video', 'design']);
		expect(PORTFOLIO_VIEW_DEFINITIONS.map((definition) => definition.view)).toEqual([
			...PORTFOLIO_VIEWS,
		]);
	});

	it('keeps `all` as the catch-all and labels every face twice', () => {
		const all = viewDefinition('all');
		expect(all.facets).toBeNull();
		for (const definition of PORTFOLIO_VIEW_DEFINITIONS) {
			expect(definition.labelJa.length).toBeGreaterThan(0);
			expect(definition.labelEn.length).toBeGreaterThan(0);
		}
	});

	it('maps the three category views onto their facets', () => {
		expect(viewDefinition('development').facets).toEqual(['develop']);
		expect(viewDefinition('video').facets).toEqual(['video']);
		expect(viewDefinition('design').facets).toEqual(['design']);
	});
});

describe('parseView', () => {
	it('accepts every published view', () => {
		for (const view of PORTFOLIO_VIEWS) {
			expect(parseView(view)).toBe(view);
		}
	});

	it('falls back to `all` for absent, unknown, empty and non-string input', () => {
		expect(parseView(undefined)).toBe('all');
		expect(parseView(null)).toBe('all');
		expect(parseView('')).toBe('all');
		expect(parseView('development ')).toBe('development');
		expect(parseView('DEVELOPMENT')).toBe('development');
		expect(parseView('movie')).toBe('all');
		expect(parseView(3)).toBe('all');
		expect(parseView(['video'])).toBe('all');
	});
});

describe('projectsForView', () => {
	it('returns the whole catalogue for `all`', () => {
		expect(projectsForView(CATALOGUE, 'all')).toHaveLength(CATALOGUE.length);
		expect(countForView(CATALOGUE, 'all')).toBe(CATALOGUE.length);
	});

	it('keeps a multi-facet work in every view it belongs to', () => {
		expect(projectsForView(CATALOGUE, 'video').map((item) => item.id)).toEqual([
			'video-a',
			'mixed',
		]);
		expect(projectsForView(CATALOGUE, 'design').map((item) => item.id)).toEqual([
			'design-a',
			'mixed',
		]);
		expect(countForView(CATALOGUE, 'video')).toBe(2);
		expect(countForView(CATALOGUE, 'design')).toBe(2);
	});

	it('never shows an `other`-only work in a category view', () => {
		for (const view of ['development', 'video', 'design'] as const) {
			expect(projectsForView(CATALOGUE, view).map((item) => item.id)).not.toContain('other-a');
		}
	});

	it('narrows an active view with the `?facets=` any-of filter', () => {
		// `?facets=design` inside the video view is the intersection, not
		// a replacement: the view is the way of looking, the facet is the
		// filter on top of it.
		expect(projectsForView(CATALOGUE, 'video', ['design']).map((item) => item.id)).toEqual([
			'mixed',
		]);
		expect(projectsForView(CATALOGUE, 'all', ['develop']).map((item) => item.id)).toEqual([
			'develop-a',
		]);
		expect(projectsForView(CATALOGUE, 'all', [])).toHaveLength(CATALOGUE.length);
	});
});

describe('page arithmetic', () => {
	it('keeps every published work accessible exactly once across all pages', () => {
		const catalogue = Array.from({ length: 74 }, (_, i) =>
			project(`entry-${i}`, ['develop', 'video', 'design']),
		);
		for (const view of PORTFOLIO_VIEWS) {
			const size = pageSizeForView(view);
			const pages = pageCountFor(catalogue.length, size);
			const seen = Array.from({ length: pages }, (_, i) =>
				pageSlice(catalogue, i + 1, size),
			).flat();
			expect(seen.map((v) => v.id)).toEqual(catalogue.map((v) => v.id));
		}
	});

	it('counts pages without ever going below one', () => {
		expect(pageCountFor(0, 12)).toBe(1);
		expect(pageCountFor(1, 12)).toBe(1);
		expect(pageCountFor(12, 12)).toBe(1);
		expect(pageCountFor(13, 12)).toBe(2);
		expect(pageCountFor(37, 8)).toBe(5);
		expect(pageCountFor(37, null)).toBe(1);
	});

	it('clamps a hand-edited `?page=` into range', () => {
		expect(clampPage(undefined, 5)).toBe(1);
		expect(clampPage('2', 5)).toBe(2);
		expect(clampPage(3, 5)).toBe(3);
		expect(clampPage('abc', 5)).toBe(1);
		expect(clampPage('', 5)).toBe(1);
		expect(clampPage(-3, 5)).toBe(1);
		expect(clampPage(0, 5)).toBe(1);
		expect(clampPage(999, 5)).toBe(5);
		expect(clampPage(2.7, 5)).toBe(2);
		expect(clampPage('4', 5)).toBe(4);
	});

	it('slices the page the pager asked for', () => {
		const items = Array.from({ length: 37 }, (_, index) => index);
		expect(pageSlice(items, 1, 8)).toHaveLength(8);
		expect(pageSlice(items, 1, 8)[0]).toBe(0);
		expect(pageSlice(items, 2, 8)[0]).toBe(8);
		expect(pageSlice(items, 5, 8)).toHaveLength(5);
		expect(pageSlice(items, 5, 8)[0]).toBe(32);
		expect(pageSlice(items, 9, 8)).toHaveLength(0);
		// One-page views hand back the same array, not a copy.
		expect(pageSlice(items, 1, null)).toBe(items);
	});
});

describe('shared collection URLs', () => {
	it('keeps the original develop URL and accepts a repeated or CSV any-of filter', () => {
		expect(parseView('develop')).toBe('development');
		for (const facets of [
			'video,design,video,anything',
			['video', 'design'],
			['video,design', false],
		]) {
			const input = parsePortfolioSearch({ facets, page: '2' });
			expect(input.facets).toBe('video,design');
			expect(input.page).toBe(2);
			expect(projectsForView(CATALOGUE, 'all', parseFacets(input.facets)).map((p) => p.id)).toEqual(
				['video-a', 'design-a', 'mixed'],
			);
		}
	});
	it('treats a malformed page as the first and ignores foreign parameters', () => {
		for (const value of [null, {}, [2], false, '1.5', '2x', '-1', 0, Number.POSITIVE_INFINITY]) {
			expect(parsePortfolioSearch({ page: value, extra: 7, facets: {}, q: {} })).toEqual({});
		}
	});
	it('overwrites invalid fields when the router overlays validated search onto raw input', () => {
		for (const view of ['missing', 'video&design', ['design', 'video'], { id: 2 }]) {
			const raw = { view, q: ['x', 'y'], page: ['3'], facets: ['no'] };
			const search = { ...raw, ...parsePortfolioSearch(raw) };
			expect(search).toStrictEqual({
				view: undefined,
				q: undefined,
				page: undefined,
				facets: undefined,
			});
		}
	});
	it('matches authored version separators without treating a different edition as a result', () => {
		const previous = project('Aulymo', ['develop'], 'aulymo-v02');
		const edition = project('Aeスクリプト Aulymo_v03', ['develop'], 'aulymo-v03');
		const beat = project('FlashBeat v0.2', ['develop'], 'flashbeat-v02');
		const works = [previous, edition, beat, project('Aulymo v0.30', ['develop'])];
		expect(projectsForView(works, 'all', [], 'AULYMO v0.3')).toEqual([edition]);
		expect(projectsForView(works, 'all', [], 'Aulymo v02')).toEqual([previous]);
		expect(projectsForView(works, 'all', [], 'flashbeat_v02')).toEqual([beat]);
		expect(projectsForView(works, 'all', [], 'Aulymo v0.4')).toEqual([]);
		expect(projectsForView(works, 'all', [], 'Aulymo_v03')).toEqual([edition]);
		expect(projectsForView(works, 'all', [], 'Aulymo')).toHaveLength(3);
		expect(projectsForView(works, 'all', [], '0.30')).toHaveLength(1);
		expect(projectsForView(works, 'all', [], '_')).toEqual([edition]);
		expect(projectsForView(works, 'all', [], '0.2')).toEqual([beat]);
	});
	it('can find an exact title or slug within a filter and never replaces a missing match', () => {
		const work = project('開発 TypeScript', ['video', 'develop'], 'kit-23');
		const records = [...CATALOGUE, work];
		expect(projectsForView(records, 'development', ['video'], '  開発 typescript ')).toEqual([
			work,
		]);
		expect(projectsForView(records, 'all', [], 'KIT-23')).toEqual([work]);
		expect(projectsForView(records, 'design', [], 'kit-23')).toEqual([]);
		expect(parsePortfolioSearch({ q: 2025 }).q).toBe('2025');
	});
});
describe('catalogue coverage', () => {
	it('follows the public cursor to exhaustion even for more than 800 entries', async () => {
		const result = await readCatalogue(async (cursor) => {
			const offset = Number(cursor ?? 0);
			const projects = Array.from({ length: 100 }, (_, i) =>
				project(String(offset + i), ['develop']),
			);
			return { projects, nextCursor: offset === 800 ? null : String(offset + 100) };
		});
		expect(result.partial).toBe(false);
		expect(result.projects).toHaveLength(900);
		expect(result.projects.at(-1)?.slug).toBe('899');
	});
	it('retains distinct results and marks uncertainty after a broken or repeated continuation', async () => {
		for (const mode of ['repeat', 'throw', 'empty'] as const) {
			let count = 0;
			const result = await readCatalogue(async (cursor) => {
				if (++count > 2) throw Error('unexpected retry');
				if (cursor && mode === 'throw') throw Error('unavailable');
				return {
					projects: cursor && mode === 'empty' ? [] : CATALOGUE,
					nextCursor: cursor && mode === 'empty' ? 'again' : 'more',
				};
			});
			expect(result).toEqual({ projects: CATALOGUE, partial: true });
			expect(count).toBe(2);
		}
	});
	it('does not report an outage at the first page as an empty catalogue', async () => {
		await expect(
			readCatalogue(async () => {
				throw new Error('failed');
			}),
		).rejects.toThrow('failed');
	});
});
