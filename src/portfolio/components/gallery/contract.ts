import type { PortfolioFacet, PortfolioProject } from '../../data/schema.ts';

/**
 * `/portfolio` view contract (Issue #1556, owner review of the shipped release).
 *
 * The owner rejected the shipped page — "every work in the same
 * ProjectCard, three columns, twelve per page" — and asked for the 2025
 * structure back: a HUB that leads to four different ways of looking at
 * the same catalogue. Each view answers a different visitor question, so
 * each composes differently:
 *
 *   - `all`         — "is my work here?" A compact overview: real
 *                     thumbnail, title, kind, year. Dense, scannable.
 *   - `development` — "what did they build, and how?" Large image,
 *                     purpose, stack, real links. Alternating rows.
 *   - `video`       — "show me the motion." 16:9 frames, play
 *                     affordance, the detail page's approved embed.
 *   - `design`      — "what does it look like?" Variable-ratio masonry,
 *                     visual first, nothing cropped to a uniform box.
 *
 * The view is URL state (`?view=`), so a visitor can share it, reload it
 * and come back to it — the 2025 hub had that and a filter chip does
 * not.
 *
 * This module is pure: the page's arrays, labels and page arithmetic are
 * unit-testable without a router or a database.
 */

export const PORTFOLIO_VIEWS = ['all', 'development', 'video', 'design'] as const;

export type PortfolioView = (typeof PORTFOLIO_VIEWS)[number];

export interface PortfolioViewDefinition {
	readonly view: PortfolioView;
	readonly labelJa: string;
	readonly labelEn: string;
	/**
	 * The facet(s) a work must carry to appear here. `null` = the whole
	 * published catalogue.
	 *
	 * `development` / `video` / `design` are any-of: a work tagged
	 * `['video', 'design']` appears in both category views, which is the
	 * point ("Design と複数カテゴリ作品を取りこぼさない") — the views are
	 * ways of LOOKING at works, not a partition of them.
	 */
	readonly facets: readonly PortfolioFacet[] | null;
	/** One line of purpose, shown on the hub face. */
	readonly purposeJa: string;
}

/**
 * The hub roster, in reading order. `all` first (it is the default and
 * the catch-all), then the three ways of looking.
 */
export const PORTFOLIO_VIEW_DEFINITIONS: readonly PortfolioViewDefinition[] = [
	{
		view: 'all',
		labelJa: 'すべて',
		labelEn: 'All',
		facets: null,
		purposeJa: '公開しているすべての制作物を、サムネイルで一望する。',
	},
	{
		view: 'development',
		labelJa: '開発',
		labelEn: 'Development',
		facets: ['develop'],
		purposeJa: '作った理由、使った技術、公開先を、大きな画面で読む。',
	},
	{
		view: 'video',
		labelJa: '映像',
		labelEn: 'Video',
		facets: ['video'],
		purposeJa: '動くものを 16:9 で並べ、再生して確かめる。',
	},
	{
		view: 'design',
		labelJa: 'デザイン',
		labelEn: 'Design',
		facets: ['design'],
		purposeJa: '比率を保ったまま、見た目の仕事を面で見る。',
	},
];

const VIEW_BY_ID = new Map(PORTFOLIO_VIEW_DEFINITIONS.map((d) => [d.view, d]));

/**
 * Resolve a raw `?view=` value. Unknown / absent → `all`, never an empty
 * page: a shared or hand-edited URL must still show the catalogue.
 */
export function parseView(raw: unknown): PortfolioView {
	if (typeof raw !== 'string') return 'all';
	const lowered = raw.trim().toLowerCase();
	return (PORTFOLIO_VIEWS as readonly string[]).includes(lowered)
		? (lowered as PortfolioView)
		: 'all';
}

/** The definition of one view (never undefined — `parseView` is total). */
export function viewDefinition(view: PortfolioView): PortfolioViewDefinition {
	const definition = VIEW_BY_ID.get(view);
	if (!definition) throw new Error(`unknown portfolio view: ${view}`);
	return definition;
}

/**
 * Works belonging to a view. `facets` is an additional any-of filter
 * (the page's existing `?facets=` search contract): a visitor who
 * shared `?facets=video` keeps seeing only video works, in whichever
 * view they land on.
 */
export function projectsForView(
	projects: readonly PortfolioProject[],
	view: PortfolioView,
	facets: readonly PortfolioFacet[] = [],
): readonly PortfolioProject[] {
	const definition = viewDefinition(view);
	return projects.filter((project) => {
		const inView =
			definition.facets === null
				? true
				: definition.facets.some((facet) => project.facets.includes(facet));
		if (!inView) return false;
		if (facets.length === 0) return true;
		return facets.some((facet) => project.facets.includes(facet));
	});
}

/** Per-view work counts, for the hub faces. */
export function countForView(projects: readonly PortfolioProject[], view: PortfolioView): number {
	return projectsForView(projects, view).length;
}

/**
 * Works per page.
 *
 * ONE number for all four views, and 12 because that is the number the
 * 2025 galleries used (`ITEMS_PER_PAGE = 12` in every gallery page) —
 * the owner asked for that structure back, so the page size is part of
 * the structure, not a per-view tuning knob.
 *
 * Measured at 1280 with the production catalogue: a page is 1,605px
 * (`all`) to 4,812px (`development`), i.e. one to five screenfuls. The
 * alternative the review rejected — no pager on the category views —
 * put all 37 development exhibits on one 15,035px scroll and moved the
 * pager's position between views.
 */
export const PORTFOLIO_PAGE_SIZE = 12;

/** Page size per view. Kept per-view because a view may later need its own. */
export function pageSizeForView(_view: PortfolioView): number | null {
	return PORTFOLIO_PAGE_SIZE;
}

/** Total pages for a view, never less than 1. */
export function pageCountFor(itemCount: number, pageSize: number | null): number {
	if (pageSize === null) return 1;
	return Math.max(1, Math.ceil(itemCount / pageSize));
}

/** Clamp a raw `?page=` value into `1..pageCount`. */
export function clampPage(raw: unknown, pageCount: number): number {
	const value = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10);
	if (!Number.isFinite(value)) return 1;
	const page = Math.trunc(value);
	if (page < 1) return 1;
	return Math.min(page, pageCount);
}

/** The slice the view renders for one page. */
export function pageSlice<T>(
	items: readonly T[],
	page: number,
	pageSize: number | null,
): readonly T[] {
	if (pageSize === null) return items;
	const start = (page - 1) * pageSize;
	return items.slice(start, start + pageSize);
}
