import { type ReactNode, useRef } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/pet';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Grid } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { focusRing } from '../../editorial/primitives/shared-styles';
import { type SectionTone, toneRebinds } from '../../editorial/primitives/tone-styles';
import {
	GrainOverlay,
	MeltyActor,
	PosterRing,
	PosterSun,
	SpatialPlate,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
	TransectGauge,
	coverGrade,
	useSpatialScrub,
} from '../../editorial/spatial';
import { useMediaQuery } from '../../editorial/use-media-query';
import type { HomeCounterData } from '../access/load';
import { CounterTile } from '../access/tiles';
import { GitHubActivityCard } from '../activity/GitHubActivityCard';
import type { HomeGitHubActivity } from '../activity/contract';
import {
	AdPortfolioNative,
	AdPortfolioProduct,
	AdToolLinkCard,
	AdToolNative,
	AdToolProduct,
	AdTopBanner,
	type HomeAdProject,
} from '../ads/placements';
import { CurrentProjects } from '../current/CurrentProjects';
import type { CurrentProjectRecord } from '../current/types';
import { DataSourceBadge } from '../data-source-badge';
import { ExploreSection } from '../explore/ExploreSection';
import { Footer } from '../footer';
import type { HomeLocale } from '../format';
import { SiteMark } from '../mark';
import { PresenceCard } from '../presence/PresenceCard';
import type { DiscordPresenceCard } from '../presence/types';
import type { PrivacyNoticeData } from '../privacy/load';
import type { HomeReactionsData } from '../reactions/load';
import { ReactionsWidget } from '../reactions/widget';
import type { DataSourceDescriptor } from '../status/data-source';
import type { SystemService, SystemServiceStatus } from '../status/health';
import type { KnownIncident } from '../status/incidents';
import { StatusTiles } from '../status/tiles';

/**
 * FieldHome — Proposal B (FIELD LEDGER) home surface, Issue #1266.
 *
 * The site is a work field in the dark: facet-coloured fields bleed
 * across section boundaries, every exhibit hangs as a №-led plate,
 * numbers read as HUD instruments, and Melty traverses the field as
 * its resident guide. Chrome is the shared spatial spine (`S.xx`
 * stations on the left rail) — the same grammar Proposal A uses, but
 * the ground, the bleed direction and the instrument/ledger
 * vocabulary are this proposal's own.
 *
 * Function parity with `HomePage` is deliberate: the same loader
 * data feeds the same widgets (status tiles, reactions, counter,
 * ads, privacy notice). Only the composition grammar differs.
 */

/** One exhibit on the field wall — the route maps portfolio rows. */
export interface FieldWork {
	readonly slug: string;
	readonly title: string;
	/** Provenance line, e.g. `2025 — Video production` (`workMeta`). */
	readonly meta: string | null;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth?: number | undefined;
	readonly coverHeight?: number | undefined;
}

export interface FieldHomeData {
	readonly services: readonly SystemService[];
	readonly statuses: readonly SystemServiceStatus[];
	readonly observedAt: string;
	readonly incidents?: readonly KnownIncident[];
	readonly reactions: HomeReactionsData;
	readonly counter: HomeCounterData;
	readonly projects?: readonly CurrentProjectRecord[];
	readonly dataSource?: DataSourceDescriptor;
	readonly adProjects?: readonly HomeAdProject[];
	readonly githubActivity?: HomeGitHubActivity | null;
	readonly discordPresence?: DiscordPresenceCard;
	readonly privacyNotice?: PrivacyNoticeData;
}

export interface FieldHomeProps {
	data: FieldHomeData;
	/** Works wall exhibits, route-mapped (selected works first). */
	works: readonly FieldWork[];
	/** Curated band node — same `SelectedWorks` the index renders. */
	selectedWorksBand?: ReactNode;
	locale?: HomeLocale;
	timeZone?: string;
}

const ghostStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '50%',
	left: '50%',
	transform: 'translate(-50%, -50%)',
	fontFamily: 'sans',
	fontWeight: '800',
	fontSize: 'clamp(96px, 22vw, 320px)',
	lineHeight: '1',
	letterSpacing: '-0.04em',
	color: 'text.default',
	opacity: '0.05',
	whiteSpace: 'nowrap',
	pointerEvents: 'none',
	userSelect: 'none',
});

