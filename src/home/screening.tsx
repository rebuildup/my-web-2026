import { useLocation } from '@tanstack/react-router';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { css } from '../../styled-system/css';
import { NAV_STRIP_QUERY, PUBLIC_NAV_ITEMS, isActiveRoute } from '../editorial/menu';
import type { PublicNavItem } from '../editorial/menu';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../editorial/primitives/controls/Disclosure.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../editorial/primitives/type/shared-styles.ts';
import {
	CueTag,
	FilmFramePlate,
	GrainOverlay,
	PerforationRails,
	Projectorist,
	ReelProgress,
	SceneBreak,
	ScreeningMasthead,
} from '../editorial/screening';
import { CANON_CURRENT, CANON_IDENTITY, type CanonLeadRow } from '../editorial/screening/canon';
import { useMediaQuery } from '../editorial/useMediaQuery.ts';
import { ExploreSection } from './ExploreSection.tsx';
import { CounterTile } from './access/tiles';
import {
	AdPortfolioNative,
	AdPortfolioProduct,
	AdToolLinkCard,
	AdToolNative,
	AdToolProduct,
	AdTopBanner,
} from './ads/placements';
import type { HomePageData } from './chrome/composer.tsx';
import { Footer } from './chrome/footer.tsx';
import { DataSourceBadge } from './dataSourceBadge.tsx';
import { GitHubActivityCard } from './feed/GitHubActivityCard.tsx';
import { PROJECT_ROSTER } from './now/data/roster.ts';
import { PresenceCard } from './presence/Card.tsx';
import { ReactionsWidget } from './reactions/widget';
import { StatusTiles } from './status/tiles';
import type { HomeLocale } from './text/format.ts';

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

