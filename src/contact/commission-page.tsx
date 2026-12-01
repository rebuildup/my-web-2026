import { css, cx } from '../../styled-system/css';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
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
 * `/commission` — field-ledger redesign (Issue #1266, round 3).
 *
 * The page is an INTAKE LEDGER for a suspended service: the header
 * is an instrument readout whose status flag reads SUSPENDED, the
 * service groups are spec sheets, the request flow is a sequence
 * of logged steps, and requirements / software / contact close as
 * ledger appendices. No PageSection stack.
 */

const sheet = css({
	position: 'relative',
	paddingBlock: { base: '12', lg: '18' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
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

const hairline = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

/**
 * A published work the commission sheet can log as evidence.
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

const readout = css({
	fontFamily: 'mono',
	fontWeight: '700',
	lineHeight: '1',
	fontVariantNumeric: 'tabular-nums',
});

export function CommissionPage({ works = [] }: { works?: readonly CommissionWork[] }) {
	return (
		<>
			<SkipLink />
			{/* SHT.00 — intake header; status flag = SUSPENDED */}
			<header className={cx(sheet, css({ paddingBlock: { base: '14', lg: '22' } }))}>
				<Container>
					<span className={sheetTag}>SHT.00 / INTAKE — SUSPENDED</span>
					{/* The ledger leads: on a record sheet the instrument
					    readouts are the content and the title is the
					    footer colophon, not the other way round. */}
					<dl
						className={cx(panel, css({ marginBlockStart: '6', padding: '0' }))}
						data-testid="commission-status"
					>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', md: '10rem 1fr' },
								gap: { base: '2', md: '8' },
								padding: '5',
								borderBottomWidth: '1px',
								borderBottomStyle: 'solid',
								borderBottomColor: 'border.subtle',
							})}
						>
							<dt className={css({ ...noteMonoSm, fontFamily: 'mono' })}>STATUS</dt>
							<dd className={css({ margin: '0' })}>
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
								<p className={css({ ...noteMonoSm, margin: '3 0 0', fontFamily: 'mono' })}>
									INTAKE FLAG: SUSPENDED
								</p>
							</dd>
						</div>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', md: '10rem 1fr' },
								gap: { base: '2', md: '8' },
								padding: '5',
								borderBottomWidth: '1px',
								borderBottomStyle: 'solid',
								borderBottomColor: 'border.subtle',
							})}
						>
							<dt className={css({ ...noteMonoSm, fontFamily: 'mono' })}>NOTE</dt>
							<dd className={css({ margin: '0' })}>
								<p
									lang="ja"
									className={css({
										margin: '0',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.6',
										color: 'text.muted',
										maxWidth: '46rem',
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
							</dd>
						</div>
					</dl>
					{/* Sheet footer: the title closes the record. */}
					<div className={css({ marginBlockStart: '10' })}>
						<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /commission</p>
						<h1
							id="commission-hero-title"
							lang="ja"
							className={css(pageTitleFlush, {
								marginBlockStart: '4',
								fontFamily: 'mono',
								fontSize: { base: '2xl', lg: '4xl' },
								fontWeight: '700',
							})}
						>
							制作依頼 / Commission{' '}
							<span className={css({ fontFamily: 'mono', fontSize: '0.4em', color: 'text.muted' })}>
								/ INTAKE LEDGER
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
						<p className={css({ ...noteMonoSm, margin: '6 0 0' })}>
							SCOPE: Web 開発 · アプリケーション開発 · 映像制作
						</p>
					</div>
				</Container>
			</header>

			<main id="main">
				{/* SHT.01 — appendix: requirements + software */}
				<section className={sheet} aria-labelledby="commission-requirements-heading">
					<Container>
						<span className={sheetTag}>SHT.01 / APPENDIX</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
								gap: { base: '6', lg: '10' },
								marginBlockStart: '6',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>03</p>
								<h2
									id="commission-requirements-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '3xl' },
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
								<div className={cx(hairline, css({ padding: '5' }))}>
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

				{/* SHT.02 — service spec sheets */}
				<section className={sheet} aria-labelledby="commission-services-heading">
					<Container>
						<span className={sheetTag}>SHT.02 / SERVICES</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
								gap: { base: '6', lg: '10' },
								marginBlockStart: '6',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>01</p>
								<h2
									id="commission-services-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '3xl' },
									})}
								>
									依頼できる内容
								</h2>
							</div>
							<div className={css({ display: 'flex', flexDirection: 'column' })}>
								{COMMISSION_SERVICE_GROUPS.map((group, groupIndex) => (
									<div
										key={group.id}
										className={css({
											display: 'grid',
											gridTemplateColumns: { base: '1fr', lg: '2fr 10fr' },
											gap: { base: '3', lg: '8' },
											paddingBlock: '5',
											borderTopWidth: '1px',
											borderTopStyle: 'solid',
											borderTopColor: 'border.subtle',
										})}
									>
										<div>
											<p className={css({ ...noteMonoSm, margin: '0' })}>
												GRP-{String(groupIndex + 1).padStart(2, '0')}
											</p>
											<h3
												className={css({
													margin: '2 0 0',
													fontFamily: 'heading',
													fontSize: 'xl',
													fontWeight: '700',
													color: 'text.default',
												})}
											>
												{group.title}
												<span lang="en" className={css({ color: 'text.muted', fontSize: 'sm' })}>
													{' '}
													/ {group.titleEn}
												</span>
											</h3>
										</div>
										<Stack as="ul" gap="0" className={cx(listResetClassName)}>
											{group.services.map((service) => (
												<li
													key={service.title}
													className={css({
														display: 'grid',
														gridTemplateColumns: { base: '1fr', md: 'minmax(0, 14rem) 1fr' },
														gap: { base: '1', md: '6' },
														paddingBlock: '3',
														borderTopWidth: '1px',
														borderTopStyle: 'solid',
														borderTopColor: 'border.subtle',
													})}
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
													<div>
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
															<p className={css({ ...noteSansSmBare, margin: '1 0 0' })}>
																{service.items.join(' · ')}
															</p>
														) : null}
													</div>
												</li>
											))}
										</Stack>
									</div>
								))}
							</div>
						</div>
					</Container>
				</section>

				{/* SHT.03 — reference specimens; the 実績 claim logs the
				    actual published works, not prose. */}
				<section className={sheet} aria-labelledby="commission-works-heading">
					<Container>
						<span className={sheetTag}>SHT.03 / REFERENCES</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
								gap: { base: '6', lg: '10' },
								marginBlockStart: '6',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>02</p>
								<h2
									id="commission-works-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '3xl' },
									})}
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
									<TextLink href="/portfolio">LOG → /portfolio</TextLink>
								</p>
							</div>
							<div className={panel}>
								{works.map((work, index) => (
									<a
										key={work.slug}
										href={`/portfolio/${work.slug}`}
										className={css({
											display: 'grid',
											gridTemplateColumns: { base: '1fr', sm: '7rem 1fr auto' },
											alignItems: 'center',
											gap: { base: '3', sm: '6' },
											padding: '4',
											textDecoration: 'none',
											color: 'inherit',
											borderTopWidth: index === 0 ? '0' : '1px',
											borderTopStyle: 'solid',
											borderTopColor: 'border.subtle',
											transition: 'background-color 160ms ease',
											_hover: { background: 'bg.subtle' },
										})}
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
												width: '7rem',
												height: '4.5rem',
												objectFit: 'cover',
												borderWidth: '1px',
												borderStyle: 'solid',
												borderColor: 'border.strong',
											})}
										/>
										<span>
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
											{work.kindLabel || work.periodLabel ? (
												<span
													className={css({
														...noteMonoSm,
														display: 'block',
														marginBlockStart: '1',
													})}
												>
													{[work.kindLabel, work.periodLabel].filter(Boolean).join(' · ')}
												</span>
											) : null}
										</span>
										<span
											className={css({ ...noteMonoSm, fontFamily: 'mono', whiteSpace: 'nowrap' })}
										>
											VIEW →
										</span>
									</a>
								))}
								{works.length === 0 ? (
									<p className={css({ ...noteMonoSm, margin: '0', padding: '4' })}>
										NO SPECIMENS LOGGED — see <TextLink href="/portfolio">/portfolio</TextLink>
									</p>
								) : null}
							</div>
						</div>
					</Container>
				</section>

				{/* SHT.04 — sequence log */}
				<section className={sheet} aria-labelledby="commission-process-heading">
					<Container>
						<span className={sheetTag}>SHT.04 / PROCESS</span>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
								gap: { base: '6', lg: '10' },
								marginBlockStart: '6',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>02</p>
								<h2
									id="commission-process-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '3xl' },
									})}
								>
									依頼の流れ
								</h2>
							</div>
							{/* Issue #1266 round 3 (field-ledger) — the sequence
							    is a transect, not a list: six stations ruled
							    under one heavy baseline, read left to right. */}
							<ol
								className={css({
									listStyle: 'none',
									margin: '0',
									padding: '0',
									display: 'grid',
									gridTemplateColumns: { base: '1fr', md: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' },
									borderTopWidth: '2px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.strong',
								})}
							>
								{COMMISSION_STEPS.map((step) => (
									<li
										key={step.step}
										className={css({
											display: 'flex',
											flexDirection: 'column',
											gap: '2',
											paddingBlock: '4',
											paddingInlineEnd: '4',
											borderTopWidth: '1px',
											borderTopStyle: 'solid',
											borderTopColor: 'border.subtle',
										})}
									>
										<span className={cx(readout, css({ fontSize: 'xl', color: 'text.muted' }))}>
											{step.step}
										</span>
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
												margin: '0',
												fontFamily: 'sans',
												fontSize: 'sm',
												color: 'text.muted',
												lineHeight: '1.5',
											})}
										>
											{step.description}
										</p>
									</li>
								))}
							</ol>
						</div>
					</Container>
				</section>

				{/* SHT.05 — contact appendix */}
				<section
					className={cx(
						sheet,
						css({ background: 'bg.inverse', color: 'text.inverse', borderTopColor: 'transparent' }),
					)}
					aria-labelledby="commission-contact-heading"
				>
					<div style={toneRebinds('inverse')}>
						<Container>
							<span className={cx(sheetTag, css({ color: 'text.default' }))}>SHT.05 / CONTACT</span>
							<div className={css({ maxWidth: '44rem' })}>
								<h2
									id="commission-contact-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '3xl' },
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