const verticalTitleStyle = /*#__PURE__*/ css({
	writingMode: 'vertical-rl',
	fontFamily: 'sans',
	fontWeight: '800',
	fontSize: 'clamp(30px, 4vw, 56px)',
	lineHeight: '1.05',
	letterSpacing: '-0.02em',
	color: 'text.default',
	margin: '0',
	// The inscription wraps into a second column (vertical-rl flows
	// right-to-left) instead of running past the fold — the whole
	// motto stays inside the first viewport.
	maxHeight: '26rem',
});

const hudCellStyle = /*#__PURE__*/ css({
	padding: '5',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	position: 'relative',
});

const hudValueStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '3xl',
	fontWeight: '700',
	letterSpacing: '-0.02em',
	color: 'text.default',
	lineHeight: '1',
});

const hudLabelStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.22em',
	textTransform: 'uppercase',
	color: 'text.muted',
	marginBlockStart: '2',
});

const gateStyle = /*#__PURE__*/ css({
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'flex-end',
	padding: '5',
	minHeight: '180px',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	color: 'inherit',
	textDecoration: 'none',
	position: 'relative',
	overflow: 'hidden',
	_focusVisible: focusRing,
	_hover: { transform: 'translateY(-2px)' },
	transition: 'transform 160ms ease',
});

const gateTagStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.24em',
	opacity: '0.7',
});

const gateTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'sans',
	fontWeight: '700',
	fontSize: 'xl',
	color: 'text.default',
	marginBlockStart: '2',
});

const WALL_ASPECTS = ['4 / 3', '1 / 1', '3 / 4', '16 / 10'] as const;

const wallPlateStyle = /*#__PURE__*/ css({
	transition: 'transform 200ms ease',
	_hover: { transform: 'translateY(-4px) rotate(0deg) !important' },
});

/** Ledger row under the wall — mono index voice for every exhibit. */
function LedgerRow({ work, index }: { work: FieldWork; index: number }) {
	return (
		<li
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '4',
				paddingBlock: '2',
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
				fontFamily: 'mono',
				fontSize: 'xs',
			})}
		>
			<span className={css({ color: 'accent.field.code', minWidth: '3.5em' })}>
				№{String(index + 1).padStart(3, '0')}
			</span>
			<a
				href={`/portfolio/${work.slug}`}
				className={css({
					color: 'text.default',
					textDecoration: 'none',
					flex: '1',
					_focusVisible: focusRing,
					_hover: { textDecoration: 'underline' },
				})}
			>
				{work.title}
			</a>
			<span className={css({ color: 'text.muted' })}>{work.meta}</span>
		</li>
	);
}

/**
 * Scroll parallax for the field's print decorations — a pure
 * transform driven by the stage bus, reversible by construction.
 */
function useFieldParallax(distancePx: number) {
	const ref = useRef<HTMLDivElement | null>(null);
	useSpatialScrub(ref, (progress) => {
		const el = ref.current;
		if (el) el.style.transform = `translateY(${(progress - 0.5) * distancePx}px)`;
	});
	return ref;
}

/**
 * FieldDrift — a scroll-scrubbed depth layer for the specimen
 * field (Issue #1266 round 4). Specimens sit at different ranges:
 * nearer plates travel farther against the scroll, so the wall
 * reads as surveyed terrain with relief, not a flat grid. The
 * resting transform is the mid-scroll composition; reduced
 * motion keeps it and never registers the subscriber.
 */
function FieldDrift({
	distancePx,
	baseTransform = '',
	className,
	children,
}: {
	distancePx: number;
	baseTransform?: string;
	className?: string;
	children?: ReactNode;
}) {
	const ref = useRef<HTMLDivElement | null>(null);
	useSpatialScrub(ref, (progress) => {
		const el = ref.current;
		if (el) el.style.transform = `${baseTransform} translateY(${(progress - 0.5) * distancePx}px)`;
	});
	return (
		<div ref={ref} className={className} style={{ transform: baseTransform || undefined }}>
			{children}
		</div>
	);
}

