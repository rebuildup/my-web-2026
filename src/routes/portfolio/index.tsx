import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { css, cx } from '../../../styled-system/css';
import { PublicNav } from '../../editorial/menu';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { cardTitleClassName } from '../../editorial/primitives/type/card-title.ts';
import { bodySansMd, focusRing, sizeTitle } from '../../editorial/primitives/type/shared-styles.ts';
import { composeSocialCard } from '../../editorial/share';
import { PrivacyNoticeCompact } from '../../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../../home/privacy/load.ts';
import { getHomeReactions } from '../../home/public.ts';
import { ReactionsWidget } from '../../home/reactions/widget.tsx';
import { MediaPlaceholder } from '../../portfolio/components/MediaPlaceholder.tsx';
import { ProjectCard } from '../../portfolio/components/cards/Tile.tsx';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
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
				<FeaturedBento latest={latest} />
				<OverviewBand
					counts={counts}
					total={projects.length}
					active={activeFacets}
					onSelect={selectFacet}
				/>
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

/**
 * The newest `n` projects in the loader's canonical order basis
 * (`updated_at DESC` among equal `pinned` / `display_order`). The
 * index pickups re-sort by recency deliberately: the list order is
 * the curation order, the featured bento answers "what is new".
 */
function latestProjects(
	projects: readonly PortfolioProject[],
	n: number,
): readonly PortfolioProject[] {
	return [...projects].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, n);
}

/**
 * Featured bento (round 3): the page's 主役ビジュアル. The top 3 by
 * recency — one LARGE 16:9 cover the width of the measure, two small
 * cards beside each other beneath it — so the page opens on a face,
 * not on a heading followed by rows. When fewer than three projects
 * exist the bento degrades to a plain grid of whatever is published.
 */
function FeaturedBento({ latest }: { latest: readonly PortfolioProject[] }) {
	if (latest.length === 0) {
		return (
			<p lang="ja" className={sectionNote}>
				公開作品はまだありません。
			</p>
		);
	}
	// The LARGE slot must be filled by a project that can actually paint
	// a cover (the bento is the page's 主役ビジュアル): walk the recency
	// order until one carries a published cover URL, and let the small
	// slots take the rest in the same order. A catalogue where nothing
	// resolves a cover degrades to placeholders everywhere — honest,
	// never a fabricated thumbnail.
	const bearing = (p: PortfolioProject) =>
		(p.media.find((m) => m.isCover) ?? p.media[0])?.url != null;
	const covered = latest.filter(bearing);
	const firstIdx = covered.findIndex((p) => (p.media.find((m) => m.isCover) ?? p.media[0])?.url);
	const first = covered[firstIdx === -1 ? 0 : firstIdx] ?? latest[0];
	// The small slots obey the same rule as the large one (round-3 audit):
	// no empty-frame auxiliary — only cover-bearing works fill the bento.
	const rest = covered.filter((p) => p.id !== first.id).slice(0, 2);
	return (
		<section
			aria-labelledby="portfolio-featured-heading"
			className={css({ display: 'grid', gap: '3' })}
		>
			<h2 id="portfolio-featured-heading" className={sectionHeading}>
				最新の作品 / Featured
			</h2>
			<div
				className={css({
					display: 'grid',
					// SP keeps the hierarchy too: the large cover takes the full
					// width, the two auxiliaries sit BESIDE each other — not three
					// equal stacked rows (round-3 audit).
					gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
					gap: '3',
				})}
			>
				<ControlLink
					href={`/portfolio/${first.slug}`}
					className={css({
						display: 'grid',
						gap: '2',
						minWidth: '0',
						alignContent: 'start',
						gridColumn: '1 / 3',
					})}
				>
					<span className={featuredFrame}>
						<FeaturedMedia project={first} />
					</span>
					<span
						className={css({ display: 'flex', alignItems: 'center', gap: '2', flexWrap: 'wrap' })}
					>
						<span lang="ja" className={cardTitleClassName}>
							{first.title}
						</span>
						{first.facets[0] ? (
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.06em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								{FACET_LABEL[first.facets[0]]}
							</span>
						) : null}
					</span>
				</ControlLink>
				{rest.map((project) => (
					<ProjectCard key={project.id} project={project} />
				))}
			</div>
		</section>
	);
}

