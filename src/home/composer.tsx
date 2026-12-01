import { type ReactNode, useRef } from 'react';
import { css, cx } from '../../styled-system/css';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Disclosure } from '../editorial/primitives/Disclosure';
import { Grid } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { focusRing } from '../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	MeltySprite,
	OrbitLabel,
	PosterFacetChip,
	PosterLead,
	PosterRing,
	type PosterStat,
	PosterSun,
	PosterTag,
	PosterTitle,
	PosterWell,
	RegMark,
	SpatialPlate,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
	StationMark,
	coverGrade,
	posterChipCellStyle,
	posterWrapStyle,
	useSpatialScrub,
} from '../editorial/spatial';
import { useMediaQuery } from '../editorial/use-media-query';
import type { HomeCounterData } from './access/load';
import { CounterTile } from './access/tiles';
import { GitHubActivityCard } from './activity/GitHubActivityCard';
import type { HomeGitHubActivity } from './activity/contract';
import {
	AdPortfolioNative,
	AdPortfolioProduct,
	AdToolLinkCard,
	AdToolNative,
	AdToolProduct,
	AdTopBanner,
	type HomeAdProject,
} from './ads/placements';
import { CurrentProjects } from './current/CurrentProjects';
import type { CurrentProjectRecord } from './current/types';
import { DataSourceBadge } from './data-source-badge';
import { ExploreSection } from './explore/ExploreSection';
import { Footer } from './footer';
import type { HomeLocale } from './format';
import type { HomeHeroWork } from './hero';
import { SiteMark } from './mark';
import { PresenceCard } from './presence/PresenceCard';
import type { DiscordPresenceCard } from './presence/types';
import type { PrivacyNoticeData } from './privacy/load';
import type { HomeReactionsData } from './reactions/load';
import { ReactionsWidget } from './reactions/widget';
import type { DataSourceDescriptor } from './status/data-source';
import type { SystemService, SystemServiceStatus } from './status/health';
import type { KnownIncident } from './status/incidents';
import { StatusTiles } from './status/tiles';

export interface HomePageData {
	services: readonly SystemService[];
	statuses: readonly SystemServiceStatus[];
	observedAt: string;
	/**
	 * The known-incident records the status section publishes
	 * (Issue #502). Optional because the safe default is the empty
	 * list: a surface that forgets the records publishes "no
	 * incidents recorded" rather than a stale one.
	 */
	incidents?: readonly KnownIncident[];
	reactions: HomeReactionsData;
	counter: HomeCounterData;
	/**
	 * The current-project records (Issue #316). Optional, and the
	 * default is the EMPTY list: a route that forgets them publishes
	 * the "nothing is published" sentence rather than a stale one.
	 * Every record is composed from committed artefacts (the owner's
	 * roster and the generated git snapshot) — there is no runtime
	 * fetch for this section.
	 */
	projects?: readonly CurrentProjectRecord[];
	/**
	 * Issue #377 — which data source the runtime is reading. The
	 * indicator renders only outside the deployed production Worker,
	 * so the shipped page carries no development text.
	 */
	dataSource?: DataSourceDescriptor;
	/**
	 * Issue #925 — portfolio projects promoted by the ad surface,
	 * mapped by the route from the public `listPortfolioProjects`
	 * read. Optional: the ad roster degrades to its Tool-only set
	 * when the portfolio read is unavailable or yields no covers.
	 */
	adProjects?: readonly HomeAdProject[];
	/**
	 * Issue #319 — the committed GitHub activity snapshot projected
	 * for the status section. `null` means the snapshot could not be
	 * read; the card renders its unavailable state.
	 */
	githubActivity?: HomeGitHubActivity | null;
	/**
	 * Issue #320 — the owner's Discord presence/activities/Rich Presence/
	 * custom status card. Optional: the section degrades to "unavailable"
	 * when the stored snapshot is missing, stale, or fails validation.
	 * The snapshot is pushed by an operator-run script into D1; the
	 * Worker never calls Discord at runtime.
	 */
	discordPresence?: DiscordPresenceCard;
	/**
	 * Issue #1009 — the published data-lifecycle wording for the
	 * footer notice, projected server-side. Optional only so story
	 * fixtures stay small; the route always supplies it.
	 */
	privacyNotice?: PrivacyNoticeData;
	/**
	 * Issue #1339 — the hero's evidence rail: up to three resolved
	 * selection entries that have a usable cover, mapped by the route
	 * into the narrow `HomeHeroWork` shape (`home` never imports the
	 * portfolio obligation). Optional: an absent or empty list
	 * renders the hero exactly as it was before the evidence rail.
	 */
	heroWorks?: readonly HomeHeroWork[];
	/**
	 * Issue #1386 — the poster-plate evidence plates: the resolved
	 * selection mapped by the route into `HomeWorkItem`s (cover
	 * guaranteed non-null by the mapper, same rule as `heroWorks`).
	 * Feeds the hero bleed plate, the evidence grid and the closing
	 * "coming next" plates.
	 */
	works?: readonly HomeWorkItem[];
	/**
	 * Issue #1386 — the three most recently updated works for the
	 * closing gate's "coming next" row. Mapped by the route; absent
	 * or empty hides the row, never fabricates one.
	 */
	nextWorks?: readonly HomeWorkItem[];
	/**
	 * Issue #1386 — published-work counts per portfolio facet, for
	 * the facet chips. The route computes them from the same
	 * catalogue page the evidence plates read.
	 */
	facetCounts?: Readonly<Record<'develop' | 'video' | 'design' | 'other', number>>;
	/**
	 * Issue #1386 — the Tool Registry's public index entries, mapped
	 * by the route into `HomeToolItem`s for the specimen strip. The
	 * strip degrades to its "see all" line when empty.
	 */
	tools?: readonly HomeToolItem[];
}

