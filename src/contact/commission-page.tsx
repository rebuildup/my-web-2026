import { css, cx } from '../../styled-system/css';
import { Badge } from '../editorial/primitives/Badge';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { StateMark } from '../editorial/primitives/StateMark';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	bodySansMdPlain,
	bodySansMdReset,
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitle,
} from '../editorial/primitives/shared-styles';
import { coverGrade } from '../editorial/venue/cover-grade';
import { DidacticLabel, VenueRoom } from '../editorial/venue/floor-plan';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './commission';

/**
 * `/commission` — the-venue redesign (Issue #1266, round 3).
 *
 * The page is the building's SERVICE COUNTER, not a document: the
 * entrance room states the counter is CLOSED (commission intake is
 * parked), each service group is a counter desk with its own
 * didactic label, the request flow is laid out on the workbench,
 * requirements/software hang in the annex, and the contact room is
 * the way out. No PageSection stack — rooms carry the structure.
 */

const plaque = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.2em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const counter = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
});

const bench = css({
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

/**
 * A published work the gallery room can display (AC §4 — the 実績
 * claim shows the actual shipped pieces, not prose). The route maps
 * `PortfolioProject` rows into this narrow shape so this page never
 * imports the portfolio obligation.
 */
export interface CommissionWork {
	readonly slug: string;
	readonly title: string;
	readonly periodLabel: string | null;
	readonly kindLabel: string | null;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

export function CommissionPage({ works = [] }: { works?: readonly CommissionWork[] }) {
	return (
		<>
			<SkipLink />
			{/* Entrance — counter status */}
			<VenueRoom code="C.00" label="Counter" no="/ ENTRANCE">
				<header className={css({ paddingBlock: { base: '16', lg: '24' } })}>
					<Container>
						<p className={cx(plaque, css({ margin: '0' }))}>rebuildup.dev · /commission</p>
						<div className={css({ marginBlockStart: '6' })}>
							<h1
								id="commission-hero-title"
								lang="ja"
								className={css(pageTitle, { marginBlockStart: '4' })}
							>
								制作依頼 / Commission
							</h1>
							<p
								lang="ja"
								className={css(ledeSansLg, {
									marginBlockStart: '6',
									maxWidth: '34rem',
									textWrap: 'pretty',
								})}
							>
								Web 開発・アプリケーション開発・映像制作の依頼についての案内です。
							</p>
							<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
								<Badge>Web 開発</Badge>
								<Badge>アプリケーション開発</Badge>
								<Badge>映像制作</Badge>
							</Cluster>
						</div>
						{/* The counter is a desk you meet frontally: a heavy
						    worktop rule carries the status, the house note and
						    the closed plaque in one reception band. */}
						<div
							className={cx(
								counter,
								css({
									marginBlockStart: '12',
									padding: '0',
									borderTopWidth: '6px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.strong',
								}),
							)}
							data-testid="commission-status"
						>
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									gap: { base: '6', lg: '12' },
									alignItems: 'flex-start',
									padding: '6',
								})}
							>
								<div className={css({ flex: '1 1 20rem', minWidth: '0' })}>
									<p
										className={css({
											display: 'flex',
											alignItems: 'center',
											gap: '3',
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'lg',
											fontWeight: '600',
											color: 'text.default',
										})}
									>
										<StateMark kind="degraded" size="sm" />
										現在、制作依頼の受付は休止しています。
									</p>
									<p
										lang="ja"
										className={css({
											margin: '3 0 0',
											fontFamily: 'sans',
											fontSize: 'md',
											lineHeight: '1.6',
											color: 'text.muted',
											maxWidth: '34rem',
										})}
									>
										以下は依頼内容の案内です。受付を再開した場合は、このページと
										<TextLink href="/contact">/contact</TextLink>
										の掲載 channel
										でお知らせします。休止中のため、依頼フォームや料金表は公開していません。
										依頼を検討する際の実績は
										<TextLink href="/portfolio">/portfolio</TextLink>
										で確認できます。
									</p>
									<div
										className={css({
											display: 'flex',
											gap: '4',
											flexWrap: 'wrap',
											marginBlockStart: '6',
										})}
									>
										<Button as="a" href="/contact" variant="primary">
											連絡方法を確認 / Contact channels
										</Button>
										<Button as="a" href="/portfolio" variant="secondary">
											実績を見る / Selected works
										</Button>
									</div>
								</div>
								<p className={cx(plaque, css({ margin: '0', flexShrink: '0' }))}>COUNTER CLOSED</p>
							</div>
						</div>
					</Container>
				</header>
			</VenueRoom>

			<main id="main">
				{/* Bench — the process, seen before the desks */}
				<VenueRoom code="C.01" label="Bench" no="/ PROCESS">
					<section
						className={css({ paddingBlock: { base: '14', lg: '20' } })}
						aria-labelledby="commission-process-heading"
					>
						<Container>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
									gap: { base: '6', lg: '10' },
									marginBlockStart: '2',
								})}
							>
								<div>
									<h2
										id="commission-process-heading"
										className={css(pageTitle, { fontSize: { base: '2xl', lg: '3xl' } })}
									>
										依頼の流れ
									</h2>
								</div>
								<ol
									className={css({
										listStyle: 'none',
										margin: '0',
										padding: '0',
										maxWidth: '46rem',
									})}
								>
									{COMMISSION_STEPS.map((step) => (
										<li
											key={step.step}
											className={css({
												display: 'grid',
												gridTemplateColumns: '4rem 1fr',
												gap: '4',
												paddingBlock: '4',
												borderTopWidth: '1px',
												borderTopStyle: 'solid',
												borderTopColor: 'border.subtle',
											})}
										>
											<span className={cx(plaque, css({ fontSize: 'lg', color: 'text.default' }))}>
												{step.step}
											</span>
											<div>
												<div
													className={css({
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
													})}
												>
													{step.title}
												</div>
												<p
													className={css({
														margin: '1 0 0',
														fontFamily: 'sans',
														fontSize: 'sm',
														color: 'text.muted',
													})}
												>
													{step.description}
												</p>
											</div>
										</li>
									))}
								</ol>
							</div>
						</Container>
					</section>
				</VenueRoom>
				<VenueRoom code="C.02" label="Annex" no="/ REFERENCE">
					<section
						className={css({ paddingBlock: { base: '14', lg: '20' } })}
						aria-labelledby="commission-requirements-heading"
					>
						<Container>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
									gap: { base: '6', lg: '10' },
									marginBlockStart: '2',
								})}
							>
								<div>
									<h2
										id="commission-requirements-heading"
										className={css(pageTitle, { fontSize: { base: '2xl', lg: '3xl' } })}
									>
										見積もりに必要な情報
									</h2>
								</div>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', lg: '1fr 1fr' },
										gap: '8',
									})}
								>
									<div className={cx(counter, css({ padding: '5' }))}>
										<p lang="ja" className={css(bodySansMdReset)}>
											受付再開後、依頼時に以下を伺います:
										</p>
										<Stack
											as="ul"
											gap="2"
											className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
										>
											{COMMISSION_REQUIREMENTS.map((item) => (
												<li key={item} className={css(bodySansMdPlain)}>
													{item}
												</li>
											))}
										</Stack>
										<p
											lang="ja"
											className={css({
												margin: '4 0 0',
												fontFamily: 'sans',
												fontSize: 'sm',
												color: 'text.muted',
											})}
										>
											場合によっては、追加で音源やイラスト、曲名などを伺うことがあります。
										</p>
									</div>
									<div>
										<h3
											id="commission-software-heading"
											className={css({
												margin: '0 0 4',
												fontFamily: 'heading',
												fontSize: 'lg',
												fontWeight: '700',
												color: 'text.default',
											})}
										>
											使用ソフトウェア
											<span lang="en" className={css({ color: 'text.muted', fontSize: 'sm' })}>
												{' '}
												/ Software
											</span>
										</h3>
										<div
											className={css({
												display: 'grid',
												gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)' },
												gap: '5',
											})}
										>
											{COMMISSION_SOFTWARE.map((group) => (
												<div key={group.title}>
													<h4
														className={css({
															margin: '0',
															fontFamily: 'mono',
															fontSize: 'sm',
															fontWeight: '700',
															color: 'text.default',
															letterSpacing: '0.06em',
														})}
													>
														{group.title}
														<span lang="en" className={css({ color: 'text.muted' })}>
															{' '}
															/ {group.titleEn}
														</span>
													</h4>
													<Stack
														as="ul"
														gap="1"
														className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
													>
														{group.tools.map((tool) => (
															<li key={tool} className={css(noteSansSmBare)}>
																{tool}
															</li>
														))}
													</Stack>
												</div>
											))}
										</div>
									</div>
								</div>
							</div>
						</Container>
					</section>
				</VenueRoom>
				<VenueRoom code="C.03" label="Counters" no={`/ ${COMMISSION_SERVICE_GROUPS.length} DESKS`}>
					<section
						className={css({ paddingBlock: { base: '14', lg: '20' } })}
						aria-labelledby="commission-services-heading"
					>
						<Container>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
									gap: { base: '6', lg: '10' },
									marginBlockStart: '2',
								})}
							>
								<div>
									<h2
										id="commission-services-heading"
										className={css(pageTitle, { fontSize: { base: '2xl', lg: '3xl' } })}
									>
										依頼できる内容
									</h2>
								</div>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
										gap: '5',
									})}
								>
									{COMMISSION_SERVICE_GROUPS.map((group) => (
										<div key={group.id} className={cx(counter, css({ padding: '0' }))}>
											<DidacticLabel
												title={group.titleEn}
												meta={group.title}
												index={`DESK ${group.id.slice(-1).toUpperCase()}`}
											/>
											<div className={css({ padding: '5' })}>
												<Stack as="ul" gap="3" className={cx(listResetClassName)}>
													{group.services.map((service) => (
														<li
															key={service.title}
															className={cx(
																bench,
																css({
																	paddingBlockStart: '3',
																	'&:first-child': { borderTopWidth: '0', paddingBlockStart: '0' },
																}),
															)}
														>
															<div
																className={css({
																	fontFamily: 'sans',
																	fontSize: 'md',
																	fontWeight: '600',
																	color: 'text.default',
																})}
															>
																{service.title}
															</div>
															{service.description ? (
																<p
																	className={css({
																		margin: '1 0 0',
																		fontFamily: 'sans',
																		fontSize: 'sm',
																		color: 'text.muted',
																	})}
																>
																	{service.description}
																</p>
															) : null}
															{service.items ? (
																<Stack
																	as="ul"
																	gap="1"
																	className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
																>
																	{service.items.map((item) => (
																		<li key={item} className={css(noteSansSmBare)}>
																			{item}
																		</li>
																	))}
																</Stack>
															) : null}
														</li>
													))}
												</Stack>
											</div>
										</div>
									))}
								</div>
							</div>
						</Container>
					</section>
				</VenueRoom>
				{/* Gallery — the realized works on display before the exit */}
				<VenueRoom code="C.04" label="Gallery" no={`/ ${works.length} PIECES`}>
					<section
						className={css({ paddingBlock: { base: '14', lg: '20' } })}
						aria-labelledby="commission-works-heading"
					>
						<Container>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
									gap: { base: '6', lg: '10' },
									marginBlockStart: '2',
								})}
							>
								<div>
									<h2
										id="commission-works-heading"
										className={css(pageTitle, { fontSize: { base: '2xl', lg: '3xl' } })}
									>
										制作実績
									</h2>
									<p
										lang="ja"
										className={css({
											margin: '4 0 0',
											fontFamily: 'sans',
											fontSize: 'sm',
											lineHeight: '1.7',
											color: 'text.muted',
											maxWidth: '24rem',
										})}
									>
										公開済みの作品の一部です。依頼の規模感や仕上がりの参考にしてください。
									</p>
									<p className={css({ ...noteMonoSm, margin: '4 0 0' })}>
										<TextLink href="/portfolio">/portfolio — 全作品一覧</TextLink>
									</p>
								</div>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: {
											base: '1fr',
											sm: 'repeat(2, 1fr)',
											lg: 'repeat(3, 1fr)',
										},
										gap: '5',
									})}
								>
									{works.map((work, index) => (
										<a
											key={work.slug}
											href={`/portfolio/${work.slug}`}
											className={cx(
												counter,
												css({
													display: 'flex',
													flexDirection: 'column',
													textDecoration: 'none',
													color: 'inherit',
													transition: 'border-color 160ms ease',
													_hover: { borderColor: 'border.strong' },
												}),
											)}
										>
											<DidacticLabel
												title={work.slug}
												meta={
													[work.kindLabel, work.periodLabel].filter(Boolean).join(' · ') ||
													'published'
												}
												index={`PIECE ${String(index + 1).padStart(2, '0')}`}
											/>
											<img
												src={work.coverUrl}
												alt={work.coverAlt}
												width={work.coverWidth ?? undefined}
												height={work.coverHeight ?? undefined}
												loading="lazy"
												decoding="async"
												className={css({
													...coverGrade,
													display: 'block',
													width: '100%',
													height: '9rem',
													objectFit: 'cover',
													borderBottomWidth: '1px',
													borderBottomStyle: 'solid',
													borderBottomColor: 'border.subtle',
												})}
											/>
											<div className={css({ padding: '4' })}>
												<span
													className={css({
														display: 'block',
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
													})}
												>
													{work.title}
												</span>
												<span
													className={css({
														...noteMonoSm,
														display: 'block',
														marginBlockStart: '1',
													})}
												>
													VIEW →
												</span>
											</div>
										</a>
									))}
									{works.length === 0 ? (
										<p className={css({ ...noteMonoSm, margin: '0', gridColumn: '1 / -1' })}>
											Gallery is empty — see <TextLink href="/portfolio">/portfolio</TextLink>
										</p>
									) : null}
								</div>
							</div>
						</Container>
					</section>
				</VenueRoom>
				<VenueRoom code="EXIT" label="Contact" no="/ NEXT">
					<section
						className={css({ paddingBlock: { base: '14', lg: '20' } })}
						aria-labelledby="commission-contact-heading"
					>
						<Container>
							<div className={css({ maxWidth: '44rem' })}>
								<h2
									id="commission-contact-heading"
									className={css(pageTitle, { fontSize: { base: '2xl', lg: '3xl' } })}
								>
									連絡方法
								</h2>
								<p className={css({ marginBlockStart: '4', maxWidth: '38rem', opacity: 0.9 })}>
									連絡は<TextLink href="/contact">/contact</TextLink>
									に掲載している verified channel
									経由で行います。このページにはメールアドレスを直接掲載していません。
								</p>
								<p
									className={css({
										marginBlockStart: '3',
										fontFamily: 'sans',
										fontSize: 'sm',
										opacity: 0.75,
									})}
								>
									通話などでのミーティングの対応は行っていません。料金は公開していません。受付再開後、依頼内容に応じて個別にお見積もりします。
								</p>
							</div>
						</Container>
					</section>
				</VenueRoom>
			</main>
		</>
	);
}
