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
	/**
	 * When true the page renders the empty-state message instead
	 * of a list. Driven by the loader, not the data — the data
	 * path always passes through the display-validity gate first.
	 */
	empty: boolean;
	/**
	 * Active channels whose records cannot confirm verification
	 * (Issue #833). Distinguishes "no channels exist" from
	 * "channels exist but none are confirmable" in the empty state.
	 */
	unverifiableCount: number;
}

/**
 * `/contact` — poster-plate redesign (Issue #1266, round 3).
 *
 * The page is the volume's correspondence page, not a sectioned
 * document: a frontispiece states the contract and the count as a
 * display figure, then each verified channel is set as a printed
 * ADDRESS — the URL itself is the plate's dominant element, the
 * label its heading, purpose and freshness its marginalia. The
 * imprint closes with where else to look.
 *
 * Honest-state vocabulary (`contact-empty`, `contact-audit-due`,
 * `data-channel-id`, `要再検証`) is unchanged.
 */

const spread = css({
	position: 'relative',
	paddingBlock: { base: '16', lg: '24' },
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

const addressPlate = css({
	position: 'relative',
	display: 'flex',
	flexDirection: 'column',
	gap: '5',
	padding: { base: '6', lg: '8' },
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			<header
				className={cx(
					spread,
					css({
						minHeight: { lg: '50vh' },
						paddingBlock: { lg: '16' },
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'flex-end',
					}),
				)}
			>
				<span className={spreadTag}>SP.00 / CORRESPONDENCE</span>
				<Container>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
							gap: { base: '8', lg: '12' },
							alignItems: 'start',
						})}
					>
						<div>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /contact</p>
							<h1
								id="contact-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '4',
									fontSize: { base: '3xl', lg: '5xl' },
								})}
							>
								Write to me
								<span className={css({ display: 'block', fontSize: '0.4em', color: 'text.muted' })}>
									連絡先はこのページのアドレスそのもの — verified channels only
								</span>
							</h1>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '6',
									maxWidth: '34rem',
									textWrap: 'pretty',
								})}
							>
								現在 re-verified な連絡手段は {channels.length} 件です。各 channel
								は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。
							</p>
						</div>
						<div className={css({ order: { base: 3, lg: 0 } })}>
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								{channels.length} verified channel{channels.length === 1 ? '' : 's'} — directory
								below
							</p>
							<p
								className={css({
									...bodySansMdReset,
									marginBlockStart: '6',
									color: 'text.muted',
									maxWidth: '36rem',
								})}
							>
								連絡経路は現在1本 — GitHub リポジトリの Issue / Discussion
								です。用件に応じた入口は次の通り。
							</p>
							<dl
								className={css({
									margin: '4 0 0',
									padding: '0',
									maxWidth: '36rem',
									borderTopWidth: '1px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.strong',
								})}
							>
								{[
									['技術的な議論・掲載の確認と訂正', 'このリポジトリの Issue / Discussion'],
									[
										'制作依頼の相談',
										<>
											<TextLink href="/commission">/commission</TextLink> の受付状況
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
											fontSize: 'sm',
										})}
									>
										<dt className={css({ color: 'text.muted' })}>{intent}</dt>
										<dd className={css({ margin: '0', fontWeight: '600' })}>{route}</dd>
									</div>
								))}
							</dl>
						</div>
						{/* The address IS the hero — the lead channel's URL set
						    as the poster's display line at full measure, so it
						    holds one line instead of wrapping inside a column. */}
						{channels[0] && !empty ? (
							<a
								href={channels[0].url}
								rel="noopener noreferrer"
								target="_blank"
								data-testid="contact-hero-address"
								className={css({
									gridColumn: '1 / -1',
									display: 'block',
									marginBlockStart: '2',
									fontFamily: 'mono',
									fontSize: { base: 'lg', lg: '3xl' },
									fontWeight: '700',
									lineHeight: '1.3',
									letterSpacing: '-0.02em',
									color: 'text.accent',
									textDecoration: 'underline',
									textUnderlineOffset: '0.16em',
									textDecorationThickness: '2px',
									overflowWrap: 'break-word',
									_hover: { color: 'text.default' },
									_focusVisible: focusRing,
									transition: 'color 160ms ease',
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
						) : null}
					</div>
				</Container>
				{/* the compositor's assistant — Melty checks the
				    address plate while the visitor reads it. */}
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
						bottom: '12%',
						pointerEvents: 'none',
					})}
				/>
			</header>

			<main id="main">
				<section className={spread} aria-labelledby="channels-heading">
					<span className={spreadTag}>SP.01 / ADDRESSES</span>
					<Container>
						{/* SP.01 — the address spread: the heading band closes
						    on a heavy rule and the channel is filed as ONE
						    full-measure plate, the URL its dominant line. */}
						<div
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								justifyContent: 'space-between',
								alignItems: 'end',
								gap: { base: '6', lg: '12' },
								paddingBlockEnd: '6',
								borderBlockEndWidth: '3px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.strong',
							})}
						>
							<div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>CHANNELS</p>
								<h2
									id="channels-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '5xl' },
									})}
								>
									現在利用可能な channel
								</h2>
							</div>
							<p
								className={css({
									...bodySansMdReset,
									color: 'text.muted',
									maxWidth: '36rem',
									paddingBlockEnd: '2',
								})}
							>
								各 channel には用途を明示しています。掲載中の channel
								は実在が確認されたものです。最終確認から時間が経過した channel
								には要再検証の注記を付けています。
							</p>
						</div>
						<div className={css({ marginBlockStart: '10' })}>
							{empty ? (
								<EmptyState unverifiable={unverifiableCount > 0} />
							) : (
								<>
									{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
									<ChannelAddresses channels={channels} />
								</>
							)}
						</div>
					</Container>
				</section>
			</main>
		</>
	);
}

