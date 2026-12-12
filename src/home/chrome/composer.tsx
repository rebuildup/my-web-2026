import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FieldLog, FieldSection, Postcard } from '../../editorial/field-notes';
import type { CanonLeadRow } from '../../editorial/field-notes/canon.ts';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { NAV_STRIP_QUERY, PUBLIC_NAV_ITEMS } from '../../editorial/menu/PublicNav.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../../editorial/primitives/type/shared-styles.ts';
import { useMediaQuery } from '../../editorial/useMediaQuery.ts';
import { ExploreSection } from '../ExploreSection.tsx';
import type { HomeCounterData } from '../access/load.ts';
import { CounterTile } from '../access/tiles.tsx';
import {
	AdPortfolioNative,
	AdPortfolioProduct,
	AdToolLinkCard,
	AdToolNative,
	AdToolProduct,
	AdTopBanner,
	type HomeAdProject,
} from '../ads/placements.tsx';
import { DataSourceBadge } from '../dataSourceBadge.tsx';
import { GitHubActivityCard } from '../feed/GitHubActivityCard.tsx';
import type { HomeGitHubActivity } from '../feed/contract.ts';
import { FieldLogHero } from '../fieldlog/Hero.tsx';
import type { HomeProfileWork } from '../fieldlog/readme-works.ts';
import { CurrentProjects } from '../now/CurrentProjects.tsx';
import type { CurrentProjectRecord } from '../now/data/types.ts';
import { PresenceCard } from '../presence/Card.tsx';
import type { DiscordPresenceCard } from '../presence/types.ts';
import type { PrivacyNoticeData } from '../privacy/load.ts';
import type { HomeReactionsData } from '../reactions/load.ts';
import { ReactionsWidget } from '../reactions/widget.tsx';
import type { DataSourceDescriptor } from '../status/data-source.ts';
import type { SystemService, SystemServiceStatus } from '../status/health.ts';
import type { KnownIncident } from '../status/incidents.ts';
import { StatusTiles } from '../status/tiles.tsx';
import type { HomeLocale } from '../text/format.ts';
import { Footer } from './footer';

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
	 * Issue #1266 (goal §15) — the resolved canon lead works (goal
	 * §15.2 order), resolved by the route through
	 * `src/routes/portfolio/lead-works.ts`. Optional: an absent or
	 * empty list renders the hero without the spread.
	 */
	leadWorks?: readonly CanonLeadRow[];
	/** README cover images resolved against the published portfolio rows. */
	readmeWorks?: readonly HomeProfileWork[];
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
	/**
	 * Issue #1294 — the Selected Works band, composed by the ROUTE
	 * from the portfolio obligation's committed selection
	 * (`src/portfolio/selected.ts` → `components/SelectedWorks`).
	 * The home surface owns only the section frame and the "see all"
	 * exit; the band itself is ONE component so the index and the
	 * home page can never drift into two different selections or
	 * hierarchies — surfaces differ only in slice length. The band
	 * is a node, not loader data: loader payloads stay serializable
	 * and the route keeps the composition edge.
	 */
	selectedWorksBand?: ReactNode;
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

/* Issue #1266 v2 round-2 vision review — the masthead now shares
   `PublicNav`'s chrome contract instead of approximating it: the
   wordmark carries the same underline affordance, the roster links
   use the same ink/weight/underline grammar with the current page
   marked by weight AND rule thickness (never colour alone), and the
   strip collapses into a `Menu` disclosure under the SAME 44em
   container query (`NAV_STRIP_QUERY`) the subpages' nav uses, so
   Home no longer wraps its six links into three rows on mobile. */

/** Desktop-strip link — the `NavLink` desktop voice from PublicNav. */
const mastheadLinkClass = (isActive: boolean) =>
	css({
		display: 'inline-flex',
		alignItems: 'center',
		fontFamily: 'sans',
		fontSize: 'sm',
		fontWeight: isActive ? '700' : '600',
		color: isActive ? 'text.default' : 'text.muted',
		textDecoration: 'underline',
		textUnderlineOffset: '0.18em',
		textDecorationThickness: isActive ? '2px' : '1px',
		whiteSpace: 'nowrap',
		paddingBlock: '1',
		_hover: { color: 'text.default', textDecorationThickness: '2px' },
		_focusVisible: focusRing,
	});

