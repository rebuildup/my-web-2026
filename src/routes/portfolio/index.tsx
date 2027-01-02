import { Link, createFileRoute, useLocation, useRouter } from '@tanstack/react-router';
import { type ReactNode, useEffect, useRef } from 'react';
import { css } from '../../../styled-system/css';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../../editorial/primitives/blocks/PageClosing.tsx';
import { PAGE_CANVAS_GRID, spaceRamp4to6 } from '../../editorial/primitives/layout/Flow.tsx';
import { noteSansSm } from '../../editorial/primitives/type/shared-styles.ts';
import { composeSocialCard } from '../../editorial/share';
import { loadPageReactions } from '../../home/public.ts';
import { PageShareRow } from '../../home/reactions/controls/share.tsx';
import { PageReactions } from '../../home/reactions/widget.tsx';
import {
	CatalogueUnavailable,
	fetchCatalogueStart,
} from '../../portfolio/components/gallery/catalogue-request.ts';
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
import type {
	PortfolioSearch,
	PortfolioView,
} from '../../portfolio/components/gallery/contract.ts';
import { rememberWork, resumeWork } from '../../portfolio/components/gallery/return.ts';
import {
	AllGallery,
	CatalogueRetry,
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
	loader: async ({ abortController }) => {
		const reactions = loadPageReactions(PORTFOLIO_REACTIONS_TARGET);
		const catalogue = await readCatalogue((cursor) =>
			listPortfolioProjects({
				data: { limit: LOAD_PAGE_SIZE, cursor },
				signal: abortController.signal,
				fetch: cursor === null ? fetchCatalogueStart : undefined,
			}),
		).catch((error: unknown) => {
			if (error instanceof CatalogueUnavailable) return null;
			throw error;
		});
		return { catalogue, reactions };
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
			image: loaderData?.catalogue ? firstProjectCover(loaderData.catalogue.projects) : null,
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

function PortfolioPage({ children }: { children: ReactNode }) {
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<main id="main">
				{children}
				<PortfolioClosing />
			</main>
		</>
	);
}

/**
 * The closing band belongs to the page chrome, not to the catalogue:
 * a failed catalogue still ends the page on the shared measure.
 */
function PortfolioClosing() {
	const { catalogue, reactions } = Route.useLoaderData();
	const search = Route.useSearch();
	// The closing band's share row distributes the whole visible list,
	// so it stays only while the catalogue actually rendered one
	// unfiltered page of works: a failed read has nothing to share, and
	// a narrowed result is shared from the result side instead, next to
	// the works it describes — never beside the whole-list reactions.
	// The reaction target stays the whole list either way.
	const view = catalogue ? portfolioViewState(catalogue.projects, search) : null;
	const share =
		view && !view.hasNarrowing && view.items.length > 0 ? { label: '表示中の一覧を共有' } : null;
	return (
		<PageClosing
			reactions={
				<PageReactions target={PORTFOLIO_REACTIONS_TARGET} data={reactions} share={share} />
			}
		/>
	);
}
function PortfolioRoute() {
	const { catalogue } = Route.useLoaderData();
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const view = search.view ?? 'all';
	const router = useRouter();
	const entry = useLocation({ select: (location) => location.state.__TSR_key });
	const hash = useLocation({ select: (location) => location.hash });
	const restoring = useRef<string | undefined>(undefined);
	const openedImage = useRef<string | null>(null);
	const openedImageEntry = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (!openedImage.current) return;
		if (hash !== openedImage.current) {
			openedImage.current = null;
			openedImageEntry.current = undefined;
		} else if (openedImageEntry.current === undefined) {
			openedImageEntry.current = entry;
		} else if (openedImageEntry.current !== entry) {
			openedImage.current = null;
			openedImageEntry.current = undefined;
		}
	}, [entry, hash]);
	useEffect(() => {
		if (!catalogue || !restoring.current || restoring.current !== entry) return;
		const frame = requestAnimationFrame(() => {
			resumeWork(entry);
			restoring.current = undefined;
		});
		return () => cancelAnimationFrame(frame);
	}, [catalogue, entry]);
	if (!catalogue) {
		return (
			<PortfolioPage>
				<CatalogueRetry
					view={view}
					retry={async () => {
						restoring.current = entry;
						await router.invalidate({ filter: (match) => match.routeId === Route.id });
					}}
				/>
			</PortfolioPage>
		);
	}
	const state = portfolioViewState(catalogue.projects, search);
	const { activeFacets, filtered, pageCount, page, items } = state;
	const counts = new Map<PortfolioView, number>();
	for (const candidate of PORTFOLIO_VIEWS)
		counts.set(candidate, projectsForView(filtered, candidate).length);
	return (
		<PortfolioPage>
			<div
				data-catalogue=""
				onClickCapture={(event) => rememberWork(event, entry)}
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
						{view === 'design' ? (
							<DesignGallery
								projects={items}
								activeImage={hash}
								onOpenImage={(slug) => {
									const target = `image-${slug}`;
									openedImage.current = target;
									openedImageEntry.current = undefined;
									void navigate({
										search,
										hash: target,
										resetScroll: false,
										hashScrollIntoView: false,
									});
								}}
								onCloseImage={() => {
									if (openedImage.current === hash && openedImageEntry.current === entry) {
										openedImage.current = null;
										openedImageEntry.current = undefined;
										router.history.back();
									} else {
										void navigate({
											search,
											hash: '',
											replace: true,
											resetScroll: false,
											hashScrollIntoView: false,
										});
									}
								}}
							/>
						) : null}
						<Pager page={page} pageCount={pageCount} />
						{state.hasNarrowing ? <ResultShare /> : null}
					</>
				)}
			</div>
		</PortfolioPage>
	);
}

/**
 * The one pipeline both the gallery and the share decision read:
 * narrow by facets/query, pick the view, clamp the page, slice the
 * items on show. Display and share never re-derive this separately —
 * a second implementation could disagree about what "the result" is.
 */
function portfolioViewState(projects: readonly PortfolioProject[], search: PortfolioSearch) {
	const view = search.view ?? 'all';
	const activeFacets = parseFacets(search.facets);
	const filtered = projectsForView(projects, 'all', activeFacets, search.q);
	const inView = projectsForView(filtered, view);
	const pageSize = pageSizeForView(view);
	const pageCount = pageCountFor(inView.length, pageSize);
	const page = clampPage(search.page, pageCount);
	return {
		activeFacets,
		filtered,
		pageCount,
		page,
		items: pageSlice(inView, page, pageSize),
		hasNarrowing: Boolean(activeFacets.length || search.q),
	};
}

/**
 * The share disclosure for a narrowed result, placed on the result
 * side — inside the catalogue, under the works it distributes — so it
 * never reads as a second whole-list control beside the reactions.
 */
function ResultShare() {
	return (
		<details className={css({ justifySelf: 'end', minWidth: '0' })}>
			<summary className={css(noteSansSm, { cursor: 'pointer' })}>絞り込み結果を共有</summary>
			<PageShareRow />
		</details>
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
