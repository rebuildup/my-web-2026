import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { css } from '../../../styled-system/css';
import { PublicNav } from '../../editorial/menu';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { bodySansMd, sizeTitle } from '../../editorial/primitives/type/shared-styles.ts';
import { composeSocialCard } from '../../editorial/share';
import { PrivacyNoticeCompact } from '../../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../../home/privacy/load.ts';
import { getHomeReactions } from '../../home/public.ts';
import { ReactionsWidget } from '../../home/reactions/widget.tsx';
import { ProjectCard } from '../../portfolio/components/cards/Tile.tsx';
import {
	FacetSchema,
	type PortfolioFacet,
	type PortfolioProject,
} from '../../portfolio/data/schema.ts';
import { FACET_LABEL } from '../../portfolio/data/vocabulary.ts';
import { listPortfolioProjects } from '../../portfolio/public.ts';

/** Target key for the portfolio list page reactions. */
export const PORTFOLIO_REACTIONS_TARGET = 'portfolio-list';

/**
 * `/portfolio` — list route (Issue #77, Issue #199).
 *
 * Issue #1556 (owner review round 2 — zero-base rebuild). The page is
 * the home route's tone applied to the catalogue: the off-white
 * canvas, the 800px reading measure, headings on top and full width,
 * and THUMBNAIL-led cards. The predecessor's composition — a
 * `Selected works` frame of its own, the exhibition views, and the
 * ~100-project vertical wall the default 100-row page rendered in
 * one 17,000px column — is gone. The loader reads the catalogue ONCE
 * (capped at the loader's own 500-row ceiling); everything after that
 * — the category filter, the counts, the per-facet pickups, the
 * full-list windowing — is client state, so the page never renders
 * more rows than the visitor asked for.
 *
 * URL search-param contract:
 *   `?facets=develop,design`  any-of filter (closed enum). The chips
 *                             below the hero drive it, so a category
 *                             selection is deep-linkable.
 *
 * Chrome convention (Issue #199). The `<PublicNav />`,
 * `<Breadcrumbs />`, and `<BreadcrumbJsonLd />` components are
 * imported and rendered here explicitly rather than mounted at the
 * `__root` level — see `src/routes/about.tsx` for the rationale.
 */

const SearchSchema = z.object({
	facets: z.string().optional(),
});

/** The list window the page renders before the visitor asks for more. */
const WINDOW_SIZE = 12;

