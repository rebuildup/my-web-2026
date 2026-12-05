import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { z } from 'zod';
import { css } from '../../../styled-system/css';
import { PublicNav } from '../../editorial/nav';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/nav/Breadcrumbs';
import { breadcrumbsChrome } from '../../editorial/nav/Breadcrumbs.styles';
import { Container } from '../../editorial/primitives/Container';
import { ScreeningAttractBand } from '../../editorial/screening';
import { ScreeningExplorer } from '../../editorial/screening/explorer';
import { composeSocialCard } from '../../editorial/social-card';
import { PrivacyNoticeCompact } from '../../home/privacy-notice-compact';
import { getCompactPrivacyNotice } from '../../home/privacy/load';
import { HOME_REACTIONS_TARGET, getHomeReactions } from '../../home/public';
import { ReactionsWidget } from '../../home/reactions/widget';
import { PortfolioList } from '../../portfolio/components';
import { listPortfolioProjects } from '../../portfolio/public';
import {
	FacetSchema,
	type PortfolioFacet,
	type PortfolioListPage,
	type PortfolioProject,
} from '../../portfolio/schema';
import { effectivePortfolioFacets, parsePortfolioView } from '../../portfolio/views';
import { resolveCanonLeadWorks } from './lead-works';

/** Target key for the portfolio list page reactions. */
export const PORTFOLIO_REACTIONS_TARGET = 'portfolio-list';
/**
 * `/portfolio` — list route (Issue #77, Issue #199).
 *
 * The route owns the server-fn call so client bundles do not
 * transitively pull `cloudflare:workers`. The `loader` runs on
 * the Worker at request time, returns the first page, and the
 * page component fetches further pages through `useServerFn` on
 * demand.
 *
 * URL search-param contract:
 *   `?facets=develop,design`  any-of filter (closed enum)
 *   `?view=develop|video|design`  exhibition mode (Issue #1048;
 *                              absent = `all`, the card grid)
 *   `?cursor=<opaque>`         cursor for the next page (set by
 *                              the route after the first load)
 *
 * `facets` and `view` compose per the Issue #1048 contract: an
 * explicit `?facets=` selection is the catalogue query verbatim;
 * when it is absent the view's implied facet scope applies (the
 * predecessor's gallery routes were category-scoped pages), so
 * `?view=video` lists video works without the visitor having to
 * know the facet vocabulary. Because the scope changes the query,
 * `view` participates in `loaderDeps` — a view switch refetches
 * the first page exactly like a facet change does.
 *
 * Both are validated server-side. Malformed cursors fall back to
 * the first page per Decision 4; malformed facets are dropped.
 *
 * Chrome convention (Issue #199). The `<PublicNav />`,
 * `<Breadcrumbs />`, and `<BreadcrumbJsonLd />` components are
 * imported and rendered here explicitly rather than mounted at the
 * `__root` level — see `src/routes/about.tsx` for the rationale.
 */

const SearchSchema = z.object({
	facets: z.string().optional(),
	view: z.string().optional(),
});