/**
 * The featured hero's media. The large slot is the one place the page
 * paints a cover at full measure width, so the 16:9 frame is reserved
 * inline (the Issue #486 CLS posture `ProjectCard` uses) and a project
 * without a published cover paints the same labelled placeholder frame
 * instead of a hole.
 */
function FeaturedMedia({ project }: { project: PortfolioProject }) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// Only a cover with a published URL may take the 主役 slot: a media
	// row whose `url` is null paints the placeholder frame instead of a
	// loaded bitmap, and the page's one large slot must not open on
	// "no media" — the fallback is the honest placeholder, but the
	// slot choice prefers a project that can actually fill it.
	return cover?.url ? (
		<PortfolioMediaFigure
			media={cover}
			loading="eager"
			frameAspectRatio="16 / 9"
			withCaption={false}
		/>
	) : (
		<MediaPlaceholder ratio="16 / 9" />
	);
}

/**
 * Overview 図式帯 (round 3): a single white Panel carrying the catalogue's
 * shape — one count card per facet with a proportional bar. The bar
 * length is the facet's share of its largest sibling, so the band reads
 * as a diagram, not as a table. Each card is a BUTTON: pressing it
 * applies the facet filter to the one list below (the カテゴリ別導線),
 * and `aria-pressed` reports the active filter — the same contract the
 * list's own chips carry, so the band and the list can never disagree.
 *
 * Accessibility: the ratio is decorative; the count is visible text and
 * the bar sits beside the label, so the diagram never carries the
 * category by colour alone (WCAG 2.2 SC 1.4.1).
 */
const OVERVIEW_FACETS = ['develop', 'video', 'design'] as const;

/** facet → the category hue the Home surface paints its icons with. */
/**
 * One STATIC css class per facet — the color token is a literal inside the
 * class call, so Panda's static extraction always generates it (the round-3
 * audit found the runtime-indexed token produced no color: every bar painted
 * the same grey lane).
 */
const OVERVIEW_BAR_CLASS = {
	develop: css({ backgroundColor: 'accent.category.code' }),
	video: css({ backgroundColor: 'accent.category.tool' }),
	design: css({ backgroundColor: 'accent.category.design' }),
} as const;

