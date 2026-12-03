import { useLocation } from '@tanstack/react-router';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { NAV_STRIP_QUERY, PUBLIC_NAV_ITEMS, isActiveRoute } from '../../editorial/nav';
import type { PublicNavItem } from '../../editorial/nav';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/pet';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { focusRing } from '../../editorial/primitives/shared-styles';
import {
	CueTag,
	FilmFrame,
	FilmFramePlate,
	FilmPerforation,
	GrainOverlay,
	PerforationRails,
	SceneBreak,
	ScreeningLegend,
	ScreeningMasthead,
	TimecodeChip,
} from '../../editorial/screening';
import { useMediaQuery } from '../../editorial/use-media-query';
import { CounterTile } from '../access/tiles';
import { GitHubActivityCard } from '../activity/GitHubActivityCard';
import {
	AdPortfolioNative,
	AdPortfolioProduct,
	AdToolLinkCard,
	AdToolNative,
	AdToolProduct,
	AdTopBanner,
} from '../ads/placements';
import type { HomePageData } from '../composer';
import { CurrentProjects } from '../current/CurrentProjects';
import { DataSourceBadge } from '../data-source-badge';
import { ExploreSection } from '../explore/ExploreSection';
import { Footer } from '../footer';
import type { HomeLocale } from '../format';
import { SiteMark } from '../mark';
import { PresenceCard } from '../presence/PresenceCard';
import { ReactionsWidget } from '../reactions/widget';
import { StatusTiles } from '../status/tiles';

/**
 * ScreeningRoomHome — the `/` composition for proposal J
 * (Issue #1266, "SCREENING ROOM" / 試写室).
 *
 * This is NOT a reskin of `HomePage` (`../composer.tsx`): the DOM is
 * rebuilt around the cinema metaphor — a marquee masthead, a "now
 * showing" hero with a projectorist (Melty) and a film-strip reel of
 * real portfolio covers, scene-break bands, a repertoire wall of
 * film-frame cards, and an EXIT-signal contact band. The functional
 * contracts are unchanged: every link, the reactions widget, the
 * counter tile, the status tiles, the privacy notice, the ad slots,
 * the skip link and the heading hierarchy all render exactly as the
 * composer contract requires (the loader data is the same
 * `HomePageData`; only the presentation is new).
 *
 * Invariants kept from the previous composition:
 *   - exactly one `<h1>` (`my-web-2026`, via the identity mark +
 *     sr-only text — `e2e/smoke.spec.ts`)
 *   - `section[aria-labelledby="hero-title"]` carries the visible
 *     `/about` link (the Issue #500 one-click contract)
 *   - `data-testid`s the e2e suite selects: `home-hero`,
 *     `home-hero-lead`, `home-hero-about`, `home-hero-portfolio`,
 *     `home-contact-link`
 *   - section ids the in-page index anchors to: `works`, `current`,
 *     `explore`, `status`, `contact`
 */

/**
 * One work in the Screening Room world — the narrow shape the route
 * maps out of portfolio rows (the same rule `HomeHeroWork` follows:
 * `home` never imports the portfolio obligation). `coverUrl` is
 * guaranteed non-null by the mapper.
 */