export interface ScreeningHomeProps {
	data: HomePageData;
	/**
	 * The resolved lead works in canon order (goal §15.2) — the hero
	 * screen takes the first, the support section the other two.
	 */
	leadWorks?: readonly CanonLeadRow[];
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
				color: '#f4f1fb',
				opacity: isActive ? '1' : '0.86',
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
					borderColor: 'rgba(223, 214, 255, 0.3)',
					backgroundColor: '#1e192d',
					color: '#f4f1fb',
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
					backgroundColor: '#171322',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'rgba(223, 214, 255, 0.24)',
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

function LeadStage({
	lead,
	domains,
}: { lead: CanonLeadRow; domains: readonly { readonly label: string; readonly slug: string }[] }) {
	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			name="hero"
			testId="home-hero"
			className={css({
				overflowX: 'clip',
				// The stage is the cinema itself — a dark plate in BOTH
				// themes (the light theme is the day's 試写室: the same
				// room with the house lights up around it). Tightened
				// vertical rhythm so identity + headline + CTAs + artwork
				// + caption + 3-domain strip all fit inside 1440×900.
				backgroundColor: '#171322',
				color: '#ffffff',
				paddingBlockStart: { base: '8', lg: '10' },
				paddingBlockEnd: { base: '12', lg: '10' },
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: '0.85fr 1.35fr' },
					gap: { base: '6', lg: '8' },
					alignItems: 'center',
					position: 'relative',
				})}
			>
				<div
					className={css({
						position: 'relative',
						zIndex: '1',
						minWidth: '0',
					})}
				>
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							letterSpacing: '0.05em',
							color: '#d2cadf',
						})}
					>
						{CANON_IDENTITY.name}
					</p>
					{/* Exactly one h1 per page (e2e smoke). The headline is
					    the visible subject; the platform name stays in the
					    masthead, the title tag and the footer. */}
					<h1
						id="hero-title"
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '3',
							fontFamily: 'heading',
							fontSize: { base: '2.25rem', lg: 'clamp(2rem, 3.2vw, 2.9rem)' },
							fontWeight: '700',
							lineHeight: '1.18',
							letterSpacing: '-0.045em',
							color: '#ffffff',
							textWrap: 'balance',
						})}
					>
						<span className={css({ whiteSpace: 'nowrap' })}>{CANON_IDENTITY.headlineTop}</span>
						<br />
						<span className={css({ whiteSpace: 'nowrap' })}>{CANON_IDENTITY.headlineBottom}</span>
					</h1>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '5',
							fontFamily: 'sans',
							fontSize: { base: 'md', lg: 'lg' },
							lineHeight: '1.65',
							color: '#d2cadf',
						})}
						data-testid="home-hero-lead"
					>
						{CANON_IDENTITY.introTop}
						<br />
						{CANON_IDENTITY.introBottom}
					</p>
					<div
						className={css({
							marginBlockStart: '6',
							display: 'flex',
							gap: '4',
							flexWrap: 'wrap',
							alignItems: 'center',
						})}
					>
						<Button
							as="a"
							href={`/portfolio/${lead.slug}`}
							variant="primary"
							data-testid="home-hero-lead-work"
							className={css({
								backgroundColor: '#dfd6ff',
								color: '#171322',
								fontWeight: '700',
								_hover: { backgroundColor: '#eee8ff', color: '#171322' },
							})}
						>
							{`${lead.title}を見る`}
						</Button>
						<Button
							as="a"
							href="/about"
							variant="secondary"
							data-testid="home-hero-about"
							className={css({
								backgroundColor: 'transparent',
								color: '#ffffff',
								borderColor: '#7c7296',
								_hover: {
									backgroundColor: 'rgba(223, 214, 255, 0.14)',
									borderColor: '#c5b6ff',
									color: '#ffffff',
								},
							})}
						>
							About
						</Button>
					</div>
				</div>
				{/* The screen — the lead work's own material (goal §15.4:
				    the material comes from the work, not from a site
				    screenshot). The caption carries title / 担当 / year so
				    the work and the person's part in it read together. */}
				<a
					href={`/portfolio/${lead.slug}`}
					data-testid="home-hero-work"
					data-slug={lead.slug}
					className={css({
						display: 'block',
						alignSelf: 'center',
						minWidth: '0',
						color: 'inherit',
						textDecoration: 'none',
						_focusVisible: focusRing,
					})}
				>
					<figure className={css({ margin: '0', minWidth: '0' })}>
						<img
							src={lead.coverUrl}
							alt={lead.coverAlt}
							width={lead.coverWidth ?? undefined}
							height={lead.coverHeight ?? undefined}
							decoding="async"
							loading="eager"
							className={css({
								display: 'block',
								width: '100%',
								maxHeight: { base: '240px', lg: '420px' },
								height: 'auto',
								objectFit: 'contain',
								backgroundColor: '#0e0b16',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'rgba(223, 214, 255, 0.18)',
								boxShadow: '0 24px 72px rgba(0, 0, 0, 0.6)',
								transform: 'rotate(-2.5deg)',
							})}
						/>
						<figcaption
							className={css({
								marginBlockStart: '4',
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'baseline',
								gap: '4',
								flexWrap: 'wrap',
								fontFamily: 'sans',
								color: '#e4dff0',
							})}
						>
							<strong className={css({ fontSize: 'xl', fontWeight: '700', color: '#ffffff' })}>
								{lead.title}
							</strong>
							<span
								className={css({ fontSize: 'sm', color: '#d2cadf' })}
							>{`${lead.roleJa} / ${lead.year}`}</span>
						</figcaption>
					</figure>
				</a>
				{/* The breadth strip + Melty projectionist — the first view
				    answers "what else does this person make" while Melty runs
				    the Screening Room booth once without duplication. */}
				<div
					className={css({
						gridColumn: '1 / -1',
						display: 'flex',
						alignItems: 'flex-end',
						justifyContent: 'space-between',
						gap: '6',
						flexWrap: 'wrap',
						paddingBlockStart: '2',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'rgba(223, 214, 255, 0.14)',
					})}
				>
					<nav
						aria-label="制作領域から作品へ"
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '6',
							flexWrap: 'wrap',
							fontSize: 'sm',
							paddingBlock: '2',
						})}
					>
						{domains.map((domain) => (
							<a
								key={domain.slug}
								href={`/portfolio/${domain.slug}`}
								className={css({
									color: '#e4dff0',
									textDecoration: 'none',
									borderBottomWidth: '1px',
									borderBottomStyle: 'solid',
									borderBottomColor: '#5c536d',
									paddingBlockEnd: '1',
									_focusVisible: focusRing,
									_hover: { color: '#ffffff', borderBottomColor: '#c5b6ff' },
								})}
							>
								{domain.label}
							</a>
						))}
					</nav>
					<Projectorist
						size={64}
						beam="left"
						className={css({ display: { base: 'none', sm: 'flex' }, marginInlineStart: 'auto' })}
					/>
				</div>
			</div>
		</PageSection>
	);
}

/* ------------------------------------------------------------------ */
/* Repertoire — the works wall                                         */
/* ------------------------------------------------------------------ */

/**
 * One support card — a second/third lead work under the hero stage.
 * The artwork is the work's own resolved cover; the caption binds
 * title / 担当 / year to THAT image (review round 1, risk 3's
 * desktop counterpart).
 */
