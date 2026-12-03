import { Fragment } from 'react';
import { css, cx } from '../../styled-system/css';
import { FieldPaper, Postcard, StampMark, Tape } from '../editorial/field-notes';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Split } from '../editorial/primitives/Grid';
import { PageHero } from '../editorial/primitives/PageHero';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	bodySansMdReset,
	focusRing,
	noteMonoSm,
	vStackGap1,
} from '../editorial/primitives/shared-styles';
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
 * `/contact` page composition (Issue #103).
 *
 * Editorial coordinate system (Container + SectionHeading
 * `default` variant — single column because the body is a list of
 * rows, not a spread with right-column children).
 *
 * Layout:
 *   - Hero: <h1> + lede explaining the fail-closed contract
 *   - SectionHeading (eyebrow / title / description)
 *   - Channel list (or empty-state if filtered to zero)
 *   - No pricing / shop affordance — explicitly absent. The
 *     commission-intake surface is informational only and lives at
 *     `/commission` (Issue #390); this page links to it for the
 *     intake status and keeps listing verified channels.
 *
 * Each channel row carries: label / label-en / purpose label
 * (用途) / verified-relative date / external link with safe
 * rel-target attrs.
 *
 * No JS interactivity. The page is fully static SSR.
 */
export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	// Round-6 review (Issue #1266): the postcard names the SAME route
	// the hero's primary card does — read from the data, never a
	// hardcoded "GitHub", so a different technical channel cannot
	// leave the supplement pointing at a route that is not there.
	const primaryChannel = channels.find((ch) => ch.purpose === 'technical');
	const hasPrimaryRoute = !empty && primaryChannel !== undefined;
	return (
		<>
			<SkipLink />
			{/* Issue #1298 — the hero no longer repeats the channel list
			    in its right column: the audit flagged the CHANNELS
			    preview as a duplication of the section one screen
			    below. The entry states the CONTRACT (verified-only,
			    purpose-labelled) and the count; the rows below are the
			    content itself. */}
			{/* Design history: the usable channel is the protagonist —
			    round 4 put it in the aside, round 5 moved it into the
			    hero's own whitespace as the directory below. The hero
			    lede stays the one-line contract; the ledger below is
			    the canonical record the directory points into. */}
			{/* Round-6 review (Issue #1266): the page now leads with ONE
			    primary route — 「技術的な議論は GitHub へ」 — mounted as a
			    route card in the hero's own whitespace, so the first
			    view answers "where do I actually write" before any
			    record-keeping. The hero directory that used to restate
			    every channel is gone: the ledger below is the single
			    canonical record, and the postcard at the foot is the
			    purpose-different supplement, not a rival route. */}
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="FIELD LOG — CH.00 · /contact"
				title="Contact"
				description="現在 re-verified な連絡手段だけを、用途別のラベル付きで掲載しています。"
				asideLabel="CH.01 — Record"
				aside={<RecordSlip channels={channels} empty={empty} />}
			>
				<PrimaryRoute channels={channels} empty={empty} />
			</PageHero>
			<main id="main">
				<PageSection labelledBy="channels-heading">
					<SectionHeading
						id="channels-heading"
						eyebrow="01 — Channels"
						title="現在利用可能な channel"
						description="全 channel の記録です。各 channel には用途を明示しており、冒頭の主導線はこの中の「技術的な議論」にあたります。掲載中の channel は実在が確認されたものです。最終確認から時間が経過した channel には要再検証の注記を付けています。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							{/* Round-6 review (Issue #1266): the ledger is
							    now the ONLY channel list on the page — the
							    hero carries the primary route instead of a
							    second directory, so the mid-page guidance
							    is no longer a duplicate of the top. It
							    keeps quiet ruled rows so the 「依頼・訂正の
							    手紙」 postcard reads as the supplement
							    AFTER the main route is found. */}
							<ChannelList channels={channels} />
						</>
					)}
				</PageSection>
				{/* Issue #1266 wave 4 — the outbound beat: a postcard
				    pointing request-shaped mail at the surfaces that
				    own it, so the page ends with an addressed card
				    instead of a dead list. Round-6 review: it stays a
				    supplement of the GitHub route — its copy now names
				    the purpose split so the two never read as rivals. */}
				<PageSection labelledBy="contact-postcard-heading" separator>
					<Postcard
						eyebrow="POST CARD — OUTBOUND"
						title="依頼・訂正の手紙"
						headingId="contact-postcard-heading"
						stamp="POST"
					>
						<p lang="ja">
							{hasPrimaryRoute && primaryChannel
								? `技術的な議論は冒頭の ${primaryChannel.label} が受け付けています。`
								: '技術的な議論を含む全 channel は下の記録に掲載しています。'}
							この葉書は用途の違う補足です — 制作依頼の受付状況は{' '}
							<TextLink href="/commission">/commission</TextLink>
							、公開アカウントの一覧は <TextLink href="/links">/links</TextLink>
							にまとめています。掲載 channel 以外の連絡手段は現在公開していません。
						</p>
						<dl
							className={css({
								margin: '0',
								marginBlockStart: '4',
								display: 'grid',
								gridTemplateColumns: { base: '1fr', sm: 'auto 1fr' },
								columnGap: '4',
								rowGap: '2',
							})}
						>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>技術的な議論</dt>
							<dd className={css({ margin: '0', fontSize: 'sm' })}>
								{hasPrimaryRoute && primaryChannel
									? `${primaryChannel.label} — 冒頭の主導線`
									: '下の記録の channel'}
							</dd>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>依頼・訂正</dt>
							<dd className={css({ margin: '0', fontSize: 'sm' })}>
								この葉書 → /commission ・ /links
							</dd>
						</dl>
					</Postcard>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The hero's protagonist block (round-6 review, Issue #1266): ONE
 * primary route, not a directory. 「技術的な議論は GitHub へ」 is
 * the page's actual answer — technical-purpose channels mount as a
 * route card at poster weight, and a single quiet line points every
 * OTHER purpose at the ledger below and the postcard at the foot.
 * When no technical channel is published the card would lie, so the
 * block falls back to the round-5 directory glance instead.
 */