function ChannelAddresses({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<div
			data-testid="contact-channels"
			className={css({
				display: 'grid',
				gridTemplateColumns: '1fr',
				gap: '5',
			})}
		>
			{channels.map((ch, index) => (
				<ChannelAddress key={ch.id} channel={ch} index={index + 1} lead={index === 0} />
			))}
		</div>
	);
}

function ChannelAddress({
	channel,
	index,
	lead,
}: {
	channel: PublicContactChannel;
	index: number;
	lead?: boolean;
}) {
	const days = channel.verifiedDaysAgo;
	// Issue #300: `word-break: break-all` tore long links mid-segment.
	// A `<wbr>` after each "/" gives the line breaker a path-segment
	// boundary to prefer; `overflow-wrap: break-word` stays as the
	// fallback for a single segment wider than the column.
	const urlSegments = channel.url.split('/');
	const verifiedLabel =
		channel.audit === 'due'
			? `要再検証 — verified ${days}d ago / re-verification due`
			: Number.isNaN(days)
				? '検証日を確認できません / verification date unavailable'
				: days < 0
					? '検証日が未来です / verification date is in the future'
					: `${days}日前に検証 / verified ${days}d ago`;
	return (
		<article
			data-channel-id={channel.id}
			className={cx(addressPlate, css(lead ? { gridColumn: { md: '1 / -1' } } : {}))}
		>
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<header
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '3',
				})}
			>
				<span
					aria-hidden="true"
					className={css({ ...noteMonoSm, fontFamily: 'mono', color: 'text.muted' })}
				>
					ADDR-{String(index).padStart(2, '0')}
				</span>
				<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
					{channel.audit === 'due' ? 'RE-VERIFY DUE' : null}
				</span>
			</header>
			<div>
				<span
					lang="ja"
					className={css({
						fontFamily: 'heading',
						fontSize: { base: 'xl', lg: '2xl' },
						fontWeight: '700',
						lineHeight: '1.2',
						color: 'text.default',
					})}
				>
					{channel.label}
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block', marginBlockStart: '1' })}>
					{channel.labelEn}
				</span>
			</div>
			<p className={css(bodySansMdReset)}>
				<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
				<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
			</p>
			{/* the address itself — the plate's dominant element */}
			<a
				href={channel.url}
				rel="noopener noreferrer"
				target="_blank"
				data-testid="contact-channel-link"
				className={css({
					display: 'block',
					fontFamily: 'mono',
					fontSize: { base: 'md', lg: '2xl' },
					fontWeight: '600',
					lineHeight: '1.5',
					color: 'text.accent',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					overflowWrap: 'break-word',
					_hover: { textDecorationThickness: '2px' },
					_focusVisible: focusRing,
				})}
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
			<span className={css({ ...noteMonoSm, marginBlockStart: 'auto' })}>{verifiedLabel}</span>
		</article>
	);
}

function AuditDueNotice() {
	return (
		<p
			data-testid="contact-audit-due"
			className={css({
				margin: '0 0 6',
				padding: '4',
				borderWidth: '1px',
				borderStyle: 'dashed',
				borderColor: 'border.strong',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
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
			className={css({
				padding: '10',
				borderWidth: '1px',
				borderStyle: 'dashed',
				borderColor: 'border.strong',
				color: 'text.muted',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
			})}
		>
			<p lang="ja" className={css({ margin: '0' })}>
				{unverifiable
					? '現在、確認できる連絡先はありません。 記録されている channel は要再検証の状態のため掲載していません。 再開したときはこのページでお知らせします。'
					: '現在、掲載している連絡先はありません。再開したときはこのページでお知らせします。'}
			</p>
		</div>
	);
}
