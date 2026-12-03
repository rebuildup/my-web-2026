import { Fragment, type ReactNode } from 'react';
import { css } from '../../styled-system/css';
import {
	FieldPaper,
	MarginNote,
	Postcard,
	SpecimenSheet,
	StampMark,
	Tape,
} from '../editorial/field-notes';
import { Badge } from '../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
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
	// Round-3 follow-up (Issue #1266): the first screen is ONE group —
	// the 通信票 aside carries route + verification + link, and this
	// chip row names the topics the listed channels actually accept
	// (derived from the same records, never a hand-kept list, so a
	// channel retiring its purpose removes the chip with it).
	const acceptedTopics = empty
		? []
		: [...new Set(channels.map((ch) => PURPOSE_LABEL_JA[ch.purpose]))];
	return (
		<>
			<SkipLink />
			{/* Issue #1298 — the hero no longer repeats the channel list
			    in its right column: the audit flagged the CHANNELS
			    preview as a duplication of the section one screen
			    below. The entry states the CONTRACT (verified-only,
			    purpose-labelled) and the count; the rows below are the
			    content itself. */}
			{/* Design-fix round (Issue #1266): the usable channel is the
			    protagonist — the aside lists each channel's NAME and
			    LINK in the first view, and the hero lede shrinks to the
			    one-line contract. The explanatory prose, the margin
			    note and the outbound pointers all consolidate into the
			    correspondence sheet below; the postcard stays as the
			    secondary guidance underneath it. */}
			{/* Round-3 design review (Issue #1266): the first view is
			    ONE 通信票 — a field-post letter sheet carrying the
			    channel's name, purpose, verification state and link
			    together, so 「どこから、何について連絡できるか」 is
			    answered inside the entry instead of being split
			    between a small aside link and the ledger below. The
			    「依頼・訂正の手紙」 postcard stays as the supplement
			    underneath. */}
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="FIELD LOG — CH.00 · /contact"
				title="Contact"
				description="現在 re-verified な連絡手段だけを、用途別のラベル付きで掲載しています。"
				asideLabel="CH.01 — Field post"
				aside={<ChannelPost channels={channels} empty={empty} />}
			>
				{acceptedTopics.length > 0 ? (
					<div
						className={css({
							marginBlockStart: '6',
							display: 'flex',
							flexDirection: 'column',
							gap: '2',
						})}
					>
						<p className={css(noteMonoSm)}>受付 topic — accepted topics</p>
						<Cluster gap="2">
							{acceptedTopics.map((topic) => (
								<Badge key={topic}>{topic}</Badge>
							))}
						</Cluster>
					</div>
				) : null}
			</PageHero>
			<main id="main">
				<PageSection labelledBy="channels-heading">
					<SectionHeading
						id="channels-heading"
						eyebrow="01 — Channels"
						title="現在利用可能な channel"
						description="各 channel には用途を明示しています。掲載中の channel は実在が確認されたものです。最終確認から時間が経過した channel には要再検証の注記を付けています。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							{/* Issue #1266 wave 4 — the correspondence tray:
							    the verified channels mount on a taped
							    specimen sheet, each row carrying its own
							    VERIFIED / 要再検証 stamp beside the label. */}
							<SpecimenSheet
								eyebrow="CORRESPONDENCE — VERIFIED CHANNELS"
								meta={`${channels.length} routes`}
								fig="FIG.01"
								tape="both"
							>
								<ChannelList channels={channels} />
								{/* Design-fix round (Issue #1266): the
								    correspondence sheet now carries its own
								    guidance — the hero's intro paragraph,
								    margin note and outbound pointers live
								    here as one composition instead of
								    scattering across hero / aside / card. */}
								<div
									className={css({
										marginBlockStart: '6',
										paddingBlockStart: '4',
										borderBlockStartWidth: '1px',
										borderBlockStartStyle: 'dashed',
										borderBlockStartColor: 'border.subtle',
										display: 'flex',
										flexDirection: 'column',
										gap: '3',
									})}
								>
									<MarginNote flag="reference">
										検証済みの channel のみ — verified only。連絡は掲載 channel のリンク先(GitHub の
										Issue / Discussion など)から行います。
									</MarginNote>
									{/* Round-3 follow-up (Issue #1266): the
									    /commission + /links pointer used to be
									    restated here verbatim AND on the
									    postcard below — the same guidance in
									    two voices. It now lives ONLY on the
									    「依頼・訂正の手紙」, which reads right
									    after this sheet. */}
								</div>
							</SpecimenSheet>
						</>
					)}
				</PageSection>
				{/* Issue #1266 wave 4 — the outbound beat: a postcard
				    pointing request-shaped mail at the surfaces that
				    own it, so the page ends with an addressed card
				    instead of a dead list. */}
				<PageSection labelledBy="contact-postcard-heading" separator>
					<Postcard
						eyebrow="POST CARD — OUTBOUND"
						title="依頼・訂正の手紙"
						headingId="contact-postcard-heading"
						stamp="POST"
					>
						<p lang="ja">
							制作依頼の受付状況は <TextLink href="/commission">/commission</TextLink>
							、公開アカウントの一覧は <TextLink href="/links">/links</TextLink>
							にまとめています。掲載 channel 以外の連絡手段は現在公開していません。
						</p>
					</Postcard>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The hero's right column (round-3 review, Issue #1266): ONE 通信票
 * — a field-post letter sheet per channel carrying the destination
 * name, the purpose it may be used for, the verification state and
 * the link itself, so the first view answers 「どこから、何につい
 * て連絡できるか」 without sending the reader to the ledger below.
 * The full channel rows (audit note, per-row stamps) stay in the
 * section below — this sheet is the letter, the ledger is the log.
 */
