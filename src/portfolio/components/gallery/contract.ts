import {
	PORTFOLIO_FACETS,
	type PortfolioFacet,
	type PortfolioListPage,
	type PortfolioProject,
} from '../../data/schema.ts';

/** Presentation and filters are independent. Shared URLs restore both. */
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
	},
	{
		view: 'development',
		labelJa: '開発',
		labelEn: 'Development',
		facets: ['develop'],
	},
	{
		view: 'video',
		labelJa: '映像',
		labelEn: 'Video',
		facets: ['video'],
	},
	{
		view: 'design',
		labelJa: 'デザイン',
		labelEn: 'Design',
		facets: ['design'],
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
	if (lowered === 'develop') return 'development';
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
 * The same public work uses "v0.2" in a title and "v02" in its slug.
 * Treat a trailing edition as a whole so that "v0.3" cannot select
 * "v0.30". Do not rewrite display text, links or the visitor's query.
 */
function searchText(value: string): string {
	return value.toLowerCase().replace(/[\s_-]+/g, ' ');
}

function edition(value: string): string {
	return value.replace(/\bv0\.(\d+)$/, 'v0$1');
}

function matchesTerm(value: string, term: string): boolean {
	if (/^[-_ ]+$/.test(term)) return value.includes(term);
	const text = searchText(value);
	if (/\bv\d+(?:\.\d+)*$/.test(term)) return edition(text).endsWith(edition(term));
	if (/^\d+\.\d+$/.test(term)) return text.endsWith(term);
	return text.includes(term);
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
	query = '',
): readonly PortfolioProject[] {
	const definition = viewDefinition(view);
	const literal = query.trim();
	const term = searchText(literal).trim() || literal;
	return projects.filter((project) => {
		const inView =
			definition.facets === null
				? true
				: definition.facets.some((facet) => project.facets.includes(facet));
		if (!inView) return false;
		if (term && !matchesTerm(project.title, term) && !matchesTerm(project.slug, term)) return false;
		if (facets.length === 0) return true;
		return facets.some((facet) => project.facets.includes(facet));
	});
}

/** Per-view work counts, for the hub faces. */
export function countForView(projects: readonly PortfolioProject[], view: PortfolioView): number {
	return projectsForView(projects, view).length;
}

/** A compact index page holds two batches of the taller exhibits. */
export function pageSizeForView(view: PortfolioView): number {
	return view === 'all' ? 24 : 12;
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

export function parseFacets(raw: unknown): PortfolioFacet[] {
	const values = Array.isArray(raw) ? raw : [raw];
	const names = values.flatMap((value) =>
		typeof value === 'string' ? value.split(',').map((name) => name.trim()) : [],
	);
	return PORTFOLIO_FACETS.filter((facet) => names.includes(facet));
}

export interface PortfolioSearch {
	view?: PortfolioView;
	page?: number;
	facets?: string;
	q?: string;
}

/** The router decodes repeated keys as arrays and JSON-looking text as primitives. */
export function parsePortfolioSearch(raw: Record<string, unknown>): PortfolioSearch {
	// The router overlays this result on the raw search object. Omitting a
	// rejected key would leave the original string, array or object in use.
	const result: PortfolioSearch = {
		view: undefined,
		page: undefined,
		q: undefined,
		facets: undefined,
	};
	const view = parseView(raw.view);
	if (view !== 'all') result.view = view;
	const facets = parseFacets(raw.facets);
	if (facets.length) result.facets = facets.join(',');
	const page = typeof raw.page === 'string' && /^\d+$/.test(raw.page) ? Number(raw.page) : raw.page;
	if (typeof page === 'number' && Number.isSafeInteger(page) && page > 1) result.page = page;
	const query =
		typeof raw.q === 'string' || typeof raw.q === 'number' || typeof raw.q === 'boolean'
			? String(raw.q).trim()
			: '';
	if (query) result.q = query;
	return result;
}

/**
 * Follow opaque cursors until the public loader returns null. Repeated
 * cursors or a continuation with no new public slug cannot establish a
 * complete count. Preserve the successful part and let readers retry.
 */
export async function readCatalogue(load: (cursor: string | null) => Promise<PortfolioListPage>) {
	const projects: PortfolioProject[] = [];
	const seen = new Set<string>();
	const cursors = new Set<string>();
	let cursor: string | null = null;
	for (;;) {
		let result: PortfolioListPage;
		try {
			result = await load(cursor);
		} catch (error) {
			if (!projects.length) throw error;
			break;
		}
		const previous = projects.length;
		for (const project of result.projects) {
			if (seen.has(project.slug)) continue;
			seen.add(project.slug);
			projects.push(project);
		}
		cursor = result.nextCursor;
		if (cursor === null) return { projects, partial: false };
		if (cursors.has(cursor) || projects.length === previous) break;
		cursors.add(cursor);
	}
	return { projects, partial: true };
}
