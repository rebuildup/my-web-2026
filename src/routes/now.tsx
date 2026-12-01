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
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../editorial/primitives/shared-styles';
import { FieldShell } from '../editorial/spatial';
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
 * Proposal B (field-ledger) composition — the page is a FIELD LOG
 * SHEET, not a section stack:
 *
 *   SHT.00 — the header sheet: instrument readout (record counts),
 *        the page title, and the IN-FOCUS roster logged as the
 *        sheet's active targets.
 *   SHT.01 — OBSERVED station: the GitHub-measured records, closing
 *        with the pointer to `/activity`.
 *   SHT.02 — NAMED station: the owner-named enumeration — the log's
 *        annotations after the raw readings.
 *   end-of-log — the inverse closing band.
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

const sheet = css({
	position: 'relative',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: '88px minmax(0, 1fr)' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
});

const rail = css({
	position: 'relative',
	display: { base: 'none', lg: 'block' },
	borderInlineEndWidth: '1px',
	borderInlineEndStyle: 'solid',
	borderInlineEndColor: 'border.strong',
	backgroundImage:
		'repeating-linear-gradient(to bottom, var(--colors-border-subtle) 0 1px, transparent 1px 24px)',
});

const stationFlag = css({
	...noteMonoSm,
	writingMode: 'vertical-rl',
	position: 'absolute',
	top: '8',
	insetInlineStart: '4',
	letterSpacing: '0.2em',
	color: 'text.muted',
});

const sheetTag = css({
	...noteMonoSm,
	position: { base: 'static', lg: 'absolute' },
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const panel = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const readout = css({
	fontFamily: 'mono',
	fontVariantNumeric: 'tabular-nums',
	fontWeight: '700',
	lineHeight: '1',
});

const sheetHead = css({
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
		<FieldShell station={{ code: 'N.00', label: 'NOW', no: '/ CURRENT' }}>
			<>
				<PublicNav />
				<Breadcrumbs className={breadcrumbsChrome} />
				<BreadcrumbJsonLd />
				{/* SHT.00 — header sheet: instrument readout + the page
				    title + the in-focus roster logged as active targets. */}
				<header className={sheet}>
					<div className={rail} aria-hidden="true">
						<span className={stationFlag}>FIELD LOG — CURRENT</span>
					</div>
					<div className={css({ paddingInlineEnd: { lg: '40' } })}>
						<Container>
							<span className={sheetTag}>SHT.00 / HEADER</span>
							<div className={css({ paddingBlock: { base: '14', lg: '22' } })}>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', lg: hasFocus ? '7fr 5fr' : '1fr' },
										gap: { base: '8', lg: '12' },
										alignItems: 'start',
									})}
								>
									{/* Proposal B — data-first log: the active-target
									    ledger takes the wide left column and the page
									    stamp (title + lead) is set into the narrow
									    right margin. DOM order stays title-first;
									    the grid places the stamp on the right. */}
									<div className={css({ gridColumn: { lg: '2' }, gridRow: { lg: '1' } })}>
										<p className={css({ ...noteMonoSm, margin: '0' })}>
											/now · committed snapshot — no live fetch
										</p>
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
									</div>
									{hasFocus ? (
										<div className={css({ gridColumn: { lg: '1' }, gridRow: { lg: '1' } })}>
											<div className={cx(panel, css({ padding: '6' }))}>
												<p
													className={css({
														...eyebrowMonoXs,
														margin: '0',
														letterSpacing: '0.08em',
													})}
												>
													ACTIVE TARGETS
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
												<div className={css({ marginBlockStart: '6' })}>
													<NowFocusGrid items={focus} today={today} />
												</div>
												<p className={css({ ...noteMonoSm, margin: '6 0 0', fontFamily: 'mono' })}>
													READOUT — {focus.length} ACTIVE / {named.length + observed.length} LOGGED
												</p>
											</div>
										</div>
									) : null}
								</div>
							</div>
						</Container>
					</div>
				</header>
				<main id="main">
					{/* SHT.01 — OBSERVED station */}
					<section
						className={sheet}
						aria-labelledby="now-observed-heading"
						data-testid="now-observed-section"
					>
						<div className={rail} aria-hidden="true">
							<span className={stationFlag}>STN.01 — OBSERVED</span>
						</div>
						<div className={css({ paddingInlineEnd: { lg: '40' } })}>
							<Container>
								<span className={sheetTag}>SHT.01 / OBSERVED</span>
								<div className={sheetHead}>
									<div>
										<p
											className={cx(
												readout,
												css({ ...noteMonoSm, margin: '0', color: 'text.muted' }),
											)}
										>
											STN.01
										</p>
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
						</div>
					</section>
					{/* SHT.02 — NAMED station */}
					<section
						className={sheet}
						aria-labelledby="now-named-heading"
						data-testid="now-named-section"
					>
						<div className={rail} aria-hidden="true">
							<span className={stationFlag}>STN.02 — NAMED</span>
						</div>
						<div className={css({ paddingInlineEnd: { lg: '40' } })}>
							<Container>
								<span className={sheetTag}>SHT.02 / NAMED</span>
								<div className={sheetHead}>
									<div>
										<p
											className={cx(
												readout,
												css({ ...noteMonoSm, margin: '0', color: 'text.muted' }),
											)}
										>
											STN.02
										</p>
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
						</div>
					</section>
					{/* End of log — inverse closing band */}
					<section
						className={css({
							paddingBlock: { base: '16', lg: '24' },
							background: 'bg.inverse',
							color: 'text.inverse',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.strong',
						})}
						aria-labelledby="now-closing-heading"
					>
						<Container>
							<p className={css({ ...noteMonoSm, margin: '0', color: 'text.inverse' })}>
								END OF LOG — {projects.length} RECORDS LOGGED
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
				</main>
			</>
		</FieldShell>
	);
}
