import { Fragment } from 'react';
import { css, cx } from '../../styled-system/css';
import { Container } from '../editorial/primitives/Container';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	bodySansMdReset,
	focusRing,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../editorial/primitives/shared-styles';
import { MeltyActor } from '../editorial/spatial';
import { PURPOSE_LABEL_EN, PURPOSE_LABEL_JA } from './labels';
import type { PublicContactChannel } from './public';

export interface ContactPageProps {
	channels: readonly PublicContactChannel[];
	empty: boolean;
	unverifiableCount: number;
}

/**
 * `/contact` — the-venue redesign (Issue #1266, round 3).
 *
 * The page is the building's FRONT DESK: the contract is the
 * desk's posted notice, then each verified channel is a directory
 * plaque on the counter — name in the didactic voice, purpose and
 * freshness as the plaque's small print, the route itself engraved
 * as the plaque's address line. One continuous concierge surface,
 * not a sectioned document.
 *
 * Honest-state vocabulary (`contact-empty`, `contact-audit-due`,
 * `data-channel-id`, `要再検証`) is unchanged.
 */

const desk = css({
	position: 'relative',
	paddingBlock: { base: '10', lg: '14' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const deskTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const counter = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const plaque = css({
	position: 'relative',
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	padding: { base: '5', lg: '6' },
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.canvas',
});

const plaqueTitle = css({
	fontFamily: 'heading',
	fontSize: { base: 'lg', lg: 'xl' },
	fontWeight: '700',
	lineHeight: '1.2',
	color: 'text.default',
});

const addressLine = css({
	fontFamily: 'mono',
	fontSize: { base: 'sm', lg: 'xl' },
	fontWeight: '600',
	lineHeight: '1.5',
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	overflowWrap: 'break-word',
	_hover: { textDecorationThickness: '2px' },
	_focusVisible: focusRing,
});

const smallPrint = css({
	...noteMonoSm,
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
	paddingBlockStart: '2',
});

export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			<header className={desk}>
				<Container>
					<span className={deskTag}>LOBBY · FRONT DESK</span>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
							gap: { base: '8', lg: '12' },
							alignItems: 'start',
							marginBlockStart: '5',
						})}
					>
						<div className={css({ gridColumn: '1 / -1' })}>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /contact</p>
							<h1
								id="contact-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '3',
									fontSize: { base: '3xl', lg: '5xl' },
								})}
							>
								Contact
								<span
									className={css({
										display: 'block',
										fontFamily: 'mono',
										fontSize: '0.3em',
										fontWeight: '400',
										color: 'text.muted',
										letterSpacing: '0.12em',
									})}
								>
									THE FRONT DESK — VERIFIED ROUTES ONLY
								</span>
							</h1>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '6',
									maxWidth: '44rem',
									textWrap: 'pretty',
								})}
							>
								現在 re-verified な連絡手段は {channels.length} 件です。各 channel
								は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。
							</p>
							<div className={css({ marginBlockStart: '5' })}>
								{/* the directory's direct line — the lead channel's
						    address as the desk's displayed object, not a
						    count. The count drops to marginalia. */}
								{channels[0] && !empty ? (
									<div className={cx(counter, css({ padding: '6' }))}>
										<p className={css({ ...noteMonoSm, margin: '0' })}>
											DIRECT LINE — {channels[0].label}
										</p>
										<a
											href={channels[0].url}
											rel="noopener noreferrer"
											target="_blank"
											data-testid="contact-hero-address"
											className={css({
												display: 'block',
												marginBlockStart: '3',
												fontFamily: 'mono',
												fontSize: { base: 'lg', lg: '3xl' },
												fontWeight: '700',
												lineHeight: '1.4',
												color: 'text.accent',
												textDecoration: 'underline',
												textUnderlineOffset: '0.16em',
												textDecorationThickness: '2px',
												overflowWrap: 'break-word',
												_hover: { color: 'text.default' },
												_focusVisible: focusRing,
											})}
										>
											{channels[0].url.split('/').map((segment, i) => (
												<Fragment key={`${i}:${segment}`}>
													{i > 0 ? (
														<>
															/
															<wbr />
														</>
													) : null}
													{segment}
												</Fragment>
											))}
										</a>
										<p className={css({ ...noteMonoSm, marginBlockStart: '3' })}>
											{channels.length} route{channels.length === 1 ? '' : 's'} on the board — all
											addresses below
										</p>
									</div>
								) : (
									<div className={cx(counter, css({ padding: '6', textAlign: { lg: 'center' } }))}>
										<p
											className={css({
												fontFamily: 'heading',
												fontSize: { base: '6xl', lg: '8xl' },
												fontWeight: '800',
												lineHeight: '1',
												fontVariantNumeric: 'tabular-nums',
												margin: '0',
											})}
										>
											{channels.length}
										</p>
										<p className={css({ ...noteMonoSm, marginBlockStart: '3' })}>
											routes on the directory board
										</p>
									</div>
								)}
							</div>
							<div className={css({ marginBlockStart: '5' })}>
								<p
									className={css({
										...bodySansMdReset,
										margin: '0',
										color: 'text.muted',
										maxWidth: '36rem',
									})}
								>
									出口は現在1本 — GitHub リポジトリの Issue / Discussion。
									用件ごとの案内はフロア案内の通り。
								</p>
								<dl
									className={css({
										margin: '6 0 0',
										padding: '0',
										borderTopWidth: '1px',
										borderTopStyle: 'solid',
										borderTopColor: 'border.strong',
									})}
								>
									{[
										['技術的な議論・掲載の確認と訂正', 'REPO ISSUE / DISCUSSION'],
										[
											'制作依頼の相談',
											<Fragment key="commission">
												<TextLink href="/commission">/commission</TextLink> INTAKE STATUS
											</Fragment>,
										],
										[
											'公開アカウント・関連リンク',
											<TextLink key="links" href="/links">
												/links
											</TextLink>,
										],
									].map(([intent, route]) => (
										<div
											key={String(intent)}
											className={css({
												display: 'flex',
												justifyContent: 'space-between',
												gap: '6',
												paddingBlock: '2',
												borderBottomWidth: '1px',
												borderBottomStyle: 'solid',
												borderBottomColor: 'border.subtle',
												fontFamily: 'mono',
												fontSize: 'xs',
											})}
										>
											<span className={css({ color: 'text.muted' })}>{intent}</span>
											<span className={css({ fontWeight: '700' })}>{route}</span>
										</div>
									))}
								</dl>
							</div>
						</div>
					</div>
				</Container>
			</header>

			<main id="main">
				<section className={desk} aria-labelledby="channels-heading">
					<Container>
						<span className={deskTag}>COUNTER · DIRECTORY</span>
						{/* COUNTER.01 — the tenant board: a wall label band
						    closes on a picture rail; each channel is a row
						    on the directory board below. */}
						<div
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								justifyContent: 'space-between',
								alignItems: 'end',
								gap: { base: '6', lg: '12' },
								paddingBlockEnd: '6',
								borderBlockEndWidth: '1px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.strong',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>HOW TO REACH</p>
								<h2
									id="channels-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
								>
									現在利用可能な channel
								</h2>
							</div>
							<div className={css({ maxWidth: '40rem' })}>
								<p
									className={css({
										...bodySansMdReset,
										color: 'text.muted',
										paddingBlockEnd: '2',
									})}
								>
									各 channel には用途を明示しています。掲載中の channel
									は実在が確認されたものです。最終確認から時間が経過した channel
									には要再検証の注記を付けています。
								</p>
								<p
									className={css({
										...noteMonoSm,
										fontVariantNumeric: 'tabular-nums',
										color: 'text.muted',
									})}
								>
									TENANTS — {channels.length} CHANNEL{channels.length === 1 ? '' : 'S'} ON THE BOARD
								</p>
							</div>
						</div>
						<div className={css({ marginBlockStart: '8' })}>
							{empty ? (
								<EmptyState unverifiable={unverifiableCount > 0} />
							) : (
								<>
									{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
									<DirectoryBoard channels={channels} />
								</>
							)}
						</div>
						{/* the attendant — Melty minds the directory board
						    while the visitor reads the plaques. */}
						<MeltyActor
							schedule={[
								{ until: 0.4, strip: 'look' },
								{ until: 0.7, strip: 'wave' },
								{ until: 1, strip: 'peek' },
							]}
							width={88}
							height={96}
							className={css({
								position: 'absolute',
								right: { base: '4%', lg: '8%' },
								bottom: '8%',
								pointerEvents: 'none',
							})}
						/>
					</Container>
				</section>
			</main>
		</>
	);
}

