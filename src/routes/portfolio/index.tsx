import { Link, createFileRoute } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';
import { css } from '../../../styled-system/css';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../../editorial/primitives/blocks/PageClosing.tsx';
import { PAGE_CANVAS_GRID, spaceRamp4to6 } from '../../editorial/primitives/layout/Flow.tsx';
import { noteSansSm } from '../../editorial/primitives/type/shared-styles.ts';
import { composeSocialCard } from '../../editorial/share';
import { PrivacyNoticeCompact } from '../../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../../home/privacy/load.ts';
import { getHomeReactions } from '../../home/public.ts';
import { ReactionsWidget } from '../../home/reactions/widget.tsx';
import {
	PORTFOLIO_VIEWS,
	clampPage,
	countForView,
	pageCountFor,
	pageSizeForView,
	pageSlice,
	parseView,
	projectsForView,
} from '../../portfolio/components/gallery/contract.ts';
import type { PortfolioView } from '../../portfolio/components/gallery/contract.ts';
import {
	AllGallery,
	DesignGallery,
	DevelopGallery,
	Pager,
	VideoGallery,
	ViewEmpty,
	ViewEntries,
	ViewHeading,
} from '../../portfolio/components/gallery/views.tsx';
import {
	FacetSchema,
	type PortfolioFacet,
	type PortfolioMedia,
	type PortfolioProject,
} from '../../portfolio/data/schema.ts';
import { FACET_LABEL_JA } from '../../portfolio/data/vocabulary.ts';
import { listPortfolioProjects } from '../../portfolio/public.ts';

/** Target key for the portfolio list page reactions. */
export const PORTFOLIO_REACTIONS_TARGET = 'portfolio-list';

/**
 * `/portfolio` — the catalogue hub (Issue #77, Issue #199; rebuilt for
 * Issue #1556 after the owner review of the shipped release).
 *
 * What changed and why
 * --------------------
 * The shipped page pushed every work through one `ProjectCard` in a
 * three-column grid, filtered by facet chips. The owner's review was a
 * NO-GO on the card and on the single presentation: the 2025 site led a
 * visitor through FOUR ways of looking, each with its own composition,
 * and that is what a portfolio has to do — a list is not a gallery, and
 * a chip is not a category.
 *
 * The page is now a hub (`ViewEntries`) plus one of four compositions,
 * chosen by `?view=`:
 *
 *   `all`          compact 16:9 thumbnails, dense                (12 / page)
 *   `development`  large alternating rows: image, purpose, stack, links
 *   `video`        16:9 frames with a play mark (the embed is the work's page)
 *   `design`       variable-ratio masonry at the media's own shape (12 / page)
 *
 * URL state (`view`, `page`, and the existing `facets`) is the source of
 * truth, so a view is shareable, reloadable and reachable with the
 * browser's back button. `?facets=` keeps working as a FILTER inside a
 * view — the pre-#1556 contract — but it no longer decides the
 * composition.
 *
 * The canvas
 * ----------
 * The catalogue composes on the WIDE page canvas (Issue #1657's
 * `sizes.page-fluid`): a list of works is an index surface, and Home's
 * reading measure stays reserved for the reading column inside it (the
 * heading and the closing band). This is the "PC is not a stretched
 * mobile stack" requirement — four thumbnail columns at 1280, a
 * two-column masonry, and alternating development rows only exist
 * because the canvas is wider than the text.
 *
 * The catalogue read
 * ------------------
 * The loader walks the cursor to the END of the published catalogue
 * instead of taking one 500-row window: the page states per-view counts
 * and page totals, and a silent truncation would make those numbers lie
 * (the #1556 acceptance asks for exactly this). A bounded walk
 * (`MAX_PAGES`) keeps one request from becoming unbounded work, and a
 * failure on a LATER page keeps the works already fetched — "後続取得
 * 失敗で先頭表示を壊さない" — while reporting the shortfall on the page.
 */

/** Rows per cursor page in the loader walk. */
const LOAD_PAGE_SIZE = 100;
/** Safety bound on the walk (100 × 8 = 800 works). */
const MAX_PAGES = 8;

const SearchSchema = z.object({
	facets: z.string().optional(),
	view: z.string().optional(),
	page: z.coerce.number().optional(),
});

