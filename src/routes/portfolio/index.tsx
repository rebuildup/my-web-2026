import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { css, cx } from '../../../styled-system/css';
import { PublicNav } from '../../editorial/menu';
import { breadcrumbsChrome } from '../../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../../editorial/menu/Breadcrumbs.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { cardTitleClassName } from '../../editorial/primitives/type/card-title.ts';
import { bodySansMd, focusRing, pageTitle } from '../../editorial/primitives/type/shared-styles.ts';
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
 * Issue #1556 round 4 — the page is composed as TWO movements, not a
 * stack of section boxes:
 *
 *   1. **Entrance** — title, intro and the Featured 主役 are ONE unit.
 *      The h1 + the one-line intro sit in a narrow rail; the featured
 *      cover hangs beside them at exhibition scale (8 of 12 tracks);
 *      the two auxiliary picks tuck UNDER the intro in the same rail.
 *      There is no standalone section-heading band and no aimless
 *      whitespace between "heading" and "image": the eyebrow is
 *      attached to the media block itself. Featured is NOT a scaled-up
 *      list row — its slot order is pinned-first-then-latest, i.e. the
 *      published canon's representatives, and only works that actually
 *      paint a published cover may take a slot (an honest degrade when
 *      none do).
 *   2. **Exploration** — category counts, the selection operation, the
 *      work list and pagination are one region on the canvas. The
 *      round-3 overview's floating white ratio bar is GONE: each
 *      category chip carries its own proportional hue bar on a shared
 *      baseline, so the diagram and the filter are the same object and
 *      the same colour plane. Pressing a chip re-windows the grid
 *      below (page replacement, never a wall) and the trailing count
 *      reports the displayed target.
 *
 * Colour-plane policy (round 4, Issue #1551): the canvas is continuous
 * from the hero to the footer. Planes appear only where they carry a
 * boundary — the media frames, the chip surfaces, the pagination
 * buttons — never as a decorative band after a heading.
 *
 * Rhythm: three spacing tiers — inside a group (`gap: 2–3`), between
 * blocks of one movement (`gap: 5`), between the movements
 * (`rowGap: 12/16`). Shared baselines: the rail's left edge, the
 * grid's columns and the pagination row all hang off the same measure.
 *
 * URL search-param contract:
 *   `?facets=develop,design`  any-of filter (closed enum). The
 *                             category chips drive it, so a category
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
		// the overview counts and the featured picks honestly — a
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
	const featured = useMemo(() => featuredWorks(projects, 3), [projects]);
	// Round-4 audit (2026-12-22): the featured picks are the entrance's
	// exhibition — exhibiting them AGAIN as the catalogue's first cards
	// re-stacked the same works directly below themselves. The browse
	// grid therefore walks the catalogue MINUS the featured three; the
	// picks stay reachable through their own featured links, and the
	// census (tab counts, 公開 total) keeps describing the WHOLE canon.
	const catalogue = useMemo(() => {
		const featuredIds = new Set(featured.map((f) => f.id));
		return projects.filter((p) => !featuredIds.has(p.id));
	}, [projects, featured]);
	const filtered = useMemo(
		() =>
			activeFacets.length === 0
				? catalogue
				: catalogue.filter((p) => activeFacets.some((f) => p.facets.includes(f))),
		[catalogue, activeFacets],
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
					// Issue #1616 axis unification — the middle track is the
					// Container CONTENT width (`min(measure, 100%)` minus the
					// gutter ramp on both sides), so the first glyph lands on
					// the same key line as the header brand and the breadcrumb
					// above it (x272 at 1280, x16 at 390). The pre-fix track
					// kept the full 800px box and rendered flush at x240 — a
					// second, narrower coordinate system floating left of the
					// chrome.
					gridTemplateColumns:
						'1fr minmax(0, calc(min({sizes.measure}, 100%) - var(--gutter) * 2)) 1fr',
					'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
					'& > *': { gridColumn: '2', minWidth: '0' },
					// Movement gap — the one LARGE tier. Everything inside a
					// movement keeps its own smaller tiers (entrance: 3–5,
					// exploration: 3–4), so the page reads intro → exhibition
					// → catalogue without separators or floating bands.
					rowGap: { base: '10', md: '14' },
					paddingBlockStart: { base: '4', md: '6' },
					paddingBlockEnd: { base: '8', md: '12' },
					color: 'text.default',
				})}
			>
				<Entrance total={projects.length} featured={featured} />
				<Explorer
					items={filtered}
					counts={counts}
					total={projects.length}
					active={activeFacets}
					onSelect={selectFacet}
				/>
				<Container variant="default">
					<ReactionsWidget data={reactions} />
				</Container>
				<PrivacyNoticeCompact {...privacyNotice} />
			</main>
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* 1. Entrance — title + intro + featured 主役 as ONE unit                     */
/* -------------------------------------------------------------------------- */