/**
 * One work plate on the poster-plate home (Issue #1386). The narrow
 * shape the route maps out of the portfolio obligation's rows —
 * `home` never imports `portfolio` (AGENTS.md §3), the same rule
 * `HomeAdProject` / `HomeHeroWork` already follow.
 */
export interface HomeWorkItem {
	readonly slug: string;
	readonly title: string;
	readonly summary: string | null;
	readonly year: number | null;
	readonly role: string | null;
	/** Primary facet's field tone — the chip/plate colour grammar. */
	readonly facetTone: 'design' | 'code' | 'writing' | 'tool';
	readonly facetLabel: string;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

/** One tool on the specimen strip (Issue #1386). */
export interface HomeToolItem {
	readonly slug: string;
	readonly name: string;
	readonly description: string;
	readonly previewUrl: string | null;
}

export interface HomePageProps {
	data: HomePageData;
	/**
	 * Opt-in locale for the format adapter (Issue #430). The route
	 * passes nothing today, so the shipped page keeps the `'en'`
	 * default; picking the locale source (URL, cookie,
	 * `Accept-Language`) is a product decision this ticket does not
	 * make.
	 */
	locale?: HomeLocale;
	/**
	 * IANA time zone the observed-at snapshot is read in. Defaults to
	 * `'UTC'` — see `StatusTilesProps#timeZone`.
	 */
	timeZone?: string;
}

// Load-bearing annotation: a module-level css() in an entry-reachable module
// gives it top-level side effects, so Rollup pulls the whole Home graph into the
// shared entry (+41.7 KiB across every route, Issue #884). Do not remove it.
/**
 * Sub-section heading inside the merged status section (Issue #884).
 * Three `h3`s sit under the section's single `h2`, so each block keeps
 * its own name in the screen-reader outline without re-opening a
 * top-level judgement.
 */
const subsectionTitleClassName = /*#__PURE__*/ css({
	margin: '0',
	marginBlockEnd: '4',
	fontFamily: 'sans',
	fontSize: 'xl',
	fontWeight: '700',
	lineHeight: '1.25',
	letterSpacing: '-0.015em',
	color: 'text.default',
	textWrap: 'balance',
});

/**
 * Issue #933 — the self-hosted GitHub Readme Stats card the status
 * section's GitHub-activity block renders. The path is RELATIVE on
 * purpose: the Worker serves the card itself under
 * `/api/v1/github-readme-stats/` (`src/http/hono.ts`), so the home
 * page and the image endpoint can never disagree about origin, and
 * the old `github-readme-stats-fast.vercel.app` URL stays gone
 * everywhere. Issue #1164 made the endpoint personal-fixed — the
 * `rebuildup` identity is bound server-side, so no query params.
 */
const GITHUB_STATS_IMAGE_URL = '/api/v1/github-readme-stats/api';

const subsectionDescriptionClassName = /*#__PURE__*/ css({
	margin: '0',
	marginBlockEnd: '6',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.muted',
	textWrap: 'pretty',
});

/* ------------------------------------------------------------------ */
/* Poster-plate home (Issue #1386)                                      */
/* ------------------------------------------------------------------ */

/** Masthead — the quiet wordmark + section links above the poster. */
const mastheadStyle = /*#__PURE__*/ css({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: '4',
	paddingBlock: '4',
});

const mastheadLinkStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.18em',
	textTransform: 'uppercase',
	color: 'text.muted',
	textDecoration: 'none',
	_focusVisible: focusRing,
	_hover: { color: 'text.default' },
});

const heroSectionStyle = /*#__PURE__*/ css({
	position: 'relative',
	// The plate field bleeds off the right edge by design — clip at
	// the section box so the bleed reads as a crop, not a scrollbar.
	overflow: 'clip',
	minHeight: { base: 'auto', lg: '100svh' },
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
});

const heroTitleStyle = /*#__PURE__*/ css({
	margin: '0',
	position: { base: 'static', lg: 'absolute' },
	right: { base: 'auto', lg: '13rem' },
	top: { base: 'auto', lg: '18rem' },
	zIndex: '3',
});

const heroStatementStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '2xl', md: '5xl', lg: '6xl' },
	lineHeight: '1.25',
	color: 'text.default',
	margin: '0',
	marginBlockStart: '6',
	maxWidth: '720px',
	textWrap: 'balance',
});

const heroMetaStyle = /*#__PURE__*/ css({
	marginTop: '6',
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.12em',
	color: 'text.muted',
	display: 'flex',
	gap: { base: '4', md: '8' },
	flexWrap: 'wrap',
});

const heroMetaValueStyle = /*#__PURE__*/ css({
	color: 'text.default',
	fontWeight: '700',
});

const ctaRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	gap: '4',
	marginBlockStart: '8',
	flexWrap: 'wrap',
});

/**
 * The hang — the evidence wall's asymmetric placement (Issue #1266
 * round 4). A salon hang, not a card grid: the lead plate takes
 * seven columns at letterbox crop, a portrait plate hangs beside
 * it dropped by a full column, and the remaining plates stagger
 * on their own depth planes. Index → placement is fixed so the
 * composition is authored, not computed.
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
		marginTop: { base: '0', lg: '12rem' },
		depth: 60,
	},
	{ gridColumn: { base: '1 / -1', lg: '1 / 5' }, aspect: '4 / 3', depth: 30 },
	{
		gridColumn: { base: '1 / -1', lg: '5 / 9' },
		aspect: '4 / 3',
		marginTop: { base: '0', lg: '5rem' },
		depth: -30,
	},
	{
		gridColumn: { base: '1 / -1', lg: '9 / 13' },
		aspect: '4 / 3',
		marginTop: { base: '0', lg: '11rem' },
		depth: 70,
	},
	{ gridColumn: { base: '1 / -1', lg: '1 / 7' }, aspect: '16 / 9', depth: -60 },
	{
		gridColumn: { base: '1 / -1', lg: '7 / 13' },
		aspect: '16 / 9',
		marginTop: { base: '0', lg: '4rem' },
		depth: 40,
	},
	{ gridColumn: { base: '1 / -1', lg: '4 / 10' }, aspect: '21 / 9', depth: -40 },
];

const hangGridStyle = /*#__PURE__*/ css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: 'repeat(12, 1fr)' },
	gap: { base: '5', lg: '8' },
	marginTop: '14',
	alignItems: 'start',
});