function PrimaryRoute({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	const technical = channels.filter((ch) => ch.purpose === 'technical');
	if (empty || technical.length === 0) {
		return <ChannelDirectory channels={channels} empty={empty} />;
	}
	return (
		<div className={css({ marginBlockStart: '8' })}>
			<FieldPaper
				className={css({
					padding: { base: '5', md: '6' },
					transform: 'rotate(-0.4deg)',
				})}
			>
				<Tape position="top-right" rotate={6} width="56px" />
				<p className={css({ ...noteMonoSm, margin: '0' })}>
					主導線 / Primary route — {PURPOSE_LABEL_JA.technical} · {PURPOSE_LABEL_EN.technical}
				</p>
				<ul
					className={cx(
						listResetClassName,
						css({
							margin: '0',
							marginBlockStart: '3',
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
						}),
					)}
				>
					{technical.map((ch) => (
						<li key={ch.id}>
							<a
								href={ch.url}
								rel="noopener noreferrer"
								target="_blank"
								className={css({
									display: 'inline-flex',
									alignItems: 'baseline',
									gap: '3',
									flexWrap: 'wrap',
									fontFamily: 'sans',
									fontSize: 'xl',
									fontWeight: '700',
									lineHeight: '1.3',
									color: 'text.accent',
									textDecoration: 'underline',
									textUnderlineOffset: '0.18em',
									textDecorationThickness: '1px',
									_hover: { textDecorationThickness: '2px' },
									_focusVisible: focusRing,
								})}
							>
								<span lang="ja" className={css({ minWidth: '0' })}>
									{ch.label}
								</span>
								<span lang="en" className={css(noteMonoSm)}>
									<BrokenUrl url={ch.url} />
								</span>
								<span aria-hidden="true">↗</span>
							</a>
							<div
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									justifyContent: 'space-between',
									gap: '3',
									flexWrap: 'wrap',
									marginBlockStart: '1',
								})}
							>
								<span className={css(noteMonoSm)}>{channelVerifiedLabel(ch)}</span>
								<span aria-hidden="true">
									<StampMark flag={ch.audit === 'due' ? 'important' : 'done'} rotate={-3}>
										{ch.audit === 'due' ? '要再検証' : 'VERIFIED'}
									</StampMark>
								</span>
							</div>
						</li>
					))}
				</ul>
				<p
					className={css({
						margin: '0',
						marginBlockStart: '4',
						fontFamily: 'sans',
						fontSize: 'sm',
						lineHeight: '1.6',
						color: 'text.muted',
						textWrap: 'pretty',
					})}
				>
					ほかの用途（配布・公開、制作依頼など）は下の記録に分かれています。依頼・訂正の手紙は末尾の葉書が受け付けます。
				</p>
			</FieldPaper>
		</div>
	);
}