export interface ScreeningWork {
	readonly slug: string;
	readonly title: string;
	readonly meta: string | null;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

export interface ScreeningHomeProps {
	data: HomePageData;
	/** The repertoire — resolved portfolio selection rows with covers. */
	works?: readonly ScreeningWork[];
	locale?: HomeLocale;
	timeZone?: string;
}

const GITHUB_STATS_IMAGE_URL = '/api/v1/github-readme-stats/api';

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

const subsectionDescriptionClassName = /*#__PURE__*/ css({
	margin: '0',
	marginBlockEnd: '6',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	// `mono.ink.secondary` in dark (vision-review round 2): the muted
	// step sank into the dark ground on the status band's
	// descriptions; the secondary ink is the next role up and the
	// tone rebinds keep it correct on sunken / inverse plates.
	color: { base: 'text.muted', _dark: 'mono.ink.secondary' },
	textWrap: 'pretty',
});

/* Issue #1266 round-18 (g03) — the status section opens with an
   OVERVIEW line, not a subsection: one quiet mono strip states the
   day's facts (観測日・到達数・要確認・周知インシデント) before any
   widget detail, so "is the site up" is answered before its
   evidence is laid out. Every figure is a count of the loader's
   own rows — the strip restates, never re-derives. */
const statusOverviewClassName = /*#__PURE__*/ css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '3',
	margin: '0',
	marginBlockEnd: '8',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

/* ------------------------------------------------------------------ */
/* Masthead                                                            */
/* ------------------------------------------------------------------ */

/**
 * MastheadNav — the home's roster inside the marquee masthead.
 *
 * Vision-review round 2: the masthead used to render the EN labels
 * with no current-location affordance and let the six links wrap
 * onto three rows on a phone, while every subpage already carries
 * the `PublicNav` chrome (JA labels, `aria-current` emphasis, a
 * `Menu` disclosure below the strip threshold). This slot now
 * mirrors that contract on the inverse plate:
 *
 *   - same roster (`PUBLIC_NAV_ITEMS`), same JA label + bilingual
 *     `aria-label`, same `isActiveRoute` / `aria-current="page"`;
 *   - same collapse rule — `NAV_STRIP_QUERY` against the masthead
 *     bar's own inline size (the bar is the `containerType` query
 *     container), so the strip steps out at the same text-fit
 *     threshold `PublicNav` uses;
 *   - same `Menu` / `Close` disclosure: `aria-expanded` /
 *     `aria-controls`, Escape closes and hands focus back to the
 *     trigger, a route change closes the panel.
 *
 * The ink is `text.inverse` (the masthead's plate), so the inactive
 * step is carried by opacity instead of the `text.muted` rebind
 * `PublicNav` uses on the light bar.
 */
function MastheadNavLink({
	item,
	isActive,
	onNavigate,
	variant,
}: {
	item: PublicNavItem;
	isActive: boolean;
	onNavigate?: () => void;
	variant: 'strip' | 'panel';
}) {
	const isPanel = variant === 'panel';
	return (
		<a
			href={item.to}
			aria-current={isActive ? 'page' : undefined}
			aria-label={`${item.labelJa} / ${item.labelEn}`}
			onClick={onNavigate}
			className={css({
				display: 'inline-flex',
				alignItems: 'center',
				gap: '2',
				fontFamily: 'sans',
				fontSize: isPanel ? 'md' : 'sm',
				fontWeight: isActive ? '700' : '600',
				color: 'text.inverse',
				opacity: isActive ? '1' : '0.8',
				textDecoration: 'underline',
				textUnderlineOffset: '0.18em',
				textDecorationThickness: isActive ? '2px' : '1px',
				whiteSpace: 'nowrap',
				paddingBlock: isPanel ? '3' : '1',
				paddingInline: isPanel ? '2' : '0',
				borderRadius: isPanel ? 'md' : '0',
				_hover: { opacity: '1', textDecorationThickness: '2px' },
				_focusVisible: focusRing,
			})}
		>
			<span lang="ja">{item.labelJa}</span>
			{isPanel ? (
				<span
					aria-hidden="true"
					lang="en"
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						textTransform: 'uppercase',
						opacity: '0.7',
					})}
				>
					{item.labelEn}
				</span>
			) : null}
		</a>
	);
}