const plateImgStyle = /*#__PURE__*/ css({
	display: 'block',
	width: '100%',
	objectFit: 'cover',
	backgroundColor: 'bg.subtle',
	...coverGrade,
});

/** Tools specimen strip — S.03. */
const specimenStripStyle = /*#__PURE__*/ css({
	marginTop: '14',
	// The study insets the strip to the wrap measure (`margin: 0 96px`
	// inside a zero-padding `.wrap`), so the hairlines span the measure,
	// not the viewport. `marginInline` carries the same measure as
	// `posterWrapStyle`'s padding — a negative margin here would push the
	// band past the viewport edge (horizontal overflow).
	marginInline: { base: '6', lg: '24' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'text.default',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'text.default',
});

const specimenRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	// The study composes one 8-across row on the 1440 measure. Below `lg`
	// eight equal shares fall under the cap text's measure, so the row
	// wraps to two columns instead of overflowing the viewport.
	flexWrap: { base: 'wrap', lg: 'nowrap' },
});

const specimenItemStyle = /*#__PURE__*/ css({
	flex: '1',
	minWidth: { base: '44%', lg: '0' },
	borderInlineEndWidth: '1px',
	// Wrapped rows need their own hairline; the last wrapped row does
	// not (two items per row below `lg`, so `-n+2` is the last row).
	borderBottomWidth: { base: '1px', lg: '0' },
	borderInlineEndStyle: 'solid',
	borderBottomStyle: 'solid',
	borderInlineEndColor: 'border.subtle',
	borderBottomColor: 'border.subtle',
	padding: '6',
	paddingBottom: '5',
	'&:last-child': { borderInlineEndWidth: { base: '1px', lg: '0' } },
	'&:nth-last-child(-n+2)': { borderBottomWidth: '0' },
});

const specimenImgStyle = /*#__PURE__*/ css({
	width: '100%',
	aspectRatio: '4 / 3',
	objectFit: 'cover',
	display: 'block',
	backgroundColor: 'bg.subtle',
});

const specimenCapStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.12em',
	color: 'text.muted',
	paddingTop: '2',
	display: 'flex',
	justifyContent: 'space-between',
	gap: '2',
});

const specimenSpecStyle = /*#__PURE__*/ css({
	display: 'flex',
	justifyContent: 'space-between',
	marginTop: '4',
	paddingInline: '5',
	paddingBottom: '4',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.16em',
	color: 'text.muted',
	textTransform: 'uppercase',
});

const chipsRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	gap: '0',
	marginTop: '10',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

/** Closing — the sky gate (field.code eats the page bottom). */
const closingTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '4xl', md: '7xl' },
	lineHeight: '1.15',
	maxWidth: '920px',
	margin: '0',
	position: 'relative',
	zIndex: '2',
});

const nextRowStyle = /*#__PURE__*/ css({
	position: 'absolute',
	left: '24',
	bottom: '7rem',
	display: { base: 'none', lg: 'flex' },
	flexDirection: 'column',
	gap: '3',
	zIndex: '2',
});

const nextLabelStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.2em',
	color: 'mono.ink.onColourInverse',
	textTransform: 'uppercase',
});

const nextPlatesStyle = /*#__PURE__*/ css({
	display: 'flex',
	gap: '4',
});

function padIndex(n: number): string {
	return String(n).padStart(3, '0');
}

/**
 * Scroll parallax for the hero's print decorations — a pure
 * transform driven by the stage bus, reversible by construction.
 */
function usePosterParallax(distancePx: number) {
	const ref = useRef<HTMLDivElement | null>(null);
	useSpatialScrub(ref, (progress) => {
		const el = ref.current;
		if (el) el.style.transform = `translateY(${(progress - 0.5) * distancePx}px)`;
	});
	return ref;
}

/**
 * PlateDrift — a scroll-scrubbed translate layer for the plate
 * field (Issue #1266 round 4). Every plate sits on its own depth
 * plane: nearer plates travel farther against the scroll, so the
 * hang reads as a room the visitor moves through rather than a
 * list that slides past. `baseTransform` composes the plate's
 * resting rotation/offset with the scrubbed drift — the element's
 * resting styles ARE the mid-scroll composition, and reduced
 * motion keeps exactly that (the subscriber never registers).
 */
