import { css } from '../../../styled-system/css';
import { Button } from '../../editorial/primitives/Button';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { bodySansMd, focusRing } from '../../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	MeltySprite,
	OrbitLabel,
	PosterFacetChip,
	PosterLead,
	PosterRing,
	PosterSun,
	PosterTag,
	RegMark,
	SpatialPlate,
	SpatialRail,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
	StationMark,
	coverGrade,
	posterChipCellStyle,
	posterWrapStyle,
	useSpatialRevealSections,
} from '../../editorial/spatial';
import type { PortfolioFacet, PortfolioListPage, PortfolioProject } from '../schema';
import { resolveSelectedWorks } from '../selected';
import { DEFAULT_PORTFOLIO_VIEW, type PortfolioView } from '../views';
import { FACET_LABEL_JA } from '../vocabulary';
import { DesignView } from './DesignView';
import { DevelopView } from './DevelopView';
import { PortfolioEmptyState } from './EmptyState';
import { FacetFilter } from './FacetFilter';
import { PortfolioArchive } from './PortfolioArchive';
import { SelectedWorks } from './SelectedWorks';
import { VideoView } from './VideoView';
import { ViewSwitcher } from './ViewSwitcher';

/**
 * PortfolioList — `/portfolio` route surface (presentation only).
 *
 * The server-fn call lives in the route file (`src/routes/portfolio/index.tsx`)
 * so client bundles do not pull in `cloudflare:workers` via the
 * portfolio/server-fn path. This component receives the initial
 * page from the route loader and a callback for fetching the next
 * page from the cursor.
 *
 * Issue #1386 — the poster-plate rebuild
 * (`docs/verification/design/1379-spatial/poster-plate/portfolio.html`):
 * the catalogue is staged as the print sheet's stations P.00–P.07 —
 * the cover hero with its featured plate and ledger ticker, the
 * selected band, the facet-grouped ledger (`#portfolio-list`, the
 * e2e/prod-smoke contract), the facet index chips and the dark
 * closing gallery. The catalogue machinery itself — archive groups,
 * named exhibition views, facet filter, view switcher, empty states,
 * pagination — is unchanged; only the composition around it is new.
 *
 * Reading order:
 *   - Cover hero (h1 / featured plate / facet chips / filters),
 *   - Selected works band (curated exhibition, `all` view only),
 *   - Ledger — archive (facet-grouped compact index of every
 *     published work) or the named exhibition views — or the empty
 *     state when no entries are visible,
 *   - "Load more" (rendered only while a `nextCursor` is present),
 *   - Closing commission band (the dark gallery room).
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
}

/* ------------------------------------------------------------------ */
/* Poster-plate portfolio (Issue #1386)                                 */
/* ------------------------------------------------------------------ */

const heroSectionStyle = /*#__PURE__*/ css({
	position: 'relative',
	overflow: 'visible',
	minHeight: { base: 'auto', lg: '92svh' },
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	// Station clearance: `P.00 — INDEX` hangs at +48px and its label
	// band runs to ~+60px; the first content row must start below it
	// on `lg` or the marginalia prints over the h1. The station is
	// hidden below `lg`, so the base beat stays tight.
	paddingBlockStart: { base: '6', lg: '16' },
});

const heroTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '3xl', md: '5xl', lg: '6xl' },
	lineHeight: '1.15',
	color: 'text.default',
	margin: '0',
	maxWidth: '900px',
	textWrap: 'balance',
	position: 'relative',
	zIndex: '3',
});

const heroTitleJaStyle = /*#__PURE__*/ css({ display: 'block' });
const heroTitleEnStyle = /*#__PURE__*/ css({
	display: 'block',
	fontSize: { base: 'lg', md: 'xl' },
	fontWeight: '700',
	color: 'text.muted',
	letterSpacing: '0.08em',
	marginTop: '3',
});

const featuredPlateStyle = /*#__PURE__*/ css({
	position: 'absolute',
	right: { base: '1rem', lg: '7rem' },
	top: { base: 'auto', lg: '16rem' },
	bottom: { base: 'auto', lg: 'auto' },
	width: { base: '13rem', lg: '22rem' },
	transform: { base: 'none', lg: 'rotate(1.5deg)' },
	zIndex: '5',
	display: { base: 'none', lg: 'block' },
	boxShadow: '0 24px 60px -18px rgba(15,23,42,.3)',
});

const chipsRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	marginTop: '12',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	position: 'relative',
	zIndex: '3',
});

const controlsRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '6',
	marginBlockStart: '12',
	position: 'relative',
	zIndex: '3',
});

function padNo(n: number): string {
	return String(n).padStart(3, '0');
}

const FACET_CHIP_ORDER: readonly {
	facet: PortfolioFacet;
	tone: 'field.design' | 'field.code' | 'field.writing' | 'field.tool';
	darkText?: boolean;
}[] = [
	{ facet: 'design', tone: 'field.design' },
	{ facet: 'develop', tone: 'field.code' },
	{ facet: 'video', tone: 'field.writing', darkText: true },
	{ facet: 'other', tone: 'field.tool' },
];

