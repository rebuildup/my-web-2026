import { css } from '../../../styled-system/css';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { bodySansMd, eyebrowSans, pageTitleFlush } from '../../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	SpatialPlate,
	SpatialRail,
	SpatialSection,
	SpatialStage,
	coverGrade,
	useSpatialRevealSections,
} from '../../editorial/spatial';
import type { PortfolioFacet, PortfolioListPage, PortfolioProject } from '../schema';
import { resolveSelectedWorks } from '../selected';
import { DEFAULT_PORTFOLIO_VIEW, type PortfolioView } from '../views';
import { DesignView } from './DesignView';
import { DevelopView } from './DevelopView';
import { PortfolioEmptyState } from './EmptyState';
import { FacetFilter } from './FacetFilter';
import { MediaPlaceholder } from './MediaPlaceholder';
import { PortfolioArchive } from './PortfolioArchive';
import { workMeta } from './SelectedWorks';
import { VideoView } from './VideoView';
import { ViewSwitcher } from './ViewSwitcher';

/**
 * FieldPortfolioList — `/portfolio` surface for Proposal B
 * (FIELD LEDGER, Issue #1266).
 *
 * Same loader contract and the same functional atoms as
 * `PortfolioList` (facet filter, view switcher, exhibition views,
 * pagination, empty states); the composition grammar is this
 * proposal's own: the catalogue is a field — a featured bleed of
 * selected works, then the № ledger archive grouped by facet, with
 * the spatial spine and a Melty traverse.
 */
export interface FieldPortfolioListProps {
	initialPage: PortfolioListPage;
	activeFacets: readonly PortfolioFacet[];
	queryFacets: readonly PortfolioFacet[];
	view?: PortfolioView;
	hasMore: boolean;
	busy: boolean;
	error: string | null;
	onLoadMore: () => void;
	extra: readonly PortfolioProject[];
}

const ghostStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '50%',
	left: '50%',
	transform: 'translate(-50%, -50%)',
	fontFamily: 'sans',
	fontWeight: '800',
	fontSize: 'clamp(96px, 22vw, 300px)',
	lineHeight: '1',
	letterSpacing: '-0.04em',
	color: 'text.default',
	opacity: '0.035',
	whiteSpace: 'nowrap',
	pointerEvents: 'none',
	userSelect: 'none',
});

function coverOf(project: PortfolioProject) {
	const media = project.media.find((m) => m.isCover) ?? project.media[0];
	if (!media?.url) return null;
	return {
		url: media.url,
		alt: media.alt || project.title,
		width: media.width,
		height: media.height,
	};
}