export const Route = createFileRoute('/portfolio/')({
	validateSearch: (search) => SearchSchema.parse(search ?? {}),
	loader: async () => {
		// One catalogue read. `limit: 500` is the loader's own hard cap:
		// the index page needs the WHOLE published catalogue to compute
		// the overview counts and the per-facet pickups honestly — a
		// 100-row default would silently misstate them.
		const [all, reactions, privacyNotice] = await Promise.all([
			listPortfolioProjects({ data: { limit: 500 } }),
			getHomeReactions({ data: { target: PORTFOLIO_REACTIONS_TARGET } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface on this page (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { all, reactions, privacyNotice };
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
			image: loaderData ? firstProjectCover(loaderData.all.projects) : null,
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
	const { all, reactions, privacyNotice } = Route.useLoaderData();
	const { facets: rawFacets } = Route.useSearch();
	const activeFacets = parseFacets(rawFacets);
	const navigate = Route.useNavigate();

	const projects = all.projects;

	const counts = useMemo(() => countByFacet(projects), [projects]);
	const latest = useMemo(() => latestProjects(projects, 3), [projects]);
	const facetPicks = useMemo(
		() =>
			(['develop', 'video', 'design'] as const).map((facet) => ({
				facet,
				items: latestProjects(
					projects.filter((p) => p.facets.includes(facet)),
					3,
				),
			})),
		[projects],
	);
	const filtered = useMemo(
		() =>
			activeFacets.length === 0
				? projects
				: projects.filter((p) => activeFacets.some((f) => p.facets.includes(f))),
		[projects, activeFacets],
	);

	const selectFacet = (facet: PortfolioFacet | null) => {
		const next =
			facet === null
				? []
				: activeFacets.includes(facet)
					? activeFacets.filter((f) => f !== facet)
					: [...activeFacets, facet];
		void navigate({
			to: '.',
			search: next.length > 0 ? { facets: next.join(',') } : {},
		});
	};

	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<main
				id="main"
				className={css({
					display: 'grid',
					gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
					'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
					'& > *': { gridColumn: '2', minWidth: '0' },
					rowGap: { base: '6', md: '8' },
					paddingBlockEnd: { base: '6', md: '10' },
					color: 'text.default',
				})}
			>
				<Hero total={projects.length} />
				<CategoryEntry counts={counts} active={activeFacets} onSelect={selectFacet} />
				<PickupSection
					id="portfolio-latest"
					title="最新の作品 / Latest"
					items={latest}
					emptyNote="公開作品はまだありません。"
				/>
				{facetPicks.map(({ facet, items }) =>
					items.length > 0 ? (
						<PickupSection
							key={facet}
							id={`portfolio-${facet}`}
							title={`${FACET_LABEL[facet]} の作品`}
							items={items}
							emptyNote="この分野の公開作品はまだありません。"
						/>
					) : null,
				)}
				<AllWorksSection items={filtered} active={activeFacets} onSelect={selectFacet} />
				<Container variant="default">
					<ReactionsWidget data={reactions} />
				</Container>
				<PrivacyNoticeCompact {...privacyNotice} />
			</main>
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* 1. Hero                                                                    */
/* -------------------------------------------------------------------------- */

function Hero({ total }: { total: number }) {
	return (
		<header
			className={css({
				display: 'grid',
				rowGap: '2',
				paddingBlock: { base: '6', md: '10' },
				fontFamily: 'sans',
			})}
		>
			<h1 className={css(sizeTitle, { margin: '0', fontWeight: '700', lineHeight: '1.3' })}>
				Portfolio
			</h1>
			<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
				これまでに制作した作品・プロジェクトの一覧です（公開 {total} 件）。
			</p>
		</header>
	);
}

/* -------------------------------------------------------------------------- */
/* 2. Overview + category entry                                               */
/* -------------------------------------------------------------------------- */

function countByFacet(projects: readonly PortfolioProject[]) {
	const counts = new Map<PortfolioFacet, number>();
	for (const project of projects) {
		for (const facet of project.facets) {
			counts.set(facet, (counts.get(facet) ?? 0) + 1);
		}
	}
	return counts;
}

function CategoryEntry({
	counts,
	active,
	onSelect,
}: {
	counts: ReadonlyMap<PortfolioFacet, number>;
	active: readonly PortfolioFacet[];
	onSelect: (facet: PortfolioFacet | null) => void;
}) {
	const chips: ReadonlyArray<{ facet: PortfolioFacet | null; label: string }> = [
		{ facet: null, label: 'All' },
		{ facet: 'develop', label: FACET_LABEL.develop },
		{ facet: 'video', label: FACET_LABEL.video },
		{ facet: 'design', label: FACET_LABEL.design },
	];
	return (
		<nav
			aria-label="カテゴリ"
			className={css({ display: 'flex', alignItems: 'center', gap: '2', flexWrap: 'wrap' })}
		>
			{chips.map(({ facet, label }) => (
				<Button
					key={label}
					variant={facet === null && active.length === 0 ? 'primary' : 'ghost'}
					size="sm"
					aria-pressed={facet === null ? active.length === 0 : active.includes(facet)}
					onClick={() => onSelect(facet)}
				>
					{facet !== null && counts.get(facet) ? `${label} ${counts.get(facet)}` : label}
				</Button>
			))}
		</nav>
	);
}

/* -------------------------------------------------------------------------- */
/* 3. Pickup sections (latest + per-facet top 3)                              */
/* -------------------------------------------------------------------------- */

/**
 * The newest `n` projects in the loader's canonical order basis
 * (`updated_at DESC` among equal `pinned` / `display_order`). The
 * index pickups re-sort by recency deliberately: the list order is
 * the curation order, the pickups answer "what is new".
 */
function latestProjects(
	projects: readonly PortfolioProject[],
	n: number,
): readonly PortfolioProject[] {
	return [...projects].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, n);
}

function PickupSection({
	id,
	title,
	items,
	emptyNote,
}: {
	id: string;
	title: string;
	items: readonly PortfolioProject[];
	emptyNote: string;
}) {
	return (
		<section aria-labelledby={`${id}-heading`} className={css({ display: 'grid', gap: '3' })}>
			<h2 id={`${id}-heading`} className={sectionHeading}>
				{title}
			</h2>
			{items.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					{emptyNote}
				</p>
			) : (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: {
							base: 'minmax(0, 1fr)',
							md: 'repeat(3, minmax(0, 1fr))',
						},
						gap: '3',
					})}
				>
					{items.map((project) => (
						<ProjectCard key={project.id} project={project} />
					))}
				</div>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 4. Full list — category filter + windowing, never a scroll wall            */
/* -------------------------------------------------------------------------- */

function AllWorksSection({
	items,
	active,
	onSelect,
}: {
	items: readonly PortfolioProject[];
	active: readonly PortfolioFacet[];
	onSelect: (facet: PortfolioFacet | null) => void;
}) {
	const [visible, setVisible] = useState(WINDOW_SIZE);
	const windowed = items.slice(0, visible);
	return (
		<section aria-labelledby="portfolio-all-heading" className={css({ display: 'grid', gap: '3' })}>
			<h2 id="portfolio-all-heading" className={sectionHeading}>
				すべての作品 / All works
			</h2>
			{items.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					このカテゴリの公開作品はまだありません。
				</p>
			) : (
				<>
					{/* biome-ignore lint/a11y/useSemanticElements: a row of
					    view filters is not a form control grouping; the
					    same ignore the old facet-pill row carried. */}
					<div
						role="group"
						aria-label="カテゴリで絞り込み"
						className={css({ display: 'flex', alignItems: 'center', gap: '2', flexWrap: 'wrap' })}
					>
						<Button
							variant={active.length === 0 ? 'primary' : 'ghost'}
							size="sm"
							aria-pressed={active.length === 0}
							onClick={() => onSelect(null)}
						>
							All
						</Button>
						{(['develop', 'video', 'design'] as const).map((facet) => (
							<Button
								key={facet}
								variant={active.includes(facet) ? 'primary' : 'ghost'}
								size="sm"
								aria-pressed={active.includes(facet)}
								onClick={() => onSelect(facet)}
							>
								{FACET_LABEL[facet]}
							</Button>
						))}
					</div>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: {
								base: 'minmax(0, 1fr)',
								md: 'repeat(2, minmax(0, 1fr))',
								lg: 'repeat(3, minmax(0, 1fr))',
							},
							gap: '3',
						})}
					>
						{windowed.map((project) => (
							<ProjectCard key={project.id} project={project} />
						))}
					</div>
					{items.length > visible ? (
						<Button
							variant="secondary"
							size="sm"
							onClick={() => setVisible((v) => v + WINDOW_SIZE)}
							className={css({ width: 'fit-content' })}
						>
							もっと見る（残り {items.length - visible} 件）
						</Button>
					) : null}
				</>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* Shared styles                                                              */
/* -------------------------------------------------------------------------- */

const sectionHeading = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'lg',
	lineHeight: '1.4',
	letterSpacing: '-0.01em',
});

const sectionNote = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	margin: '0',
});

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