/**
 * The round-5 directory glance — kept ONLY as the fallback for a
 * page state where no `technical` channel is published (the primary
 * route card would name a route that does not exist). Every row
 * answers 「何について連絡できるか」(the purpose) and 「どこへ」(the
 * link) at a glance.
 */
function ChannelDirectory({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	if (empty) {
		return (
			<p
				className={css({
					margin: '0',
					marginBlockStart: '8',
					fontFamily: 'sans',
					fontSize: 'sm',
					color: 'text.muted',
				})}
			>
				現在利用可能な channel はありません。
			</p>
		);
	}
	return (
		<div className={css({ marginBlockStart: '8' })}>
			<p className={css({ ...noteMonoSm, margin: '0' })}>連絡先 / Usable channels</p>
			<ul
				className={cx(
					listResetClassName,
					css({
						margin: '0',
						marginBlockStart: '3',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.subtle',
					}),
				)}
			>
				{channels.map((ch) => (
					<li
						key={ch.id}
						className={css({
							paddingBlock: '4',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
						})}
					>
						<div
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								justifyContent: 'space-between',
								gap: '3',
								flexWrap: 'wrap',
							})}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									fontWeight: '600',
									color: 'text.default',
								})}
							>
								<span lang="ja">{PURPOSE_LABEL_JA[ch.purpose]}</span>
								<span lang="en" className={css({ ...noteMonoSm, marginInlineStart: '2' })}>
									{PURPOSE_LABEL_EN[ch.purpose]}
								</span>
							</p>
							<span aria-hidden="true">
								<StampMark flag={ch.audit === 'due' ? 'important' : 'done'} rotate={-3}>
									{ch.audit === 'due' ? '要再検証' : 'VERIFIED'}
								</StampMark>
							</span>
						</div>
						<a
							href={ch.url}
							rel="noopener noreferrer"
							target="_blank"
							className={css({
								display: 'inline-flex',
								alignItems: 'baseline',
								gap: '2',
								flexWrap: 'wrap',
								marginBlockStart: '2',
								fontFamily: 'sans',
								fontSize: 'md',
								fontWeight: '600',
								color: 'text.accent',
								textDecoration: 'underline',
								textUnderlineOffset: '0.18em',
								textDecorationThickness: '1px',
								_hover: { textDecorationThickness: '2px' },
								_focusVisible: focusRing,
							})}
						>
							<span lang="ja" className={css({ minWidth: '0' })}>
								{ch.label}
							</span>
							<span lang="en" className={css(noteMonoSm)}>
								<BrokenUrl url={ch.url} />
							</span>
							<span aria-hidden="true">↗</span>
						</a>
					</li>
				))}
			</ul>
		</div>
	);
}

/**
 * The hero's right column, demoted to SUPPLEMENT (round-5 review,
 * Issue #1266): the 通信票 letters used to restate every channel at
 * near-protagonist weight while the actual contact routes sat one
 * screen down. The record slip now carries only what the directory
 * does not — the per-channel verification record — so the aside
 * reads as the ledger's margin note, not a second directory.
 */
function RecordSlip({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	return (
		<FieldPaper
			className={css({
				padding: { base: '4', md: '5' },
				transform: 'rotate(-0.6deg)',
			})}
		>
			<Tape position="top-right" rotate={6} width="56px" />
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.1em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				Field post — Record
			</p>
			{empty ? (
				<p
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					現在利用可能な channel はありません。
				</p>
			) : (
				<>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '3',
							fontFamily: 'sans',
							fontSize: 'sm',
							color: 'text.muted',
						})}
					>
						{channels.length} channel — 検証記録は下の一覧が正本です。
					</p>
					<ul
						className={cx(
							listResetClassName,
							css({
								margin: '0',
								marginBlockStart: '3',
								display: 'flex',
								flexDirection: 'column',
								gap: '1',
							}),
						)}
					>
						{channels.map((ch) => (
							<li
								key={ch.id}
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									justifyContent: 'space-between',
									gap: '3',
									flexWrap: 'wrap',
									fontFamily: 'sans',
									fontSize: 'xs',
									color: 'text.muted',
								})}
							>
								<span>{ch.label}</span>
								<span className={css(noteMonoSm)}>{channelVerifiedLabel(ch)}</span>
							</li>
						))}
					</ul>
				</>
			)}
		</FieldPaper>
	);
}

