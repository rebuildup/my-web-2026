import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/pet';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { Cluster, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { focusRing } from '../../editorial/primitives/shared-styles';
import {
	FilmFrame,
	FilmPerforation,
	GrainOverlay,
	Projectorist,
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
	color: 'text.muted',
	textWrap: 'pretty',
});

/* ------------------------------------------------------------------ */
/* Masthead                                                            */
/* ------------------------------------------------------------------ */

function MastheadNav() {
	return (
		<nav aria-label="Site">
			<Cluster
				as="ul"
				gap={{ base: '4', sm: '6' }}
				className={cx(
					listResetClassName,
					css({ fontFamily: 'mono', fontSize: 'xs', letterSpacing: '0.12em' }),
				)}
			>
				{[
					{ href: '/tools', label: 'TOOLS' },
					{ href: '/portfolio', label: 'PORTFOLIO' },
					{ href: '/about', label: 'ABOUT' },
				].map((item) => (
					<li key={item.href}>
						<a
							href={item.href}
							className={css({
								color: 'text.inverse',
								opacity: '0.75',
								textDecoration: 'none',
								_hover: { opacity: '1', textDecoration: 'underline' },
								_focusVisible: focusRing,
							})}
						>
							{item.label}
						</a>
					</li>
				))}
			</Cluster>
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
			<Projectorist size={110} beam="right" className={css({ alignSelf: 'center' })} />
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
							aspectRatio="3 / 4"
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
			className={css({ overflowX: 'clip' })}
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
							color: 'text.muted',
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
					<HeroFilmStrip works={reel.slice(0, 5)} />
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
	return (
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<ScreeningMasthead marquee="Now showing" title="rebuildup" titleHref="/" timecodeSeed={2}>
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
				<Container>
					<div className={css({ paddingBlock: '4' })}>
						<AdTopBanner />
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
				<SceneBreak scene={5} label="Exit" timecodeSeed={71} />
				<ExitBand />
			</main>
			<Footer privacyNotice={data.privacyNotice} />
			<PetCompanion />
		</div>
	);
}
