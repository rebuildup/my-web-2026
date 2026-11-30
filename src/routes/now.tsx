import { createFileRoute } from '@tanstack/react-router';
import { css, cx } from '../../styled-system/css';
import { PublicNav } from '../editorial/nav';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/nav/Breadcrumbs';
import { breadcrumbsChrome } from '../editorial/nav/Breadcrumbs.styles';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { MaterialSymbol } from '../editorial/primitives/MaterialSymbol';
import { TextLink } from '../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/material-symbol-paths';
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	MeltySprite,
	OrbitLabel,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
} from '../editorial/spatial';
import { GITHUB_PROJECT_ID_PREFIX } from '../home/activity/snapshot';
import { CurrentProjects, currentProjectsSummary } from '../home/current/CurrentProjects';
import type { CurrentProjectRecord } from '../home/current/types';
import { NowFocusGrid } from './now/NowFocus';
import { getNowRouteData } from './now/load';

/**
 * `/now` — the "current affairs" page (Issue #1108, ADR-0022 C-8;
 * redesigned Issue #1297; restructured Issue #1316; rebuilt for
 * Issue #1266 round 3).
 *
 * Proposal A (poster-plate) composition — the page is a CURRENT
 * AFFAIRS bulletin, not a section stack:
 *
 *   SP.00 — the frontispiece plate: path line, the page title set
 *        as the plate's headline, the lead, the scale sentence, and
 *        the IN-FOCUS roster hung on the same plate as evidence.
 *   SP.01 — INDEX: the named enumeration as a numbered index of
 *        plates (`CurrentProjects` keeps its record rows).
 *   SP.02 — LOG: the GitHub-observed records as the measurement
 *        log, closing with the pointer to `/activity`.
 *   colophon — the inverse closing band.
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

const plateTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const plateSection = css({
	position: 'relative',
	paddingBlock: { base: '14', lg: '20' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const spreadHead = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
	gap: { base: '6', lg: '10' },
	marginBlockStart: '6',
});

const folioNumeral = css({
	...noteMonoSm,
	margin: '0',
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
	const tickerItems = projects.map((record) => record.name).slice(0, 24);
	const hasFocus = focus.length > 0;
	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<SpatialStage interior>
				<SpatialRail />
				<GrainOverlay />
				<SpatialSection
					station={{ code: 'N.00', label: 'FOCUS', no: '/ LIVE' }}
					className={css({ position: 'relative' })}
				>
					<OrbitLabel
						className={css({
							position: 'absolute',
							top: '20px',
							insetInlineEnd: '24px',
						})}
					>
						committed snapshot — no live fetch
					</OrbitLabel>
					<SpatialReveal>
						{/* SP.00 — frontispiece: the title plate beside the
						    live roster hung as evidence. */}
						<section
							className={css({ paddingBlock: { base: '16', lg: '24' }, position: 'relative' })}
							aria-labelledby="now-hero-title"
						>
							<Container>
								<span className={plateTag}>SP.00 / CURRENT AFFAIRS</span>
								{/* SP.00 — masthead: a true front page — the
								    headline plate in the narrow column, the
								    IN-FOCUS roster set as the wide index
								    beside it. */}
								<Grid
									template="12"
									gap="10"
									columnGap={{ base: '4', lg: '10' }}
									className={css({ alignItems: 'start' })}
								>
									<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
										<p className={css({ ...noteMonoSm, margin: '0' })}>/now</p>
										<h1
											id="now-hero-title"
											className={css(pageTitleFlush, { marginBlockStart: '4' })}
										>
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
												maxWidth: '34rem',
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
									</GridItem>
									{hasFocus ? (
										<GridItem
											span={{ base: 12, lg: 7 }}
											className={css({
												minWidth: '0',
												borderBlockStartWidth: '1px',
												borderBlockStartStyle: 'solid',
												borderBlockStartColor: 'border.subtle',
												paddingBlockStart: '6',
											})}
										>
											<p
												className={css({ ...eyebrowMonoXs, margin: '0', letterSpacing: '0.08em' })}
											>
												In focus
											</p>
											<h2
												id="now-focus-heading"
												className={css({
													margin: '0',
													marginBlockStart: '3',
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
										</GridItem>
									) : null}
								</Grid>
							</Container>
						</section>
					</SpatialReveal>
					<MeltyActor
						schedule={[
							{ until: 0.45, strip: 'look', flip: true },
							{ until: 0.8, strip: 'run-right' },
							{ until: 1, strip: 'idle' },
						]}
						width={105}
						height={114}
						className={css({
							position: 'absolute',
							bottom: '24px',
							insetInlineStart: '24px',
						})}
					/>
				</SpatialSection>
				{tickerItems.length > 0 ? (
					<SpatialTicker items={tickerItems} label={`NOW — ${projects.length} RECORDS`} />
				) : null}
				<main id="main">
					<SpatialSection station={{ code: 'N.01', label: 'INDEX', no: `/ ${named.length}` }}>
						<SpatialReveal>
							{/* SP.01 — the index spread: folio numeral + heading
							    rail on the left, the enumeration on the right. */}
							<section
								className={plateSection}
								aria-labelledby="now-named-heading"
								data-testid="now-named-section"
							>
								<Container>
									<span className={plateTag}>SP.01 / INDEX</span>
									<div className={spreadHead}>
										<div>
											<p className={folioNumeral}>01</p>
											<h2
												id="now-named-heading"
												className={css({
													margin: '0',
													marginBlockStart: '3',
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
						</SpatialReveal>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'run-left' },
								{ until: 1, strip: 'peek' },
							]}
							width={100}
							height={109}
							className={css({
								position: 'absolute',
								bottom: '32px',
								insetInlineEnd: '32px',
							})}
						/>
					</SpatialSection>
					<SpatialSection station={{ code: 'N.02', label: 'LOG', no: `/ ${observed.length}` }}>
						<SpatialReveal>
							{/* SP.02 — the measurement log spread. */}
							<section
								className={cx(plateSection, css({ borderTopColor: 'border.subtle' }))}
								aria-labelledby="now-observed-heading"
								data-testid="now-observed-section"
							>
								<Container>
									<span className={plateTag}>SP.02 / LOG</span>
									<div className={spreadHead}>
										<div>
											<p className={folioNumeral}>02</p>
											<h2
												id="now-observed-heading"
												className={css({
													margin: '0',
													marginBlockStart: '3',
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
						</SpatialReveal>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'look' },
								{ until: 1, strip: 'hover' },
							]}
							width={100}
							height={109}
							className={css({
								position: 'absolute',
								bottom: '32px',
								insetInlineStart: '32px',
							})}
						/>
					</SpatialSection>
					<SpatialSection
						station={{ code: 'N.03', label: 'EXIT', no: '/ GATE', tone: 'inverse' }}
						ribbon={{ tone: 'inverse', overlap: '-160px', height: '260px' }}
						className={css({ position: 'relative' })}
					>
						<section
							className={css({
								paddingBlock: { base: '16', lg: '24' },
								background: 'bg.inverse',
								color: 'text.inverse',
							})}
							aria-labelledby="now-closing-heading"
						>
							<Container>
								<p className={css({ ...noteMonoSm, margin: '0', color: 'text.inverse' })}>
									03 — COLOPHON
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
						<MeltySprite
							strip="wave"
							width={110}
							height={120}
							className={css({
								position: 'absolute',
								bottom: '24px',
								insetInlineEnd: '24px',
							})}
						/>
					</SpatialSection>
				</main>
			</SpatialStage>
		</>
	);
}
