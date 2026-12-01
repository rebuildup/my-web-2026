import { css } from '../../../styled-system/css';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Grid } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import {
	bodySansMd,
	eyebrowSans,
	focusRing,
	pageTitleFlush,
} from '../../editorial/primitives/shared-styles';
import { MeltyActor, SpatialReveal } from '../../editorial/spatial';
import { DidacticLabel, VenueRoom, type VenueRoomRef, VenueShell } from '../../editorial/venue';
import { coverGrade } from '../../editorial/venue/cover-grade';
import {
	PORTFOLIO_FACETS,
	type PortfolioFacet,
	type PortfolioListPage,
	type PortfolioProject,
} from '../schema';
import { resolveSelectedWorks } from '../selected';
import { DEFAULT_PORTFOLIO_VIEW, type PortfolioView } from '../views';
import { FACET_LABEL } from '../vocabulary';
import { DesignView } from './DesignView';
import { DevelopView } from './DevelopView';
import { PortfolioEmptyState } from './EmptyState';
import { FacetFilter } from './FacetFilter';
import { MediaPlaceholder } from './MediaPlaceholder';
import { workMeta } from './SelectedWorks';
import { VideoView } from './VideoView';
import { ViewSwitcher } from './ViewSwitcher';

/**
 * VenuePortfolioList — `/portfolio` surface for Proposal C
 * (THE VENUE, Issue #1266).
 *
 * The catalogue is a gallery floor: an entrance with the filter
 * desk, then one ROOM per facet — each with its own lighting and
 * shelf rhythm — where every work hangs as an exhibit with a
 * didactic label. Named exhibition views keep their own
 * presentations inside the same shell.
 */