function OverviewBand({
	counts,
	total,
	active,
	onSelect,
}: {
	counts: ReadonlyMap<PortfolioFacet, number>;
	total: number;
	active: readonly PortfolioFacet[];
	onSelect: (facet: PortfolioFacet | null) => void;
}) {
	const max = Math.max(1, ...OVERVIEW_FACETS.map((f) => counts.get(f) ?? 0));
	return (
		<Panel variant="surface" padding="4" radius="lg">
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
					gap: '4',
				})}
			>
				{OVERVIEW_FACETS.map((facet) => {
					const count = counts.get(facet) ?? 0;
					const isActive = active.includes(facet);
					return (
						<button
							key={facet}
							type="button"
							aria-pressed={isActive}
							onClick={() => onSelect(isActive ? null : facet)}
							className={css({
								display: 'grid',
								gap: '2',
								justifyItems: 'start',
								textAlign: 'start',
								padding: '0',
								borderWidth: '0',
								backgroundColor: 'transparent',
								cursor: 'pointer',
								fontFamily: 'sans',
								color: 'text.default',
								_focusVisible: focusRing,
							})}
						>
							<span className={css({ fontSize: '2xl', fontWeight: '700', lineHeight: '1' })}>
								{count}
							</span>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.06em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								{FACET_LABEL[facet]}
							</span>
							<span
								aria-hidden="true"
								className={css({
									display: 'block',
									width: '100%',
									height: '2',
									borderRadius: 'full',
									backgroundColor: 'bg.subtle',
									overflow: 'hidden',
								})}
							>
								<span
									className={cx(
										OVERVIEW_BAR_CLASS[facet],
										css({ display: 'block', height: '100%', borderRadius: 'full' }),
									)}
									style={{ width: `${Math.round((count / max) * 100)}%` }}
								/>
							</span>
						</button>
					);
				})}
			</div>
			<p
				lang="ja"
				className={css({ margin: '0', fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' })}
			>
				公開 {total}{' '}
				件（分野別の件数は複数分野を持つ作品で重複計上）。カードを選ぶと一覧をそのカテゴリで絞り込みます。
			</p>
		</Panel>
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
	// Round-3 audit: PAGE replacement, not accumulate-on-click — a pile-up
	// "もっと見る" re-creates the vertical wall the rebuild removed. Each
	// page REPLACES the grid; 前へ / 次へ walk it.
	const pageCount = Math.max(1, Math.ceil(items.length / WINDOW_SIZE));
	const [pageRaw, setPage] = useState(0);
	const page = Math.min(pageRaw, pageCount - 1);
	const pageItems = items.slice(page * WINDOW_SIZE, (page + 1) * WINDOW_SIZE);
	return (
		<section aria-labelledby="portfolio-all-heading" className={css({ display: 'grid', gap: '3' })}>
			<h2 id="portfolio-all-heading" className={sectionHeading}>
				すべての作品 / All works
			</h2>
			{/* The tab row renders ALWAYS — a category with zero works still
			    shows its tab and the visitor can always come back (round-3
			    audit: tabs must never disappear with the empty state). */}
			{/* biome-ignore lint/a11y/useSemanticElements: a row of
			    view filters is not a form control grouping; the
			    same ignore the old facet-pill row carried. */}
			<div
				role="group"
				aria-label="カテゴリで絞り込み"
				className={css({
					display: 'flex',
					alignItems: 'center',
					gap: '2',
					// One操作群 as ONE row: the tabs never wrap into a
					// lonely 3+1 (round-3 audit).
					flexWrap: 'nowrap',
				})}
			>
				<Button
					variant={active.length === 0 ? 'primary' : 'ghost'}
					size="sm"
					aria-pressed={active.length === 0}
					onClick={() => onSelect(null)}
					className={tabChip}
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
						className={tabChip}
					>
						{FACET_LABEL[facet]}
					</Button>
				))}
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						color: 'text.muted',
						marginInlineStart: '1',
					})}
				>
					{items.length} 件
				</span>
			</div>
			{items.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					このカテゴリの公開作品はまだありません。
				</p>
			) : (
				<>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: {
								// SP 2-col compact (1-col 12-card repeat stretched
								// the page to ~5,000px); md+ keeps the APPROVED 3-col.
								base: 'repeat(2, minmax(0, 1fr))',
								md: 'repeat(2, minmax(0, 1fr))',
								lg: 'repeat(3, minmax(0, 1fr))',
							},
							gap: '3',
						})}
					>
						{pageItems.map((project) => (
							<ProjectCard key={project.id} project={project} />
						))}
					</div>
					{pageCount > 1 ? (
						<nav
							aria-label="ページ送り"
							className={css({
								display: 'flex',
								alignItems: 'center',
								gap: '2',
								width: 'fit-content',
							})}
						>
							<Button
								variant="secondary"
								size="sm"
								aria-label="前のページ"
								disabled={page === 0}
								onClick={() => setPage((p) => Math.max(0, p - 1))}
							>
								前へ
							</Button>
							<span className={css({ fontFamily: 'mono', fontSize: 'sm', color: 'text.muted' })}>
								{page + 1} / {pageCount}
							</span>
							<Button
								variant="secondary"
								size="sm"
								aria-label="次のページ"
								disabled={page >= pageCount - 1}
								onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
							>
								次へ
							</Button>
						</nav>
					) : null}
				</>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* Shared styles                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Compact tab chips so All / Develop / Video / Design + the count
 * all READ at 390px in one row — flex-shrink must never clip a
 * label to 「Devel」 (re-audit PNG).
 */
const tabChip = css({
	paddingInline: '2',
	paddingBlock: '1',
	fontSize: 'xs',
	flexShrink: '0',
	whiteSpace: 'nowrap',
});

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

/**
 * The featured slot's media frame: the hairline + fill box every
 * media surface on the platform paints, rounded to `md` so the
 * 16:9 cover reads as the card's face (Home `#works` posture).
 */
const featuredFrame = css({
	display: 'block',
	width: '100%',
	aspectRatio: '16 / 9',
	overflow: 'hidden',
	borderRadius: 'md',
	backgroundColor: 'bg.subtle',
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