function WorkSupportCard({ work, eager }: { work: CanonLeadRow; eager?: boolean }) {
	return (
		<a
			href={`/portfolio/${work.slug}`}
			data-testid="home-repertoire-work"
			data-slug={work.slug}
			className={css({
				display: 'block',
				minWidth: '0',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<figure className={css({ margin: '0', minWidth: '0' })}>
				<img
					src={work.coverUrl}
					alt={work.coverAlt}
					width={work.coverWidth ?? undefined}
					height={work.coverHeight ?? undefined}
					decoding="async"
					loading={eager ? 'eager' : 'lazy'}
					className={css({
						display: 'block',
						width: '100%',
						maxHeight: { base: '240px', lg: '340px' },
						height: 'auto',
						objectFit: 'contain',
						backgroundColor: '#0e0b16',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'sm',
					})}
				/>
				<figcaption
					className={css({
						paddingBlockStart: '3',
						display: 'flex',
						justifyContent: 'space-between',
						gap: '4',
						flexWrap: 'wrap',
					})}
				>
					<strong className={css({ fontSize: 'xl', fontWeight: '700', color: 'text.default' })}>
						{work.title}
					</strong>
					<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
						{`${work.roleJa} / ${work.year}`}
					</span>
				</figcaption>
			</figure>
			<p
				lang="ja"
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.7',
					color: { base: 'text.muted', _dark: 'mono.ink.secondary' },
					textWrap: 'pretty',
				})}
			>
				{work.descriptionJa}
			</p>
		</a>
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
						現在利用できる連絡先を用途別に掲載しています。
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

export function ScreeningHome({ data, leadWorks, locale, timeZone }: ScreeningHomeProps) {
	// Same disclosure contract as the composer (Issue #1110): the two
	// ambient-signal widgets collapse behind a disclosure on narrow
	// viewports; SSR renders them open.
	const isDesktop = useMediaQuery('(width >= 1024px)');
	const leads = leadWorks ?? [];
	const [lead, ...supportWorks] = leads;
	// The current-focus compact band (goal §15.2 A-current): the
	// roster's own words for the primary entry, the recorded day, and
	// the route to /now where all four entries expand. The full
	// ordered enumeration lives at /now (ADR-0022 C-8).
	const primaryCurrent = data.projects?.find((project) => project.id === 'my-web-2026');
	const primaryRoster = PROJECT_ROSTER.find((entry) => entry.id === 'my-web-2026');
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
		<div>
			<ReelProgress />
			<SkipLink />
			<ScreeningMasthead marquee="Now showing" title="samuido" titleHref="/" timecodeSeed={2}>
				<MastheadNav />
			</ScreeningMasthead>
			{lead ? <LeadStage lead={lead} domains={CANON_IDENTITY.domains} /> : null}
			<GrainOverlay />
			<main id="main">
				{supportWorks.length > 0 ? (
					<>
						<SceneBreak scene={1} label="Repertoire" timecodeSeed={11} />
						<PageSection labelledBy="selected-works-heading" name="works" id="works">
							<SectionHeading
								id="selected-works-heading"
								title="選んだ作品"
								titleEn="Selected works"
								description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
							/>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '1.15fr 1fr' },
									gap: { base: '7', lg: '10' },
									alignItems: 'start',
								})}
							>
								{supportWorks.map((work, index) => (
									<WorkSupportCard key={work.slug} work={work} eager={index === 0} />
								))}
							</div>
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
									作品一覧へ
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</a>
							</div>
						</PageSection>
					</>
				) : null}
				<SceneBreak scene={2} label="Now" timecodeSeed={23} />
				<PageSection labelledBy="current-projects-heading" name="current" id="current">
					<SectionHeading
						id="current-projects-heading"
						title="いま取り組んでいること"
						titleEn="Now"
					/>
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							justifyContent: 'space-between',
							gap: '5',
						})}
					>
						<div className={css({ minWidth: '0' })}>
							<p
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: '2xl',
									fontWeight: '700',
									color: 'text.default',
								})}
							>
								{primaryCurrent?.name ?? CANON_CURRENT.heading}
							</p>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.7',
									color: { base: 'text.muted', _dark: 'mono.ink.secondary' },
									maxWidth: '44em',
								})}
							>
								{primaryCurrent?.statusJa}
							</p>
							{primaryRoster?.handwritten ? (
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'mono',
										fontSize: 'xs',
										color: 'text.muted',
									})}
								>
									{`${CANON_CURRENT.recordedLabel}: ${primaryRoster.handwritten.recordedOn}`}
								</p>
							) : null}
						</div>
						<Button
							as="a"
							href={CANON_CURRENT.nowHref}
							variant="secondary"
							data-testid="home-now-link"
						>
							現在の取り組みへ
						</Button>
					</div>
				</PageSection>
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
						title="サイトの状態"
						titleEn="Site status"
						description="このサイトが今動いているか。各サービスの到達性、ページビュー、訪問者の反応を 1 つの面にまとめています。"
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
		</div>
	);
}
