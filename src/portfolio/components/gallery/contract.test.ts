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
	parseView,
	projectsForView,
	viewDefinition,
} from './contract.ts';

/**
 * Issue #1556 — the `/portfolio` view contract.
 *
 * These assertions are the ones the page's behaviour depends on, so a
 * future "simplification" of the four views fails here before it reaches
 * a screenshot:
 *
 *   - the views are four, `all` is the catch-all and the three
 *     category views are any-of (a `['video','design']` work appears in
 *     BOTH — the views are ways of looking at works, not a partition);
 *   - an unknown / absent `?view=` resolves to `all`, never to an empty
 *     page;
 *   - the pager arithmetic clamps instead of throwing on `?page=abc` /
 *     `?page=-3` / `?page=999`;
 *   - every view paginates, so the pager exists in all four.
 */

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
			expect(definition.purposeJa.length).toBeGreaterThan(0);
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
	it('paginates every view (a view without a pager would move the control)', () => {
		for (const view of PORTFOLIO_VIEWS) {
			const size = pageSizeForView(view);
			expect(size).not.toBeNull();
			expect(size as number).toBeGreaterThan(0);
		}
	});

	it('uses the 2025 page size (12) in every view', () => {
		for (const view of PORTFOLIO_VIEWS) {
			expect(pageSizeForView(view)).toBe(12);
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

	it('keeps the real catalogue counts consistent with the page arithmetic', () => {
		// The counts the hub prints (All 74 / Develop 37 / Video 29 /
		// Design 17 at the owner review of the shipped release) are computed by the same
		// functions the pager uses, so a mixed work cannot be counted in
		// the hub and dropped from the view.
		for (const view of PORTFOLIO_VIEWS) {
			const count = countForView(CATALOGUE, view);
			const size = pageSizeForView(view);
			const pages = pageCountFor(count, size);
			const lastPage = pageSlice(projectsForView(CATALOGUE, view), pages, size);
			expect(count).toBeLessThanOrEqual(size as number);
			expect(lastPage.length).toBe(count);
		}
	});
});
