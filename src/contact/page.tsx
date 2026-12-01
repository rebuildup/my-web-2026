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
	paddingBlock: { base: '12', lg: '20' },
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
	fontSize: { base: 'sm', lg: 'md' },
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
							alignItems: 'end',
							marginBlockStart: '8',
						})}
					>
						<div>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /contact</p>
							<h1
								id="contact-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '4',
									fontSize: { base: '3xl', lg: '6xl' },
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
									marginBlockStart: '4',
									color: 'text.muted',
									maxWidth: '36rem',
								})}
							>
								連絡は掲載 channel のリンク先(GitHub の Issue / Discussion
								など)から行います。制作依頼の受付状況は{' '}
								<TextLink href="/commission">/commission</TextLink>
								を、公開アカウントの一覧は <TextLink href="/links">/links</TextLink>{' '}
								を参照してください。
							</p>
						</div>
						{/* the directory's direct line — the lead channel's
						    address as the desk's displayed object, not a
						    count. The count drops to marginalia. */}
						{channels[0] && !empty ? (
							<div className={cx(counter, css({ padding: '8' }))}>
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
										marginBlockStart: '4',
										fontFamily: 'mono',
										fontSize: { base: 'md', lg: 'xl' },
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
									{channels[0].url}
								</a>
								<p className={css({ ...noteMonoSm, marginBlockStart: '4' })}>
									{channels.length} route{channels.length === 1 ? '' : 's'} on the board — all
									addresses below
								</p>
							</div>
						) : (
							<div className={cx(counter, css({ padding: '8', textAlign: { lg: 'center' } }))}>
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
							className={css({
								position: 'absolute',
								right: { base: '4%', lg: '8%' },
								bottom: '8%',
								width: { base: '64px', lg: '88px' },
								height: { base: '70px', lg: '96px' },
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
				<Plaque key={ch.id} channel={ch} index={index + 1} last={index === channels.length - 1} />
			))}
		</div>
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
		? `${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`
		: Number.isNaN(days)
			? '検証日を確認できません / verification date unavailable'
			: days < 0
				? '検証日が未来です / verification date is in the future'
				: `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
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
					{due ? 'RE-VERIFY' : 'VERIFIED'}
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
