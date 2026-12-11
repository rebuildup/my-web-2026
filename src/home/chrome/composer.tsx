import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot/index.ts';
import { NAV_STRIP_QUERY, PUBLIC_NAV_ITEMS } from '../../editorial/menu/PublicNav.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../../editorial/primitives/type/shared-styles.ts';
import { useMediaQuery } from '../../editorial/useMediaQuery.ts';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { Shelf } from '../../editorial/workshop/surfaces/shelf.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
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
import { Hero, type HomeHeroWork } from '../hero.tsx';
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
	 * Issue #1339 — the hero's evidence rail: up to three resolved
	 * selection entries that have a usable cover, mapped by the route
	 * into the narrow `HomeHeroWork` shape (`home` never imports the
	 * portfolio obligation). Optional: an absent or empty list
	 * renders the hero exactly as it was before the evidence rail.
	 */
	heroWorks?: readonly HomeHeroWork[];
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
	fontFamily: 'mono',
	fontSize: 'sm',
	fontWeight: '700',
	lineHeight: '1.25',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.default',
	textWrap: 'balance',
	// Issue #1266 — the status blocks read as equipment labels screwed
	// to the pegboard: two metal screw heads mark the label's ends.
	position: 'relative',
	paddingInlineStart: '5',
	'&::before': {
		content: '""',
		position: 'absolute',
		left: '0',
		top: '50%',
		width: '8px',
		height: '8px',
		borderRadius: 'full',
		backgroundColor: 'workshop.metal',
		boxShadow: 'inset 0 1px 2px rgba(11, 16, 32, 0.4)',
		transform: 'translateY(-50%)',
	},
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

// Load-bearing annotation: a module-level css() in an entry-reachable module
// gives it top-level side effects — same contract as the class names above.
/**
 * Issue #1266 round-3 review — the in-content ad breaks get ONE
 * frame: a hairline tray the units sit inside, so each ad reads as
 * a contained interruption of the reading flow with the same inset
 * and the same `10`-unit beat above and below, instead of two ad
 * formats dropped into the page with ad-hoc margins. The tray is
 * deliberately quieter than the sponsored zone's `sunken` section —
 * it marks "an ad unit inside the article", not a destination.
 */
const adBreakTrayClassName = /*#__PURE__*/ css({
	padding: '4',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
	backgroundColor: 'bg.subtle',
});

/**
 * The masthead's roster rows — one `<li>` per `PUBLIC_NAV_ITEMS`
 * entry, shared by the desktop strip and the compact menu so the two
 * faces can never drift apart (Issue #1266 vision review).
 *
 * `menu` switches the link box from the strip's inline label to the
 * panel's full-width row; the destinations and accessible names are
 * identical either way.
 *
 * Issue #1266 round-2 vision review — the emphasis contract is
 * `PublicNav`'s, restated here because the home keeps its own chrome
 * (`e2e/nav.spec.ts` pins the `Public` landmark exclusion): every
 * link carries the underline affordance, and the current location —
 * always `/` on this surface — gets `aria-current="page"`, the
 * heavier weight, the darker ink and the thicker rule, exactly like
 * `NavLink` in `src/editorial/nav/PublicNav.tsx`. The compact-menu
 * rows also carry the EN eyebrow the subpage panel shows, so the two
 * menus read the same.
 */