function ChannelPost({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	if (empty) {
		return (
			<p className={css({ margin: '0', fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' })}>
				現在利用可能な channel はありません。
			</p>
		);
	}
	return (
		<Stack as="ul" gap="4" className={listResetClassName}>
			{channels.map((ch) => (
				<ChannelLetter key={ch.id} channel={ch} />
			))}
		</Stack>
	);
}

/**
 * One 通信票 — the addressed letter sheet. The verification stamp
 * is decorative reinforcement (aria-hidden): the 確認 row below
 * carries the same fact as text, the same contract the ledger row
 * keeps.
 */
function ChannelLetter({ channel }: { channel: PublicContactChannel }) {
	return (
		<FieldPaper
			as="li"
			className={css({
				padding: { base: '4', md: '5' },
				transform: 'rotate(-0.6deg)',
			})}
		>
			<Tape position="top-right" rotate={6} width="56px" />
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
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					Field post — 通信票
				</p>
				<span aria-hidden="true">
					<StampMark flag={channel.audit === 'due' ? 'important' : 'done'} rotate={-3}>
						{channel.audit === 'due' ? '要再検証' : 'VERIFIED'}
					</StampMark>
				</span>
			</div>
			<dl
				className={css({
					margin: '0',
					marginBlockStart: '3',
					display: 'flex',
					flexDirection: 'column',
				})}
			>
				<LetterField label="宛先 / To">
					<span
						lang="ja"
						className={css({
							fontFamily: 'sans',
							fontSize: 'md',
							fontWeight: '600',
							color: 'text.default',
						})}
					>
						{channel.label}
					</span>
					<span lang="en" className={css(noteMonoSm)}>
						{channel.labelEn}
					</span>
				</LetterField>
				<LetterField label="用途 / Purpose">
					<span lang="ja" className={css({ fontFamily: 'sans', fontSize: 'sm' })}>
						{PURPOSE_LABEL_JA[channel.purpose]}
					</span>
					<span lang="en" className={css({ ...noteMonoSm, marginInlineStart: '2' })}>
						{PURPOSE_LABEL_EN[channel.purpose]}
					</span>
				</LetterField>
				<LetterField label="確認 / Verified">
					<span className={css(noteMonoSm)}>{channelVerifiedLabel(channel)}</span>
				</LetterField>
				<LetterField label="便先 / Destination" last>
					<a
						href={channel.url}
						rel="noopener noreferrer"
						target="_blank"
						className={css({
							display: 'inline-flex',
							alignItems: 'baseline',
							gap: '1',
							fontFamily: 'mono',
							fontSize: 'sm',
							fontWeight: '600',
							color: 'text.accent',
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
				</LetterField>
			</dl>
		</FieldPaper>
	);
}

/**
 * One addressed row of the 通信票 — a mono field label beside its
 * value, ruled off from the next row like a letter's address block.
 */
function LetterField({
	label,
	last = false,
	children,
}: {
	label: string;
	last?: boolean;
	children: ReactNode;
}) {
	return (
		<div
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '3',
				flexWrap: 'wrap',
				paddingBlock: '2',
				borderBlockEndWidth: last ? '0' : '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
			})}
		>
			<dt
				className={css({
					flexShrink: '0',
					minWidth: '6.5rem',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				{label}
			</dt>
			<dd
				className={css({
					margin: '0',
					display: 'flex',
					alignItems: 'baseline',
					gap: '1',
					flexWrap: 'wrap',
				})}
			>
				{children}
			</dd>
		</div>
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
