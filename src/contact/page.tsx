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
 * `/contact` — field-ledger redesign (Issue #1266, round 3).
 *
 * The page is a COMMS DESK: the contract is stated once as an
 * instrument readout, then each verified channel is a signal
 * panel — a status window (VERIFIED lit / DUE flagged), a spec
 * sheet of label / purpose / freshness, and the route itself set
 * in mono as the panel's readout line. No sectioned document;
 * the desk is one continuous bench.
 *
 * Honest-state vocabulary (`contact-empty`, `contact-audit-due`,
 * `data-channel-id`, `要再検証`) is unchanged.
 */

const desk = css({
	position: 'relative',
	paddingBlock: { base: '10', lg: '16' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
});

const deskTag = css({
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

const channelPanel = cx(
	panel,
	css({
		display: 'flex',
		flexDirection: { base: 'column', lg: 'row' },
		flexWrap: 'wrap',
		alignItems: { lg: 'center' },
		gap: { base: '4', lg: '8' },
		padding: { base: '4', lg: '5' },
	}),
);

const statusLamp = css({
	display: 'inline-block',
	width: '10px',
	height: '10px',
	flexShrink: 0,
});

const readoutLine = css({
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

export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			<header className={cx(desk, css({ paddingBlock: { base: '10', lg: '16' } }))}>
				<Container>
					<span className={deskTag}>DESK.00 / COMMS</span>
					<p className={css({ ...noteMonoSm, margin: '0' })}>
						my-web-2026 · /contact · verified-only contract
					</p>
					<div className={css({ marginBlockStart: '8' })}>
						<h1
							id="contact-hero-title"
							className={css(pageTitleFlush, {
								fontFamily: 'mono',
								fontSize: { base: '3xl', lg: '5xl' },
								fontWeight: '700',
							})}
						>
							Contact{' '}
							<span className={css({ fontFamily: 'mono', fontSize: '0.4em', color: 'text.muted' })}>
								/ COMMS DESK
							</span>
						</h1>
						{/* the bench's primary signal — the lead channel's
						    address as the desk's loudest readout, not a
						    count. */}
						{channels[0] && !empty ? (
							<a
								href={channels[0].url}
								rel="noopener noreferrer"
								target="_blank"
								data-testid="contact-hero-address"
								className={cx(
									panel,
									css({
										display: 'block',
										marginBlockStart: '6',
										padding: '5',
										textDecoration: 'none',
										color: 'inherit',
										_hover: { borderColor: 'text.default' },
										_focusVisible: focusRing,
									}),
								)}
							>
								<span className={css({ ...noteMonoSm, display: 'block' })}>
									PRIMARY SIGNAL — {channels[0].label}
								</span>
								<span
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
								</span>
							</a>
						) : null}
						<p
							className={css(ledeSansLg, {
								marginBlockStart: '5',
								maxWidth: '36rem',
								textWrap: 'pretty',
							})}
						>
							現在 re-verified な連絡手段は {channels.length} 件です。各 channel
							は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。
						</p>
						<p
							className={css({
								...bodySansMdReset,
								marginBlockStart: '3',
								color: 'text.muted',
								maxWidth: '36rem',
							})}
						>
							経路は現在1本 — GitHub リポジトリの Issue / Discussion。 用件ごとの dispatch
							は次の通り。
						</p>
						<dl
							className={css({
								margin: '6 0 0',
								padding: '0',
								maxWidth: '36rem',
								borderTopWidth: '2px',
								borderTopStyle: 'dashed',
								borderTopColor: 'border.strong',
							})}
						>
							{[
								['技術的な議論・掲載の確認と訂正', 'REPO ISSUE / DISCUSSION'],
								[
									'制作依頼の相談',
									<>
										<TextLink href="/commission">/commission</TextLink> INTAKE STATUS
									</>,
								],
								['公開アカウント・関連リンク', <TextLink href="/links">/links</TextLink>],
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
					{/* The signal leads: the lead channel's route is the
				    desk's first readout; the bench instruments and the
				    contract copy file underneath as evidence. */}
					<dl
						className={cx(panel, css({ marginBlockStart: '8', padding: '0' }))}
						data-testid="contact-bench"
					>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', sm: 'repeat(3, 1fr)' },
							})}
						>
							{[
								{ label: 'CHANNELS ON BENCH', value: String(channels.length) },
								{
									label: 'RE-VERIFY DUE',
									value: String(channels.filter((ch) => ch.audit === 'due').length),
								},
								{ label: 'CONTRACT', value: empty ? 'EMPTY' : 'VERIFIED-ONLY' },
							].map((cell, i) => (
								<div
									key={cell.label}
									className={css({
										padding: { base: '4', lg: '5' },
										borderInlineEndWidth: i < 2 ? '1px' : '0',
										borderInlineEndStyle: 'solid',
										borderInlineEndColor: 'border.subtle',
										borderBlockEndWidth: { base: '1px', sm: '0' },
										borderBlockEndStyle: 'solid',
										borderBlockEndColor: 'border.subtle',
									})}
								>
									<dt className={css({ ...noteMonoSm, fontFamily: 'mono' })}>{cell.label}</dt>
									<dd
										className={css({
											margin: '2 0 0',
											fontFamily: 'mono',
											fontSize: { base: '3xl', lg: '5xl' },
											fontWeight: '700',
											lineHeight: '1',
											fontVariantNumeric: 'tabular-nums',
										})}
									>
										{cell.value}
									</dd>
								</div>
							))}
						</div>
					</dl>
				</Container>
			</header>

			<main id="main">
				<section className={desk} aria-labelledby="channels-heading">
					<Container>
						<span className={deskTag}>DESK.01 / CHANNELS</span>
						{/* DESK.01 — the signal bench: an instrument header
						    band closes on a heavy rule; each channel is a
						    full-width signal strip, lamp to route. */}
						<div
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								justifyContent: 'space-between',
								alignItems: 'end',
								gap: { base: '6', lg: '12' },
								paddingBlockEnd: '5',
								borderBlockEndWidth: '2px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.strong',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>AVAILABLE ROUTES</p>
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
									SIGNAL — {channels.length} ROUTE{channels.length === 1 ? '' : 'S'}{' '}
									{channels.filter((ch) => ch.audit === 'due').length > 0
										? '· 1 DUE'
										: '· ALL LIVE'}
								</p>
							</div>
						</div>
						<div className={css({ marginBlockStart: '8' })}>
							{empty ? (
								<EmptyState unverifiable={unverifiableCount > 0} />
							) : (
								<>
									{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
									<ChannelPanels channels={channels} />
								</>
							)}
						</div>
						{/* the desk's operator — Melty keeps the bench while
						    the visitor reads the signal strips. */}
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

function ChannelPanels({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<div
			data-testid="contact-channels"
			className={css({
				display: 'grid',
				gridTemplateColumns: '1fr',
				gap: '4',
			})}
		>
			{channels.map((ch, index) => (
				<ChannelPanel key={ch.id} channel={ch} index={index + 1} />
			))}
		</div>
	);
}

function ChannelPanel({ channel, index }: { channel: PublicContactChannel; index: number }) {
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
		<article data-channel-id={channel.id} className={channelPanel}>
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<header
				className={css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '3',
				})}
			>
				<span
					className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', ...noteMonoSm })}
				>
					<span
						aria-hidden="true"
						className={cx(
							statusLamp,
							css(
								due
									? {
											borderWidth: '2px',
											borderStyle: 'solid',
											borderColor: 'border.strong',
											background: 'transparent',
										}
									: { background: 'bg.inverse' },
							),
						)}
					/>
					CH-{String(index).padStart(2, '0')}
				</span>
				<span
					className={css({
						...noteMonoSm,
						fontFamily: 'mono',
						color: due ? 'text.default' : 'text.muted',
					})}
				>
					{due ? 'DUE' : null}
				</span>
			</header>
			<div>
				<span
					lang="ja"
					className={css({
						fontFamily: 'heading',
						fontSize: { base: 'lg', lg: 'xl' },
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{channel.label}
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block' })}>
					{channel.labelEn}
				</span>
				<p className={css({ ...noteMonoSm, margin: '2 0 0' })}>
					<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
				</p>
			</div>
			{/* the route readout — the panel's dominant element */}
			<a
				href={channel.url}
				rel="noopener noreferrer"
				target="_blank"
				data-testid="contact-channel-link"
				className={readoutLine}
			>
				<span className={css({ minWidth: '0' })}>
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
				</span>
				<span aria-hidden="true"> →</span>
			</a>
			<span className={css({ ...noteMonoSm, flexBasis: { base: 'auto', lg: '100%' } })}>
				{verifiedLabel}
			</span>
		</article>
	);
}

function AuditDueNotice() {
	return (
		<p
			data-testid="contact-audit-due"
			className={cx(
				panel,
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
				panel,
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