/**
 * The catalogue's shape for the header line: per-facet counts, shared
 * with the exploration chips.
 */
function countByFacet(projects: readonly PortfolioProject[]) {
	const counts = new Map<PortfolioFacet, number>();
	for (const project of projects) {
		for (const facet of project.facets) {
			counts.set(facet, (counts.get(facet) ?? 0) + 1);
		}
	}
	return counts;
}

function coverUrlOf(project: PortfolioProject): string | null {
	return (project.media.find((m) => m.isCover) ?? project.media[0])?.url ?? null;
}

/**
 * Featured selection (round 4 — the slot's meaning, 照合済み): the
 * page's 主役 is a REPRESENTATIVE of the published canon, not merely
 * "a big card above the list". The order is pinned-first-then-latest —
 * `pinned` is the owner's own curation act, recency breaks ties — and
 * every slot must be fillable by a work that actually paints a
 * published cover: the bento is the page's face, so a slot the data
 * cannot fill is dropped rather than parked as an empty frame. A
 * catalogue where nothing resolves a cover degrades to the honest
 * placeholder (never a fabricated or borrowed bitmap).
 */
function featuredWorks(
	projects: readonly PortfolioProject[],
	n: number,
): readonly PortfolioProject[] {
	const ordered = [...projects].sort(
		(a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt,
	);
	const bearing = ordered.filter((p) => coverUrlOf(p) !== null);
	if (bearing.length === 0) return ordered.slice(0, n);
	const lead = bearing[0];
	return [lead, ...bearing.filter((p) => p.id !== lead.id).slice(0, n - 1)];
}

/**
 * The entrance. DOM order (SP): intro → featured media → auxiliary
 * picks. On `lg` the SAME three blocks place as a composed unit —
 * intro top-left, the auxiliaries under it in the rail, the featured
 * cover hanging right at full height. One grid, one entrance; no
 * separate heading band, no whitespace consumed for nothing.
 */
function Entrance({
	total,
	featured,
}: {
	total: number;
	featured: readonly PortfolioProject[];
}) {
	const [lead, ...aux] = featured;
	return (
		<section
			aria-labelledby="portfolio-heading"
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'repeat(12, minmax(0, 1fr))' },
				gridTemplateAreas: {
					base: '"intro" "media" "aux"',
					lg: '"intro intro intro intro media media media media media media media media" "aux aux aux aux media media media media media media media media"',
				},
				columnGap: { base: '3', lg: '6' },
				rowGap: { base: '4', lg: '5' },
			})}
		>
			<div
				className={css({
					gridArea: 'intro',
					display: 'grid',
					gap: '2',
					alignContent: 'start',
					fontFamily: 'sans',
				})}
			>
				{/* The h1 is pinned to the exact Latin surface title by
				    `browser/compat/contract.ts` — keep it literal. Issue
				    #1618 contract: a normal page's h1 rides the shared
				    page-title face (`pageTitle`, xl / 24px fixed) — the
				    `sizeTitle` 32px PC step is reserved for heroes with
				    Home-hero-level compositional necessity, which an index
				    catalogue entrance does not claim. */}
				<h1 id="portfolio-heading" className={css(pageTitle, { margin: '0' })}>
					Portfolio
				</h1>
				<p lang="ja" className={css(bodySansMd, { margin: '0', color: 'text.muted' })}>
					これまでに制作した作品・プロジェクトの一覧です。公開 {total} 件。
				</p>
			</div>

			{/* The 主役 media block: eyebrow ATTACHED (gap 1.5), then the
			    full-measure 16:9 cover, then its caption row — one unit. */}
			<div
				className={css({
					gridArea: 'media',
					display: 'grid',
					gap: '1.5',
					minWidth: '0',
					alignContent: 'start',
				})}
			>
				{lead ? (
					<>
						<p lang="ja" className={css({ ...eyebrowMono, margin: '0' })}>
							Featured — 代表・最新
						</p>
						<ControlLink
							href={`/portfolio/${lead.slug}`}
							className={css({ display: 'grid', gap: '2', minWidth: '0' })}
						>
							<span className={featuredFrame}>
								<FeaturedMedia project={lead} />
							</span>
							<span
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									gap: '3',
									flexWrap: 'wrap',
								})}
							>
								<span lang="ja" className={cx(cardTitleClassName, css({ fontSize: 'md' }))}>
									{lead.title}
								</span>
								<span className={css({ ...eyebrowMono })}>
									{lead.facets[0] ? FACET_LABEL[lead.facets[0]] : null}
									{lead.pinned ? ' · Pinned' : null}
								</span>
							</span>
						</ControlLink>
					</>
				) : (
					<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
						公開作品はまだありません。
					</p>
				)}
			</div>

			{/* Auxiliary picks — the rail's second block on PC, a compact
			    2-up row on SP. Only cover-bearing works fill them, so the
			    entrance never opens on an empty frame. */}
			{aux.length > 0 ? (
				<div
					className={css({
						gridArea: 'aux',
						display: 'grid',
						gridTemplateColumns: { base: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1fr)' },
						gap: '3',
						alignContent: 'start',
					})}
				>
					{aux.map((project) => (
						<AuxPick key={project.id} project={project} />
					))}
				</div>
			) : null}
		</section>
	);
}