function mastheadNavItems(menu = false) {
	return PUBLIC_NAV_ITEMS.map((item) => {
		const isActive = item.to === '/';
		return (
			<li key={item.to}>
				<a
					href={item.to}
					aria-label={`${item.labelJa} / ${item.labelEn}`}
					aria-current={isActive ? 'page' : undefined}
					className={css({
						display: 'inline-flex',
						alignItems: 'center',
						gap: '2',
						paddingBlock: menu ? '3' : '1',
						paddingInline: menu ? '2' : '0',
						fontWeight: isActive ? '700' : '600',
						color: isActive ? 'text.default' : 'text.muted',
						// Direction B (Issue #887), same as PublicNav:
						// the underline is the affordance; the current
						// page thickens it rather than colouring alone.
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: isActive ? '2px' : '1px',
						whiteSpace: 'nowrap',
						borderRadius: menu ? 'md' : undefined,
						transition: 'color 120ms ease',
						...(!menu && {
							_hover: { color: 'text.default', textDecorationThickness: '2px' },
						}),
						...(menu && {
							_hover: { backgroundColor: 'bg.surface', textDecorationThickness: '2px' },
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: isActive ? 'border.strong' : 'border.subtle',
						}),
						_focusVisible: focusRing,
					})}
				>
					<span lang="ja">{item.labelJa}</span>
					{menu ? (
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
					) : null}
				</a>
			</li>
		);
	});
}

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
			<SkipLink />
			{/* Issue #925 — publisher masthead. Real ad surfaces never show
			    a leaderboard without the site chrome it belongs to; the
			    wordmark + section links are what make the banner below
			    read as "this publisher's ad slot" rather than a floating
			    banner. */}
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
							position: 'relative',
							// The strip's collapse threshold is PublicNav's
							// own container query (Issue #777): the roster
							// steps down into the compact menu exactly when
							// it would no longer fit on one line.
							containerType: 'inline-size',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '4',
						})}
					>
						{/* Issue #1266 vision review — the masthead used to
						    answer to a different site: "rebuildup" with a
						    three-item English strip, while every other
						    public route carries `PublicNav`'s "samuido"
						    brand and the six-item Japanese roster. The
						    home keeps its own chrome (the e2e contract
						    deliberately mounts no `PublicNav` here —
						    `e2e/nav.spec.ts`), so the unification is at
						    the VOCABULARY level: same brand mark, same
						    `PUBLIC_NAV_ITEMS` destinations and labels,
						    same landmark name. */}
						<a
							href="/"
							aria-label="samuido — Home"
							className={css({
								fontFamily: 'sans',
								fontSize: 'lg',
								fontWeight: '800',
								letterSpacing: '-0.02em',
								color: 'text.default',
								// Issue #1266 round-2 vision review — the same
								// underline affordance PublicNav's brand mark
								// carries (rule ink, thickens on hover), so the
								// two headers read as one chrome.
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
							samuido
						</a>
						{/* NOT `aria-label="Public"`: `e2e/nav.spec.ts`
						    pins the home exclusion by that exact landmark
						    name, and this masthead is home chrome, not the
						    opt-in `PublicNav`. Same destinations, own
						    landmark name. */}
						<nav
							aria-label="Site"
							className={css({
								position: 'relative',
								display: 'flex',
								alignItems: 'center',
							})}
						>
							{/* The desktop strip — the same one-line roster
							    PublicNav draws, hidden exactly when the
							    container query says it would wrap. */}
							<ul
								className={css({
									display: 'none',
									margin: '0',
									padding: '0',
									listStyle: 'none',
									gap: { base: '3', sm: '4' },
									flexWrap: 'nowrap',
									alignItems: 'center',
									fontFamily: 'sans',
									fontSize: 'sm',
									fontWeight: '600',
									[NAV_STRIP_QUERY]: { display: 'flex' },
								})}
							>
								{mastheadNavItems()}
							</ul>
							{/* The compact menu — PublicNav's collapsed
							    face. A native <details> keeps the affordance
							    working without client JS; the home route
							    unmounts this masthead on navigation, so the
							    open state cannot linger over another page. */}
							<details
								className={css({
									[NAV_STRIP_QUERY]: { display: 'none' },
								})}
							>
								<summary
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
										borderColor: 'border.subtle',
										backgroundColor: 'bg.canvas',
										color: 'text.default',
										fontFamily: 'sans',
										fontSize: 'sm',
										fontWeight: '600',
										cursor: 'pointer',
										listStyle: 'none',
										'&::-webkit-details-marker': { display: 'none' },
										_focusVisible: {
											outline: '2px solid {colors.border.focus}',
											outlineOffset: '2px',
										},
									})}
								>
									<span aria-hidden="true">☰</span>
									<span>Menu</span>
								</summary>
								<ul
									className={css({
										position: 'absolute',
										top: 'full',
										right: '0',
										zIndex: '20',
										display: 'flex',
										flexDirection: 'column',
										gap: '1',
										margin: '0',
										padding: '3',
										listStyle: 'none',
										minWidth: '44',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: 'border.subtle',
										borderRadius: 'md',
										backgroundColor: 'bg.canvas',
										boxShadow: '0 12px 28px rgba(11, 16, 32, 0.22)',
										fontFamily: 'sans',
										fontSize: 'md',
										fontWeight: '600',
										// A closed <details> hides this panel on
										// its own — no open-state CSS needed.
									})}
								>
									{mastheadNavItems(true)}
								</ul>
							</details>
						</nav>
					</div>
				</Container>
			</header>
			<Hero works={data.heroWorks} />
			<main id="main">
				{/* Issue #1294 — the proof band leads the page: the works
				    the site stands behind come before the site guide,
				    the status dashboard and the ads. A visitor deciding
				    "can this person build" meets the evidence first. */}
				{selectedWorksBand ? (
					<PageSection
						labelledBy="selected-works-heading"
						name="works"
						id="works"
						className={css({ overflowX: 'clip' })}
					>
						<SectionHeading
							id="selected-works-heading"
							eyebrow="Works"
							title="すべての制作物を見る"
							titleEn="Portfolio archive"
							description="上の代表作に加えて、ツール開発・Web とグラフィック・映像制作の公開作品を分野ごとに一覧できます。"
						/>
						{/* Issue #1266 — concise shelf index cue into /portfolio
						    so Home never duplicates the Hero's 3 lead cards. */}
						<Shelf className={css({ marginBlock: '6' })}>{selectedWorksBand}</Shelf>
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
								すべての作品一覧へ
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
							</a>
						</div>
					</PageSection>
				) : null}
				{/* Now records — curated representative slice; the full ordered
				    enumeration lives at /now (ADR-0022 C-8). */}
				<CurrentProjects
					projects={data.projects}
					today={data.observedAt.slice(0, 10)}
					limit={4}
					seeAllHref="/now"
				/>
				{/* Site guide + capabilities — one merged destination grid
				    (Epic #1104 second pass; the transit-map station list and
				    the separate capabilities cards answered the same question).
				    Issue #1294: it now follows the proof band and the Now
				    records — "what exists here" is a wayfinding aid, not the
				    page's opening claim. */}
				<ExploreSection today={data.observedAt.slice(0, 10)} />
				{/* ad slot: in-feed link card — round-3 review: the
				    break sits in the shared tray frame so its inset and
				    beat match the leaderboard break below. */}
				<Container>
					<div className={css({ marginBlock: '10' })}>
						<div className={adBreakTrayClassName}>
							<AdToolLinkCard />
						</div>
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
					<div className={css({ marginBlock: '10' })}>
						<div className={adBreakTrayClassName}>
							<AdTopBanner />
						</div>
					</div>
				</Container>
				<PageSection
					labelledBy="site-status-heading"
					id="status"
					name="status"
					// Issue #1266 — the status section is the workshop's
					// pegboard wall: the instruments (health tiles,
					// reactions, counter, ambient signals) hang on it.
					// Round-3 review — it shares the guide section's
					// pegboard AND ground (no `sunken` step), so guide →
					// status reads as ONE wall continuing from the cork
					// works band instead of three unrelated formats;
					// the heading / rule / whitespace rhythm then
					// matches the first half's sections.
					className={css({
						backgroundImage: workshopTextures.pegboard,
						backgroundSize: '96px 96px',
					})}
				>
					<WorkshopInk>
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
							eyebrow="02 — Status"
							title="サイトの状態"
							titleEn="Site status"
							description="このサイトの稼働状況、ページビュー、訪問者のリアクションを 1 つの面にまとめています。"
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
					</WorkshopInk>
				</PageSection>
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
				<PageSection
					labelledBy="contact-cta-heading"
					rhythm="closing"
					tone="inverse"
					separator
					id="contact"
					name="contact"
				>
					{/* Issue #1266 — the contact band is the workshop's
					    来客カウンター: the CTA stands on the inverse plate
					    and a wood counter edge runs beneath it. */}
					<div className={css({ position: 'relative', paddingBlockEnd: '14' })}>
						<SectionHeading
							id="contact-cta-heading"
							eyebrow="03 — Contact"
							title="お問い合わせ"
							titleEn="Contact"
							description="現在確認済みの連絡先だけを掲載しています。窓口ごとに用途の案内を添えています。"
							variant="spread"
						>
							<Button as="a" href="/contact" variant="primary" data-testid="home-contact-link">
								<span lang="ja">Contact を見る</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
							</Button>
						</SectionHeading>
						<div
							aria-hidden="true"
							className={css({
								position: 'absolute',
								insetInline: '-16px',
								bottom: '0',
								height: '12',
								backgroundColor: 'workshop.benchPale',
								backgroundImage: workshopTextures.woodPale,
								backgroundSize: '240px 120px',
								borderRadius: '4px 4px 0 0',
								boxShadow: '0 -6px 18px rgba(11, 16, 32, 0.2)',
								// The counter's front lip — the plank's thickness.
								'&::after': {
									content: '""',
									position: 'absolute',
									insetInline: '0',
									bottom: '-8px',
									height: '8px',
									backgroundColor: 'workshop.benchDeep',
									borderRadius: '0 0 4px 4px',
								},
							})}
						/>
					</div>
				</PageSection>
			</main>
			<Footer privacyNotice={data.privacyNotice} />
			<PetCompanion />
		</div>
	);
}
