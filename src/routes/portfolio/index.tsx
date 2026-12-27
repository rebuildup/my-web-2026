import { Link, createFileRoute } from '@tanstack/react-router';
import { css } from '../../../styled-system/css';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../../editorial/primitives/blocks/PageClosing.tsx';
import { PAGE_CANVAS_GRID, spaceRamp4to6 } from '../../editorial/primitives/layout/Flow.tsx';
import { noteSansSm } from '../../editorial/primitives/type/shared-styles.ts';
import { composeSocialCard } from '../../editorial/share';
import { PrivacyNoticeCompact } from '../../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../../home/privacy/load.ts';
import { loadPageReactions } from '../../home/public.ts';
import { PageReactions } from '../../home/reactions/widget.tsx';
import {
	PORTFOLIO_VIEWS,
	clampPage,
	pageCountFor,
	pageSizeForView,
	pageSlice,
	parseFacets,
	parsePortfolioSearch,
	projectsForView,
	readCatalogue,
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
import type { PortfolioMedia, PortfolioProject } from '../../portfolio/data/schema.ts';
import { listPortfolioProjects } from '../../portfolio/public.ts';

/** Target key for the portfolio list page reactions. */
export const PORTFOLIO_REACTIONS_TARGET = 'portfolio-list';

/** The list endpoint owns public visibility and its cursor. */
const LOAD_PAGE_SIZE = 100;

export const Route = createFileRoute('/portfolio/')({
	validateSearch: parsePortfolioSearch,
	loader: async () => {
		const reactions = loadPageReactions(PORTFOLIO_REACTIONS_TARGET);
		const [catalogue, privacyNotice] = await Promise.all([
			readCatalogue((cursor) => listPortfolioProjects({ data: { limit: LOAD_PAGE_SIZE, cursor } })),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface on this page (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { catalogue, reactions, privacyNotice };
	},
	head: ({ loaderData }) => {
		const title = 'Portfolio — rebuildup.dev';
		const description = '開発・映像・デザインの制作物を、作品名や種類から探せます。';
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

function PortfolioRoute() {
	const { catalogue, reactions, privacyNotice } = Route.useLoaderData();
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const view = search.view ?? 'all';
	const activeFacets = parseFacets(search.facets);
	const filtered = projectsForView(catalogue.projects, 'all', activeFacets, search.q);
	const counts = new Map<PortfolioView, number>();
	for (const candidate of PORTFOLIO_VIEWS)
		counts.set(candidate, projectsForView(filtered, candidate).length);
	const inView = projectsForView(filtered, view);
	const pageSize = pageSizeForView(view);
	const pageCount = pageCountFor(inView.length, pageSize);
	const page = clampPage(search.page, pageCount);
	const items = pageSlice(inView, page, pageSize);
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<main id="main">
				<div
					data-catalogue=""
					className={css(PAGE_CANVAS_GRID, {
						rowGap: { base: '4', md: '5' },
						paddingBlockStart: spaceRamp4to6,
						paddingBlockEnd: '4',
					})}
				>
					<ViewHeading
						search={search}
						activeFacets={activeFacets}
						onQuery={(q) => {
							void navigate({ search: { ...search, q, page: undefined } });
						}}
					/>
					<ViewEntries active={view} counts={counts} partial={catalogue.partial} />
					{catalogue.partial ? (
						<p className={css(noteSansSm, { margin: '0' })} data-portfolio-partial="">
							作品をすべて読み込めませんでした。件数は表示できた範囲です。{' '}
							<Link
								to="/portfolio"
								search={search}
								reloadDocument
								className={css({ color: 'text.accent', textDecoration: 'underline' })}
							>
								再読み込み
							</Link>
						</p>
					) : null}
					{items.length === 0 ? (
						<ViewEmpty
							view={view}
							partial={catalogue.partial}
							filtered={Boolean(activeFacets.length || search.q)}
						/>
					) : (
						<>
							{view === 'all' ? <AllGallery projects={items} /> : null}
							{view === 'development' ? <DevelopGallery projects={items} /> : null}
							{view === 'video' ? <VideoGallery projects={items} /> : null}
							{view === 'design' ? <DesignGallery projects={items} /> : null}
							<Pager page={page} pageCount={pageCount} />
						</>
					)}
				</div>
				<PageClosing
					reactions={<PageReactions target={PORTFOLIO_REACTIONS_TARGET} data={reactions} />}
					notice={<PrivacyNoticeCompact {...privacyNotice} />}
				/>
			</main>
		</>
	);
}

/** The lead cover of a published work, if its URL resolved. */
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