export const Route = createFileRoute('/portfolio/')({
	validateSearch: (search) => SearchSchema.parse(search ?? {}),
	loader: async () => {
		const [catalogue, reactions, privacyNotice] = await Promise.all([
			readCatalogue(),
			getHomeReactions({ data: { target: PORTFOLIO_REACTIONS_TARGET } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface on this page (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { catalogue, reactions, privacyNotice };
	},
	head: ({ loaderData }) => {
		const title = 'Portfolio — rebuildup.dev';
		const description =
			'制作物を「すべて・開発・映像・デザイン」の 4 つの見方で並べています。各作品のページに制作の目的・技術・公開先をまとめています。';
		// Literal for the same reason as /about: the index-boundary gate
		// matches this canonical against the sitemap entry (Issue #423).
		const url = 'https://rebuildup.dev/portfolio';
		const card = composeSocialCard({
			title,
			description,
			url,
			ogType: 'website',
			image: loaderData ? firstProjectCover(loaderData.catalogue.projects) : null,
		});
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				...card.meta,
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: PortfolioRoute,
});

interface CatalogueRead {
	readonly projects: readonly PortfolioProject[];
	/** More works exist than the walk fetched. */
	readonly truncated: boolean;
	/** A later page failed; the first page is intact. */
	readonly partial: boolean;
}

type CataloguePage = {
	readonly projects: readonly PortfolioProject[];
	readonly nextCursor: string | null;
};

async function readCatalogue(): Promise<CatalogueRead> {
	const projects: PortfolioProject[] = [];
	let cursor: string | null = null;
	let truncated = false;
	let partial = false;
	for (let page = 0; page < MAX_PAGES; page += 1) {
		let result: CataloguePage;
		try {
			result = await listPortfolioProjects({
				data: { limit: LOAD_PAGE_SIZE, cursor },
			});
		} catch (error) {
			// A later page failing must not take the first one down with
			// it: keep what we have and say so. A first-page failure is a
			// real outage and keeps the error boundary's behaviour.
			if (projects.length === 0) throw error;
			partial = true;
			break;
		}
		projects.push(...result.projects);
		cursor = result.nextCursor;
		if (cursor === null) break;
	}
	if (cursor !== null) truncated = true;
	return { projects, truncated, partial };
}

function PortfolioRoute() {
	const { catalogue, reactions, privacyNotice } = Route.useLoaderData();
	const search = Route.useSearch();
	const view = parseView(search.view);
	const activeFacets = parseFacets(search.facets);
	const projects = catalogue.projects;

	// Every hub face states its own honest total. A work carrying two
	// facets is counted in each view it belongs to — the views are ways
	// of looking, not a partition of the catalogue.
	const counts = useMemo(() => {
		const map = new Map<PortfolioView, number>();
		for (const candidate of PORTFOLIO_VIEWS) {
			map.set(candidate, countForView(projects, candidate));
		}
		return map;
	}, [projects]);

	const inView = useMemo(
		() => projectsForView(projects, view, activeFacets),
		[projects, view, activeFacets],
	);
	const pageSize = pageSizeForView(view);
	const pageCount = pageCountFor(inView.length, pageSize);
	const page = clampPage(search.page, pageCount);
	const items = pageSlice(inView, page, pageSize);

	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<main
				id="main"
				className={css(PAGE_CANVAS_GRID, {
					rowGap: { base: '8', md: '10' },
					paddingBlockStart: spaceRamp4to6,
					paddingBlockEnd: { base: '8', md: '12' },
				})}
			>
				<ViewHeading view={view} total={projects.length} />
				<ViewEntries active={view} counts={counts} />
				{activeFacets.length > 0 ? (
					<p className={css(noteSansSm, { margin: '0' })} data-portfolio-filter="">
						{`絞り込み: ${activeFacets.map((facet) => FACET_LABEL_JA[facet]).join(' / ')}`}
						{' — '}
						<Link
							to="."
							search={(previous) => ({ ...previous, facets: undefined, page: undefined })}
						>
							解除
						</Link>
					</p>
				) : null}
				{catalogue.partial || catalogue.truncated ? (
					<p className={css(noteSansSm, { margin: '0' })} data-portfolio-partial="">
						{catalogue.partial
							? '一部の作品を取得できませんでした。取得できた範囲を表示しています。'
							: `表示しているのは先頭 ${projects.length} 件です。`}
					</p>
				) : null}
				{items.length === 0 ? (
					<ViewEmpty view={view} />
				) : (
					<>
						{view === 'all' ? <AllGallery projects={items} /> : null}
						{view === 'development' ? <DevelopGallery projects={items} /> : null}
						{view === 'video' ? <VideoGallery projects={items} /> : null}
						{view === 'design' ? <DesignGallery projects={items} /> : null}
						<Pager page={page} pageCount={pageCount} />
					</>
				)}
				{/* Issue #1657 — the page end returns to the reading measure,
				    because the catalogue above it uses the wide canvas: a
				    reaction strip as wide as a gallery reads as decoration,
				    not as the page's closing line. */}
				<PageClosing
					reactions={<ReactionsWidget data={reactions} />}
					notice={<PrivacyNoticeCompact {...privacyNotice} bare />}
				/>
			</main>
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function parseFacets(raw: string | undefined): PortfolioFacet[] {
	if (!raw) return [];
	return raw
		.split(',')
		.map((part) => part.trim())
		.filter((part): part is PortfolioFacet =>
			FacetSchema.options.some((option) => option === part),
		);
}

/**
 * The first published cover on the catalogue, or `null` when nothing
 * resolves a public image URL. A media row whose `composeMediaUrl`
 * returned `null` is skipped, so the social card falls back to the
 * site card (Issue #421) instead of advertising a broken image.
 */
function firstProjectCover(
	projects: readonly PortfolioProject[],
): { url: string; alt: string; width: number | null; height: number | null } | null {
	for (const project of projects) {
		const cover: PortfolioMedia | undefined =
			project.media.find((media) => media.isCover) ?? project.media[0];
		if (!cover?.url) continue;
		return { url: cover.url, alt: cover.alt, width: cover.width, height: cover.height };
	}
	return null;
}
