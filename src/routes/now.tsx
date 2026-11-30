import { createFileRoute } from '@tanstack/react-router';
import { css, cx } from '../../styled-system/css';
import { PublicNav } from '../editorial/nav';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/nav/Breadcrumbs';
import { breadcrumbsChrome } from '../editorial/nav/Breadcrumbs.styles';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { MaterialSymbol } from '../editorial/primitives/MaterialSymbol';
import { TextLink } from '../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/material-symbol-paths';
import { ledeSansLg, noteMonoSm, pageTitle } from '../editorial/primitives/shared-styles';
import { VenueShell } from '../editorial/venue';
import { VenueRoom } from '../editorial/venue/floor-plan';
import { GITHUB_PROJECT_ID_PREFIX } from '../home/activity/snapshot';
import { CurrentProjects, currentProjectsSummary } from '../home/current/CurrentProjects';
import type { CurrentProjectRecord } from '../home/current/types';
import { NowFocusGrid } from './now/NowFocus';
import { getNowRouteData } from './now/load';

/**
 * `/now` — the "current activity" page (Issue #1108, ADR-0022 C-8;
 * redesigned Issue #1297; restructured Issue #1316; rebuilt for
 * Issue #1266 round 3).
 *
 * Proposal C (the-venue) composition — the page is the building's
 * STUDIO FLOOR, not a section stack:
 *
 *   LOBBY — the entrance: the page title as the wall text and the
 *        scale sentence; the wall is left open for the title.
 *   RECORDS — the GitHub-observed records, read first like the
 *        building's service logs.
 *   ARCHIVE — the owner-named enumeration, with the IN-FOCUS
 *        roster hung inside as the room's current exhibition,
 *        closing with the pointer to `/activity`.
 *   EXIT — the inverse closing band toward `/contact`.
 *
 * Data obligations are unchanged: records come from
 * `getCurrentProjects`, the focus covers resolve fail-soft in
 * `src/routes/now/load.ts`.
 */
export const Route = createFileRoute('/now')({
	loader: () => getNowRouteData(),
	head: () => {
		const title = '現在地 / Where I am now — rebuildup.dev';
		const description =
			'続けているプロジェクトと、最近動いたリポジトリ。いま注力しているものから、値の出所（手書き / git / GitHub）まで掲載しています。';
		const url = 'https://rebuildup.dev/now';
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: NowRoute,
});

const summaryClassName = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	margin: '0',
});

const sectionBodyClassName = css({ marginBlockStart: '10' });

const observedFooterClassName = css({ marginBlockStart: '8' });

const plaque = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.2em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const vitrine = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
});

const roomHead = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
	gap: { base: '6', lg: '10' },
	marginBlockStart: '6',
});

/** The GitHub-observed half of the published list (`gh-*` ids). */
function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