/**
 * The channel's verification sentence — shared by the 通信票 and
 * the ledger row so the two surfaces can never drift apart.
 */
function channelVerifiedLabel(channel: PublicContactChannel): string {
	const days = channel.verifiedDaysAgo;
	// Issue #833: a `due` channel was verified to exist but its
	// audit window has elapsed. It stays listed — date age alone
	// must not remove a real route — with an explicit
	// re-verification note instead of a freshness claim.
	if (channel.audit === 'due') {
		return `${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`;
	}
	if (Number.isNaN(days)) {
		return '検証日を確認できません / verification date unavailable';
	}
	if (days < 0) {
		// Defensive only: `auditChannelState` reports a future
		// date as `unknown`, which never reaches the page.
		return '検証日が未来です / verification date is in the future';
	}
	return `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
}

/**
 * The URL rendered with `<wbr>` after each "/" — the same
 * path-segment break opportunity the ledger row uses (Issue #300:
 * `break-all` tore long links mid-segment). `<wbr>` keeps the
 * copyable text EXACTLY the URL.
 */
function BrokenUrl({ url }: { url: string }) {
	const segments = url.split('/');
	return (
		<>
			{segments.map((segment, index) => (
				<Fragment key={`${index}:${segment}`}>
					{index > 0 ? (
						<>
							/
							<wbr />
						</>
					) : null}
					{segment}
				</Fragment>
			))}
		</>
	);
}

function ChannelList({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<Stack as="ul" gap="0" data-testid="contact-channels" className={listResetClassName}>
			{channels.map((ch) => (
				<ChannelRow key={ch.id} channel={ch} />
			))}
		</Stack>
	);
}

function ChannelRow({ channel }: { channel: PublicContactChannel }) {
	const verifiedLabel = channelVerifiedLabel(channel);
	return (
		<Split as="li" rowGap="2" separated data-channel-id={channel.id}>
			{/* the index row's anchor target — the link lives in the entry
			    column, the destination lives here */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div className={css(vStackGap1)}>
				<span
					lang="ja"
					className={css({
						fontFamily: 'sans',
						fontSize: 'lg',
						fontWeight: '600',
						color: 'text.default',
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '2',
						flexWrap: 'wrap',
					})}
				>
					{channel.label}
					{/* Issue #1266 wave 4 — the channel's verification
					    state as a rubber stamp. Decorative reinforcement:
					    the verified label below already carries the same
					    fact as text, so the stamp is aria-hidden. */}
					<span aria-hidden="true">
						<StampMark flag={channel.audit === 'due' ? 'important' : 'done'} rotate={-3}>
							{channel.audit === 'due' ? '要再検証' : 'VERIFIED'}
						</StampMark>
					</span>
				</span>
				<span lang="en" className={css(noteMonoSm)}>
					{channel.labelEn}
				</span>
			</div>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					minWidth: '0',
				})}
			>
				<p className={css(bodySansMdReset)}>
					<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
				</p>
				<a
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={css({
						display: 'inline-flex',
						alignItems: 'center',
						gap: '2',
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						color: 'text.accent',
						// Issue #887: `text.accent` is ink, so the underline carries
						// the affordance at rest; the `→` still marks it as leaving
						// this site.
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						overflowWrap: 'break-word',
						_hover: { textDecorationThickness: '2px' },
						_focusVisible: focusRing,
					})}
				>
					<span className={css({ minWidth: '0' })}>
						<BrokenUrl url={channel.url} />
					</span>
					<span aria-hidden="true">→</span>
				</a>
				<span className={css(noteMonoSm)}>{verifiedLabel}</span>
			</div>
		</Split>
	);
}

function AuditDueNotice() {
	return (
		<Panel
			as="p"
			variant="surface"
			padding="4"
			data-testid="contact-audit-due"
			className={css({
				margin: '0',
				marginBlockEnd: '6',
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'solid',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			最終確認から時間が経過した channel があります。
			経路の実在は確認済みですが、最新の状態は未確認です。
		</Panel>
	);
}

function EmptyState({ unverifiable }: { unverifiable: boolean }) {
	return (
		<Panel
			variant="surface"
			padding="10"
			data-testid="contact-empty"
			data-empty-reason={unverifiable ? 'unverifiable' : 'none'}
			className={css({
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'dashed',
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
		</Panel>
	);
}