function MastheadNav() {
	const { pathname } = useLocation();
	const [menuOpen, setMenuOpen] = useState(false);
	const menuId = useId();
	const buttonId = useId();
	const buttonRef = useRef<HTMLButtonElement>(null);
	// Same focus hand-back contract as `PublicNav` (Issue #394):
	// `Escape` closes the panel and returns focus to the trigger
	// after the DOM update, never to the document body.
	const restoreFocusRef = useRef(false);

	const closeMenu = useCallback(() => setMenuOpen(false), []);

	// A route change closes the panel — the masthead does not
	// unmount on navigation, so the effect is the only reliable
	// signal (same rule as `PublicNav`).
	// biome-ignore lint/correctness/useExhaustiveDependencies: the effect body is intentionally pure but must re-run on every route change.
	useEffect(() => {
		setMenuOpen(false);
	}, [pathname]);

	useEffect(() => {
		if (!menuOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				restoreFocusRef.current = true;
				setMenuOpen(false);
			}
		};
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [menuOpen]);

	useEffect(() => {
		if (menuOpen) return;
		if (!restoreFocusRef.current) return;
		restoreFocusRef.current = false;
		buttonRef.current?.focus();
	}, [menuOpen]);

	return (
		// `Site`, deliberately NOT `Public`: the e2e chrome contract
		// (`e2e/nav.spec.ts`, `e2e/compat|viewport/contract.ts`) pins
		// `/` as the one public route with NO `nav[aria-label="Public"]`
		// landmark — the masthead roster is proposal chrome, not the
		// opt-in `PublicNav` surface.
		<nav aria-label="Site">
			{/* Strip — one line of JA labels, same roster and same
			    collapse threshold as `PublicNav`'s desktop strip. */}
			<ul
				data-testid="masthead-nav-strip"
				className={css({
					display: 'none',
					margin: '0',
					padding: '0',
					listStyle: 'none',
					gap: '5',
					flexWrap: 'nowrap',
					alignItems: 'center',
					[NAV_STRIP_QUERY]: { display: 'flex' },
				})}
			>
				{PUBLIC_NAV_ITEMS.map((item) => (
					<li key={item.to} className={css({ display: 'flex' })}>
						<MastheadNavLink
							item={item}
							isActive={isActiveRoute(pathname, item.to)}
							variant="strip"
						/>
					</li>
				))}
			</ul>
			{/* Compact menu trigger — the masthead's `Menu` face,
			    inverse-ink twin of `PublicNav`'s button. */}
			<button
				id={buttonId}
				ref={buttonRef}
				type="button"
				aria-label={menuOpen ? 'Close menu' : 'Open menu'}
				aria-expanded={menuOpen}
				aria-controls={menuId}
				onClick={() => setMenuOpen((open) => !open)}
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: '2',
					height: '9',
					paddingInline: '3',
					borderRadius: 'md',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.strong',
					color: 'text.inverse',
					fontFamily: 'sans',
					fontSize: 'sm',
					fontWeight: '600',
					cursor: 'pointer',
					[NAV_STRIP_QUERY]: { display: 'none' },
					_focusVisible: focusRing,
				})}
			>
				<span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
				<span>{menuOpen ? 'Close' : 'Menu'}</span>
			</button>
			{/* Dropdown panel — drops from the masthead's right end,
			    on the same inverse plate. */}
			<div
				id={menuId}
				hidden={!menuOpen}
				data-testid="masthead-nav-panel"
				className={css({
					position: 'absolute',
					insetBlockStart: '100%',
					insetInlineEnd: '0',
					zIndex: '50',
					minWidth: '14rem',
					marginBlockStart: '2',
					padding: '2',
					backgroundColor: 'bg.inverse',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.strong',
					borderRadius: 'sm',
					[NAV_STRIP_QUERY]: { display: 'none' },
				})}
			>
				<ul
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '1',
						margin: '0',
						padding: '0',
						listStyle: 'none',
					})}
				>
					{PUBLIC_NAV_ITEMS.map((item) => (
						<li key={item.to}>
							<MastheadNavLink
								item={item}
								isActive={isActiveRoute(pathname, item.to)}
								onNavigate={closeMenu}
								variant="panel"
							/>
						</li>
					))}
				</ul>
			</div>
		</nav>
	);
}

/* ------------------------------------------------------------------ */
/* Hero — "現在上映中"                                                  */
/* ------------------------------------------------------------------ */

