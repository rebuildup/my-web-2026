import { css, cx } from '../../../../styled-system/css';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../../editorial/primitives/controls/Button.tsx';
import { listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../../editorial/primitives/layout/Grid.tsx';
import {
	bodySansMd,
	eyebrowSans,
	gridMin,
	pageTitleFlush,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioListPage, PortfolioProject } from '../../data/schema.ts';
import type { PortfolioFacet } from '../../data/schema.ts';
import { resolveSelectedWorks } from '../../data/selected.ts';
import { DEFAULT_PORTFOLIO_VIEW, type PortfolioView } from '../../views.ts';
import { PortfolioEmptyState } from '../EmptyState.tsx';
import { FacetFilter } from '../FacetFilter.tsx';
import { ProjectCard } from '../cards/Tile.tsx';
import { SelectedWorks } from '../cards/Works.tsx';
import { DesignView } from '../views/DesignView.tsx';
import { DevelopView } from '../views/DevelopView.tsx';
import { VideoView } from '../views/VideoView.tsx';
import { ViewSwitcher } from '../views/ViewSwitcher.tsx';

/**
 * PortfolioList — `/portfolio` route surface (presentation only).
 *
 * The server-fn call lives in the route file (`src/routes/portfolio/index.tsx`)
 * so client bundles do not pull in `cloudflare:workers` via the
 * portfolio/server-fn path. This component receives the initial
 * page from the route loader and a callback for fetching the next
 * page from the cursor.
 *
 * Reading order:
 *   - Page header (eyebrow / h1 / blurb),
 *   - Facet filter (URL-synced),
 *   - Project list (cards) — or empty state when no entries are
 *     visible. The empty state is selected by `activeFacets`:
 *     a filter applied to a non-empty catalogue renders the
 *     `<output>` "該当する project はありません" branch (Issue
 *     #77); a genuinely empty catalogue (pre-migration from
 *     my-web-2025) renders `<PortfolioEmptyState />` (Issue
 *     #182).
 *   - "Load more" (rendered only while a `nextCursor` is present).
 */
export interface PortfolioListProps {
	initialPage: PortfolioListPage;
	activeFacets: readonly PortfolioFacet[];
	/**
	 * The facet set the catalogue query actually ran with — the
	 * visitor's explicit `?facets=` or, when absent, the view's
	 * implied scope (Issue #1048). The empty-state branch reads this
	 * rather than `activeFacets` so a view-scoped empty result is
	 * reported as "no matching projects", not as an empty catalogue.
	 */
	queryFacets: readonly PortfolioFacet[];
	/**
	 * Exhibition mode (Issue #1048). `all` keeps the card grid this
	 * component shipped with; `develop` / `video` / `design` render
	 * the same filtered project set through the predecessor's three
	 * gallery presentations. Optional so existing callers and tests
	 * that predate the switcher keep compiling — absent means `all`.
	 */
	view?: PortfolioView;
	hasMore: boolean;
	busy: boolean;
	error: string | null;
	onLoadMore: () => void;
	extra: readonly PortfolioProject[];
}

export function PortfolioList({
	initialPage,
	activeFacets,
	queryFacets,
	view = DEFAULT_PORTFOLIO_VIEW,
	hasMore,
	busy,
	error,
	onLoadMore,
	extra,
}: PortfolioListProps) {
	const allProjects: PortfolioProject[] = [...initialPage.projects, ...extra];
	// Issue #1295 — the editorial band reads the SAME committed
	// selection the home page does (`src/portfolio/data/selected.ts`), and
	// only on the unfiltered `all` view: a facet-scoped exhibition is
	// answering a narrower question than "what does this site stand
	// behind".
	const selectedWorks = view === 'all' ? resolveSelectedWorks(allProjects) : [];

	return (
		<>
			<SkipLink href="#portfolio-list" />
			<main id="main">
				<PageSection rhythm="hero" labelledBy="portfolio-heading">
					<header
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '4',
							marginBlockEnd: '10',
						})}
					>
						<span className={css(eyebrowSans)}>Portfolio</span>
						<h1 id="portfolio-heading" className={css(pageTitleFlush)}>
							主要な制作物 / Selected projects
						</h1>
						<p
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'md',
								color: 'text.muted',
								lineHeight: '1.6',
								maxWidth: '640px',
							})}
						>
							デザインから実装・公開まで一人で通した制作物を厳選し、
							技術選定・設計・成果・振り返りを第三者が URL
							を渡されただけで辿れるように整理しています。 facet で絞り込み、各 project
							の詳細ページから repository / release / 解説へ移動できます。
						</p>
					</header>
					<FacetFilter value={activeFacets} />
					<ViewSwitcher value={view} />
				</PageSection>
				{selectedWorks.length > 0 ? (
					<PageSection id="portfolio-selected" label="selected works">
						<SectionHeading
							id="portfolio-selected-heading"
							eyebrow="Selected"
							title="選んだ作品"
							titleEn="Selected works"
							description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
						/>
						<SelectedWorks works={selectedWorks} />
					</PageSection>
				) : null}
				<PageSection id="portfolio-list" label="projects">
					{allProjects.length === 0 ? (
						queryFacets.length > 0 ? (
							<output
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '3',
									paddingBlock: '16',
									color: 'text.muted',
								})}
							>
								<h2
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: 'xl',
										color: 'text.default',
									})}
								>
									該当する project はありません
								</h2>
								<p className={css(bodySansMd)}>別の facet を試すか、filter を外してください。</p>
							</output>
						) : (
							<PortfolioEmptyState />
						)
					) : view === 'develop' ? (
						<DevelopView projects={allProjects} />
					) : view === 'video' ? (
						<VideoView projects={allProjects} />
					) : view === 'design' ? (
						<DesignView projects={allProjects} />
					) : (
						// Issue #912 round 2 (owner feedback 2026-11-05): the
						// full-width vertical stack read as stretched-out, so
						// the list is a card grid on the documented pattern —
						// `Grid` preset 5 (1/2/3 columns), the 24px gutter, the
						// 40px row beat and `equalRows`, the measured fix for
						// uneven card heights (design #764).
						<Grid
							as="ol"
							columns={5}
							columnGap="6"
							rowGap="10"
							// Issue #1136 — the grid no longer stretches the
							// cards. `equalRows` sized every row to the tallest
							// card in the grid, and the card is a grid item of
							// its own, so a card's surface ran hundreds of
							// pixels past its copy: the L-C review recorded the
							// grid as "card-shaped voids". The cards now keep
							// their own height and sit on the row's top edge.
							className={cx(listResetClassName, cardsTopAlignedClassName)}
						>
							{allProjects.map((project) => (
								<li key={project.id} className={liStretchClass}>
									<ProjectCard project={project} />
								</li>
							))}
						</Grid>
					)}
					{hasMore ? (
						<div
							className={css({
								display: 'flex',
								justifyContent: 'center',
								marginBlockStart: '10',
							})}
						>
							<Button
								type="button"
								variant="secondary"
								onClick={onLoadMore}
								disabled={busy}
								aria-busy={busy}
								className={css({ height: '10', paddingInline: '6', borderRadius: 'full' })}
							>
								{busy ? 'Loading…' : 'Load more'}
							</Button>
						</div>
					) : null}
					{error ? (
						<p
							role="alert"
							className={css({
								marginBlockStart: '4',
								color: 'text.muted',
								fontFamily: 'sans',
								fontSize: 'sm',
							})}
						>
							{error}
						</p>
					) : null}
				</PageSection>
			</main>
		</>
	);
}

/**
 * Grid item behaviour for one card (same shape as the tools index's
 * `cardItem`): the `<li>` stretches to its row track (`gridAutoRows` on
 * the list) and the card inside fills it, so every card in a row is the
 * same height.
 */
const liStretchClass = css(gridMin);

/**
 * Issue #1136 — the cards sit on the row's TOP edge.
 *
 * The grid item is a grid container of its own, so its card child is
 * stretched to the item's height by default. With the row height set
 * by the tallest card in the row, every other card's surface ran far
 * below its own copy. Top alignment lets each card keep its height.
 */
const cardsTopAlignedClassName = css({
	alignItems: 'start',
});
