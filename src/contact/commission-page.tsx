import { css, cx } from '../../styled-system/css';
import { Container } from '../editorial/primitives/Container';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { StateMark } from '../editorial/primitives/StateMark';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	bodySansMdPlain,
	bodySansMdReset,
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitleFlush,
} from '../editorial/primitives/shared-styles';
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
	position: 'absolute',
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

const readout = css({
	fontFamily: 'mono',
	fontWeight: '700',
	lineHeight: '1',
	fontVariantNumeric: 'tabular-nums',
});

export function CommissionPage() {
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
				{/* SHT.01 — service spec sheets */}
				<section className={sheet} aria-labelledby="commission-services-heading">
					<Container>
						<span className={sheetTag}>SHT.01 / SERVICES</span>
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
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
									gap: '5',
								})}
							>
								{COMMISSION_SERVICE_GROUPS.map((group) => (
									<div key={group.id} className={cx(panel, css({ padding: '5' }))}>
										<h3
											className={css({
												margin: '0 0 4',
												fontFamily: 'heading',
												fontSize: 'lg',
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
										<Stack as="ul" gap="3" className={cx(listResetClassName)}>
											{group.services.map((service) => (
												<li
													key={service.title}
													className={css({
														borderTopWidth: '1px',
														borderTopStyle: 'solid',
														borderTopColor: 'border.subtle',
														paddingBlockStart: '3',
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
								))}
							</div>
						</div>
					</Container>
				</section>

				{/* SHT.02 — sequence log */}
				<section className={sheet} aria-labelledby="commission-process-heading">
					<Container>
						<span className={sheetTag}>SHT.02 / PROCESS</span>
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
							<ol
								className={css({ listStyle: 'none', margin: '0', padding: '0', maxWidth: '46rem' })}
							>
								{COMMISSION_STEPS.map((step) => (
									<li
										key={step.step}
										className={css({
											display: 'grid',
											gridTemplateColumns: '3.5rem 1fr',
											gap: '4',
											paddingBlock: '4',
											borderTopWidth: '1px',
											borderTopStyle: 'solid',
											borderTopColor: 'border.subtle',
										})}
									>
										<span className={cx(readout, css({ fontSize: 'xl', color: 'text.muted' }))}>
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

				{/* SHT.03 — appendix: requirements + software */}
				<section className={sheet} aria-labelledby="commission-requirements-heading">
					<Container>
						<span className={sheetTag}>SHT.03 / APPENDIX</span>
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

				{/* SHT.04 — contact appendix */}
				<section
					className={cx(
						sheet,
						css({ background: 'bg.inverse', color: 'text.inverse', borderTopColor: 'transparent' }),
					)}
					aria-labelledby="commission-contact-heading"
				>
					<Container>
						<span className={cx(sheetTag, css({ color: 'text.inverse' }))}>SHT.04 / CONTACT</span>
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
				</section>
			</main>
		</>
	);
}