/**
 * Auxiliary featured pick: a compact media-led row — thumbnail left,
 * category·year eyebrow and title right. The deliberate SCALE STEP
 * down from the 主役 (16:9 full measure → 88px plate) is what makes
 * the entrance read as 主役 + 補助 instead of three equal cards.
 */
function AuxPick({ project }: { project: PortfolioProject }) {
	const media = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const year = workYear(project);
	return (
		<ControlLink
			href={`/portfolio/${project.slug}`}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: '88px minmax(0, 1fr)' },
				gap: '2.5',
				alignItems: 'start',
				minWidth: '0',
			})}
		>
			<span className={auxFrame}>
				{media?.url ? (
					<PortfolioMediaFigure
						media={media}
						loading="lazy"
						frameAspectRatio="16 / 9"
						withCaption={false}
					/>
				) : (
					<MediaPlaceholder ratio="16 / 9" label="no media" />
				)}
			</span>
			<span
				className={css({
					display: 'grid',
					gap: '1',
					minWidth: '0',
					alignContent: 'start',
				})}
			>
				<span className={css({ ...eyebrowMono })}>
					{project.facets[0] ? FACET_LABEL[project.facets[0]] : null}
					{year ? ` · ${year}` : null}
				</span>
				<span lang="ja" className={cx(cardTitleClassName, css({ fontSize: 'sm' }))}>
					{project.title}
				</span>
			</span>
		</ControlLink>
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
 * `2025` — the publisher stores a calendar year as UTC January 1. A
 * row without a period label whose `periodStart` is the epoch (0 ms —
 * the seed data carries several) contributes NO year: rendering
 * "1970" would state a production fact the data does not hold.
 */
