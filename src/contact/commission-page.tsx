import { css, cx } from '../../styled-system/css';
import { Badge } from '../editorial/primitives/Badge';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { StateMark } from '../editorial/primitives/StateMark';
import { TextLink } from '../editorial/primitives/TextLink';
import { toneRebinds } from '../editorial/primitives/tone-styles';
import {
	bodySansMdPlain,
	bodySansMdReset,
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitleFlush,
} from '../editorial/primitives/shared-styles';
import { coverGrade } from '../editorial/spatial/cover-grade';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './commission';

/**
 * `/commission` — poster-plate redesign (Issue #1266, round 3).
 *
 * The page is a specimen catalog for a suspended service: the
 * frontispiece carries the parked status as its loudest mark,
 * services are plates in an asymmetric catalog field, the request
 * flow is a numbered specimen sequence, and requirements /
 * software / contact close as back matter. No PageSection stack.
 */

const spread = css({
	position: 'relative',
	paddingBlock: { base: '14', lg: '20' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const spreadTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.2em',
});

const plate = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const hairline = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

/**
 * A published work the commission page can point at as evidence.
 * The route maps `PortfolioProject` rows into this narrow shape so
 * this page never imports the portfolio obligation (AC §4 — the
 * 実績 section must show the actual shipped work, not prose).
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
			{/* SP.00 — frontispiece; the parked status IS the plate */}
			<header
				className={cx(
					spread,
					css({
						minHeight: { lg: '78vh' },
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'flex-end',
					}),
				)}
			>
				<Container>
					<span className={spreadTag}>SP.00 / SPECIMEN CATALOG</span>
					<div className={css({ marginBlockStart: '6' })}>
						<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /commission</p>
						<h1
							id="commission-hero-title"
							lang="ja"
							className={css(pageTitleFlush, {
								marginBlockStart: '4',
								fontSize: { base: '4xl', lg: '8xl' },
							})}
						>
							制作依頼 / Commission
							<span className={css({ display: 'block', fontSize: '0.3em', color: 'text.muted' })}>
								Web · App · Film — specimen catalog
							</span>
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
					{/* The status plate is the catalog's bottom rule — a
					    full-measure specimen label, not a side panel. */}
					<div
						className={cx(
							plate,
							css({
								marginBlockStart: '10',
								display: 'grid',
								gridTemplateColumns: { base: '1fr', md: '1fr auto' },
								alignItems: 'center',
								gap: { base: '4', md: '8' },
								padding: { base: '6', lg: '8' },
							}),
						)}
						data-testid="commission-status"
					>
						<p
							className={css({
								display: 'flex',
								alignItems: 'center',
								gap: '3',
								margin: '0',
								fontFamily: 'sans',
								fontSize: { base: 'lg', lg: 'xl' },
								fontWeight: '600',
								color: 'text.default',
							})}
						>
							<StateMark kind="degraded" size="sm" />
							現在、制作依頼の受付は休止しています。
						</p>
						<p
							className={css({
								...noteMonoSm,
								margin: '0',
								letterSpacing: '0.2em',
								color: 'text.muted',
								whiteSpace: 'nowrap',
							})}
						>
							STATUS: SUSPENDED
						</p>
					</div>
					<p
						lang="ja"
						className={css({
							margin: '6 0 0',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.6',
							color: 'text.muted',
							maxWidth: '46rem',
						})}
					>
						以下は依頼内容の案内です。受付を再開した場合は、このページと
						<TextLink href="/contact">/contact</TextLink>
						の掲載 channel でお知らせします。休止中のため、依頼フォームや料金表は公開していません。
						依頼を検討する際の実績は
						<TextLink href="/portfolio">/portfolio</TextLink>
						で確認できます。
					</p>
					<Cluster gap="4" className={css({ marginBlockStart: '8' })}>
						<Button as="a" href="/contact" variant="primary">
							連絡方法を確認 / Contact channels
						</Button>
						<Button as="a" href="/portfolio" variant="secondary">
							実績を見る / Selected works
						</Button>
					</Cluster>
				</Container>
			</header>

			<main id="main">
				{/* SP.01 — services catalog */}
				<section className={spread} aria-labelledby="commission-services-heading">
					<Container>
						<span className={spreadTag}>SP.01 / SPECIMENS</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
								gap: { base: '8', lg: '12' },
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>01 — SERVICES</p>
								<h2
									id="commission-services-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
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
									<div key={group.id}>
										<h3
											className={css({
												margin: '0 0 4',
												fontFamily: 'heading',
												fontSize: 'xl',
												fontWeight: '700',
												color: 'text.default',
											})}
										>
											{group.title}
											<span lang="en" className={css({ color: 'text.muted', fontSize: 'md' })}>
												{' '}
												/ {group.titleEn}
											</span>
										</h3>
										<Stack as="ul" gap="3" className={cx(listResetClassName)}>
											{group.services.map((service) => (
												<li
													key={service.title}
													className={cx(
														plate,
														css({
															display: 'flex',
															flexDirection: 'column',
															gap: '2',
															padding: '5',
														}),
													)}
												>
													<div
														className={css({
															fontFamily: 'heading',
															fontSize: 'lg',
															fontWeight: '700',
															color: 'text.default',
														})}
													>
														{service.title}
													</div>
													{service.description ? (
														<p
															className={css({
																margin: '0',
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
								))}
							</div>
						</div>
					</Container>
				</section>

				{/* SP.02 — realized works; the 実績 claim points at the
				    actual published pieces, not prose. */}
				<section className={spread} aria-labelledby="commission-works-heading">
					<Container>
						<span className={spreadTag}>SP.02 / REFERENCES</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
								gap: { base: '8', lg: '12' },
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>02 — REALIZED</p>
								<h2
									id="commission-works-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
								>
									制作実績
								</h2>
								<p
									className={css(ledeSansLg, {
										marginBlockStart: '4',
										maxWidth: '26rem',
										textWrap: 'pretty',
									})}
								>
									公開済みの作品の一部です。依頼の規模感や仕上がりの参考にしてください。
								</p>
								<p className={css({ ...noteMonoSm, margin: '16px 0 0' })}>
									<TextLink href="/portfolio">/portfolio — 全作品一覧</TextLink>
								</p>
							</div>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
									gap: '5',
								})}
							>
								{works.map((work, index) => (
									<a
										key={work.slug}
										href={`/portfolio/${work.slug}`}
										className={cx(
											plate,
											css({
												display: 'flex',
												flexDirection: 'column',
												textDecoration: 'none',
												color: 'inherit',
												transition: 'transform 200ms ease',
												_hover: { transform: 'translateY(-0.25rem)' },
												marginBlockStart:
													index % 2 === 1 ? { base: '0', lg: '8' } : { base: '0', lg: '0' },
											}),
										)}
									>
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
												height: '10rem',
												objectFit: 'cover',
												borderBottomWidth: '1px',
												borderBottomStyle: 'solid',
												borderBottomColor: 'border.subtle',
											})}
										/>
										<div
											className={css({
												padding: '4',
												display: 'flex',
												flexDirection: 'column',
												gap: '1',
											})}
										>
											<span
												className={css({
													fontFamily: 'heading',
													fontSize: 'lg',
													fontWeight: '700',
													color: 'text.default',
												})}
											>
												{work.title}
											</span>
											{work.kindLabel || work.periodLabel ? (
												<span className={css(noteMonoSm)}>
													{[work.kindLabel, work.periodLabel].filter(Boolean).join(' · ')}
												</span>
											) : null}
										</div>
									</a>
								))}
								{works.length === 0 ? (
									<p className={css({ ...noteMonoSm, margin: '0', gridColumn: '1 / -1' })}>
										公開作品は<TextLink href="/portfolio">/portfolio</TextLink>を参照してください。
									</p>
								) : null}
							</div>
						</div>
					</Container>
				</section>

				{/* SP.03 — process sequence */}
				<section className={spread} aria-labelledby="commission-process-heading">
					<Container>
						<span className={spreadTag}>SP.03 / SEQUENCE</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
								gap: { base: '8', lg: '12' },
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>02 — PROCESS</p>
								<h2
									id="commission-process-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
								>
									依頼の流れ
								</h2>
							</div>
							<ol
								className={css({ listStyle: 'none', margin: '0', padding: '0', maxWidth: '46rem' })}
							>
								{COMMISSION_STEPS.map((step, i) => (
									<li
										key={step.step}
										className={css({
											display: 'grid',
											gridTemplateColumns: '4rem 1fr',
											gap: '5',
											paddingBlock: '5',
											borderTopWidth: '1px',
											borderTopStyle: 'solid',
											borderTopColor: 'border.subtle',
											alignItems: 'start',
										})}
									>
										<span
											className={css({
												fontFamily: 'heading',
												fontSize: { base: '3xl', lg: '4xl' },
												fontWeight: '800',
												lineHeight: '1',
												color: 'text.muted',
												fontVariantNumeric: 'tabular-nums',
											})}
										>
											{String(i + 1).padStart(2, '0')}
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

				{/* SP.04 — requirements + software back matter */}
				<section className={spread} aria-labelledby="commission-requirements-heading">
					<Container>
						<span className={spreadTag}>SP.04 / APPENDIX</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
								gap: { base: '8', lg: '12' },
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>03 — APPENDIX</p>
								<h2
									id="commission-requirements-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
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
								<div className={cx(hairline, css({ padding: '6' }))}>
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
											fontSize: 'xl',
											fontWeight: '700',
											color: 'text.default',
										})}
									>
										使用ソフトウェア
										<span lang="en" className={css({ color: 'text.muted', fontSize: 'md' })}>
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
														fontFamily: 'heading',
														fontSize: 'md',
														fontWeight: '700',
														color: 'text.default',
													})}
												>
													{group.title}
													<span lang="en" className={css({ color: 'text.muted', fontSize: 'sm' })}>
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

				{/* SP.05 — contact colophon */}
				<section
					className={cx(
						spread,
						css({ background: 'bg.inverse', color: 'text.inverse', borderTopColor: 'transparent' }),
					)}
					aria-labelledby="commission-contact-heading"
				>
					<div style={toneRebinds('inverse')}>
						<Container>
							<span className={cx(spreadTag, css({ color: 'text.default' }))}>COLOPHON</span>
							<div className={css({ maxWidth: '44rem' })}>
								<p className={css({ ...noteMonoSm, margin: '0', color: 'text.default' })}>
									04 — CONTACT
								</p>
								<h2
									id="commission-contact-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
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
					</div>
				</section>
			</main>
		</>
	);
}
