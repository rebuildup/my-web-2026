import type { ReactNode } from 'react';
import { css, cx } from '../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../editorial/pet';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Disclosure } from '../editorial/primitives/Disclosure';
import { Cluster, listResetClassName } from '../editorial/primitives/Flow';
import { Grid } from '../editorial/primitives/Grid';
import { MaterialSymbol } from '../editorial/primitives/MaterialSymbol';
import { PageSection } from '../editorial/primitives/PageSection';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/material-symbol-paths';
import { focusRing } from '../editorial/primitives/shared-styles';
import {
	MeltyActor,
	MeltySprite,
	SpatialRail,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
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
import { Hero, type HomeHeroWork } from './hero';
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
			{/* Issue #1384 — the spatial grammar (`docs/visual/
			    spatial-direction-2026.md`): one scroll-progress bus for
			    the whole page, the left-edge station spine, field
			    ribbons bleeding across section boundaries, Melty
			    walking the stations and the ink ledger tickers. Every
			    layer is decorative chrome — the sections below keep
			    owning their landmarks and reading order. */}
			<SpatialStage>
				<SpatialRail />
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
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: '4',
							})}
						>
							<a
								href="/"
								className={css({
									fontFamily: 'sans',
									fontSize: 'lg',
									fontWeight: '800',
									letterSpacing: '-0.02em',
									color: 'text.default',
									textDecoration: 'none',
									_focusVisible: focusRing,
								})}
							>
								rebuildup
							</a>
							<nav aria-label="Site">
								<Cluster
									as="ul"
									gap={{ base: '3', sm: '4' }}
									className={cx(
										listResetClassName,
										css({ fontFamily: 'sans', fontSize: 'sm', fontWeight: '600' }),
									)}
								>
									{[
										{ href: '/tools', label: 'Tools' },
										{ href: '/portfolio', label: 'Portfolio' },
										{ href: '/about', label: 'About' },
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
								</Cluster>
							</nav>
						</div>
					</Container>
				</header>
				{/* Issue #1384 — station H.00 ENTRY. The hero keeps owning
			    its PageSection landmark and h1 contract; the spatial
			    wrapper only adds the spine mark and Melty's opening
			    traverse (look → wave → idle over the hero's viewport
			    progress). */}
				<SpatialSection station={{ code: 'H.00', label: 'ENTRY', no: 'S.00' }}>
					<Hero works={data.heroWorks} />
					<MeltyActor
						schedule={[
							{ until: 0.4, strip: 'look' },
							{ until: 0.75, strip: 'wave' },
							{ until: 1, strip: 'idle' },
						]}
						width={96}
						height={104}
						className={css({
							left: '2%',
							bottom: '10%',
							display: { base: 'none', lg: 'block' },
						})}
					/>
				</SpatialSection>
				<main id="main">
					{/* Issue #1294 — the proof band leads the page: the works
				    the site stands behind come before the site guide,
				    the status dashboard and the ads. A visitor deciding
				    "can this person build" meets the evidence first.
				    Issue #1384 — station H.01 WORKS; its field ribbon
				    lets the design field erode the hero's bottom edge,
				    and Melty crosses the band (run → turn → wave). */}
					{selectedWorksBand ? (
						<SpatialSection
							station={{ code: 'H.01', label: 'WORKS', no: '№001–' }}
							ribbon={{ tone: 'field.design', overlap: '-80px', height: '80px' }}
						>
							<PageSection labelledBy="selected-works-heading" name="works" id="works">
								<SectionHeading
									id="selected-works-heading"
									eyebrow="Works"
									title="選んだ作品"
									titleEn="Selected works"
									description="デザインから実装まで一人で通した制作物を厳選して展示しています。"
								/>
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
							</PageSection>
							<MeltyActor
								schedule={[
									{ until: 0.35, strip: 'run-right' },
									{ until: 0.6, strip: 'dash-turn' },
									{ until: 0.85, strip: 'wave', flip: true },
									{ until: 1, strip: 'idle' },
								]}
								width={110}
								height={120}
								className={css({
									right: '4%',
									bottom: '12%',
									display: { base: 'none', lg: 'block' },
								})}
							/>
						</SpatialSection>
					) : null}
					{/* Issue #1384 — the ink ledger ticker: the page's own
				    index restated as a marquee strip between stations. */}
					<SpatialTicker
						label="Ledger"
						items={['my-web-2026', 'rebuildup', 'WEB · VIDEO · DESIGN', 'PORTFOLIO → /portfolio']}
					/>
					{/* Now records — curated representative slice; the full ordered
				    enumeration lives at /now (ADR-0022 C-8). Issue #1384 —
				    station H.02 NOW. No ribbon here: the ink ticker above
				    is already the boundary mark, and a field band would
				    paint over it. */}
					<SpatialSection station={{ code: 'H.02', label: 'NOW', no: '№T-01' }}>
						<CurrentProjects
							projects={data.projects}
							today={data.observedAt.slice(0, 10)}
							limit={4}
							seeAllHref="/now"
						/>
					</SpatialSection>
					{/* Site guide + capabilities — one merged destination grid
				    (Epic #1104 second pass; the transit-map station list and
				    the separate capabilities cards answered the same question).
				    Issue #1294: it now follows the proof band and the Now
				    records — "what exists here" is a wayfinding aid, not the
				    page's opening claim. */}
					{/* Issue #1384 — station H.03 EXPLORE; the writing field
				    erodes the Now band's bottom edge. */}
					<SpatialSection
						station={{ code: 'H.03', label: 'EXPLORE', no: 'S.02' }}
						ribbon={{ tone: 'field.writing', overlap: '-80px', height: '80px' }}
					>
						<ExploreSection today={data.observedAt.slice(0, 10)} />
					</SpatialSection>
					{/* Issue #1384 — second ledger strip: the ink band marks
				    the transition from wayfinding into the status
				    dashboard and the sponsored break. */}
					<SpatialTicker
						label="Index"
						items={['STATUS → /#status', 'NOW → /now', 'TOOLS → /tools', 'ABOUT → /about']}
					/>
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
					{/* Issue #1384 — station H.04 STATUS. No ribbon: the
				    leaderboard above is a real ad surface and a field
				    band must not paint over it. */}
					<SpatialSection station={{ code: 'H.04', label: 'STATUS', no: '02 — LIVE' }}>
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
								eyebrow="02 — Status"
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
					{/* Issue #1384 — station H.05 CONTACT closes the spine;
				    Melty's parting wave sits on the inverse field. */}
					<SpatialSection station={{ code: 'H.05', label: 'CONTACT', no: 'S.05' }}>
						<PageSection
							labelledBy="contact-cta-heading"
							rhythm="closing"
							tone="inverse"
							separator
							id="contact"
							name="contact"
						>
							<SectionHeading
								id="contact-cta-heading"
								eyebrow="03 — Contact"
								title="お問い合わせ"
								titleEn="Contact"
								description="現在 re-verified されている contact channel だけを掲載しています。Channel には用途別の説明が添えてあります。"
								variant="spread"
							>
								<Button as="a" href="/contact" variant="primary" data-testid="home-contact-link">
									<span lang="ja">Contact を見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
								</Button>
							</SectionHeading>
						</PageSection>
						<MeltySprite
							strip="wave"
							width={110}
							height={120}
							className={css({
								right: '4%',
								bottom: '14%',
								display: { base: 'none', lg: 'block' },
							})}
						/>
					</SpatialSection>
				</main>
				<Footer privacyNotice={data.privacyNotice} />
				<PetCompanion />
			</SpatialStage>
		</div>
	);
}