export function FieldHome({ data, works, selectedWorksBand, locale, timeZone }: FieldHomeProps) {
	const isDesktop = useMediaQuery('(width >= 1024px)');
	const heroWorks = works.slice(0, 3);
	const decoRef = useFieldParallax(-60);
	const pageRef = useRef<HTMLDivElement | null>(null);
	const wallWorks = works.slice(0, 8);
	const tickerItems = works.slice(0, 12).map((w) => w.title);

	return (
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<TransectGauge pageRef={pageRef} />
				<div ref={pageRef} className={css({ position: 'relative' })}>
					{/* Masthead — field chrome, not a poster bar. */}
					<header
						className={css({
							paddingBlock: '4',
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
						})}
					>
						<Container>
							<div
								className={css({
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: '4',
								})}
							>
								<a
									href="/"
									className={css({
										fontFamily: 'mono',
										fontSize: 'lg',
										fontWeight: '700',
										letterSpacing: '0.08em',
										color: 'text.default',
										textDecoration: 'none',
										_focusVisible: focusRing,
									})}
								>
									rebuildup
								</a>
								<nav aria-label="Site">
									<ul
										className={css({
											display: 'flex',
											gap: { base: '3', lg: '5' },
											listStyle: 'none',
											margin: '0',
											padding: '0',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.14em',
											textTransform: 'uppercase',
										})}
									>
										{[
											{ href: '/portfolio', label: 'Works' },
											{ href: '/tools', label: 'Tools' },
											{ href: '/now', label: 'Now' },
											{ href: '/about', label: 'About' },
											{ href: '/contact', label: 'Contact' },
										].map((item) => (
											<li key={item.href}>
												<a
													href={item.href}
													className={css({
														color: 'text.muted',
														textDecoration: 'none',
														_hover: { color: 'text.default' },
														_focusVisible: focusRing,
													})}
												>
													{item.label}
												</a>
											</li>
										))}
									</ul>
								</nav>
							</div>
						</Container>
					</header>

					<main id="main">
						{/* S.00 FIELD — the work field itself: sun mark, vertical
					    title, hero plates, specimen ticker, Melty resident. */}
						<SpatialSection
							station={{ code: 'S.00', label: 'FIELD', no: '/ ENTRY' }}
							className={css({ position: 'relative', overflow: 'clip' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								FIELD
							</span>
							<div ref={decoRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
								<PosterSun
									className={css({ position: 'absolute', right: '-8%', top: '8%', opacity: 0.2 })}
								/>
								<PosterRing className={css({ position: 'absolute', right: '4%', top: '30%' })} />
							</div>
							<PageSection rhythm="hero" labelledBy="field-hero-title" name="field">
								<Container>
									<div
										className={css({
											display: 'grid',
											gridTemplateColumns: { base: '1fr', lg: 'auto 1fr' },
											gap: { base: '8', lg: '12' },
											alignItems: 'start',
										})}
									>
										<div className={css({ display: 'flex', gap: '6', alignItems: 'flex-start' })}>
											{/* Issue #287 — the page's single h1 names the
											    site identity (the mark + sr-only name); the
											    vertical inscription is the field's motto,
											    kept as display copy beside it. */}
											<h1 id="field-hero-title" className={css({ margin: '0' })}>
												<SiteMark
													className={css({ width: '72px', height: '72px', flexShrink: 0 })}
												/>
												<span className={css({ srOnly: true })}>my-web-2026</span>
											</h1>
											<p className={verticalTitleStyle}>証拠は、この場のどこかにある。</p>
										</div>
										<div>
											<p
												className={css({
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.2em',
													textTransform: 'uppercase',
													color: 'accent.field.code',
													marginBlockEnd: '4',
												})}
											>
												rebuildup — works / tools / now
											</p>
											<p
												className={css({
													fontFamily: 'sans',
													fontSize: { base: 'lg', lg: 'xl' },
													lineHeight: '1.8',
													color: 'text.default',
													maxWidth: '34em',
													margin: '0',
												})}
											>
												ソフトウェアを作りながら、映像やデザインも作る developer /
												&nbsp;creator。この場には制作物・道具・稼働状態の証拠が置かれています——探してみてください。
											</p>
											{/* Issue #500 — the hero keeps the one-click
											    contract: About and the works index are
											    reachable from the entry viewport as
											    field tags, not poster buttons. */}
											<div
												className={css({
													display: 'flex',
													gap: '3',
													marginBlockStart: '6',
													flexWrap: 'wrap',
												})}
											>
												{[
													{ href: '/about', label: 'About me' },
													{ href: '/portfolio', label: 'Works index' },
												].map((door) => (
													<a
														key={door.href}
														href={door.href}
														className={css({
															fontFamily: 'mono',
															fontSize: 'xs',
															letterSpacing: '0.14em',
															textTransform: 'uppercase',
															color: door.href === '/portfolio' ? 'text.inverse' : 'text.default',
															display: 'inline-flex',
															alignItems: 'center',
															gap: '1',
															padding: door.href === '/portfolio' ? '3 5' : '2 3',
															borderWidth: '1px',
															borderStyle: 'solid',
															borderColor: 'border.strong',
															backgroundColor:
																door.href === '/portfolio' ? 'bg.inverse' : undefined,
															textDecoration: 'none',
															_focusVisible: focusRing,
															_hover: {
																background:
																	door.href === '/portfolio' ? 'accent.field.code' : 'bg.inverse',
																color: 'text.inverse',
															},
														})}
													>
														{door.label}
														<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
													</a>
												))}
											</div>
											{heroWorks.length > 0 ? (
												/* The marked specimen — the field's first
												   exhibit at survey scale, not a thumbnail
												   strip (Issue #1266 round 4). One plate,
												   corner registration ticks, depth tag. */
												<div className={css({ marginBlockStart: '8' })}>
													<FieldDrift distancePx={-60}>
														<a
															key={heroWorks[0].slug}
															href={`/portfolio/${heroWorks[0].slug}`}
															className={css({
																display: 'block',
																position: 'relative',
																textDecoration: 'none',
																color: 'inherit',
																borderWidth: '1px',
																borderStyle: 'solid',
																borderColor: 'border.strong',
																backgroundColor: 'bg.surface',
																padding: '3',
																_focusVisible: focusRing,
															})}
														>
															<img
																src={heroWorks[0].coverUrl}
																alt={heroWorks[0].coverAlt}
																width={heroWorks[0].coverWidth}
																height={heroWorks[0].coverHeight}
																loading="eager"
																decoding="async"
																className={css({
																	...coverGrade,
																	display: 'block',
																	width: '100%',
																	aspectRatio: '2 / 1',
																	objectFit: 'cover',
																})}
															/>
															<span
																className={css({
																	position: 'absolute',
																	top: '5',
																	insetInlineStart: '5',
																	fontFamily: 'mono',
																	fontSize: '2xs',
																	letterSpacing: '0.2em',
																	color: 'accent.field.code',
																	backgroundColor: 'bg.canvas',
																	padding: '1 2',
																})}
															>
																SPECIMEN №001 — MARKED
															</span>
															<span
																className={css({
																	position: 'absolute',
																	bottom: '5',
																	insetInlineEnd: '5',
																	display: 'flex',
																	gap: '3',
																})}
															>
																{['↖', '↗', '↙', '↘'].map((m) => (
																	<span
																		key={m}
																		aria-hidden="true"
																		className={css({
																			fontFamily: 'mono',
																			fontSize: 'sm',
																			color: 'text.muted',
																		})}
																	>
																		{m}
																	</span>
																))}
															</span>
															<span
																className={css({
																	display: 'flex',
																	justifyContent: 'space-between',
																	alignItems: 'baseline',
																	padding: '3 4 0',
																	fontFamily: 'mono',
																	fontSize: 'xs',
																})}
															>
																<span className={css({ fontWeight: '700', color: 'text.default' })}>
																	{heroWorks[0].title}
																</span>
																<span className={css({ color: 'text.muted' })}>
																	{heroWorks[0].meta}
																</span>
															</span>
														</a>
													</FieldDrift>
												</div>
											) : null}
										</div>
									</div>
								</Container>
							</PageSection>
							{tickerItems.length > 0 ? (
								<SpatialTicker items={tickerItems} label="on the field" />
							) : null}
							<MeltyActor
								schedule={[
									{ until: 0.15, strip: 'look' },
									{ until: 0.45, strip: 'run-right' },
									{ until: 0.7, strip: 'wave' },
									{ until: 1, strip: 'peek' },
								]}
								className={css({
									left: { base: '4%', lg: '12%' },
									bottom: '12%',
								})}
							/>
						</SpatialSection>

						{/* S.01 EVIDENCE — the works wall: scattered plates + ledger. */}
						<SpatialSection
							station={{
								code: 'S.01',
								label: 'EVIDENCE',
								no: `/ №001–${String(wallWorks.length).padStart(3, '0')}`,
							}}
							ribbon={{ tone: 'field.code', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								WORKS
							</span>
							<PageSection labelledBy="field-evidence-heading" name="works" id="works">
								<Container>
									<SectionHeading
										id="field-evidence-heading"
										eyebrow="S.01 — Evidence"
										title="置かれた証拠"
										titleEn="Works on the field"
										description="デザインから実装まで一人で通した制作物。場のあちこちに № 付きで置かれています。"
									/>
									{wallWorks.length > 0 ? (
										<Grid columns={4} gap="6">
											{wallWorks.map((work, i) => (
												<SpatialReveal key={work.slug}>
													<FieldDrift
														distancePx={((i % 4) - 1.5) * 36}
														baseTransform={`rotate(${((i % 3) - 1) * 1.2}deg)`}
													>
														<SpatialPlate
															index={String(i + 1).padStart(3, '0')}
															title={work.title}
															meta={work.meta ?? undefined}
															href={`/portfolio/${work.slug}`}
															className={wallPlateStyle}
														>
															<img
																src={work.coverUrl}
																alt={work.coverAlt}
																width={work.coverWidth}
																height={work.coverHeight}
																loading="lazy"
																decoding="async"
																style={{ aspectRatio: WALL_ASPECTS[i % WALL_ASPECTS.length] }}
																className={css({
																	...coverGrade,
																	display: 'block',
																	width: '100%',
																	height: 'auto',
																	objectFit: 'cover',
																})}
															/>
														</SpatialPlate>
													</FieldDrift>
												</SpatialReveal>
											))}
										</Grid>
									) : null}
									{wallWorks.length > 0 ? (
										<ul
											className={css({
												listStyle: 'none',
												margin: '8 0 0',
												padding: '0',
												maxWidth: '52em',
											})}
										>
											{wallWorks.map((work, i) => (
												<LedgerRow key={work.slug} work={work} index={i} />
											))}
										</ul>
									) : null}
									{selectedWorksBand ? (
										<div className={css({ marginBlockStart: '10' })}>{selectedWorksBand}</div>
									) : null}
									<div className={css({ marginBlockStart: '6' })}>
										<a
											href="/portfolio"
											className={css({
												fontFamily: 'mono',
												fontSize: 'sm',
												color: 'text.default',
												display: 'inline-flex',
												alignItems: 'center',
												gap: '1',
												textDecoration: 'none',
												_hover: { textDecoration: 'underline' },
												_focusVisible: focusRing,
											})}
										>
											全作品の目録へ
											<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
										</a>
									</div>
								</Container>
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.3, strip: 'idle' },
									{ until: 0.6, strip: 'run-left', flip: true },
									{ until: 1, strip: 'wave' },
								]}
								className={css({ right: { base: '5%', lg: '10%' }, bottom: '10%' })}
							/>
						</SpatialSection>

						{/* S.02 NOW — cyan field hosts the instrument panel. */}
						<SpatialSection
							station={{ code: 'S.02', label: 'NOW', no: '/ LIVE' }}
							ribbon={{ tone: 'field.writing', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								NOW
							</span>
							<PageSection labelledBy="field-now-heading" name="now" id="now" tone="field.code">
								<Container>
									<SectionHeading
										id="field-now-heading"
										eyebrow="S.02 — Now"
										title="いま動いているもの"
										titleEn="Live instruments"
										description="この場の計器。作品数・進行中の制作・ページビューをそのまま表示します。"
									/>
									<Grid columns={4} gap="4">
										<div className={hudCellStyle}>
											<div className={hudValueStyle}>{wallWorks.length}</div>
											<div className={hudLabelStyle}>Works on field</div>
										</div>
										<div className={hudCellStyle}>
											<div className={hudValueStyle}>{data.projects?.length ?? 0}</div>
											<div className={hudLabelStyle}>In progress</div>
										</div>
										<div className={hudCellStyle}>
											<div className={hudValueStyle}>{data.counter.count.toLocaleString()}</div>
											<div className={hudLabelStyle}>Page views</div>
										</div>
										<div className={hudCellStyle}>
											<div className={hudValueStyle}>24/7</div>
											<div className={hudLabelStyle}>Field uptime</div>
										</div>
									</Grid>
									{data.projects && data.projects.length > 0 ? (
										<div className={css({ marginBlockStart: '8' })}>
											<CurrentProjects
												projects={data.projects}
												today={data.observedAt.slice(0, 10)}
												limit={4}
												seeAllHref="/now"
											/>
										</div>
									) : null}
								</Container>
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.4, strip: 'dash-turn' },
									{ until: 0.75, strip: 'run-right' },
									{ until: 1, strip: 'celebrate' },
								]}
								className={css({ left: { base: '6%', lg: '14%' }, top: '18%' })}
							/>
						</SpatialSection>

						{/* ad slot: in-feed link card */}
						<Container>
							<div className={css({ marginBlock: '10' })}>
								<AdToolLinkCard />
							</div>
						</Container>

						{/* S.03 EXPLORE — facet gates: four doors of different heights. */}
						<SpatialSection
							station={{ code: 'S.03', label: 'GATES', no: '/ FACETS' }}
							ribbon={{ tone: 'field.design', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								GATES
							</span>
							<PageSection labelledBy="field-gates-heading" name="gates" id="gates">
								<Container>
									<SectionHeading
										id="field-gates-heading"
										eyebrow="S.03 — Explore"
										title="場の扉"
										titleEn="Facet gates"
										description="分類ごとの入口。高さの違う4枚の gate がそれぞれの棚へ続きます。"
									/>
									<Grid columns={4} gap="4">
										{[
											{
												href: '/portfolio',
												tone: 'field.design' as SectionTone,
												code: 'G.01',
												title: 'Works',
												sub: '制作物の目録',
											},
											{
												href: '/tools',
												tone: 'field.code' as SectionTone,
												code: 'G.02',
												title: 'Tools',
												sub: '自作ツール棚',
											},
											{
												href: '/now',
												tone: 'field.writing' as SectionTone,
												code: 'G.03',
												title: 'Now',
												sub: 'いまの制作',
											},
											{
												href: '/about',
												tone: 'field.tool' as SectionTone,
												code: 'G.04',
												title: 'About',
												sub: '制作者について',
											},
										].map((gate, i) => (
											<a
												key={gate.href}
												href={gate.href}
												className={cx(
													gateStyle,
													css({ minHeight: `${150 + ((i * 37) % 3) * 40}px` }),
												)}
												style={toneRebinds(gate.tone)}
											>
												<span
													className={css({
														position: 'absolute',
														inset: '0',
														backgroundColor:
															gate.tone === 'field.design'
																? 'var(--colors-accent-field-design)'
																: gate.tone === 'field.code'
																	? 'var(--colors-accent-field-code)'
																	: gate.tone === 'field.writing'
																		? 'var(--colors-accent-field-writing)'
																		: 'var(--colors-bg-subtle)',
														opacity: '0.85',
													})}
													aria-hidden="true"
												/>
												<span
													className={css({
														position: 'relative',
														display: 'flex',
														flexDirection: 'column',
														height: '100%',
														justifyContent: 'flex-end',
													})}
												>
													<span className={gateTagStyle}>{gate.code}</span>
													<span className={gateTitleStyle}>{gate.title}</span>
													<span
														className={css({
															fontFamily: 'mono',
															fontSize: '2xs',
															color: 'text.muted',
															marginBlockStart: '1',
														})}
													>
														{gate.sub}
													</span>
												</span>
											</a>
										))}
									</Grid>
									<div className={css({ marginBlockStart: '8' })}>
										<ExploreSection today={data.observedAt.slice(0, 10)} />
									</div>
								</Container>
							</PageSection>
						</SpatialSection>

						{data.dataSource ? (
							<Container>
								<DataSourceBadge source={data.dataSource} />
							</Container>
						) : null}
						<Container>
							<div className={css({ paddingBlock: '4' })}>
								<AdTopBanner />
							</div>
						</Container>

						{/* S.04 STATUS — instruments on a sunken field. */}
						<SpatialSection
							station={{ code: 'S.04', label: 'STATUS', no: '/ TELEMETRY' }}
							ribbon={{ tone: 'field.tool', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								STATUS
							</span>
							<PageSection
								labelledBy="field-status-heading"
								tone="sunken"
								id="status"
								name="status"
							>
								<Container>
									<SectionHeading
										id="field-status-heading"
										eyebrow="S.04 — Status"
										title="場の稼働状態"
										titleEn="Field telemetry"
										description="binding の到達性、ページビュー、訪問者の反応を計器で表示します。"
									/>
									<StatusTiles
										chrome="body"
										services={data.services}
										statuses={data.statuses}
										observedAt={data.observedAt}
										incidents={data.incidents}
										locale={locale}
										timeZone={timeZone}
									/>
									<Grid columns={2} gap="10" className={css({ marginBlockStart: '10' })}>
										<div>
											<h3
												className={css({
													fontFamily: 'sans',
													fontSize: 'lg',
													fontWeight: '700',
													color: 'text.default',
													margin: '0 0 4',
												})}
											>
												みんなの反応 / Reactions
											</h3>
											<ReactionsWidget data={data.reactions} />
										</div>
										<div>
											<h3
												className={css({
													fontFamily: 'sans',
													fontSize: 'lg',
													fontWeight: '700',
													color: 'text.default',
													margin: '0 0 4',
												})}
											>
												ページビュー / Page views
											</h3>
											<CounterTile data={data.counter} locale={locale} />
										</div>
									</Grid>
									{isDesktop ? (
										<Grid columns={2} gap="10" className={css({ marginBlockStart: '10' })}>
											<div>
												<h3
													className={css({
														fontFamily: 'sans',
														fontSize: 'lg',
														fontWeight: '700',
														color: 'text.default',
														margin: '0 0 4',
													})}
												>
													GitHub の活動 / GitHub activity
												</h3>
												<GitHubActivityCard activity={data.githubActivity ?? null} />
											</div>
											<div>
												{data.discordPresence ? (
													<PresenceCard
														card={data.discordPresence}
														locale={locale}
														timeZone={timeZone}
														chrome="body"
														headingId="discord-presence-card-heading"
													/>
												) : null}
											</div>
										</Grid>
									) : null}
								</Container>
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.5, strip: 'hover' },
									{ until: 1, strip: 'idle' },
								]}
								className={css({ right: { base: '4%', lg: '8%' }, bottom: '8%' })}
							/>
						</SpatialSection>

						{/* ad slot: sponsored pair */}
						<PageSection labelledBy="field-sponsored-heading" tone="sunken" name="sponsored">
							<h2 id="field-sponsored-heading" className={css({ srOnly: true })}>
								Sponsored
							</h2>
							<Container>
								<Grid columns={2} gap="6" className={css({ paddingBlock: '10' })}>
									<div>
										{data.adProjects?.[0] ? (
											<AdPortfolioNative project={data.adProjects[0]} />
										) : (
											<AdToolNative />
										)}
									</div>
									<div>
										{data.adProjects?.[1] ? (
											<AdPortfolioProduct project={data.adProjects[1]} />
										) : (
											<AdToolProduct />
										)}
									</div>
								</Grid>
							</Container>
						</PageSection>

						{/* S.05 CONTACT — closing sky field. */}
						<SpatialSection
							station={{ code: 'S.05', label: 'CONTACT', no: '/ EXIT' }}
							ribbon={{ tone: 'inverse', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative', overflow: 'clip' })}
						>
							<span className={ghostStyle} aria-hidden="true">
								CONTACT
							</span>
							<PageSection
								labelledBy="field-contact-heading"
								rhythm="closing"
								tone="inverse"
								id="contact"
								name="contact"
							>
								<Container>
									<SectionHeading
										id="field-contact-heading"
										eyebrow="S.05 — Contact"
										title="出口の前に"
										titleEn="Before you leave the field"
										description="re-verified されている contact channel だけを掲載しています。"
										variant="spread"
									>
										<Button as="a" href="/contact" variant="primary">
											<span lang="ja">Contact を見る</span>
											<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
										</Button>
									</SectionHeading>
								</Container>
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.5, strip: 'wave' },
									{ until: 1, strip: 'celebrate' },
								]}
								className={css({ left: { base: '8%', lg: '16%' }, bottom: '14%' })}
							/>
						</SpatialSection>
					</main>
					<Footer privacyNotice={data.privacyNotice} />
					<PetCompanion />
				</div>
			</SpatialStage>
		</div>
	);
}