export interface VenuePortfolioListProps {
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

const PLAN_ROOMS: readonly VenueRoomRef[] = [
	{ code: 'G.00', label: 'Entrance' },
	{ code: 'G.01', label: 'Develop' },
	{ code: 'G.02', label: 'Video' },
	{ code: 'G.03', label: 'Design' },
	{ code: 'G.04', label: 'Other' },
];

const ROOM_TONES: Record<PortfolioFacet, 'field.code' | 'inverse' | 'raised' | 'sunken'> = {
	develop: 'field.code',
	video: 'inverse',
	design: 'raised',
	other: 'sunken',
};

const ROOM_CODES: Record<PortfolioFacet, string> = {
	develop: 'G.01',
	video: 'G.02',
	design: 'G.03',
	other: 'G.04',
};

const plaqueStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.22em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const exhibitStyle = /*#__PURE__*/ css({
	display: 'block',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	padding: '3',
	textDecoration: 'none',
	color: 'inherit',
	position: 'relative',
	_focusVisible: focusRing,
	_hover: { transform: 'translateY(-3px)' },
	transition: 'transform 180ms ease',
});

const vitrineStyle = /*#__PURE__*/ css({
	backgroundColor: 'bg.canvas',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	padding: '2',
	display: 'block',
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

function primaryFacet(project: PortfolioProject): PortfolioFacet {
	return project.facets[0] ?? 'other';
}

function Exhibit({ project, index }: { project: PortfolioProject; index: number }) {
	const cover = coverOf(project);
	return (
		<a href={`/portfolio/${project.slug}`} className={exhibitStyle}>
			{cover ? (
				<span className={vitrineStyle}>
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
				</span>
			) : (
				<div className={vitrineStyle}>
					<MediaPlaceholder ratio="4 / 3" label="no media" />
				</div>
			)}
			<DidacticLabel
				title={project.title}
				meta={workMeta(project)}
				index={`№${String(index).padStart(3, '0')}`}
			/>
		</a>
	);
}

export function VenuePortfolioList({
	initialPage,
	activeFacets,
	queryFacets,
	view = DEFAULT_PORTFOLIO_VIEW,
	hasMore,
	busy,
	error,
	onLoadMore,
	extra,
}: VenuePortfolioListProps) {
	const allProjects: PortfolioProject[] = [...initialPage.projects, ...extra];
	const groups = PORTFOLIO_FACETS.map((facet) => ({
		facet,
		projects: allProjects.filter((p) => primaryFacet(p) === facet),
	})).filter((g) => g.projects.length > 0);
	// Continuous exhibit numbering across rooms, in plan order.
	const numbers = new Map<string, number>();
	let next = 1;
	for (const group of groups) for (const p of group.projects) numbers.set(p.slug, next++);
	const featured = view === 'all' ? resolveSelectedWorks(allProjects).slice(0, 1) : [];
	const featuredCover = featured[0] ? coverOf(featured[0]) : null;

	return (
		<>
			<SkipLink href="#portfolio-list" />
			<VenueShell rooms={PLAN_ROOMS} planLabel="Gallery plan">
				<main id="main">
					{/* G.00 ENTRANCE — the gallery lobby with the filter desk. */}
					<VenueRoom
						code="G.00"
						label="Entrance"
						no={`/ ${allProjects.length} EXHIBITS`}
						className={css({ position: 'relative', overflow: 'clip' })}
					>
						<span
							className={css({
								position: 'absolute',
								top: '50%',
								left: '50%',
								transform: 'translate(-50%, -50%)',
								fontFamily: 'sans',
								fontWeight: '800',
								fontSize: 'clamp(80px, 16vw, 240px)',
								lineHeight: '1',
								letterSpacing: '-0.04em',
								color: 'text.default',
								opacity: '0.035',
								whiteSpace: 'nowrap',
								pointerEvents: 'none',
								userSelect: 'none',
							})}
							aria-hidden="true"
						>
							GALLERY
						</span>
						<PageSection rhythm="hero" labelledBy="portfolio-heading" name="entrance">
							<Container>
								<span className={css(eyebrowSans)}>Portfolio</span>
								<h1 id="portfolio-heading" className={css(pageTitleFlush)}>
									主要な制作物 / Selected projects
								</h1>
								{featured[0] && featuredCover ? (
									<a
										href={`/portfolio/${featured[0].slug}`}
										className={css({
											display: 'flex',
											alignItems: 'stretch',
											gap: '0',
											marginBlockStart: '5',
											maxWidth: '560px',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'border.subtle',
											background: 'bg.surface',
											textDecoration: 'none',
											color: 'inherit',
										})}
									>
										<img
											src={featuredCover.url}
											alt={featuredCover.alt}
											width={featuredCover.width ?? undefined}
											height={featuredCover.height ?? undefined}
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
												padding: '3',
												minWidth: '0',
											})}
										>
											<span
												className={css({
													display: 'block',
													fontFamily: 'mono',
													fontSize: '2xs',
													letterSpacing: '0.14em',
													color: 'text.muted',
													textTransform: 'uppercase',
												})}
											>
												FEATURED — SPECIMEN 01
											</span>
											<span
												className={css({
													display: 'block',
													marginBlockStart: '1',
													fontFamily: 'heading',
													fontSize: 'md',
													fontWeight: '700',
													lineHeight: '1.35',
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
									デザインから実装・公開まで一人で通した制作物を、部屋ごとに展示しています。 facet
									で絞り込み、各 project の詳細ページから repository / release /
									解説へ移動できます。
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
					</VenueRoom>

					{view !== 'all' ? (
						<VenueRoom
							code="G.05"
							label="Exhibition"
							no={`/ ${view.toUpperCase()}`}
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
						</VenueRoom>
					) : (
						<>
							{groups.map((group) => (
								<VenueRoom
									key={group.facet}
									code={ROOM_CODES[group.facet]}
									label={FACET_LABEL[group.facet]}
									no={`/ ${group.projects.length} WORK${group.projects.length === 1 ? '' : 'S'}`}
									className={css({ position: 'relative' })}
								>
									<PageSection
										labelledBy={`venue-room-${group.facet}`}
										tone={ROOM_TONES[group.facet]}
									>
										<Container>
											<SectionHeading
												id={`venue-room-${group.facet}`}
												eyebrow={ROOM_CODES[group.facet]}
												title={FACET_LABEL[group.facet]}
												titleEn={`${group.projects.length} works`}
												description="この部屋の展示棚。各作品の脇に学芸員ラベルがあります。"
											/>
											{allProjects.length === 0 ? null : (
												<Grid columns={4} gap="6">
													{group.projects.map((project) => (
														<SpatialReveal key={project.slug}>
															<Exhibit project={project} index={numbers.get(project.slug) ?? 0} />
														</SpatialReveal>
													))}
												</Grid>
											)}
										</Container>
									</PageSection>
								</VenueRoom>
							))}
							{allProjects.length === 0 ? (
								<VenueRoom code="G.09" label="Empty" className={css({ position: 'relative' })}>
									<PageSection id="portfolio-list" label="projects">
										<Container>
											{queryFacets.length > 0 ? (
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
											)}
										</Container>
									</PageSection>
								</VenueRoom>
							) : null}
							{hasMore ? (
								<VenueRoom code="G.09" label="Archive" className={css({ position: 'relative' })}>
									<PageSection>
										<Container>
											<div
												className={css({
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
										</Container>
									</PageSection>
								</VenueRoom>
							) : null}
							<MeltyActor
								schedule={[
									{ until: 0.4, strip: 'run-right' },
									{ until: 0.8, strip: 'peek' },
									{ until: 1, strip: 'wave' },
								]}
								className={css({ left: { base: '4%', lg: '10%' }, bottom: '8%' })}
							/>
						</>
					)}
				</main>
			</VenueShell>
		</>
	);
}