function HeroFilmStrip({ works }: { works: readonly ScreeningWork[] }) {
	if (works.length === 0) return null;
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: { base: 'column', lg: 'row' },
				alignItems: { base: 'stretch', lg: 'flex-end' },
				gap: '4',
				minWidth: '0',
			})}
		>
			<div
				className={css({
					display: 'flex',
					flexDirection: { base: 'row', lg: 'column' },
					gap: '3',
					overflowX: { base: 'auto', lg: 'visible' },
					scrollSnapType: { base: 'x mandatory', lg: 'none' },
					paddingBlockEnd: { base: '2', lg: '0' },
					minWidth: '0',
				})}
			>
				{/* Sprocket edges running the length of the reel — the
				    processed `/v2/j/sprocket-tile.svg` asset, masked to the
				    strip's two long sides. */}
				<FilmPerforation
					className={css({
						display: { base: 'none', lg: 'block' },
						width: '100%',
						height: '10px',
						flexShrink: '0',
						color: 'warning.600',
						opacity: '0.8',
					})}
				/>
				{works.map((work, index) => (
					<a
						key={work.slug}
						href={`/portfolio/${work.slug}`}
						data-testid="home-hero-work"
						data-slug={work.slug}
						className={css({
							display: 'block',
							flexShrink: '0',
							width: { base: '88px', lg: '100%' },
							scrollSnapAlign: 'start',
							scrollSnapStop: 'always',
							color: 'inherit',
							textDecoration: 'none',
							_focusVisible: focusRing,
						})}
					>
						<FilmFrame
							src={work.coverUrl}
							alt={work.coverAlt}
							width={work.coverWidth}
							height={work.coverHeight}
							timecodeSeed={index * 17 + 3}
							// Issue #1266 round-6 (g03) — the reel's height
							// is capped: a squarer frame (4/5, not the
							// poster 3/4) hands the gaze to 選んだ作品
							// sooner instead of trailing empty air under
							// the intro copy.
							aspectRatio="4 / 5"
							loading={index === 0 ? 'eager' : 'lazy'}
						/>
					</a>
				))}
			</div>
			<ScreeningLegend
				className={css({ alignSelf: 'center', display: { base: 'none', lg: 'block' } })}
			>
				35mm — REEL 01
			</ScreeningLegend>
		</div>
	);
}

function Hero({ works }: { works?: readonly ScreeningWork[] }) {
	const reel = works ?? [];
	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			name="hero"
			testId="home-hero"
			className={css({
				overflowX: 'clip',
				// Issue #1266 round-6 (g03) — the hero beat hands off
				// to 選んだ作品 earlier: less air below the fold line
				// so the reel's tail and the works wall arrive sooner.
				paddingBlockEnd: { base: '10', lg: '16' },
			})}
		>
			<Grid template="12" gap="6">
				<GridItem span={7}>
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '4',
						})}
					>
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'sm',
								letterSpacing: '0.14em',
								textTransform: 'uppercase',
								color: { base: 'warning.800', _dark: 'warning.300' },
							})}
						>
							Now showing — 現在上映中
						</p>
						<TimecodeChip seed={1} />
					</div>
					<h1 id="hero-title" className={css({ margin: '0', marginBlockStart: '4' })}>
						<SiteMark className={css({ height: '20', width: 'auto' })} />
						<span className={css({ srOnly: true })}>my-web-2026</span>
					</h1>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '6',
							fontFamily: 'sans',
							fontSize: '3xl',
							fontWeight: '700',
							lineHeight: '1.3',
							color: 'text.default',
							textWrap: 'balance',
						})}
						data-testid="home-hero-lead"
					>
						木村友亮 / samuido です。ソフトウェアを作りながら、映像やデザインも作る developer /
						creator。
					</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: { base: 'text.muted', _dark: 'mono.ink.secondary' },
							textWrap: 'pretty',
						})}
					>
						After Effects 向けのツールを BOOTH で配布し、高専祭の公式サイトを作り、MV
						などの映像制作も受けてきた。今は宇部高専 制御情報工学科の4年生として、Web
						アプリを中心に制作を続けている。
					</p>
					<div className={css({ marginBlockStart: '6', display: 'flex', gap: '4' })}>
						<Button as="a" href="/about" variant="primary" data-testid="home-hero-about">
							About me
						</Button>
						<Button as="a" href="/portfolio" variant="secondary" data-testid="home-hero-portfolio">
							Portfolio
						</Button>
					</div>
					{/* 次回上映 — the coming-attractions teaser. */}
					<div
						className={css({
							marginBlockStart: '8',
							paddingBlockStart: '4',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '4',
							flexWrap: 'wrap',
						})}
					>
						<ScreeningLegend>Coming next — 次回上映</ScreeningLegend>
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
							全作品のプログラム
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</a>
					</div>
				</GridItem>
				<GridItem span={4} start={9} className={css({ alignSelf: 'end' })}>
					{/* Issue #1266 round-6 (g03) — three frames, not
					    five: the reel is a teaser that points at the
					    repertoire below, not a second programme. */}
					<HeroFilmStrip works={reel.slice(0, 3)} />
				</GridItem>
			</Grid>
		</PageSection>
	);
}