/** The cover the hero's featured plate and ticker can trust. */
function coverOf(
	project: PortfolioProject,
): { url: string; alt: string; width: number | null; height: number | null } | null {
	const media = project.media.find((m) => m.isCover) ?? project.media[0];
	if (!media?.url) return null;
	return {
		url: media.url,
		alt: media.alt || project.title,
		width: media.width,
		height: media.height,
	};
}

function PortfolioHero({
	projects,
	selectedWorks,
	facetCounts,
}: {
	projects: readonly PortfolioProject[];
	selectedWorks: readonly PortfolioProject[];
	facetCounts: Record<PortfolioFacet, number>;
}) {
	const featuredProject = [...selectedWorks, ...projects].find((p) => coverOf(p) !== null);
	const featured = featuredProject ? coverOf(featuredProject) : null;
	const tickerItems = projects.slice(0, 12).map((p, i) => `№${padNo(i + 1)} ${p.slug}`);
	return (
		<section
			aria-labelledby="portfolio-heading"
			id="portfolio-hero"
			data-section="cover"
			data-spatial-section=""
			className={heroSectionStyle}
		>
			<StationMark code="P.00" label="INDEX" no={`/ ${projects.length} WORKS`} />
			<div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
				<PosterSun />
				<PosterRing />
			</div>
			<OrbitLabel
				className={css({
					right: { base: 'auto', lg: 'auto' },
					top: { base: 'auto', lg: '12rem' },
					left: { base: '1rem', lg: '2rem' },
				})}
			>
				est. 2024 —
			</OrbitLabel>
			<OrbitLabel
				className={css({
					right: { base: 'auto', lg: '4rem' },
					top: { base: 'auto', lg: '30rem' },
					left: { base: '1rem', lg: 'auto' },
					color: 'text.muted',
				})}
			>
				{projects.length} plates · 4 facets
			</OrbitLabel>
			<RegMark
				className={css({
					position: 'absolute',
					right: { base: '1rem', lg: '8rem' },
					top: { base: '1rem', lg: '8rem' },
					color: 'text.default',
				})}
			/>
			<div className={posterWrapStyle} style={{ paddingBottom: '20' }}>
				<PosterTag>Portfolio — the ledger</PosterTag>
				<h1 id="portfolio-heading" className={heroTitleStyle}>
					<span className={heroTitleJaStyle}>主要な制作物</span>
					<span className={heroTitleEnStyle}>Selected projects — THE LEDGER.</span>
				</h1>
				<PosterLead>
					デザインから実装・公開まで一人で通した制作物を厳選し、
					技術選定・設計・成果・振り返りを第三者が URL を渡されただけで辿れるように整理しています。
					facet で絞り込み、各 project の詳細ページから repository / release / 解説へ移動できます。
				</PosterLead>
				<div className={chipsRowStyle}>
					{FACET_CHIP_ORDER.map((chip) => (
						<div key={chip.facet} className={posterChipCellStyle}>
							<PosterFacetChip
								tone={chip.tone}
								darkText={chip.darkText}
								countLabel={`Facet / ${facetCounts[chip.facet]}`}
								title={`${FACET_LABEL_JA[chip.facet]} →`}
								href={`/portfolio?facets=${chip.facet}`}
							/>
						</div>
					))}
				</div>
			</div>
			{featured && featuredProject ? (
				<div className={featuredPlateStyle}>
					<SpatialPlate
						index={padNo(1)}
						title={featuredProject.title}
						meta="featured"
						href={`/portfolio/${featuredProject.slug}`}
					>
						<img
							src={featured.url}
							alt={featured.alt}
							width={featured.width ?? undefined}
							height={featured.height ?? undefined}
							loading="eager"
							decoding="async"
							className={css({
								...coverGrade,
								display: 'block',
								width: '100%',
								height: '15rem',
								objectFit: 'cover',
							})}
						/>
					</SpatialPlate>
				</div>
			) : null}
			<MeltySprite
				strip="hover"
				width={105}
				height={115}
				className={css({
					left: { base: 'auto', lg: '36rem' },
					right: { base: '1rem', lg: 'auto' },
					bottom: { base: '1rem', lg: '4rem' },
				})}
			/>
			{tickerItems.length > 0 ? (
				<div
					className={css({ position: 'absolute', left: '0', right: '0', bottom: '0', zIndex: '4' })}
				>
					<SpatialTicker
						items={tickerItems}
						label={`CATALOG — ${projects.length} PLATES / 4 FACETS`}
					/>
				</div>
			) : null}
		</section>
	);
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
	// selection the home page does (`src/portfolio/selected.ts`), and
	// only on the unfiltered `all` view: a facet-scoped exhibition is
	// answering a narrower question than "what does this site stand
	// behind".
	const selectedWorks = view === 'all' ? resolveSelectedWorks(allProjects) : [];
	// The archive marks — never hides — the works the band exhibits,
	// so the two layers agree on what "selected" means (Issue #1318).
	const selectedSlugs = new Set(selectedWorks.map((work) => work.slug));
	const facetCounts = allProjects.reduce(
		(acc, project) => {
			for (const facet of project.facets) acc[facet] += 1;
			return acc;
		},
		{ develop: 0, video: 0, design: 0, other: 0 } as Record<PortfolioFacet, number>,
	);

	const sectionsRef = useSpatialRevealSections<HTMLElement>(70);

	return (
		<>
			<SkipLink href="#portfolio-list" />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<main id="main" ref={sectionsRef}>
					<PortfolioHero
						projects={allProjects}
						selectedWorks={selectedWorks}
						facetCounts={facetCounts}
					/>
					<div className={posterWrapStyle}>
						<div className={controlsRowStyle}>
							<FacetFilter value={activeFacets} />
							<ViewSwitcher value={view} />
						</div>
					</div>
					{selectedWorks.length > 0 ? (
						<SpatialSection
							station={{ code: 'P.01', label: 'SELECTED', no: '/ SHORT LIST' }}
							className={css({ paddingBlock: { base: '14', lg: '16' } })}
						>
							<PageSection id="portfolio-selected" label="selected works">
								<SectionHeading
									id="portfolio-selected-heading"
									eyebrow="01 / Selected — the short list"
									title="まず、この作品たち。"
									titleEn="Selected works"
									description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
								/>
								<SelectedWorks works={selectedWorks} />
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.5, strip: 'wave' },
									{ until: 1, strip: 'idle' },
								]}
								width={115}
								height={125}
								className={css({
									left: { base: 'auto', lg: '8rem' },
									right: { base: '0.5rem', lg: 'auto' },
									top: '10rem',
								})}
							/>
						</SpatialSection>
					) : null}
					<SpatialSection
						station={{ code: 'P.02', label: 'LEDGER', no: '/ ALL №' }}
						className={css({ position: 'relative', paddingBlockEnd: '16' })}
					>
						<PageSection id="portfolio-list" label="projects">
							<div className={posterWrapStyle}>
								<PosterTag>02 / Ledger — every plate</PosterTag>
							</div>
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
										<p className={css(bodySansMd)}>
											別の facet を試すか、filter を外してください。
										</p>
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
								// Issue #1318 — the `all` catalogue is no longer a
								// uniform card grid (audit finding #2/#4: ~74 equal
								// cards was a ~40,000px mobile scroll marathon).
								// It renders as the archive layer: compact rows
								// filed under their primary facet, every published
								// work still server-rendered, band exhibits
								// marked `Selected`.
								<>
									<SectionHeading
										id="portfolio-archive-heading"
										eyebrow="Archive"
										title="作品アーカイブ"
										titleEn="Archive"
										description="公開している全作品を facet ごとにまとめた目録です。上の Selected works は厳選した展示、こちらは網羅のための索引です。"
									/>
									<PortfolioArchive projects={allProjects} selectedSlugs={selectedSlugs} />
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
						</PageSection>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'look' },
								{ until: 1, strip: 'peek' },
							]}
							width={110}
							height={119}
							className={css({ left: { base: '0.5rem', lg: '7rem' }, bottom: '8rem' })}
						/>
					</SpatialSection>
					{/* Issue #1318 — audit finding #7: the page used to dead-end
					    on the last archive row. Every public page closes on the
					    shared rhythm's CTA band (site-concept-2026 §5); for a
					    visitor who just browsed the works the honest next step
					    is the commission surface, not another list. Issue #1386
					    restages it as the poster's dark gallery room. */}
					<SpatialSection
						station={{ code: 'P.07', label: 'GALLERY', no: '/ EXIT', tone: 'inverse' }}
						className={css({ position: 'relative' })}
					>
						<PageSection
							labelledBy="portfolio-closing-heading"
							rhythm="closing"
							tone="inverse"
							separator
							name="commission"
						>
							<SectionHeading
								id="portfolio-closing-heading"
								eyebrow="Commission"
								title="制作の依頼"
								titleEn="Commission"
								description="Web 開発・アプリケーション開発・映像制作の依頼受付状況と、見積もりに必要な情報をまとめています。"
							>
								<Button as="a" href="/commission" variant="primary">
									<span lang="ja">Commission を見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
								</Button>
							</SectionHeading>
							<MeltySprite
								strip="wave"
								width={120}
								height={130}
								className={css({ right: { base: '1rem', lg: '10rem' }, top: '8rem' })}
							/>
							<OrbitLabel
								className={css({
									right: { base: 'auto', lg: '6rem' },
									top: '30rem',
									color: 'text.muted',
									left: { base: '1rem', lg: 'auto' },
								})}
							>
								the ledger never ends — it grows
							</OrbitLabel>
						</PageSection>
					</SpatialSection>
				</main>
			</SpatialStage>
		</>
	);
}