function DirectoryBoard({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<div
			data-testid="contact-channels"
			className={cx(
				counter,
				css({
					display: 'grid',
					gridTemplateColumns: '1fr',
				}),
			)}
		>
			{channels.map((ch, index) => (
				<Plaque key={ch.id} channel={ch} index={index + 1} last={false} />
			))}
			<ProtocolPlaque last />
		</div>
	);
}

/**
 * PROTOCOL — the board's standing rules, posted as a plaque of its
 * own. Not a channel: it states the honest expectations a visitor
 * can hold (where replies arrive, that no SLA exists, and that
 * corrections to published facts are welcome). Keeps the counter
 * composed when only one verified route is on the board.
 */
function ProtocolPlaque({ last }: { last?: boolean }) {
	return (
		<article
			data-testid="contact-protocol"
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: '9rem minmax(0, 1fr) minmax(0, 1.1fr)' },
				gap: { base: '4', lg: '8' },
				alignItems: 'start',
				padding: { base: '5', lg: '6' },
				borderBlockEndWidth: last ? '0' : '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
			})}
		>
			<span className={css({ ...noteMonoSm, fontFamily: 'mono', color: 'text.muted' })}>
				RULE 00 — STANDING
			</span>
			<div>
				<span lang="ja" className={plaqueTitle}>
					対応について
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block' })}>
					Protocol — how contact works here
				</span>
				<p className={css({ ...bodySansMdReset, marginBlockStart: '3' })}>
					<span lang="ja">返答は GitHub の通知を通じて届きます。応答時期の保証はありません。</span>
					<span lang="en">
						{' '}
						· Replies arrive via GitHub notifications; no response-time guarantee.
					</span>
				</p>
			</div>
			<div>
				<span className={css({ ...noteMonoSm, fontFamily: 'mono', color: 'text.muted' })}>
					掲載情報の誤りは Issue でお知らせください / report errors via Issue
				</span>
				<span className={cx(smallPrint, css({ display: 'block', marginBlockStart: '2' }))}>
					STANDING RULE — ALWAYS POSTED
				</span>
			</div>
		</article>
	);
}