function workYear(project: PortfolioProject): string | null {
	if (project.periodLabel?.trim()) return project.periodLabel.trim();
	const startYear = new Date(project.periodStart).getUTCFullYear();
	return Number.isFinite(startYear) && startYear > 1970 ? String(startYear) : null;
}

/* -------------------------------------------------------------------------- */
/* 2. Exploration — counts, selection, list, pagination as ONE region         */
/* -------------------------------------------------------------------------- */

const EXPLORER_FACETS = ['develop', 'video', 'design'] as const;

/**
 * One STATIC css class per facet — the color token is a literal inside
 * the class call, so Panda's static extraction always generates it
 * (the round-3 audit found the runtime-indexed token produced no
 * color: every bar painted the same grey lane). The `category` step is
 * the approved step for a classification hue on the ground (3:1).
 */
const FACET_BAR_CLASS = {
	develop: css({ backgroundColor: 'accent.category.code' }),
	video: css({ backgroundColor: 'accent.category.tool' }),
	design: css({ backgroundColor: 'accent.category.design' }),
} as const;

/** Active chip lane fill — the surface hue on the ink face. */
const CHIP_BAR_SURFACE = css({ backgroundColor: 'bg.surface' });

/** The All chip's lane — the neutral ink step (a total, not a category). */
const CHIP_BAR_NEUTRAL = css({ backgroundColor: 'border.strong' });

/**
 * The category chip: the operation AND the diagram in one element. The
 * label + count are the readable facts; the lane under them carries
 * the facet's share of the largest value at the facet's hue, so the
 * row of chips reads as one proportional diagram with a shared
 * baseline — the round-3 overview's separate white ratio panel is gone
 * because there is no second plane to float. Selection state follows
 * the design system's operation face (ink fill + inverse text, the
 * `Button` primary posture); an active chip paints its lane in the
 * surface hue so the length comparison never disappears.
 *
 * Accessibility: the proportion is decorative (`aria-hidden`); the
 * count is visible text beside the label, and `aria-pressed` carries
 * the filter state — the diagram never carries the category by colour
 * alone (WCAG 2.2 SC 1.4.1).
 */
function CategoryChip({
	label,
	count,
	share,
	active,
	onSelect,
	barClass,
}: {
	label: string;
	count: number;
	share: number;
	active: boolean;
	onSelect: () => void;
	barClass: string | null;
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onSelect}
			className={css({
				display: 'grid',
				gap: '1.5',
				justifyItems: 'start',
				textAlign: 'start',
				paddingInline: '3',
				paddingBlock: '2',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: active ? 'transparent' : 'border.subtle',
				borderRadius: 'md',
				backgroundColor: active ? 'bg.accent' : 'bg.surface',
				color: active ? 'text.inverse' : 'text.default',
				cursor: 'pointer',
				fontFamily: 'sans',
				fontWeight: active ? '700' : '500',
				flexShrink: '0',
				whiteSpace: 'nowrap',
				fontSize: 'xs',
				_focusVisible: focusRing,
			})}
		>
			<span className={css({ display: 'flex', alignItems: 'baseline', gap: '1.5' })}>
				{label}
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						color: active ? 'text.inverse' : 'text.muted',
					})}
				>
					{count}
				</span>
			</span>
			<span
				aria-hidden="true"
				className={css({
					display: 'block',
					width: '100%',
					height: '0.5',
					borderRadius: 'full',
					backgroundColor: 'bg.subtle',
					overflow: 'hidden',
				})}
			>
				{/* The fill keeps the facet hue on an inactive chip; an
				    active chip is the ink face and paints its lane in the
				    surface hue (the label already names the category). */}
				<span
					className={cx(
						css({
							display: 'block',
							height: '100%',
							borderRadius: 'full',
						}),
						active ? CHIP_BAR_SURFACE : (barClass ?? CHIP_BAR_NEUTRAL),
					)}
					style={{ width: `${Math.round(share * 100)}%` }}
				/>
			</span>
		</button>
	);
}

