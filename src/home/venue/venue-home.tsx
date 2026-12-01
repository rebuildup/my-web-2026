import { type ReactNode, useRef } from 'react';
import { css } from '../../../styled-system/css';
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
import {
	MeltyActor,
	PosterRing,
	PosterSun,
	SpatialReveal,
	SpatialTicker,
	useSpatialScrub,
} from '../../editorial/spatial';
import { useMediaQuery } from '../../editorial/use-media-query';
import {
	DidacticLabel,
	VenueRoom,
	type VenueRoomRef,
	VenueShell,
	coverGrade,
} from '../../editorial/venue';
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
 * VenueHome — Proposal C (THE VENUE) home surface, Issue #1266.
 *
 * The site is a small exhibition building: a lobby, then rooms —
 * gallery, workshop, directory, studio, screen, exit — each with its own floor,
 * lighting and display grammar. Works hang as exhibits with
 * didactic labels; thresholds mark where one room ends and the next
 * begins; Melty is each room's attendant. The floor plan (not a
 * spine) answers "where am I".
 *
 * Function parity with `HomePage`: same loader data, same widgets,
 * same ads — only the spatial composition differs.
 */

/** One exhibit — the route maps portfolio rows (same shape as B). */
export interface VenueWork {
	readonly slug: string;
	readonly title: string;
	readonly meta: string | null;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth?: number | undefined;
	readonly coverHeight?: number | undefined;
}

export interface VenueHomeData {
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

export interface VenueHomeProps {
	data: VenueHomeData;
	works: readonly VenueWork[];
	selectedWorksBand?: ReactNode;
	locale?: HomeLocale;
	timeZone?: string;
}

const ROOMS: readonly VenueRoomRef[] = [
	{ code: 'R.00', label: 'Lobby' },
	{ code: 'R.01', label: 'Gallery' },
	{ code: 'R.02', label: 'Workshop' },
	{ code: 'R.03', label: 'Directory' },
	{ code: 'R.04', label: 'Studio' },
	{ code: 'R.05', label: 'Screen' },
	{ code: 'R.06', label: 'Exit' },
];

const plaqueStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.22em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const exhibitFigureStyle = /*#__PURE__*/ css({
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
});

/**
 * The centerpiece vitrine (Issue #1266 round 4) — the lobby's lead
 * exhibit presented as a museum case: a glass-fronted box on a plinth
 * under a soft spotlight gradient, never a bare image.
 */
const centerpieceStyle = /*#__PURE__*/ css({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: '3',
	width: { base: 'min(78vw, 340px)', lg: 'min(30vw, 380px)' },
	position: 'relative',
});

/**
 * The spotlight cone — a soft radial wash falling from above the
 * case, the only "lighting" the lobby needs to read as a gallery
 * at viewing hour rather than an empty room.
 */
const spotlightStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '-38%',
	left: '50%',
	transform: 'translateX(-50%)',
	width: '190%',
	aspectRatio: '1 / 0.9',
	pointerEvents: 'none',
	background:
		'radial-gradient(ellipse 50% 60% at 50% 0%, rgba(255,236,190,0.5) 0%, rgba(255,236,190,0.12) 55%, transparent 75%)',
});

const caseStyle = /*#__PURE__*/ css({
	position: 'relative',
	width: '100%',
	aspectRatio: '4 / 5',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	boxShadow: '0 24px 48px -24px rgba(0,0,0,0.55)',
	overflow: 'hidden',
});

const glassStyle = /*#__PURE__*/ css({
	position: 'absolute',
	inset: '0',
	pointerEvents: 'none',
	background:
		'linear-gradient(115deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 28%, transparent 45%)',
});

const plinthStyle = /*#__PURE__*/ css({
	width: '112%',
	height: '14px',
	backgroundColor: 'bg.inverse',
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
	marginTop: '-8px',
});

/**
 * Scroll parallax for the lobby's print decorations — a pure
 * transform driven by the stage bus, reversible by construction.
 */
function useVenueParallax(distancePx: number) {
	const ref = useRef<HTMLDivElement | null>(null);
	useSpatialScrub(ref, (progress) => {
		const el = ref.current;
		if (el) el.style.transform = `translateY(${(progress - 0.5) * distancePx}px)`;
	});
	return ref;
}