function PlateDrift({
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

function HeroSection({ data }: { data: HomePageData }) {
	const works = data.works ?? [];
	const bleed = works[0];
	const sunRef = usePosterParallax(-70);
	const tickerItems = [
		...works.map((w) => w.title),
		...(data.tools ?? []).map((t) => t.name),
	].slice(0, 24);
	return (
		<section
			aria-labelledby="hero-title"
			id="hero"
			data-section="hero"
			data-spatial-section=""
			data-testid="home-hero"
			className={heroSectionStyle}
		>
			<StationMark code="H.00" label="COVER" no="/ POSTER" />
			<div ref={sunRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
				<PosterSun />
				<PosterRing />
			</div>
			<OrbitLabel
				className={css({
					right: { base: 'auto', lg: '52rem' },
					top: { base: 'auto', lg: '11rem' },
					left: { base: '1rem', lg: 'auto' },
				})}
			>
				est. 2024 —
			</OrbitLabel>
			<OrbitLabel
				className={css({
					right: { base: 'auto', lg: '2rem' },
					top: { base: 'auto', lg: '26rem' },
					left: { base: '1rem', lg: 'auto' },
					color: 'text.muted',
				})}
			>
				make · publish · operate
			</OrbitLabel>
			<RegMark
				className={css({
					position: 'absolute',
					right: { base: '1rem', lg: '7rem' },
					top: { base: '1rem', lg: '7rem' },
					color: 'text.default',
				})}
			/>
			<h1 id="hero-title" className={heroTitleStyle}>
				<SiteMark className={css({ height: { base: '16', lg: '30' }, width: 'auto' })} />
				<span className={css({ srOnly: true })}>my-web-2026</span>
			</h1>
			<div
				className={cx(
					posterWrapStyle,
					// The plate field owns the right half of the cover —
					// the statement column stops short of it so no glyph
					// ever runs under a plate.
					css({ maxWidth: { base: 'none', lg: '46rem' } }),
				)}
				style={{ paddingBottom: '16' }}
			>
				<header className={mastheadStyle}>
					<a href="/" className={mastheadLinkStyle}>
						my-web-2026
					</a>
					<nav aria-label="Site">
						<div className={css({ display: 'flex', gap: '6' })}>
							{[
								{ href: '/tools', label: 'Tools' },
								{ href: '/portfolio', label: 'Portfolio' },
							].map((item) => (
								<a key={item.href} href={item.href} className={mastheadLinkStyle}>
									{item.label}
								</a>
							))}
						</div>
					</nav>
				</header>
				<PosterTag>Personal site — rebuildup.dev</PosterTag>
				<p className={heroStatementStyle} data-testid="home-hero-lead">
					木村友亮 / samuido です。ソフトウェアを作りながら、映像やデザインも作る developer /
					creator。
				</p>
				<PosterLead>
					After Effects 向けのツールを BOOTH で配布し、高専祭の公式サイトを作り、MV
					などの映像制作も受けてきた。今は宇部高専 制御情報工学科の4年生として、Web
					アプリを中心に制作を続けている。
				</PosterLead>
				<div className={heroMetaStyle}>
					<span>
						ROLE <b className={heroMetaValueStyle}>dev &amp; creator</b>
					</span>
					<span>
						BASE <b className={heroMetaValueStyle}>宇部高専</b>
					</span>
					<span>
						MARK <b className={heroMetaValueStyle}>SAMUIDO</b>
					</span>
				</div>
				<div className={ctaRowStyle}>
					<Button as="a" href="/about" variant="primary" data-testid="home-hero-about">
						<span lang="ja">About me</span>
					</Button>
					<Button as="a" href="/portfolio" variant="secondary" data-testid="home-hero-portfolio">
						<span lang="ja">Portfolio</span>
					</Button>
				</div>
			</div>
			{/* The cover's plate field — the selected works ARE the
			    poster's image plane (Issue #1266 round 4). The lead
			    plate is a room-scale object bleeding off the right
			    edge; two secondary plates overlap its corners on
			    their own depth planes, so the first viewport reads
			    as a composed still, not a text column with a
			    thumbnail. Each plate drifts at its own rate — the
			    visitor scrolls THROUGH the hang. */}
			{bleed ? (
				<div
					className={css({
						position: 'absolute',
						right: { base: 'auto', lg: '-3rem' },
						left: { base: '1rem', lg: 'auto' },
						top: { base: 'auto', lg: '9rem' },
						bottom: { base: '9rem', lg: 'auto' },
						width: { base: 'auto', lg: '42vw' },
						maxWidth: { base: '22rem', lg: 'none' },
						zIndex: '5',
						display: { base: 'none', lg: 'block' },
					})}
				>
					<PlateDrift distancePx={-110} baseTransform="rotate(1.6deg)">
						<SpatialPlate
							index={padIndex(1)}
							title={bleed.title}
							meta={`${bleed.facetLabel} — lead plate`}
							href={`/portfolio/${bleed.slug}`}
							className={css({
								display: 'block',
								backgroundColor: 'bg.surface',
								borderColor: 'mono.line.rule',
								boxShadow: '0 30px 60px -20px rgba(15,23,42,.4)',
							})}
						>
							<img
								src={bleed.coverUrl}
								alt={bleed.coverAlt}
								width={bleed.coverWidth ?? undefined}
								height={bleed.coverHeight ?? undefined}
								loading="eager"
								decoding="async"
								className={css({
									...coverGrade,
									display: 'block',
									width: '100%',
									height: 'min(58vh, 34rem)',
									objectFit: 'cover',
								})}
							/>
						</SpatialPlate>
					</PlateDrift>
					{works[1] ? (
						<PlateDrift
							distancePx={70}
							baseTransform="rotate(-2.4deg)"
							className={css({
								position: 'absolute',
								left: '-7rem',
								bottom: '-3rem',
								width: '16rem',
								zIndex: '7',
							})}
						>
							<SpatialPlate
								index={padIndex(2)}
								title={works[1].title}
								meta={works[1].facetLabel}
								href={`/portfolio/${works[1].slug}`}
								className={css({
									display: 'block',
									backgroundColor: 'bg.surface',
									borderColor: 'mono.line.rule',
									boxShadow: '0 18px 40px -14px rgba(15,23,42,.35)',
								})}
							>
								<img
									src={works[1].coverUrl}
									alt={works[1].coverAlt}
									width={works[1].coverWidth ?? undefined}
									height={works[1].coverHeight ?? undefined}
									loading="lazy"
									decoding="async"
									className={css({
										...coverGrade,
										display: 'block',
										width: '100%',
										aspectRatio: '4 / 3',
										objectFit: 'cover',
									})}
								/>
							</SpatialPlate>
						</PlateDrift>
					) : null}
					{works[2] ? (
						<PlateDrift
							distancePx={40}
							baseTransform="rotate(2.2deg)"
							className={css({
								position: 'absolute',
								right: '-4rem',
								top: '-4rem',
								width: '13rem',
								zIndex: '8',
							})}
						>
							<SpatialPlate
								index={padIndex(3)}
								title={works[2].title}
								meta={works[2].facetLabel}
								href={`/portfolio/${works[2].slug}`}
								className={css({
									display: 'block',
									backgroundColor: 'bg.surface',
									borderColor: 'mono.line.rule',
									boxShadow: '0 14px 34px -14px rgba(15,23,42,.3)',
								})}
							>
								<img
									src={works[2].coverUrl}
									alt={works[2].coverAlt}
									width={works[2].coverWidth ?? undefined}
									height={works[2].coverHeight ?? undefined}
									loading="lazy"
									decoding="async"
									className={css({
										...coverGrade,
										display: 'block',
										width: '100%',
										aspectRatio: '1 / 1',
										objectFit: 'cover',
									})}
								/>
							</SpatialPlate>
						</PlateDrift>
					) : null}
				</div>
			) : null}
			{/* Mobile cover plate — the lead work stays the poster's
			    image on small screens, in flow under the statement. */}
			{bleed ? (
				<div className={css({ display: { base: 'block', lg: 'none' }, marginBlockStart: '10' })}>
					<SpatialPlate
						index={padIndex(1)}
						title={bleed.title}
						meta={`${bleed.facetLabel} — lead plate`}
						href={`/portfolio/${bleed.slug}`}
						className={css({ display: 'block' })}
					>
						<img
							src={bleed.coverUrl}
							alt={bleed.coverAlt}
							width={bleed.coverWidth ?? undefined}
							height={bleed.coverHeight ?? undefined}
							loading="eager"
							decoding="async"
							className={css({
								...coverGrade,
								display: 'block',
								width: '100%',
								aspectRatio: '4 / 3',
								objectFit: 'cover',
							})}
						/>
					</SpatialPlate>
				</div>
			) : null}
			<MeltySprite
				strip="hover"
				width={100}
				height={109}
				className={css({
					left: { base: 'auto', lg: '34rem' },
					right: { base: '1rem', lg: 'auto' },
					bottom: { base: '1rem', lg: '3.5rem' },
					top: { base: 'auto', lg: 'auto' },
				})}
			/>
			{tickerItems.length > 0 ? (
				<div
					className={css({ position: 'absolute', left: '0', right: '0', bottom: '0', zIndex: '4' })}
				>
					<SpatialTicker
						items={tickerItems}
						label={`INDEX — ${works.length} WORKS / ${(data.tools ?? []).length} TOOLS`}
					/>
				</div>
			) : null}
		</section>
	);
}

function EvidenceSection({ works }: { works: readonly HomeWorkItem[] }) {
	const all = works.slice(0, 8);
	return (
		<SpatialSection
			station={{ code: 'H.01', label: 'EVIDENCE', no: works.length > 0 ? '/ №001–008' : '/ EMPTY' }}
			className={css({ paddingBlock: { base: '16', lg: '20' }, paddingBlockEnd: '20' })}
		>
			<section aria-labelledby="selected-works-heading" id="works" data-section="works">
				<div className={posterWrapStyle}>
					<SpatialReveal>
						<PosterTag>01 / Evidence — selected works</PosterTag>
						<PosterTitle id="selected-works-heading" en="Selected works">
							証拠は、額に入って並ぶ。
						</PosterTitle>
						<PosterLead>
							デザインから実装まで一人で通した制作物を厳選して展示しています。番号は全作品に通しで振られ、/portfolio
							の目録へ続きます。
						</PosterLead>
					</SpatialReveal>
					{all.length === 0 ? (
						<p
							className={css({
								margin: '0',
								marginBlockStart: '10',
								fontFamily: 'sans',
								fontSize: 'md',
								color: 'text.muted',
							})}
						>
							展示できる作品カバーはまだありません。作品の一覧は /portfolio を参照してください。
						</p>
					) : (
						<div className={hangGridStyle}>
							{all.map((work, i) => (
								<EvidencePlate key={work.slug} work={work} index={i + 1} placement={i} />
							))}
						</div>
					)}
					<div className={css({ marginBlockStart: '10' })}>
						<a
							href="/portfolio#portfolio-selected"
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								color: 'text.default',
								display: 'inline-flex',
								alignItems: 'center',
								gap: '1',
								textDecoration: 'none',
								_focusVisible: focusRing,
								_hover: { textDecoration: 'underline' },
							})}
						>
							すべての作品へ
						</a>
					</div>
				</div>
				<MeltyActor
					schedule={[
						{ until: 0.4, strip: 'look', flip: true },
						{ until: 0.75, strip: 'peek' },
						{ until: 1, strip: 'idle' },
					]}
					width={100}
					height={109}
					className={css({
						left: { base: 'auto', lg: '8rem' },
						right: { base: '0.5rem', lg: 'auto' },
						top: '12rem',
					})}
				/>
			</section>
		</SpatialSection>
	);
}