export const Route = createFileRoute('/portfolio/')({
	validateSearch: (search) => SearchSchema.parse(search ?? {}),
	loaderDeps: ({ search }) => ({ facets: search.facets, view: search.view }),
	loader: async ({ deps }) => {
		const view = parsePortfolioView(deps.view);
		const activeFacets = parseFacets(deps.facets);
		const queryFacets = effectivePortfolioFacets(view, activeFacets);
		// Issue #1000: the two reads are independent — awaiting them in
		// sequence added a full server-fn round trip to every list load.
		// Issue #1266 (goal §15) — the catalogue read takes up to 100
		// rows so the canon's three lead works ALWAYS resolve for the
		// explorer from the SAME read the archive renders (74 public
		// works fit one page; `nextCursor` comes back null and the
		// pagination client simply has nothing more to fetch).
		const [page, reactions, privacyNotice] = await Promise.all([
			listPortfolioProjects({
				data: {
					facets: queryFacets.length > 0 ? [...queryFacets] : undefined,
					limit: 100,
				},
			}),
			getHomeReactions({ data: { target: PORTFOLIO_REACTIONS_TARGET } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface on this page (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return {
			initialPage: page,
			leadWorks: resolveCanonLeadWorks(page.projects),
			activeFacets,
			queryFacets,
			reactions,
			privacyNotice,
		};
	},
	head: ({ loaderData }) => {
		const title = 'Portfolio — rebuildup.dev';
		const description =
			'主要な制作物、技術選定、設計、成果、振り返り。facet で絞り込み、各 project の詳細ページから repository / release / 解説へ。';
		// Literal for the same reason as /about: the index-boundary gate
		// matches this canonical against the sitemap entry (Issue #423).
		const url = 'https://rebuildup.dev/portfolio';
		// The list card is the first public project that actually
		// publishes a cover; with no project on this page yet it is
		// null and `composeSocialCard` publishes the site fallback card
		// instead of dropping `og:image` (Issue #421).
		const card = composeSocialCard({
			title,
			description,
			url,
			ogType: 'website',
			image: loaderData ? firstProjectCover(loaderData.initialPage.projects) : null,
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
	const { activeFacets, queryFacets } = Route.useLoaderData();
	// Issue #1000: `extra` / `cursor` are client-side pagination state
	// for ONE catalogue query. The query is the EFFECTIVE facet set —
	// explicit `?facets=` or the view's implied scope (Issue #1048) —
	// so the remount key follows `queryFacets`, not the raw params:
	// two param combinations that resolve to the same query share
	// their loaded pages, and any real query change resets them.
	return <PortfolioFacetView key={queryFacets.join(',')} />;
}

function PortfolioFacetView() {
	const { initialPage, leadWorks, activeFacets, queryFacets, reactions, privacyNotice } =
		Route.useLoaderData();
	// Issue #1048: the exhibition view is presentation layered on the
	// catalogue query the loader already ran for the effective facet
	// set — it is read from the validated search params here rather
	// than the loader. The loader DOES rerun on a view change (the
	// implied scope is part of `loaderDeps`), but the pagination
	// state below survives it whenever the effective query is
	// unchanged, because the remount key is `queryFacets`.
	const { view: rawView } = Route.useSearch();
	const view = parsePortfolioView(rawView);
	const [extra, setExtra] = useState<PortfolioProject[]>([]);
	const [cursor, setCursor] = useState<string | null>(initialPage.nextCursor);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const loadMore = useServerFn(listPortfolioProjects);

	const onLoadMore = async () => {
		if (!cursor) return;
		setBusy(true);
		setError(null);
		try {
			const page: PortfolioListPage = await loadMore({
				data: {
					facets: queryFacets.length > 0 ? [...queryFacets] : undefined,
					cursor,
				},
			});
			setExtra((prev) => [...prev, ...page.projects]);
			setCursor(page.nextCursor);
		} catch (err) {
			setError((err as Error).message ?? 'failed to load more');
		} finally {
			setBusy(false);
		}
	};

	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* Issue #1266 (proposal J) — the Screening Room inter-title:
			    every public page carries the marquee band under its
			    navigation. Decorative frame only; the page's own h1
			    still lives inside `PortfolioList`. */}
			<ScreeningAttractBand legend="Now showing — Program" title="Portfolio" timecodeSeed={5} />
			{/* Issue #1266 (goal §15) — the programme explorer: the
			    canon's three lead works, one stage, choice and artwork
			    and detail link in sync. It replaces the round-2
			    "予告編集" reel — the reel teased six covers without a
			    selection; the explorer IS the selection the goal's
			    settled publication design names. The catalogue below
			    stays the enumeration owner. */}
			{leadWorks.length > 0 ? <ScreeningExplorer works={leadWorks} /> : null}
			<PortfolioList
				initialPage={initialPage}
				activeFacets={activeFacets}
				queryFacets={queryFacets}
				view={view}
				hasMore={cursor !== null}
				busy={busy}
				error={error}
				extra={extra}
				onLoadMore={onLoadMore}
			/>
			{/* Vision-review fix (Issue #1266 J): the reactions band
			    used to sit directly under the attract strip, before any
			    work was visible, so its target read as unclear. It now
			    follows the catalogue it reacts to (`portfolio-list`),
			    and the Issue #1136 Container keeps it on the page's
			    shared left key line. */}
			<Container>
				<ReactionsWidget data={reactions} />
			</Container>
			{/* Issue #370 — the widget now sits below the list on this
			    route, so the notice stays at the foot of the page,
			    where the reader finishes. */}
			<PrivacyNoticeCompact {...privacyNotice} />
		</>
	);
}

function parseFacets(raw: string | undefined): PortfolioFacet[] {
	if (!raw) return [];
	return raw
		.split(',')
		.map((s) => s.trim())
		.filter((s): s is PortfolioFacet => FacetSchema.options.some((o) => o === s));
}

/**
 * The first published cover on the list, or `null` when the page has
 * no project or no project resolves a public image URL. A media row
 * whose `composeMediaUrl` returned `null` is skipped so the walk
 * continues to the next project rather than stopping the list on an
 * unusable row. Returning null (rather than a partially-built image)
 * is what keeps the fallback branch honest: the list cannot publish a
 * card that names a project it did not render.
 */
function firstProjectCover(projects: readonly PortfolioProject[]) {
	for (const project of projects) {
		const media = project.media.find((m) => m.isCover) ?? project.media[0];
		if (!media?.url) continue;
		return { url: media.url, alt: media.alt, width: media.width, height: media.height };
	}
	return null;
}