function NowRoute() {
	const { projects, today, focus } = Route.useLoaderData();
	const summary = currentProjectsSummary(projects, today);
	const named = projects.filter((record) => !isGithubObserved(record));
	const observed = projects.filter(isGithubObserved);
	const hasFocus = focus.length > 0;
	return (
		<VenueShell>
			<div data-floor-room="R.03">
				<PublicNav />
				<Breadcrumbs className={breadcrumbsChrome} />
				<BreadcrumbJsonLd />
				{/* Lobby — the entrance: wall text + current exhibition */}
				<VenueRoom code="L.00" label="Lobby" no="/ ENTRANCE">
					<header className={css({ paddingBlock: { base: '16', lg: '24' } })}>
						<Container>
							{/* Proposal C — the lobby wall: a slim directory
							    band carries the plaque and room code, the wall
							    text runs full measure beneath it, and the
							    current exhibition hangs as one full-width
							    vitrine below — a museum entrance, not a
							    two-column card. */}
							<div
								className={css({
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'baseline',
									gap: '6',
									flexWrap: 'wrap',
								})}
							>
								<p className={cx(plaque, css({ margin: '0' }))}>
									rebuildup.dev · /now · committed snapshot — no live fetch
								</p>
								<p className={css({ ...noteMonoSm, margin: '0', color: 'text.muted' })}>
									L.00 / ENTRANCE
								</p>
							</div>
							<div className={css({ paddingBlock: { base: '10', lg: '14' } })}>
								<h1 id="now-hero-title" className={css(pageTitle, { marginBlockStart: '4' })}>
									現在地{' '}
									<span
										className={css({
											display: 'block',
											fontFamily: 'heading',
											fontSize: '2xl',
											fontWeight: '700',
											letterSpacing: '-0.02em',
											lineHeight: '1.2',
											color: 'text.default',
											marginBlockStart: '2',
										})}
									>
										Where I am now
									</span>
								</h1>
								<p
									className={css(ledeSansLg, {
										marginBlockStart: '6',
										maxWidth: '46rem',
										textWrap: 'pretty',
									})}
								>
									続けているプロジェクトと、最近動いたリポジトリ。いま注力しているものから読み始められるよう、値の出所（手書き
									/ git / GitHub）を一つずつ添えています。
								</p>
								{summary ? (
									<p
										data-testid="home-current-projects-summary"
										className={cx(summaryClassName, css({ marginBlockStart: '6' }))}
									>
										{summary}
									</p>
								) : null}
							</div>
						</Container>
					</header>
				</VenueRoom>
				<main id="main">
					{/* Records — the observed enumeration */}
					<VenueRoom code="R.07" label="Records" no={`/ ${observed.length} ENTRIES`}>
						<section
							className={css({ paddingBlock: { base: '14', lg: '20' } })}
							aria-labelledby="now-observed-heading"
							data-testid="now-observed-section"
						>
							<Container>
								<div className={roomHead}>
									<div>
										<h2
											id="now-observed-heading"
											className={css({
												margin: '0',
												fontFamily: 'heading',
												fontSize: { base: '2xl', lg: '3xl' },
												fontWeight: '700',
												letterSpacing: '-0.02em',
												lineHeight: '1.15',
												color: 'text.default',
											})}
										>
											GitHub で観測されたリポジトリ
										</h2>
									</div>
									<p
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'md',
											lineHeight: '1.6',
											color: 'text.muted',
											textWrap: 'pretty',
										})}
									>
										GitHub
										の公開イベントとコミット計測から自動選定したリポジトリです。順位は直近の計測窓における貢献量（commits
										+ PR）順で、非公開リポジトリは匿名の集計 1
										行にまとめています。イベント単位の全記録は活動タイムラインにあります。
									</p>
								</div>
								<div className={sectionBodyClassName}>
									<CurrentProjects
										projects={observed}
										today={today}
										variant="page"
										groupHeadingLevel="h3"
										listTestId="now-observed-projects-list"
									/>
									<div className={observedFooterClassName}>
										<TextLink href="/activity" data-testid="now-activity-link">
											<span>活動タイムラインですべての記録を読む</span>
											<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
										</TextLink>
									</div>
								</div>
							</Container>
						</section>
					</VenueRoom>
					{/* Archive — the named enumeration, the IN-FOCUS
					    roster hung inside as the room's exhibition */}
					<VenueRoom code="R.04" label="Archive" no={`/ ${named.length} WORKS`}>
						<section
							className={css({ paddingBlock: { base: '14', lg: '20' } })}
							aria-labelledby="now-named-heading"
							data-testid="now-named-section"
						>
							<Container>
								<div className={roomHead}>
									<div>
										<h2
											id="now-named-heading"
											className={css({
												margin: '0',
												fontFamily: 'heading',
												fontSize: { base: '2xl', lg: '3xl' },
												fontWeight: '700',
												letterSpacing: '-0.02em',
												lineHeight: '1.15',
												color: 'text.default',
											})}
										>
											名付けたプロジェクト
										</h2>
									</div>
									<p
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'md',
											lineHeight: '1.6',
											color: 'text.muted',
											textWrap: 'pretty',
										})}
									>
										オーナーが名付けて記録している継続中のプロジェクトの全件です。開始日・最終更新・注力度は手書きまたは
										git の記録から読み、値ごとに出所を添えます。
									</p>
								</div>
								{hasFocus ? (
									<div className={cx(vitrine, css({ marginBlockStart: '10', padding: '8' }))}>
										<p className={cx(plaque, css({ margin: '0' }))}>CURRENT EXHIBITION</p>
										<h2
											id="now-focus-heading"
											className={css({
												margin: '0',
												marginBlockStart: '4',
												fontFamily: 'heading',
												fontSize: '2xl',
												fontWeight: '700',
												letterSpacing: '-0.02em',
												lineHeight: '1.15',
												color: 'text.default',
											})}
										>
											いまの焦点{' '}
											<span
												className={css({
													display: 'block',
													fontFamily: 'heading',
													fontSize: 'xl',
													fontWeight: '700',
													letterSpacing: '-0.01em',
													lineHeight: '1.2',
													color: 'text.muted',
												})}
											>
												In focus
											</span>
										</h2>
										<p
											className={css({
												margin: '0',
												marginBlockStart: '4',
												fontFamily: 'sans',
												fontSize: 'md',
												lineHeight: '1.6',
												color: 'text.muted',
												textWrap: 'pretty',
											})}
										>
											オーナーが重点度「主軸」「並行」と記録したプロジェクトです。case study
											が公開されているものは表紙を証拠として添え、ないものは文字だけで置きます。
										</p>
										<div className={css({ marginBlockStart: '8' })}>
											<NowFocusGrid items={focus} today={today} />
										</div>
									</div>
								) : null}
								<div className={sectionBodyClassName}>
									<CurrentProjects
										projects={named}
										today={today}
										variant="page"
										groupHeadingLevel="h3"
										listTestId="now-named-projects-list"
									/>
								</div>
							</Container>
						</section>
					</VenueRoom>
					{/* Exit — the closing band toward contact */}
					<VenueRoom code="EXIT" label="Exit" no="/ NEXT">
						<section
							className={css({
								paddingBlock: { base: '16', lg: '24' },
								background: 'bg.inverse',
								color: 'text.inverse',
							})}
							aria-labelledby="now-closing-heading"
						>
							<Container>
								<p className={cx(plaque, css({ margin: '0', color: 'text.inverse' }))}>
									EXIT — {projects.length} RECORDS ON FILE
								</p>
								<h2
									id="now-closing-heading"
									className={css({
										margin: '0',
										marginBlockStart: '4',
										fontFamily: 'heading',
										fontSize: { base: '2xl', lg: '4xl' },
										fontWeight: '700',
										letterSpacing: '-0.02em',
										lineHeight: '1.1',
										color: 'text.inverse',
									})}
								>
									この活動について話す
									<span
										className={css({
											display: 'block',
											fontFamily: 'heading',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '700',
											color: 'text.inverse',
											opacity: 0.7,
											marginBlockStart: '2',
										})}
									>
										Keep in touch
									</span>
								</h2>
								<p
									className={css({
										margin: '6 0 0',
										maxWidth: '38rem',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.6',
										color: 'text.inverse',
										opacity: 0.85,
									})}
								>
									現在地の記録は portfolio の case study
									と活動タイムラインにも展開しています。仕事の相談・掲載の訂正は contact の verified
									channel からどうぞ。
								</p>
								<div className={css({ marginBlockStart: '8' })}>
									<Button as="a" href="/contact" variant="primary">
										<span lang="ja">Contact を見る</span>
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
									</Button>
								</div>
							</Container>
						</section>
					</VenueRoom>
				</main>
			</div>
		</VenueShell>
	);
}