function EvidencePlate({
	work,
	index,
	placement,
}: { work: HomeWorkItem; index: number; placement: number }) {
	const slot = HANG_PLACEMENT[placement] ?? HANG_PLACEMENT[HANG_PLACEMENT.length - 1];
	return (
		<SpatialReveal
			as="div"
			className={css({
				gridColumn: slot.gridColumn,
				marginTop: slot.marginTop,
			})}
		>
			<PlateDrift distancePx={slot.depth}>
				<SpatialPlate
					index={padIndex(index)}
					title={work.title}
					meta={work.facetLabel}
					href={`/portfolio/${work.slug}`}
					className={css({ display: 'block' })}
				>
					<img
						src={work.coverUrl}
						alt={work.coverAlt}
						width={work.coverWidth ?? undefined}
						height={work.coverHeight ?? undefined}
						loading="lazy"
						decoding="async"
						style={{ aspectRatio: slot.aspect }}
						className={plateImgStyle}
					/>
				</SpatialPlate>
			</PlateDrift>
		</SpatialReveal>
	);
}

function NowSection({ data }: { data: HomePageData }) {
	const works = data.works ?? [];
	const tools = data.tools ?? [];
	const projects = data.projects ?? [];
	const stats: PosterStat[] = [
		{
			index: '01',
			value: String(works.length || '—'),
			label: 'Works',
			description: '公開済みの作品総数。',
		},
		{
			index: '02',
			value: String(tools.length || '—'),
			label: 'Tools',
			description: '自分で作って使っている道具。',
		},
		{
			index: '03',
			value: String(projects.length || '—'),
			label: 'Active builds',
			description: 'いま手を動かしている案件。',
		},
		{ index: '04', value: '∞', label: 'Next drop', description: '次の作品は、もう始まっている。' },
	];
	return (
		<SpatialSection
			station={{ code: 'H.02', label: 'STATE', no: '/ LIVE' }}
			className={css({ position: 'relative' })}
		>
			{works[3] ? (
				<div
					className={css({
						position: 'absolute',
						right: { base: '1rem', lg: '7rem' },
						top: '-4rem',
						width: '15rem',
						transform: 'rotate(-3deg)',
						zIndex: '5',
						display: { base: 'none', lg: 'block' },
					})}
				>
					<SpatialPlate
						index={padIndex(4)}
						title={works[3].title}
						meta={works[3].facetLabel}
						href={`/portfolio/${works[3].slug}`}
					>
						<img
							src={works[3].coverUrl}
							alt={works[3].coverAlt}
							loading="lazy"
							decoding="async"
							className={css({
								...coverGrade,
								display: 'block',
								width: '100%',
								height: '7rem',
								objectFit: 'cover',
							})}
						/>
					</SpatialPlate>
				</div>
			) : null}
			<CurrentProjects
				projects={data.projects}
				today={data.observedAt.slice(0, 10)}
				limit={4}
				seeAllHref="/now"
				banner={
					<SpatialReveal>
						<PosterWell stats={stats} />
						<div
							className={css({
								marginBlockStart: '10',
								display: 'flex',
								gap: '10',
								alignItems: 'flex-end',
								flexWrap: 'wrap',
							})}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.7',
									color: 'text.muted',
									maxWidth: '640px',
								})}
							>
								計器の下の Melty は「見ている」。数字が語ることを、こちらも一緒に見ている姿勢。
							</p>
						</div>
					</SpatialReveal>
				}
			/>
			<MeltyActor
				schedule={[
					{ until: 0.5, strip: 'look' },
					{ until: 0.8, strip: 'hover' },
					{ until: 1, strip: 'peek' },
				]}
				width={110}
				height={119}
				className={css({
					right: { base: 'auto', lg: '10rem' },
					left: { base: '0.5rem', lg: 'auto' },
					top: '14rem',
				})}
			/>
		</SpatialSection>
	);
}