/**
 * VenueDrift — a scroll-scrubbed depth layer for the hang (Issue
 * #1266 round 4). Pieces on the wall sit at different depths:
 * nearer pieces travel farther against the scroll, so the gallery
 * reads as a room with relief rather than a flat vitrine grid.
 * The resting transform is the mid-scroll composition; reduced
 * motion keeps it and never registers the subscriber.
 */
function VenueDrift({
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

/**
 * The salon hang — the gallery wall's authored placement (Issue
 * #1266 round 4). A real hang, not a uniform grid: the lead piece
 * takes seven columns at panorama crop, a portrait piece drops
 * beside it, and the rest stagger on their own depth planes.
 */
const HANG_PLACEMENT: readonly {
	gridColumn: { base: string; lg: string };
	aspect: string;
	marginTop?: { base: string; lg: string };
	depth: number;
}[] = [
	{ gridColumn: { base: '1 / -1', lg: '1 / 8' }, aspect: '16 / 10', depth: -50 },
	{
		gridColumn: { base: '1 / -1', lg: '9 / 13' },
		aspect: '3 / 4',
		marginTop: { base: '0', lg: '10rem' },
		depth: 60,
	},
	{ gridColumn: { base: '1 / -1', lg: '1 / 5' }, aspect: '4 / 3', depth: 30 },
	{
		gridColumn: { base: '1 / -1', lg: '5 / 9' },
		aspect: '4 / 3',
		marginTop: { base: '0', lg: '4rem' },
		depth: -30,
	},
	{
		gridColumn: { base: '1 / -1', lg: '9 / 13' },
		aspect: '4 / 3',
		marginTop: { base: '0', lg: '9rem' },
		depth: 70,
	},
	{ gridColumn: { base: '1 / -1', lg: '4 / 10' }, aspect: '21 / 9', depth: -40 },
];

export function VenueHome({ data, works, locale, timeZone }: VenueHomeProps) {
	const isDesktop = useMediaQuery('(width >= 1024px)');
	const decoRef = useVenueParallax(-50);
	const ghostRef = useVenueParallax(36);
	const exhibits = works.slice(0, 6);
	const tickerItems = works.slice(0, 12).map((w) => w.title);

	return (
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<VenueShell rooms={ROOMS} planLabel="Floor plan">
				{/* Masthead — the entrance directory, not a nav bar. */}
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
								flexWrap: 'wrap',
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
										gap: '5',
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
										{ href: '/portfolio', label: 'Gallery' },
										{ href: '/tools', label: 'Workshop' },
										{ href: '/now', label: 'Studio' },
										{ href: '/about', label: 'About' },
										{ href: '/contact', label: 'Exit' },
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
					{/* R.00 LOBBY — the entrance hall: mark at centre, the
					    building's face, attendant Melty. */}
					<VenueRoom
						code="R.00"
						label="Lobby"
						no="/ ENTRANCE"
						className={css({ position: 'relative', overflow: 'clip' })}
					>
						<div ref={ghostRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
							<span
								className={css({
									position: 'absolute',
									top: '50%',
									left: '50%',
									transform: 'translate(-50%, -50%)',
									fontFamily: 'sans',
									fontWeight: '800',
									fontSize: 'clamp(80px, 18vw, 260px)',
									lineHeight: '1',
									letterSpacing: '-0.04em',
									color: 'text.default',
									opacity: '0.05',
									whiteSpace: 'nowrap',
									pointerEvents: 'none',
									userSelect: 'none',
								})}
								aria-hidden="true"
							>
								VENUE
							</span>
						</div>
						<div ref={decoRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
							<PosterSun
								className={css({ position: 'absolute', right: '-6%', top: '6%', opacity: 0.3 })}
							/>
							<PosterRing className={css({ position: 'absolute', right: '6%', top: '34%' })} />
						</div>
						<PageSection rhythm="hero" labelledBy="venue-hero-title" name="lobby">
							<Container>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', lg: 'auto 1fr' },
										gap: { base: '8', lg: '14' },
										alignItems: 'start',
									})}
								>
									{/* Issue #287 — the page's single h1 names the
									    venue identity (the mark + sr-only name); the
									    positioning statement is the lobby's wall
									    text, kept as display copy below it.
									    Round 4: the lobby's left column is the
									    centerpiece vitrine — the venue sign above
									    a glass case holding the lead exhibit on
									    its plinth. */}
									<VenueDrift distancePx={-40} className={css({ justifySelf: 'center' })}>
										<div
											className={css({
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												gap: '6',
											})}
										>
											<h1 id="venue-hero-title" className={css({ margin: '0', display: 'flex' })}>
												<SiteMark className={css({ width: '88px', height: '88px' })} />
												<span className={css({ srOnly: true })}>my-web-2026</span>
											</h1>
											{works[0] ? (
												<div className={centerpieceStyle}>
													<span className={spotlightStyle} aria-hidden="true" />
													<div className={caseStyle}>
														<img
															src={works[0].coverUrl}
															alt={works[0].coverAlt}
															width={works[0].coverWidth}
															height={works[0].coverHeight}
															loading="eager"
															decoding="async"
															className={css({
																...coverGrade,
																display: 'block',
																width: '100%',
																height: '100%',
																objectFit: 'cover',
															})}
														/>
														<span className={glassStyle} aria-hidden="true" />
													</div>
													<div className={plinthStyle} aria-hidden="true" />
													<DidacticLabel
														title={works[0].title}
														meta={works[0].meta ?? undefined}
														index="CENTERPIECE"
													/>
												</div>
											) : null}
										</div>
									</VenueDrift>
									<div>
										<p className={plaqueStyle}>rebuildup — a small venue</p>
										<p
											className={css({
												margin: '4 0 0',
												fontFamily: 'sans',
												fontWeight: '800',
												fontSize: 'clamp(30px, 4vw, 56px)',
												lineHeight: '1.15',
												letterSpacing: '-0.02em',
												color: 'text.default',
												textWrap: 'balance',
											})}
										>
											ソフトウェアを作りながら、映像やデザインも作る。
										</p>
										<p
											className={css({
												margin: '6 0 0',
												fontFamily: 'sans',
												fontSize: { base: 'md', lg: 'lg' },
												lineHeight: '1.8',
												color: 'text.muted',
												maxWidth: '36em',
											})}
										>
											この建物には制作物・道具・稼働状態が部屋ごとに展示されています。フロアマップに沿って、どうぞご見学ください。
										</p>
										<div
											className={css({
												marginBlockStart: '6',
												display: 'flex',
												gap: '6',
												flexWrap: 'wrap',
											})}
										>
											{[
												{ href: '/portfolio', label: 'Gallery — 作品' },
												{ href: '/tools', label: 'Workshop — 道具' },
												{ href: '/about', label: 'Office — 自己紹介' },
												{ href: '/contact', label: 'Exit — 連絡' },
											].map((door) => (
												<a
													key={door.href}
													href={door.href}
													className={css({
														fontFamily: 'mono',
														fontSize: 'sm',
														letterSpacing: '0.1em',
														color: door.href === '/portfolio' ? 'text.inverse' : 'text.default',
														display: 'inline-flex',
														alignItems: 'center',
														gap: '1',
														textDecoration: 'none',
														padding: '2 4',
														borderWidth: '1px',
														borderStyle: 'solid',
														borderColor: 'border.strong',
														backgroundColor: door.href === '/portfolio' ? 'bg.inverse' : undefined,
														_focusVisible: focusRing,
														_hover: {
															background:
																door.href === '/portfolio' ? 'accent.field.code' : 'bg.inverse',
															color: 'text.inverse',
															borderColor: 'border.strong',
														},
													})}
												>
													{door.label}
													<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
												</a>
											))}
										</div>
									</div>
								</div>
							</Container>
						</PageSection>
						{tickerItems.length > 0 ? (
							<SpatialTicker items={tickerItems} label="now exhibiting" />
						) : null}
						<MeltyActor
							schedule={[
								{ until: 0.3, strip: 'wave' },
								{ until: 0.7, strip: 'run-right' },
								{ until: 1, strip: 'peek' },
							]}
							className={css({ left: { base: '6%', lg: '14%' }, bottom: '10%' })}
						/>
					</VenueRoom>

					{/* R.01 GALLERY — white cube room: works as exhibits. */}
					<VenueRoom
						code="R.01"
						label="Gallery"
						no={`/ ${exhibits.length} EXHIBITS`}
						className={css({ position: 'relative' })}
					>
						<PageSection
							labelledBy="venue-gallery-heading"
							tone="raised"
							name="gallery"
							id="gallery"
						>
							<Container>
								<SectionHeading
									id="venue-gallery-heading"
									eyebrow="R.01 — Gallery"
									title="展示室"
									titleEn="Works on display"
									description="各作品は学芸員ラベル（didactic label）付きの展示品として壁に掛かっています。"
								/>
								{exhibits.length > 0 ? (
									<div
										className={css({
											display: 'grid',
											gridTemplateColumns: { base: '1fr', lg: 'repeat(12, 1fr)' },
											gap: { base: '5', lg: '8' },
											marginBlockStart: '8',
											alignItems: 'start',
										})}
									>
										{exhibits.map((work, i) => {
											const slot = HANG_PLACEMENT[i] ?? HANG_PLACEMENT[HANG_PLACEMENT.length - 1];
											return (
												<SpatialReveal
													key={work.slug}
													className={css({
														gridColumn: slot.gridColumn,
														marginTop: slot.marginTop,
													})}
												>
													<VenueDrift distancePx={slot.depth}>
														<a href={`/portfolio/${work.slug}`} className={exhibitFigureStyle}>
															<span className={vitrineStyle}>
																<img
																	src={work.coverUrl}
																	alt={work.coverAlt}
																	width={work.coverWidth}
																	height={work.coverHeight}
																	loading="lazy"
																	decoding="async"
																	style={{ aspectRatio: slot.aspect }}
																	className={css({
																		...coverGrade,
																		display: 'block',
																		width: '100%',
																		objectFit: 'cover',
																	})}
																/>
															</span>
															<DidacticLabel
																title={work.title}
																meta={work.meta}
																index={`№${String(i + 1).padStart(3, '0')}`}
															/>
														</a>
													</VenueDrift>
												</SpatialReveal>
											);
										})}
									</div>
								) : null}
								<div className={css({ marginBlockStart: '8' })}>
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
										全展示品の一覧へ
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
									</a>
								</div>
							</Container>
						</PageSection>
						<MeltyActor
							schedule={[
								{ until: 0.35, strip: 'look' },
								{ until: 0.7, strip: 'peek' },
								{ until: 1, strip: 'wave' },
							]}
							className={css({ right: { base: '5%', lg: '10%' }, bottom: '10%' })}
						/>
					</VenueRoom>

					{/* R.02 WORKSHOP — blue-lit room: the tool bench. */}
					<VenueRoom
						code="R.02"
						label="Workshop"
						no="/ BENCH"
						className={css({ position: 'relative' })}
					>
						<PageSection labelledBy="venue-workshop-heading" tone="field.code" name="workshop">
							<Container>
								<SectionHeading
									id="venue-workshop-heading"
									eyebrow="R.02 — Workshop"
									title="工房"
									titleEn="The tool bench"
									description="ブラウザだけで動く小さなツールを、同じ origin から配信しています。"
								/>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
										gap: '4',
									})}
								>
									{[
										{ href: '/tools', code: 'W.01', title: 'Tools', sub: '自作ツール棚' },
										{ href: '/now', code: 'W.02', title: 'Now', sub: 'いまの制作' },
										{ href: '/stack', code: 'W.03', title: 'Stack', sub: '技術選定' },
									].map((door) => (
										<a
											key={door.href}
											href={door.href}
											className={css({
												display: 'flex',
												flexDirection: 'column',
												gap: '2',
												padding: '5',
												backgroundColor: 'bg.surface',
												borderWidth: '1px',
												borderStyle: 'solid',
												borderColor: 'border.subtle',
												color: 'inherit',
												textDecoration: 'none',
												_focusVisible: focusRing,
												_hover: { transform: 'translateY(-2px)' },
												transition: 'transform 160ms ease',
											})}
										>
											<span className={plaqueStyle}>{door.code}</span>
											<span
												className={css({
													fontFamily: 'sans',
													fontWeight: '700',
													fontSize: 'lg',
													color: 'text.default',
												})}
											>
												{door.title}
											</span>
											<span
												className={css({
													fontFamily: 'mono',
													fontSize: '2xs',
													color: 'text.muted',
												})}
											>
												{door.sub}
											</span>
										</a>
									))}
								</div>
							</Container>
						</PageSection>
					</VenueRoom>

					{/* R.03 DIRECTORY — the building's wayfinding wall:
					    the same destination grid every proposal publishes,
					    hung as the directory board between the workshop
					    and the studio. */}
					<VenueRoom
						code="R.03"
						label="Directory"
						no="/ WAYFINDING"
						className={css({ position: 'relative' })}
					>
						<ExploreSection today={data.observedAt.slice(0, 10)} />
					</VenueRoom>

					{/* ad slot: in-feed link card */}
					<Container>
						<div className={css({ marginBlock: '10' })}>
							<AdToolLinkCard />
						</div>
					</Container>

					{/* R.04 STUDIO — warm paper room: work in progress. */}
					<VenueRoom
						code="R.04"
						label="Studio"
						no="/ IN PROGRESS"
						className={css({ position: 'relative' })}
					>
						<PageSection labelledBy="venue-studio-heading" tone="sunken" name="studio" id="now">
							<Container>
								<SectionHeading
									id="venue-studio-heading"
									eyebrow="R.04 — Studio"
									title="工房のいま"
									titleEn="Work in progress"
									description="続けている制作と、最近動いた記録。値の出所は一つずつ添えています。"
								/>
								{data.projects && data.projects.length > 0 ? (
									<CurrentProjects
										projects={data.projects}
										today={data.observedAt.slice(0, 10)}
										limit={4}
										seeAllHref="/now"
									/>
								) : null}
								<div className={css({ marginBlockStart: '6' })}>
									<a
										href="/now"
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
										全記録へ
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
									</a>
								</div>
							</Container>
						</PageSection>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'dash-turn' },
								{ until: 1, strip: 'celebrate' },
							]}
							className={css({ left: { base: '6%', lg: '12%' }, bottom: '10%' })}
						/>
					</VenueRoom>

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

					{/* R.05 SCREEN — dark projection room: telemetry. */}
					<VenueRoom
						code="R.05"
						label="Screen"
						no="/ TELEMETRY"
						className={css({ position: 'relative' })}
					>
						<PageSection labelledBy="venue-screen-heading" tone="inverse" name="status" id="status">
							<Container>
								<SectionHeading
									id="venue-screen-heading"
									eyebrow="R.05 — Screen"
									title="上映中の状態"
									titleEn="Now showing"
									description="binding の到達性、ページビュー、訪問者の反応をスクリーンに映しています。"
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
								<a
									href="/activity"
									className={css({
										display: 'inline-flex',
										alignItems: 'center',
										gap: '1',
										marginBlockStart: '6',
										fontFamily: 'mono',
										fontSize: 'sm',
										letterSpacing: '0.04em',
										textTransform: 'uppercase',
										color: 'text.default',
										textDecoration: 'none',
										_focusVisible: focusRing,
										_hover: { textDecoration: 'underline' },
									})}
								>
									アクティビティの記録 / Activity record
								</a>
							</Container>
						</PageSection>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'hover' },
								{ until: 1, strip: 'idle' },
							]}
							className={css({ right: { base: '4%', lg: '8%' }, bottom: '8%' })}
						/>
					</VenueRoom>

					{/* ad slot: sponsored pair */}
					<PageSection labelledBy="venue-sponsored-heading" tone="sunken" name="sponsored">
						<h2 id="venue-sponsored-heading" className={css({ srOnly: true })}>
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

					{/* R.06 EXIT — the way out. */}
					<VenueRoom
						code="R.06"
						label="Exit"
						no="/ FAREWELL"
						className={css({ position: 'relative' })}
					>
						<PageSection
							labelledBy="venue-exit-heading"
							rhythm="closing"
							tone="inverse"
							id="contact"
							name="contact"
						>
							<Container>
								<SectionHeading
									id="venue-exit-heading"
									eyebrow="R.06 — Exit"
									title="出口"
									titleEn="The way out"
									description="re-verified されている contact channel だけを掲載しています。ご見学ありがとうございました。"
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
							className={css({ left: { base: '8%', lg: '16%' }, bottom: '12%' })}
						/>
					</VenueRoom>
				</main>
				<Footer privacyNotice={data.privacyNotice} />
				<PetCompanion />
			</VenueShell>
		</div>
	);
}