/** Mobile-panel link — the `NavLink` mobile voice from PublicNav. */
const mastheadMobileLinkClass = (isActive: boolean) =>
	css({
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: '2',
		width: '100%',
		paddingBlock: '3',
		paddingInline: '2',
		borderRadius: 'md',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: isActive ? 'border.strong' : 'border.subtle',
		fontFamily: 'sans',
		fontSize: 'md',
		fontWeight: isActive ? '700' : '600',
		color: isActive ? 'text.default' : 'text.muted',
		textDecoration: 'underline',
		textUnderlineOffset: '0.18em',
		textDecorationThickness: isActive ? '2px' : '1px',
		_hover: { backgroundColor: 'bg.surface', textDecorationThickness: '2px' },
		_focusVisible: focusRing,
	});

/**
 * The collapsed-menu disclosure. `<details>`/`<summary>` gives the
 * toggle for free — no menu state, no effect, and it stays operable
 * with JavaScript disabled. The `fn-menu-*` marker classes are plain
 * hooks the `[open]` rules below swap; the nav's own strip query
 * decides which face is visible.
 */
const mastheadMenuClass = /*#__PURE__*/ css({
	position: 'relative',
	[NAV_STRIP_QUERY]: { display: 'none' },
	'& .fn-menu-state-closed': { display: 'inline-flex' },
	'& .fn-menu-state-open': { display: 'none' },
	'&[open] .fn-menu-state-closed': { display: 'none' },
	'&[open] .fn-menu-state-open': { display: 'inline-flex' },
});

const mastheadMenuSummaryClass = /*#__PURE__*/ css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '2',
	height: '9',
	paddingInline: '3',
	borderRadius: 'md',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.canvas',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	cursor: 'pointer',
	listStyle: 'none',
	'&::-webkit-details-marker': { display: 'none' },
	_focusVisible: focusRing,
});

const mastheadMenuPanelClass = /*#__PURE__*/ css({
	position: 'absolute',
	insetInlineEnd: '0',
	top: 'calc(100% + 6px)',
	zIndex: '20',
	minWidth: '14rem',
	padding: '2',
	backgroundColor: 'note.stock',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
	boxShadow: 'md',
});

/**
 * Canonical composition for GET /.
 *
 * The route owns routing; this component owns the home reading order.
 * Individual sections keep their own change reasons below src/home/.
 *
 * Reading order (Issue #31 spread; Issue #884 merged the three
 * "is this site up right now" blocks into one section; Issue #1108
 * second pass merged the site guide and the capabilities grid into
 * one explore section):
 *   - Hero             (page entry; own 4/8 grid)
 *   - 00 — Now         (current projects; committed snapshot, Issue #316)
 *   - 01 — Explore     (merged site guide + capabilities; classified
 *                       destination grid, Epic #1104)
 *   - 02 — Status      (site status; spread SectionHeading with three
 *                       `h3` blocks: platform health / reactions /
 *                       page views). The three blocks answer ONE
 *                       visitor question — "is this site working
 *                       right now" — so they share one `<h2>` instead
 *                       of consuming three of the page's judgements
 *                       (Issue #764 IA proposal §5.2, Issue #884).
 *   - 03 — Contact     (re-verified public channels only)
 *   - Footer            (edition / identity / index / privacy notice)
 *
 * The companion character (Issue #274) is NOT a section: owner
 * instruction 2026-11-01 moved Melty to a page-level floating overlay
 * (`src/editorial/pet/`), so it is drawn once at the end of the page
 * and owns no eyebrow, heading or reading-order position.
 *
 * Branch 43 redesign: every body section now participates in the
 * shared editorial coordinate system (`<Container>` →
 * `<SectionHeading variant="spread">`). Issue #884 goes one step
 * further for the status blocks: reactions and the page-view counter
 * keep their own content but no longer open their own top-level
 * section — they are `h3` sub-blocks of "サイトの状態".
 */