function Plaque({
	channel,
	index,
	last,
}: {
	channel: PublicContactChannel;
	index: number;
	last?: boolean;
}) {
	const days = channel.verifiedDaysAgo;
	const due = channel.audit === 'due';
	const urlSegments = channel.url.split('/');
	const verifiedLabel = due
		? `要再検証 — verified ${days}d ago / re-verification due`
		: Number.isNaN(days)
			? '検証日を確認できません / verification date unavailable'
			: days < 0
				? '検証日が未来です / verification date is in the future'
				: `${days}日前に検証 / verified ${days}d ago`;
	return (
		<article
			data-channel-id={channel.id}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: '9rem minmax(0, 1fr) minmax(0, 1.1fr)' },
				gap: { base: '4', lg: '8' },
				alignItems: 'start',
				padding: { base: '5', lg: '6' },
				borderBlockEndWidth: last ? '0' : '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
			})}
		>
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
				<span
					aria-hidden="true"
					className={css({ ...noteMonoSm, fontFamily: 'mono', color: 'text.muted' })}
				>
					PLAQUE {String(index).padStart(2, '0')}
				</span>
				<span className={css({ ...noteMonoSm, fontFamily: 'mono' })}>
					{due ? 'RE-VERIFY' : null}
				</span>
			</div>
			<div>
				<span lang="ja" className={plaqueTitle}>
					{channel.label}
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block' })}>
					{channel.labelEn}
				</span>
				<p className={css({ ...bodySansMdReset, marginBlockStart: '3' })}>
					<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
				</p>
			</div>
			<div>
				<a
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={addressLine}
				>
					{urlSegments.map((segment, i) => (
						<Fragment key={`${i}:${segment}`}>
							{i > 0 ? (
								<>
									/
									<wbr />
								</>
							) : null}
							{segment}
						</Fragment>
					))}
				</a>
				<span className={cx(smallPrint, css({ display: 'block', marginBlockStart: '2' }))}>
					{verifiedLabel}
				</span>
			</div>
		</article>
	);
}

function AuditDueNotice() {
	return (
		<p
			data-testid="contact-audit-due"
			className={cx(
				counter,
				css({
					margin: '0 0 4',
					padding: '4',
					borderStyle: 'dashed',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
					color: 'text.muted',
				}),
			)}
		>
			最終確認から時間が経過した channel があります。
			経路の実在は確認済みですが、最新の状態は未確認です。
		</p>
	);
}

function EmptyState({ unverifiable }: { unverifiable: boolean }) {
	return (
		<div
			data-testid="contact-empty"
			data-empty-reason={unverifiable ? 'unverifiable' : 'none'}
			className={cx(
				counter,
				css({
					padding: '10',
					borderStyle: 'dashed',
					color: 'text.muted',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
				}),
			)}
		>
			<p lang="ja" className={css({ margin: '0' })}>
				{unverifiable
					? '現在、確認できる連絡先はありません。 記録されている channel は要再検証の状態のため掲載していません。 再開したときはこのページでお知らせします。'
					: '現在、掲載している連絡先はありません。再開したときはこのページでお知らせします。'}
			</p>
		</div>
	);
}