function ToolsSection({ tools }: { tools: readonly HomeToolItem[] }) {
	const shown = tools.slice(0, 8);
	return (
		<SpatialSection
			station={{
				code: 'H.03',
				label: 'TOOLS',
				no: `/ №T-01–${String(tools.length).padStart(2, '0')}`,
			}}
			className={css({ paddingBlock: { base: '16', lg: '20' } })}
		>
			<section aria-labelledby="tools-heading" id="tools" data-section="tools">
				<div className={posterWrapStyle}>
					<SpatialReveal>
						<PosterTag>03 / Tools — specimen strip</PosterTag>
						<PosterTitle id="tools-heading" en="Tools">
							{tools.length} の道具が、標本として並ぶ。
						</PosterTitle>
						<PosterLead>
							キャプチャは「標本ラベル」付きで一列に。上罫と下罫で挟んだ帯は、ポスターの版面と同じ規則で切られている。
						</PosterLead>
					</SpatialReveal>
				</div>
				{shown.length === 0 ? (
					<p
						className={css({
							margin: '0',
							marginBlockStart: '10',
							fontFamily: 'sans',
							fontSize: 'md',
							color: 'text.muted',
						})}
					>
						道具の標本はまだ登録されていません。一覧は /tools を参照してください。
					</p>
				) : (
					<div className={specimenStripStyle}>
						<SpatialReveal>
							<div className={specimenRowStyle}>
								{shown.map((tool, i) => (
									<a
										key={tool.slug}
										href={`/tools/${tool.slug}`}
										className={cx(
											specimenItemStyle,
											css({ color: 'inherit', textDecoration: 'none', _focusVisible: focusRing }),
										)}
									>
										{tool.previewUrl ? (
											<img
												src={tool.previewUrl}
												alt=""
												aria-hidden="true"
												loading="lazy"
												decoding="async"
												className={specimenImgStyle}
											/>
										) : (
											// No capture on file — the specimen still gets a
											// plate: a hairline frame holding the tool's
											// accession numeral, like an un-illustrated
											// catalog entry awaiting its plate.
											<span
												className={cx(
													specimenImgStyle,
													css({
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
														backgroundColor: 'bg.canvas',
														borderWidth: '1px',
														borderStyle: 'solid',
														borderColor: 'border.subtle',
													}),
												)}
												aria-hidden="true"
											>
												<span
													className={css({
														fontFamily: 'heading',
														fontSize: '6xl',
														fontWeight: '800',
														lineHeight: '1',
														color: 'text.muted',
														opacity: '0.5',
													})}
												>
													{tool.name.trim().charAt(0).toUpperCase()}
												</span>
											</span>
										)}
										<span className={specimenCapStyle}>
											<b className={css({ color: 'text.default', fontWeight: '400' })}>
												{tool.name}
											</b>
											<span>T-{String(i + 1).padStart(2, '0')}</span>
										</span>
									</a>
								))}
							</div>
							<div className={specimenSpecStyle}>
								<span>
									SPECIMEN — {shown.length} / {tools.length} SHOWN
								</span>
								<a
									href="/tools"
									className={css({
										color: 'accent.field.code',
										textDecoration: 'none',
										_focusVisible: focusRing,
										_hover: { textDecoration: 'underline' },
									})}
								>
									FULL SET → /tools
								</a>
							</div>
						</SpatialReveal>
					</div>
				)}
				<MeltyActor
					schedule={[
						{ until: 0.45, strip: 'run-right' },
						{ until: 0.8, strip: 'dash-turn' },
						{ until: 1, strip: 'idle' },
					]}
					width={105}
					height={114}
					className={css({
						right: { base: 'auto', lg: '9rem' },
						left: { base: '0.5rem', lg: 'auto' },
						top: '10rem',
					})}
				/>
			</section>
		</SpatialSection>
	);
}