export function HomePage({ data, locale, timeZone, selectedWorksBand }: HomePageProps) {
	// Issue #1110 — the two ambient-signal widgets (GitHub activity,
	// Discord presence) collapse behind a disclosure on narrow
	// viewports: they are secondary signals, and stacking all five
	// widgets made the status section a third of the mobile page.
	// Desktop keeps them expanded. `useMediaQuery` resolves to the
	// desktop snapshot during SSR and hydration, so the server
	// document renders them open; a narrow client closes the
	// disclosure once mounted. With JavaScript disabled the details
	// stays open on every viewport — the ambient signals remain
	// reachable through the native summary toggle.
	const isDesktop = useMediaQuery('(width >= 1024px)');
	return (
		// Issue #767 — the page reserves the bottom-right corridor the
		// fixed companion occupies, so the reading column never scrolls
		// under it. See `src/editorial/pet/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			{/* Issue #1266 (proposal K) — the whole page is one bound
			    field notebook: `FieldLog` paints the paper ground, the
			    graph ruling and the binding spine; every section below
			    composes the notebook grammar on top of it. */}
			<FieldLog>
				<SkipLink />
				{/* Issue #925 — publisher masthead. Real ad surfaces never show
			    a leaderboard without the site chrome it belongs to; the
			    wordmark + section links are what make the banner below
			    read as "this publisher's ad slot" rather than a floating
			    banner. */}
				<header
					className={css({
						// Vision-review fix (Issue #1266 v2 round 3): the
						// bar used a flat `4` (16 px) block padding while
						// `PublicNav`'s strip pads `3` below `md`, so the
						// Home chrome stood 8 px taller than the other
						// four routes' at phone width. The same
						// responsive pair keeps logo and Menu on the
						// same baselines on every route.
						paddingBlock: { base: '3', md: '4' },
						// Vision-review fix (Issue #1266 v2 round 2): the bar
						// used to float on the paper ground while every
						// subpage's `PublicNav` strip paints `bg.canvas`;
						// the masthead now takes the same ground so Home
						// and the five other routes share one chrome.
						backgroundColor: 'bg.canvas',
						borderBottomWidth: '1px',
						borderBottomStyle: 'solid',
						borderBottomColor: 'border.subtle',
						// The strip/menu swap reads the SAME container query
						// `PublicNav` uses (Issue #777). The query container
						// is the full-width bar — the same box `PublicNav`'s
						// `<nav>` occupies — so the 44em threshold lands on
						// the same viewport widths on every route.
						containerType: 'inline-size',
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
								aria-label="samuido — Home"
								className={css({
									display: 'inline-flex',
									alignItems: 'baseline',
									gap: '2',
									fontFamily: 'heading',
									fontSize: 'lg',
									fontWeight: '700',
									letterSpacing: '-0.02em',
									color: 'text.default',
									// The wordmark is a link, and `text.accent` is
									// ink now (Issue #887): the underline is the
									// affordance — same treatment PublicNav's
									// brand mark carries.
									textDecoration: 'underline',
									textUnderlineOffset: '0.18em',
									textDecorationThickness: '1px',
									textDecorationColor: 'border.strong',
									_hover: {
										textDecorationThickness: '2px',
										textDecorationColor: 'currentColor',
									},
									_focusVisible: focusRing,
								})}
							>
								{/* Issue #1266 v2 vision review — the masthead
								    used to brand the page "rebuildup" while every
								    other surface brands it "samuido"; the wordmark
								    and the roster now match `PublicNav` exactly. */}
								samuido
							</a>
							<nav
								aria-label="Site"
								className={css({
									display: 'flex',
									alignItems: 'center',
									gap: '5',
									minWidth: '0',
								})}
							>
								{/* Desktop strip — the `PublicNav` contract: one
								    line, never wrapped; below 44em of the nav's own
								    font size it steps out entirely and the Menu
								    disclosure takes over (previously the six links
								    wrapped into three rows on phones). */}
								<ul
									className={cx(
										listResetClassName,
										css({
											display: 'none',
											flexWrap: 'nowrap',
											alignItems: 'center',
											gap: '5',
											[NAV_STRIP_QUERY]: { display: 'flex' },
										}),
									)}
								>
									{PUBLIC_NAV_ITEMS.map((item) => {
										const isActive = item.to === '/';
										return (
											<li key={item.to}>
												<a
													href={item.to}
													aria-current={isActive ? 'page' : undefined}
													aria-label={`${item.labelJa} / ${item.labelEn}`}
													className={mastheadLinkClass(isActive)}
												>
													<span lang="ja">{item.labelJa}</span>
												</a>
											</li>
										);
									})}
								</ul>
								{/* Mobile menu — the same collapsed affordance
								    `PublicNav` ships (Menu / Close, panel of the
								    same links), implemented as a native
								    `<details>` so no menu state is needed. */}
								<details className={mastheadMenuClass}>
									<summary className={mastheadMenuSummaryClass}>
										<span
											className={cx(
												css({ alignItems: 'center', gap: '2' }),
												'fn-menu-state-closed',
											)}
										>
											<span aria-hidden="true">☰</span>
											<span>Menu</span>
										</span>
										<span
											className={cx(css({ alignItems: 'center', gap: '2' }), 'fn-menu-state-open')}
										>
											<span aria-hidden="true">✕</span>
											<span>Close</span>
										</span>
									</summary>
									<div className={mastheadMenuPanelClass}>
										<ul
											className={cx(
												listResetClassName,
												css({
													display: 'flex',
													flexDirection: 'column',
													gap: '1',
												}),
											)}
										>
											{PUBLIC_NAV_ITEMS.map((item) => {
												const isActive = item.to === '/';
												return (
													<li key={item.to}>
														<a
															href={item.to}
															aria-current={isActive ? 'page' : undefined}
															aria-label={`${item.labelJa} / ${item.labelEn}`}
															className={mastheadMobileLinkClass(isActive)}
														>
															<span lang="ja">{item.labelJa}</span>
															<span
																aria-hidden="true"
																lang="en"
																className={css({
																	fontFamily: 'mono',
																	fontSize: 'xs',
																	letterSpacing: '0.04em',
																	textTransform: 'uppercase',
																	color: 'text.muted',
																})}
															>
																{item.labelEn}
															</span>
														</a>
													</li>
												);
											})}
										</ul>
									</div>
								</details>
							</nav>
						</div>
					</Container>
				</header>
				<FieldLogHero leadWorks={data.leadWorks} logDate={data.observedAt.slice(0, 10)} />
				<main id="main">
					{/* Issue #1294 — the proof band leads the page: the works
				    the site stands behind come before the site guide,
				    the status dashboard and the ads. A visitor deciding
				    "can this person build" meets the evidence first. */}
					{selectedWorksBand ? (
						<FieldSection
							id="works"
							name="works"
							labelledBy="selected-works-heading"
							eyebrow="CH.01 — Works"
							title="選んだ作品"
							titleEn="Selected works"
							description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
							fig="FIG.02"
						>
							{selectedWorksBand}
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
						</FieldSection>
					) : null}
					{/* Now records — concise summary pointing to /now (ADR-0022 C-8). */}
					<CurrentProjects
						projects={data.projects}
						today={data.observedAt.slice(0, 10)}
						limit={2}
						density="compact"
						seeAllHref="/now"
					/>
					{/* Site guide + capabilities — one merged destination grid
				    (Epic #1104 second pass; the transit-map station list and
				    the separate capabilities cards answered the same question).
				    Issue #1294: it now follows the proof band and the Now
				    records — "what exists here" is a wayfinding aid, not the
				    page's opening claim. */}
					<ExploreSection today={data.observedAt.slice(0, 10)} />
					{/* Round-5 review (Issue #1266): the ad slot, the
					    development data-source badge and the leaderboard
					    used to arrive as three unrelated Containers at
					    chapter rhythm, so the run from the site guide to
					    「サイトの状態」 read as one undifferentiated wall.
					    They are now ONE marked interleaf — a sunken
					    band with its own mono eyebrow — so the reader
					    sees the advertising / environment break as a
					    break and the status chapter as the next thing
					    to read. */}
					<div
						className={css({
							// Round-20 review (Issue #1266, g03): the ad +
							// environment zone is a full-measure sunken
							// band — the recessed ground that marks the
							// advertising / environment break before the
							// status chapter. Round-24 (g03): the status
							// chapter lifted to `raised`, so this band
							// and the status plate are now two distinct
							// surfaces — the break reads as a break. The
							// bottom hairline is gone — the status
							// section's own separator is the divider.
							paddingBlock: '6',
							backgroundColor: 'bg.subtle',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
						})}
					>
						<Container>
							<p
								className={css({
									margin: '0',
									marginBlockEnd: '4',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.1em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								Interleaf — Advertising & runtime
							</p>
							<div className={css({ marginBlock: '4' })}>
								<AdToolLinkCard />
							</div>
							{data.dataSource ? <DataSourceBadge source={data.dataSource} /> : null}
							<div className={css({ marginBlockStart: '4' })}>
								<AdTopBanner />
							</div>
						</Container>
					</div>
					{/* Round-24 review (Issue #1266, g03 — index
					    polish): the ad/env interleaf, the status
					    section and the sponsored band used to share
					    ONE `bg.subtle` ground, so the page's whole
					    back half read as a single grey mass with no
					    chapter breaks. The 稼働情報 chapter now
					    mounts on `raised` — one lifted plate that
					    keeps the status facts together as a single
					    block — so the run reads ad break (sunken)
					    → status plate (raised) → sponsored break
					    (sunken, now with its own separator rule)
					    → contact (ground). Each surface switch is
					    a chapter mark, and the flow toward
					    お問い合わせ regains its beats. */}
					<FieldSection
						labelledBy="site-status-heading"
						tone="raised"
						separator
						id="status"
						name="status"
						eyebrow="CH.03 — Status"
						title="サイトの状態"
						titleEn="Site status"
						description="このサイトの稼働状況、ページビュー、訪問者の反応を 1 つの面にまとめています。"
						fig="FIG.03"
					>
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
					</FieldSection>
					{/* ad slot: sponsored pair — native + product units share one
				    labelled region instead of a sticky rail. v13 review: the
				    bare section blurred into the content flow, so the zone
				    takes the `sunken` tone — an ad break should read as a
				    different surface, not as more article. */}
					<PageSection labelledBy="sponsored-heading" tone="sunken" separator name="sponsored">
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
					<PageSection
						labelledBy="contact-cta-heading"
						rhythm="closing"
						separator
						id="contact"
						name="contact"
					>
						{/* The log's closing is a post card: the contact
					    channel is addressed to the researcher rather than
					    announced as another CTA. */}
						<Postcard
							eyebrow="POST CARD — CH.04"
							title="お問い合わせ / Contact"
							headingId="contact-cta-heading"
							stamp="REPLY"
						>
							<p
								className={css({
									color: 'text.secondary',
									fontSize: 'md',
									lineHeight: '1.7',
									margin: '0',
								})}
							>
								利用可能な連絡先を用途別に掲載しています。
							</p>
							<div className={css({ marginBlockStart: '6' })}>
								<Button as="a" href="/contact" variant="primary" data-testid="home-contact-link">
									<span lang="ja">Contact を見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
								</Button>
							</div>
						</Postcard>
					</PageSection>
				</main>
				<Footer privacyNotice={data.privacyNotice} />
			</FieldLog>
			<PetCompanion />
		</div>
	);
}
