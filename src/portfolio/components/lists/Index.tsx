import type { ReactNode } from 'react';
import { css } from '../../../../styled-system/css';
import { FieldHeading, FieldSection } from '../../../editorial/field-notes';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../../editorial/primitives/controls/Button.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	eyebrowSans,
	pageTitleFlush,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioListPage, PortfolioProject } from '../../data/schema.ts';
import type { PortfolioFacet } from '../../data/schema.ts';
import { resolveSelectedWorks } from '../../data/selected.ts';
import { DEFAULT_PORTFOLIO_VIEW, type PortfolioView } from '../../views.ts';
import { PortfolioEmptyState } from '../EmptyState.tsx';
import { FacetFilter } from '../FacetFilter.tsx';
import { SelectedWorks } from '../cards/Works.tsx';
import { PortfolioArchive } from '../showcase/PortfolioArchive.tsx';
import { PortfolioHeroWall } from '../showcase/PortfolioHeroWall.tsx';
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
 *   - Selected works band (curated exhibition, `all` view only),
 *   - Archive (facet-grouped compact index of every published work)
 *     or the named exhibition views — or the empty state when no
 *     entries are visible. The empty state is selected by
 *     `activeFacets`:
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
	 * Exhibition mode (Issue #1048). `all` renders the archive index
	 * (Issue #1318); `develop` / `video` / `design` render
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
	/**
	 * Route-owned reaction surface for the `portfolio-list` target
	 * (Issue #1266 v2 vision review). Passed as a node — not data —
	 * so this obligation never imports the home reactions module.
	 * It renders inside the hero's copy rail UNDER the page heading
	 * and lede: the widget used to sit between the breadcrumbs and
	 * the `<h1>`, so the first view opened on controls for a list
	 * the reader had not seen yet.
	 */
	reactions?: ReactNode;
	/**
	 * When the route renders `FieldNotesBrowser` as the page's hero
	 * (Proposal K / goal §15), skip the redundant second hero, wall,
	 * and `SelectedWorks` showcase so the page transitions directly
	 * into the full catalogue (`すべての作品を探す`), keeping all
	 * filters, views, archive rows, pagination, and reactions intact.
	 */
	hideHeroShowcase?: boolean;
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
	reactions,
	hideHeroShowcase = false,
}: PortfolioListProps) {
	const allProjects: PortfolioProject[] = [...initialPage.projects, ...extra];
	// Issue #1295 — the editorial band reads the SAME committed
	// selection the home page does (`src/portfolio/selected.ts`), and
	// only on the unfiltered `all` view: a facet-scoped exhibition is
	// answering a narrower question than "what does this site stand
	// behind".
	const selectedWorks = view === 'all' ? resolveSelectedWorks(allProjects) : [];
	// The selected band is the public entry point for those works. Keep
	// the all-view archive focused on the remaining records; the selected
	// works stay available through their existing detail links and through
	// every facet-specific view.
	const selectedSlugs = new Set(selectedWorks.map((work) => work.slug));
	const archiveProjects =
		view === 'all'
			? allProjects.filter((project) => !selectedSlugs.has(project.slug))
			: allProjects;

	return (
		<>
			<SkipLink href="#portfolio-list" />
			<main id="main">
				{hideHeroShowcase ? (
					<PageSection
						id="portfolio-catalogue"
						labelledBy="portfolio-catalogue-heading"
						separator
						paired="next"
					>
						<FieldHeading
							id="portfolio-catalogue-heading"
							eyebrow="CH.01 — Catalogue"
							title="すべての作品を探す"
							titleEn="Full archive"
							description="公開している全作品を分野や表示形式ごとに絞り込んで探せます。"
							fig="FIG.02"
						/>
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '5',
							})}
						>
							<FacetFilter value={activeFacets} />
							<ViewSwitcher value={view} />
						</div>
					</PageSection>
				) : (
					<>
						<PageSection rhythm="hero" hero="evidence-split" labelledBy="portfolio-heading">
							<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
								<GridItem
									span={{ base: 12, lg: selectedWorks.length > 0 ? 5 : 12 }}
									className={css({
										minWidth: '0',
										display: 'flex',
										flexDirection: 'column',
										gap: '4',
										alignSelf: 'center',
									})}
								>
									<span className={css(eyebrowSans)}>Portfolio</span>
									<p
										className={css({
											margin: '0',
											fontFamily: 'mono',
											fontSize: 'sm',
											letterSpacing: '0.1em',
											textTransform: 'uppercase',
											color: 'mono.ink.secondary',
										})}
									>
										Field log — CH.00 · catalogue index
									</p>
									<h1 id="portfolio-heading" className={css(pageTitleFlush)}>
										主要な制作物 / Selected projects
									</h1>
									<p
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'md',
											color: 'mono.ink.secondary',
											lineHeight: '1.6',
											maxWidth: '640px',
										})}
									>
										デザインから実装・公開まで一人で通した制作物を厳選し、
										技術選定・設計・成果・振り返りを第三者が URL
										を渡されただけで辿れるように整理しています。 facet で絞り込み、各 project
										の詳細ページから repository / release / 解説へ移動できます。
									</p>
									{reactions ? (
										<div className={css({ marginBlockStart: '6' })}>{reactions}</div>
									) : null}
								</GridItem>
								{selectedWorks.length > 0 ? (
									<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
										<PortfolioHeroWall works={selectedWorks} />
									</GridItem>
								) : null}
							</Grid>
							<div
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '6',
									marginBlockStart: '10',
								})}
							>
								<FacetFilter value={activeFacets} />
								<ViewSwitcher value={view} />
							</div>
						</PageSection>
						{selectedWorks.length > 0 ? (
							<FieldSection
								id="portfolio-selected"
								labelledBy="portfolio-selected-heading"
								eyebrow="CH.01 — Selected"
								title="選んだ作品"
								titleEn="Selected works"
								description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
								fig="FIG.02"
							>
								<SelectedWorks works={selectedWorks} />
							</FieldSection>
						) : null}
					</>
				)}
				<PageSection
					id="portfolio-list"
					label="projects"
					paired={hideHeroShowcase ? 'prev' : undefined}
				>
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
						<>
							{hideHeroShowcase ? null : (
								<FieldHeading
									id="portfolio-archive-heading"
									eyebrow="CH.02 — Archive"
									title="作品アーカイブ"
									titleEn="Archive"
									description={
										selectedWorks.length > 0
											? '上の Selected works に載せた作品を除く、残りの公開作品を facet ごとにまとめた目録です。'
											: '公開している全作品を facet ごとにまとめた目録です。'
									}
									fig="FIG.03"
								/>
							)}
							<PortfolioArchive projects={archiveProjects} selectedSlugs={selectedSlugs} />
						</>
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
					{hideHeroShowcase && reactions ? (
						<div
							className={css({
								marginBlockStart: '10',
								paddingBlockStart: '6',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
							})}
						>
							{reactions}
						</div>
					) : null}
				</PageSection>
				{/* Issue #1318 — audit finding #7: the page used to dead-end
				    on the last archive row. Every public page closes on the
				    shared rhythm's CTA band (site-concept-2026 §5); for a
				    visitor who just browsed the works the honest next step
				    is the commission surface, not another list. */}
				<FieldSection
					labelledBy="portfolio-closing-heading"
					rhythm="closing"
					tone="sunken"
					separator
					name="commission"
					eyebrow="CH.03 — Commission"
					title="制作の依頼"
					titleEn="Commission"
					description="Web 開発・アプリケーション開発・映像制作の依頼受付状況と、見積もりに必要な情報をまとめています。"
					fig="FIG.04"
				>
					<div className={css({ marginBlockStart: '6' })}>
						<Button as="a" href="/commission" variant="primary">
							<span lang="ja">Commission を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
						</Button>
					</div>
				</FieldSection>
			</main>
		</>
	);
}