/* ------------------------------------------------------------------ */
/* Repertoire — the works wall                                         */
/* ------------------------------------------------------------------ */

function WorkCaption({ work }: { work: ScreeningWork }) {
	return (
		<span className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
			<span className={css({ fontWeight: '600', color: 'text.default' })}>{work.title}</span>
			{work.meta ? (
				<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
					{work.meta}
				</span>
			) : null}
		</span>
	);
}

function RepertoireWall({ works }: { works: readonly ScreeningWork[] }) {
	return (
		<ul
			className={cx(
				listResetClassName,
				css({
					display: 'grid',
					gridTemplateColumns: {
						base: 'repeat(2, minmax(0, 1fr))',
						sm: 'repeat(3, minmax(0, 1fr))',
						lg: 'repeat(4, minmax(0, 1fr))',
					},
					gap: '6',
				}),
			)}
		>
			{works.map((work, index) => (
				<li key={work.slug} className={css({ minWidth: '0' })}>
					<FilmFrame
						src={work.coverUrl}
						alt={work.coverAlt}
						width={work.coverWidth}
						height={work.coverHeight}
						timecodeSeed={index * 23 + 7}
						aspectRatio="2 / 3"
						href={`/portfolio/${work.slug}`}
						caption={<WorkCaption work={work} />}
						data-testid="home-repertoire-work"
					/>
				</li>
			))}
		</ul>
	);
}

/* ------------------------------------------------------------------ */
/* Contact — the EXIT band                                             */
/* ------------------------------------------------------------------ */