const FACET_CHIPS: readonly {
	facet: 'design' | 'develop' | 'video' | 'other';
	tone: 'field.design' | 'field.code' | 'field.writing' | 'field.tool';
	darkText?: boolean;
	label: string;
	en: string;
}[] = [
	{ facet: 'design', tone: 'field.design', label: 'デザイン', en: 'DESIGN' },
	{ facet: 'develop', tone: 'field.code', label: '開発', en: 'CODE' },
	{ facet: 'video', tone: 'field.writing', darkText: true, label: '映像', en: 'FILM' },
	{ facet: 'other', tone: 'field.tool', label: 'その他', en: 'OTHER' },
];

function FacetIndex({ counts }: { counts: HomePageData['facetCounts'] }) {
	if (!counts) return null;
	return (
		<div>
			<PosterTag>Facet index — /portfolio</PosterTag>
			<div className={chipsRowStyle}>
				{FACET_CHIPS.map((chip) => (
					<div key={chip.facet} className={posterChipCellStyle}>
						<PosterFacetChip
							tone={chip.tone}
							darkText={chip.darkText}
							countLabel={`Facet / ${counts[chip.facet]}`}
							title={`${chip.en} →`}
							href={`/portfolio?facets=${chip.facet}`}
						/>
					</div>
				))}
			</div>
			<p
				className={css({
					margin: '0',
					marginBlockStart: '5',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.7',
					color: 'text.muted',
					maxWidth: '680px',
				})}
			>
				各 facet の index は /portfolio
				へ続く。色票は「入口の記号」であり、ページを染めるためのものではない。
			</p>
		</div>
	);
}

/**
 * Canonical composition for GET / — the poster-plate rebuild
 * (Issue #1386, `1379-spatial/poster-plate/home.html`).
 *
 * The route owns routing and data; this component owns the home
 * reading order. The seven labelled sections the smoke contract
 * pins are preserved — hero / selected works / now / tools /
 * site guide / status / sponsored / contact — restaged as the
 * poster sheet's stations H.00–H.07 with the spine, the ticker,
 * the plates, the facet chips and the Melty traverse.
 *
 * The floating PetCompanion is intentionally absent here: the
 * spatial actors ARE the companion on this surface, and the
 * one-actor-per-viewport rule (the PR #1385 rejection defect)
 * cannot hold while a fixed overlay sprite shares the viewport.
 * `/about` keeps the floating layer; `docs/domain/pet-companion.md`
 * records the split.
 */