export function FieldPortfolioList({
	initialPage,
	activeFacets,
	queryFacets,
	view = DEFAULT_PORTFOLIO_VIEW,
	hasMore,
	busy,
	error,
	onLoadMore,
	extra,
}: FieldPortfolioListProps) {
	const allProjects: PortfolioProject[] = [...initialPage.projects, ...extra];
	const selectedWorks = view === 'all' ? resolveSelectedWorks(allProjects) : [];
	const selectedSlugs = new Set(selectedWorks.map((work) => work.slug));
	const featured = selectedWorks.slice(0, 3);
	const specimen = featured[0] ? coverOf(featured[0]) : null;

	const sectionsRef = useSpatialRevealSections<HTMLElement>(70);

	return (
		<>
			<SkipLink href="#portfolio-list" />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<main id="main" ref={sectionsRef}>
					{/* P.00 ARCHIVE — the catalogue field's entry. */}
					<SpatialSection
						station={{ code: 'P.00', label: 'ARCHIVE', no: `/ ${allProjects.length} RECORDS` }}
						className={css({ position: 'relative', overflow: 'clip' })}
					>
						<span className={ghostStyle} aria-hidden="true">
							ARCHIVE
						</span>
						<PageSection rhythm="hero" labelledBy="portfolio-heading" name="archive">
							<Container>
								<span className={css(eyebrowSans)}>Portfolio</span>
								<h1 id="portfolio-heading" className={css(pageTitleFlush)}>
									主要な制作物 / Selected projects
								</h1>
								{featured[0] && specimen ? (
									<a
										href={`/portfolio/${featured[0].slug}`}
										className={css({
											display: 'flex',
											alignItems: 'stretch',
											gap: '0',
											marginBlockStart: '4',
											maxWidth: '560px',
											padding: '3',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'border.subtle',
											borderBlockStartWidth: '3px',
											borderBlockStartColor: 'border.strong',
											background: 'bg.surface',
											textDecoration: 'none',
											color: 'inherit',
											_hover: { borderColor: 'border.strong' },
										})}
									>
										<img
											src={specimen.url}
											alt={specimen.alt}
											width={specimen.width ?? undefined}
											height={specimen.height ?? undefined}
											loading="eager"
											decoding="async"
											className={css({
												...coverGrade,
												display: 'block',
												width: '15rem',
												height: 'auto',
												aspectRatio: '4 / 3',
												objectFit: 'cover',
												flexShrink: '0',
											})}
										/>
										<span
											className={css({
												display: 'flex',
												flexDirection: 'column',
												justifyContent: 'center',
												gap: '1',
												paddingInlineStart: '4',
												minWidth: '0',
											})}
										>
											<span
												className={css({
													...eyebrowSans,
													display: 'block',
													margin: '0',
												})}
											>
												SPECIMEN №001 — FEATURED
											</span>
											<span
												className={css({
													display: 'block',
													marginBlockStart: '1',
													fontFamily: 'heading',
													fontSize: 'lg',
													fontWeight: '700',
													lineHeight: '1.3',
													color: 'text.default',
												})}
											>
												{featured[0].title}
											</span>
											{workMeta(featured[0]) ? (
												<span
													className={css({
														display: 'block',
														marginBlockStart: '1',
														fontFamily: 'mono',
														fontSize: 'xs',
														color: 'text.muted',
													})}
												>
													{workMeta(featured[0])}
												</span>
											) : null}
										</span>
									</a>
								) : null}
								<p
									className={css({
										margin: '6 0 0',
										fontFamily: 'sans',
										fontSize: 'md',
										color: 'text.muted',
										lineHeight: '1.6',
										maxWidth: '640px',
									})}
								>
									デザインから実装・公開まで一人で通した制作物を厳選し、技術選定・設計・成果・振り返りを第三者が
									URL を渡されただけで辿れるように整理しています。 facet で絞り込み、各 project
									の詳細ページから repository / release / 解説へ移動できます。
								</p>
								<div
									className={css({
										display: 'flex',
										flexDirection: 'column',
										gap: '6',
										marginBlockStart: '8',
									})}
								>
									<FacetFilter value={activeFacets} />
									<ViewSwitcher value={view} />
								</div>
							</Container>
						</PageSection>
					</SpatialSection>

					{view !== 'all' ? (
						<SpatialSection
							station={{ code: 'P.01', label: 'EXHIBITION', no: `/ ${view.toUpperCase()}` }}
							className={css({ position: 'relative' })}
						>
							{view === 'develop' ? <DevelopView projects={allProjects} /> : null}
							{view === 'video' ? <VideoView projects={allProjects} /> : null}
							{view === 'design' ? <DesignView projects={allProjects} /> : null}
							<MeltyActor
								schedule={[
									{ until: 0.5, strip: 'look' },
									{ until: 1, strip: 'idle' },
								]}
								className={css({ right: { base: '4%', lg: '8%' }, bottom: '6%' })}
							/>
						</SpatialSection>
					) : (
						<>
							{/* P.01 LEDGER — the № archive grouped by facet; the transect is read first, featured stations flagged after. */}
							<SpatialSection
								station={{
									code: 'P.01',
									label: 'LEDGER',
									no: `/ ${allProjects.length} RECORDS`,
									href: '#portfolio-list',
								}}
								ribbon={{ tone: 'field.code', overlap: '-120px', height: '200px' }}
								className={css({ position: 'relative' })}
							>
								<PageSection id="portfolio-list" label="projects" tone="sunken">
									<Container>
										<SectionHeading
											id="portfolio-ledger-heading"
											eyebrow="P.01 — Ledger"
											title="全記録の目録"
											titleEn="The archive ledger"
											description="facet ごとに通し番号で記録された全作品。選ばれた作品には印が付きます。"
										/>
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
										) : (
											<PortfolioArchive projects={allProjects} selectedSlugs={selectedSlugs} />
										)}
										{hasMore ? (
											<div
												className={css({
													marginBlockStart: '8',
													display: 'flex',
													flexDirection: 'column',
													gap: '3',
													alignItems: 'flex-start',
												})}
											>
												<Button type="button" onClick={onLoadMore} disabled={busy}>
													{busy ? '読み込み中…' : 'さらに読み込む / Load more'}
												</Button>
												{error ? (
													<p
														className={css({
															margin: '0',
															fontFamily: 'mono',
															fontSize: 'xs',
															color: 'text.muted',
														})}
														role="alert"
													>
														{error}
													</p>
												) : null}
											</div>
										) : null}
									</Container>
								</PageSection>
								<MeltyActor
									schedule={[
										{ until: 0.4, strip: 'run-right' },
										{ until: 0.8, strip: 'peek' },
										{ until: 1, strip: 'wave' },
									]}
									className={css({ left: { base: '4%', lg: '10%' }, bottom: '8%' })}
								/>
							</SpatialSection>
							{/* P.02 FEATURED — the priority stations, flagged after the full transect. */}
							{featured.length > 0 ? (
								<SpatialSection
									station={{
										code: 'P.02',
										label: 'FEATURED',
										no: `/ №001–${String(featured.length).padStart(3, '0')}`,
									}}
									ribbon={{ tone: 'field.design', overlap: '-120px', height: '200px' }}
									className={css({ position: 'relative' })}
								>
									<PageSection labelledBy="portfolio-featured-heading" tone="field.design">
										<Container>
											<SectionHeading
												id="portfolio-featured-heading"
												eyebrow="P.02 — Featured"
												title="選んだ作品"
												titleEn="Selected works"
												description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
											/>
											<div
												className={css({
													display: 'grid',
													gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
													gap: '6',
												})}
											>
												{featured.map((work, i) => {
													const cover = coverOf(work);
													return (
														<SpatialPlate
															key={work.slug}
															index={String(i + 1).padStart(3, '0')}
															title={work.title}
															meta={workMeta(work) ?? undefined}
															href={`/portfolio/${work.slug}`}
														>
															{cover ? (
																<img
																	src={cover.url}
																	alt={cover.alt}
																	width={cover.width ?? undefined}
																	height={cover.height ?? undefined}
																	loading="lazy"
																	decoding="async"
																	className={css({
																		...coverGrade,
																		display: 'block',
																		width: '100%',
																		height: 'auto',
																		aspectRatio: '4 / 3',
																		objectFit: 'cover',
																	})}
																/>
															) : (
																<MediaPlaceholder ratio="4 / 3" label="no media" />
															)}
														</SpatialPlate>
													);
												})}
											</div>
										</Container>
									</PageSection>
								</SpatialSection>
							) : null}
						</>
					)}
				</main>
			</SpatialStage>
		</>
	);
}