function ExitBand() {
	return (
		<PageSection
			labelledBy="contact-cta-heading"
			rhythm="closing"
			tone="inverse"
			separator
			id="contact"
			name="contact"
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 8fr) minmax(0, 4fr)' },
					columnGap: '10',
					rowGap: '10',
					alignItems: 'end',
				})}
			>
				<div>
					<p
						className={css({
							margin: '0',
							marginBlockEnd: '4',
							fontFamily: 'mono',
							fontSize: 'sm',
							letterSpacing: '0.18em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						Scene 05 — Exit / 出口
					</p>
					<h2
						id="contact-cta-heading"
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: { base: '3xl', lg: '4xl' },
							fontWeight: '700',
							lineHeight: '1.15',
							letterSpacing: '-0.02em',
							color: 'text.default',
							textWrap: 'balance',
						})}
					>
						お問い合わせ
						<span className={css({ display: 'block' })} lang="en">
							Exit — Contact
						</span>
					</h2>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: 'text.muted',
							textWrap: 'pretty',
						})}
					>
						現在 re-verified されている contact channel だけを掲載しています。Channel
						には用途別の説明が添えてあります。
					</p>
				</div>
				<div className={css({ display: 'flex', alignItems: 'flex-end' })}>
					<Button as="a" href="/contact" variant="primary" data-testid="home-contact-link">
						<span lang="ja">Contact を見る</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
					</Button>
				</div>
			</div>
		</PageSection>
	);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function ScreeningHome({ data, works, locale, timeZone }: ScreeningHomeProps) {
	// Same disclosure contract as the composer (Issue #1110): the two
	// ambient-signal widgets collapse behind a disclosure on narrow
	// viewports; SSR renders them open.
	const isDesktop = useMediaQuery('(width >= 1024px)');
	const repertoire = works ?? [];
	// Issue #1266 round-18 (g03) — the status section's overview
	// line restates counts of the loader's own rows: how many
	// services reported `ok`, how many need a look (degraded /
	// unreachable / unobserved — the strip does not judge which),
	// and how many incidents are on record. No fact is derived
	// that StatusTiles does not already show row by row.
	const statusObservedDay = data.observedAt.slice(0, 10);
	const reachableCount = data.statuses.filter((s) => s.health === 'ok').length;
	const attentionCount = data.statuses.length - reachableCount;
	return (
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<ScreeningMasthead marquee="Now showing" title="samuido" titleHref="/" timecodeSeed={2}>
				<MastheadNav />
			</ScreeningMasthead>
			<Hero works={repertoire} />
			<GrainOverlay />
			<main id="main">
				{repertoire.length > 0 ? (
					<>
						<SceneBreak scene={1} label="Repertoire" timecodeSeed={11} />
						<PageSection labelledBy="repertoire-heading" name="works" id="works">
							<SectionHeading
								id="repertoire-heading"
								eyebrow="Scene 01 — Works"
								title="選んだ作品"
								titleEn="Selected works"
								description="デザインから実装まで一人で通した制作物を厳選して、フィルムのコマに焼き付けて展示しています。"
							/>
							<RepertoireWall works={repertoire} />
							<div className={css({ marginBlockStart: '6' })}>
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
										_hover: { textDecoration: 'underline' },
										_focusVisible: focusRing,
									})}
								>
									すべての作品へ
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</a>
							</div>
						</PageSection>
					</>
				) : null}
				<SceneBreak scene={2} label="Now" timecodeSeed={23} />
				{/* Now records — curated representative slice; the full
				    ordered enumeration lives at /now (ADR-0022 C-8). */}
				<CurrentProjects
					projects={data.projects}
					today={data.observedAt.slice(0, 10)}
					limit={4}
					seeAllHref="/now"
				/>
				<SceneBreak scene={3} label="Explore" timecodeSeed={37} />
				<ExploreSection today={data.observedAt.slice(0, 10)} />
				{/* Issue #1266 round-18 (g03) — INTERMISSION: the two
				    sponsored units used to arrive as unrelated set
				    pieces between the site guide and the status
				    scene, each claiming its own beat. They now run as
				    ONE projected break — a cue tag over a film-gate
				    plate holding both creatives — so the ads read as
				    inserted frames inside the programme, quarantined
				    from the screening's own scenes. The dev-only
				    data-source note moved into the status section,
				    whose subject it actually describes. */}
				<Container>
					<div className={css({ marginBlock: '6' })}>
						<CueTag
							index={4}
							label="Intermission"
							timecodeSeed={41}
							className={css({ marginBlockEnd: '3' })}
						/>
						<PerforationRails>
							<FilmFramePlate
								className={css({
									padding: '6',
									display: 'flex',
									flexDirection: 'column',
									gap: '6',
								})}
							>
								<AdToolLinkCard />
								<AdTopBanner />
							</FilmFramePlate>
						</PerforationRails>
					</div>
				</Container>
				<SceneBreak scene={4} label="Status" timecodeSeed={53} />
				<PageSection labelledBy="site-status-heading" tone="sunken" id="status" name="status">
					<SectionHeading
						id="site-status-heading"
						eyebrow="Scene 04 — Status"
						title="サイトの状態"
						titleEn="Site status"
						description="このサイトが今動いているか。binding の到達性、ページビュー、訪問者の反応を 1 つの面にまとめています。"
					/>
					{/* Issue #1266 round-18 (g03) — overview first: the
					    day's facts read as one strip before the first
					    subsection, so the section answers "is it up"
					    before it shows its evidence. The dev-only
					    data-source note follows it — it qualifies
					    WHICH data these facts came from. */}
					<p className={statusOverviewClassName}>
						<span>観測日 {statusObservedDay}</span>
						<span aria-hidden="true">·</span>
						<span>
							サービス到達 {reachableCount}/{data.statuses.length}
						</span>
						<span aria-hidden="true">·</span>
						<span>要確認 {attentionCount}</span>
						<span aria-hidden="true">·</span>
						<span>周知インシデント {(data.incidents ?? []).length} 件</span>
					</p>
					{data.dataSource ? (
						<div className={css({ marginBlockEnd: '8' })}>
							<DataSourceBadge source={data.dataSource} />
						</div>
					) : null}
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
				<PageSection labelledBy="sponsored-heading" tone="sunken" name="sponsored">
					<h2 id="sponsored-heading" className={css({ srOnly: true })}>
						Sponsored
					</h2>
					<Container>
						<Grid columns={2} gap="6" className={css({ paddingBlock: '8' })}>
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
				<SceneBreak scene={5} label="Exit" timecodeSeed={71} />
				<ExitBand />
			</main>
			<Footer privacyNotice={data.privacyNotice} />
			<PetCompanion />
		</div>
	);
}