export function HomePage({ data, locale, timeZone }: HomePageProps) {
	const isDesktop = useMediaQuery('(width >= 1024px)');
	const works = data.works ?? [];
	const tools = data.tools ?? [];
	return (
		<div>
			<SkipLink />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<HeroSection data={data} />
				<main id="main">
					<EvidenceSection works={works} />
					<NowSection data={data} />
					<ToolsSection tools={tools} />
					<SpatialSection
						station={{ code: 'H.04', label: 'EXPLORE', no: '/ FACETS' }}
						className={css({ position: 'relative' })}
					>
						<ExploreSection
							today={data.observedAt.slice(0, 10)}
							facetIndex={<FacetIndex counts={data.facetCounts} />}
						/>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'hover' },
								{ until: 1, strip: 'wave' },
							]}
							width={100}
							height={109}
							className={css({
								right: { base: 'auto', lg: '9rem' },
								left: { base: '0.5rem', lg: 'auto' },
								bottom: '8rem',
							})}
						/>
					</SpatialSection>
					{/* ad slot: in-feed link card */}
					<Container>
						<div className={css({ marginBlock: '10' })}>
							<AdToolLinkCard />
						</div>
					</Container>
					{data.dataSource ? (
						<Container>
							<DataSourceBadge source={data.dataSource} />
						</Container>
					) : null}
					{/* Issue #1110 v10 review — the leaderboard's high-contrast
					    creative still out-weighed the hero + site guide when it
					    sat between them, so the masthead slot now follows the
					    explore grid: the identity statement and the destination
					    index keep the opening of the page, and the ad reads as
					    an in-content break before the status section. */}
					<Container>
						<div className={css({ paddingBlock: '4' })}>
							<AdTopBanner />
						</div>
					</Container>
					<SpatialSection
						station={{ code: 'H.05', label: 'STATUS', no: '/ LIVE' }}
						className={css({ position: 'relative' })}
					>
						<PageSection labelledBy="site-status-heading" tone="sunken" id="status" name="status">
							{/* Issue #1110 — this section aggregates five widgets, so it
							    takes the `default` heading and the full measure: the
							    spread variant's 8/12 content column left every widget
							    ~290px wide and tripled the section's height. Density
							    is a section-role decision (layout-system.md §9).
							    Issue #1135 — the platform-health rows take the FULL
							    measure and the two visitor widgets sit under them:
							    in the 6/6 split the health row's detail column was
							    ~150px, so 「external HTTP boundary endpoints
							    mounted」 wrapped over four lines and the status read
							    as a broken table. The hierarchy is also right that
							    way — health is the section's primary claim, the widgets are
							    secondary. */}
							<SectionHeading
								id="site-status-heading"
								eyebrow="05 — Status"
								title="サイトの状態"
								titleEn="Site status"
								description="このサイトが今動いているか。binding の到達性、ページビュー、訪問者の反応を 1 つの面にまとめています。"
							/>
							<div>
								<h3 id="status-heading" className={subsectionTitleClassName}>
									プラットフォームの状態 / Platform health
								</h3>
								<StatusTiles
									chrome="body"
									services={data.services}
									statuses={data.statuses}
									observedAt={data.observedAt}
									incidents={data.incidents}
									locale={locale}
									timeZone={timeZone}
								/>
							</div>
							<Grid columns={2} gap="10" className={css({ marginBlockStart: '10' })}>
								<div>
									<h3 id="reactions-heading" className={subsectionTitleClassName}>
										みんなの反応 / Reactions
									</h3>
									<p className={subsectionDescriptionClassName}>
										リアクションは mw_actor_id Cookie で同じブラウザを区別します (Cookie
										を消すと別の訪問者として数えられます)。保存される項目と保持期間はページ下部の「データと保持期間」に記載しています。
									</p>
									<ReactionsWidget data={data.reactions} />
								</div>
								<div>
									<h3 id="access-counter-heading" className={subsectionTitleClassName}>
										ページビュー / Page views
									</h3>
									<p className={subsectionDescriptionClassName}>
										各リクエストは短時間ウィンドウ内で重複加算されません。
									</p>
									<CounterTile data={data.counter} locale={locale} />
								</div>
							</Grid>
							<Disclosure
								open={isDesktop}
								summary="補助的な稼働シグナル / Ambient signals"
								className={css({ marginBlockStart: '10' })}
							>
								<Grid columns={2} gap="10">
									<div>
										<h3 id="github-activity-heading" className={subsectionTitleClassName}>
											GitHub の活動 / GitHub activity
										</h3>
										<p className={subsectionDescriptionClassName}>
											GitHub
											から観測して保存した公開アクティビティのスナップショット。観測日とソース状態を併記します。
										</p>
										<GitHubActivityCard activity={data.githubActivity ?? null} />
										<img
											src={GITHUB_STATS_IMAGE_URL}
											alt="rebuildup の GitHub 統計カード (コミット・PR・スター数など)"
											loading="lazy"
											decoding="async"
											className={css({
												display: 'block',
												maxWidth: '100%',
												height: 'auto',
												marginBlockStart: '4',
											})}
										/>
									</div>
									<div>
										{/* PresenceCard owns its own h3 + description
										    (`chrome="body"`); a second heading here
										    duplicated the block's name. */}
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
							</Disclosure>
						</PageSection>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'look' },
								{ until: 1, strip: 'idle' },
							]}
							width={100}
							height={109}
							className={css({ left: { base: '0.5rem', lg: '7rem' }, bottom: '6rem' })}
						/>
					</SpatialSection>
					{/* ad slot: sponsored pair — native + product units share one
					    labelled region instead of a sticky rail. v13 review: the
					    bare section blurred into the content flow, so the zone
					    takes the `sunken` tone — an ad break should read as a
					    different surface, not as more article. */}
					<PageSection labelledBy="sponsored-heading" tone="sunken" name="sponsored">
						<h2 id="sponsored-heading" className={css({ srOnly: true })}>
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
					<SpatialSection
						station={{ code: 'H.06', label: 'EXIT', no: '/ GATE', tone: 'field.code' }}
						ribbon={{ tone: 'field.code', overlap: '-180px', height: '300px' }}
						className={css({ position: 'relative' })}
					>
						<PageSection
							labelledBy="contact-cta-heading"
							rhythm="closing"
							tone="field.code"
							separator
							id="contact"
							name="contact"
						>
							<SectionHeading
								id="contact-cta-heading"
								eyebrow="06 — Closing"
								title="さあ、潜ろう。"
								titleEn="The sky gate"
								description="作品の一覧は /portfolio、連絡先は /contact。作ったものはすべて、そこから辿れます。"
								variant="spread"
							>
								<div className={ctaRowStyle} style={{ marginBlockStart: '0' }}>
									<Button
										as="a"
										href="/portfolio"
										variant="primary"
										data-testid="home-portfolio-cta"
									>
										<span lang="ja">ENTER PORTFOLIO →</span>
									</Button>
									<Button
										as="a"
										href="/contact"
										variant="secondary"
										data-testid="home-contact-link"
									>
										<span lang="ja">Contact を見る</span>
									</Button>
								</div>
							</SectionHeading>
							{(data.nextWorks ?? []).length > 0 ? (
								<div className={nextRowStyle}>
									<span className={nextLabelStyle}>Coming next</span>
									<div className={nextPlatesStyle}>
										{(data.nextWorks ?? []).slice(0, 3).map((work) => (
											<SpatialPlate
												key={work.slug}
												index={work.slug}
												title={work.title}
												href={`/portfolio/${work.slug}`}
												className={css({
													backgroundColor: 'transparent',
													borderColor: 'mono.line.rule',
												})}
											>
												<img
													src={work.coverUrl}
													alt={work.coverAlt}
													loading="lazy"
													decoding="async"
													className={css({
														...coverGrade,
														display: 'block',
														width: '150px',
														height: '84px',
														objectFit: 'cover',
													})}
												/>
											</SpatialPlate>
										))}
									</div>
								</div>
							) : null}
							<MeltySprite
								strip="wave"
								width={110}
								height={120}
								className={css({ right: { base: '1rem', lg: '13rem' }, top: '9rem' })}
							/>
							<OrbitLabel
								className={css({
									right: { base: 'auto', lg: '7rem' },
									top: '35rem',
									color: 'mono.ink.onColourInverse',
									left: { base: '1rem', lg: 'auto' },
								})}
							>
								scroll up to re-enter the sheet
							</OrbitLabel>
						</PageSection>
					</SpatialSection>
				</main>
				<Footer privacyNotice={data.privacyNotice} />
			</SpatialStage>
		</div>
	);
}