/**
 * The exploration region. One section holds: the category operation row
 * (each chip = label + count + proportional hue bar, on the canvas —
 * no floating overview plane), the displayed-target count, the work
 * grid (PC 3-col / SP 2-col — the approved densities) and the page
 * replacement control. Everything a visitor needs to go from "what is
 * here" to "the work I was looking for" happens inside this one
 * movement, on one colour plane.
 */
function Explorer({
	items,
	counts,
	total,
	active,
	onSelect,
}: {
	items: readonly PortfolioProject[];
	counts: ReadonlyMap<PortfolioFacet, number>;
	total: number;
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

	// The diagram's common scale: the largest value on the row (All's
	// total included) sets 100%, so the four lanes compare directly.
	const max = Math.max(1, total, ...EXPLORER_FACETS.map((f) => counts.get(f) ?? 0));

	return (
		<section
			aria-labelledby="portfolio-explore-heading"
			className={css({ display: 'grid', gap: '4' })}
		>
			{/* sr-only: the chip row itself (labelled, count-bearing) is the
			    region's visible head — a visible heading band would re-create
			    the detached stack the round-4 review rejected. */}
			<h2 id="portfolio-explore-heading" className={css({ srOnly: true })}>
				作品を探す
			</h2>

			{/* The tab row renders ALWAYS — a category with zero works still
			    shows its chip and the visitor can always come back (round-3
			    audit: tabs must never disappear with the empty state). */}
			{/* biome-ignore lint/a11y/useSemanticElements: justified — a row of
			    view filters is not a form control grouping; the
			    same ignore the old facet-pill row carried. */}
			<div
				role="group"
				aria-label="カテゴリで絞り込み"
				className={css({
					display: 'flex',
					alignItems: 'stretch',
					gap: '2',
					// One操作群 as ONE row: the chips never wrap into a
					// lonely 3+1 (round-3 audit).
					// One操作群 as ONE row: the chips never wrap into a
					// lonely 3+1 (round-3 audit). At 390px the six chips'
					// intrinsic widths exceed the viewport, so the row
					// wraps and keeps scrollWidth <= clientWidth; the
					// count rides along on the last line.
					flexWrap: 'wrap',
				})}
			>
				<CategoryChip
					label="All"
					count={total}
					share={total / max}
					active={active.length === 0}
					onSelect={() => onSelect(null)}
					barClass={null}
				/>
				{EXPLORER_FACETS.map((facet) => (
					<CategoryChip
						key={facet}
						label={FACET_LABEL[facet]}
						count={counts.get(facet) ?? 0}
						share={(counts.get(facet) ?? 0) / max}
						active={active.includes(facet)}
						onSelect={() => onSelect(active.includes(facet) ? null : facet)}
						barClass={FACET_BAR_CLASS[facet]}
					/>
				))}
				<span
					lang="ja"
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						color: 'text.muted',
						marginInlineStart: 'auto',
						alignSelf: 'center',
						whiteSpace: 'nowrap',
					})}
				>
					表示 {items.length} 件
				</span>
			</div>
			<p lang="ja" className={css(overlapNote, { margin: 0 })}>
				分野別の件数は複数分野を持つ作品で重複計上。
			</p>

			{items.length === 0 ? (
				<p lang="ja" className={css(bodySansMd, { margin: '0', color: 'text.muted' })}>
					このカテゴリの公開作品はまだありません。All で戻ります。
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
							gap: '4',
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

/** Mono eyebrow register — attached labels, captions, chip counts. */
const eyebrowMono = {
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
} as const;

/** The 重複計上 caption belongs to the chip diagram — one tier under it. */
const overlapNote = {
	fontFamily: 'sans',
	fontSize: 'xs',
	color: 'text.muted',
	marginTop: '-2',
} as const;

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

/** The auxiliary pick's plate — the same frame at the small scale step. */
const auxFrame = css({
	display: 'block',
	width: '100%',
	aspectRatio: '16 / 9',
	overflow: 'hidden',
	borderRadius: 'sm',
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
