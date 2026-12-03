import { Fragment } from 'react';
import { css } from '../../styled-system/css';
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
	ledeSansLg,
	noteMonoSm,
	pageTitle,
	vStackGap1,
} from '../editorial/primitives/shared-styles';
import { Pin, PinnedArtifact, RuleStrip, Shelf, WorkshopInk } from '../editorial/workshop';
import { workshopTextures } from '../editorial/workshop/textures';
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
	return (
		<>
			<SkipLink />
			{/* Issue #1298 — the hero no longer repeats the channel list
			    in its right column: the audit flagged the CHANNELS
			    preview as a duplication of the section one screen
			    below. The entry states the CONTRACT (verified-only,
			    purpose-labelled) and the count; the rows below are the
			    content itself. */}
			{/* Issue #1266 (Proposal L) — the counter: reaching the
			    workshop means leaning on the front counter, pale
			    counter wood under the contract statement. */}
			<WorkshopInk>
				<PageHero
					labelledBy="contact-hero-title"
					eyebrow="my-web-2026 · /contact"
					title="Contact"
					// Round-2 design review (Issue #1266): this page exists
					// to hand over ONE verified channel, so the hero keeps
					// only what starting contact needs — the count and the
					// fail-closed rule. Purpose labels and re-verification
					// status live ON the tag below, not in the intro.
					description={`現在 re-verified な連絡手段は ${channels.length} 件です。掲載されていない手段(メール直送・フォームなど)は現在公開していません。`}
					className={css({
						backgroundColor: 'workshop.benchPale',
						backgroundImage: workshopTextures.woodPale,
						backgroundSize: '240px 120px',
					})}
				/>
			</WorkshopInk>
			<main id="main">
				{/* Issue #1266 vision review — the hero rhythm's deep
				    bottom beat plus the body rhythm's top beat left a
				    ~200px dead band, and the only verified channel sat
				    below the fold. The negative pull tightens the
				    JUNCTION only (both sections share the `ground`
				    tone, so nothing is painted over); each section
				    keeps its own rhythm padding. */}
				<PageSection
					labelledBy="channels-heading"
					className={css({
						marginBlockStart: { base: '-12', lg: '-32' },
						// The `padding-block-start` longhand is emitted
						// after the rhythm's `padding-block` shorthand,
						// so it wins the junction side only — the
						// section keeps its bottom beat.
						paddingBlockStart: { base: '8', lg: '6' },
						// Issue #1266 design-fix — the hero's counter
						// wood continues through this section, so the
						// heading + description + guidance board read
						// as ONE counter surface: no background switch
						// may split the heading from its description
						// (the L review's contact finding).
						backgroundColor: 'workshop.benchPale',
						backgroundImage: workshopTextures.woodPale,
						backgroundSize: '240px 120px',
					})}
				>
					{/* Issue #1266 round-3 vision review — `text.muted`
					    read as dust on the dark ground; the secondary
					    ink step (`mono.ink.secondary`) is the quietest
					    role that still clears comfortable contrast. */}
					{/* Issue #1266 (Proposal L) — the section pulls up
					    under the hero's counter wood, so the heading's
					    muted ink needs the workshop rebind to keep AA
					    on the pale timber it now overlaps. */}
					<WorkshopInk>
						{/* Issue #1266 round-2 design review — the heading
						    hands straight to the tag: the channel board is
						    the page's protagonist, so nothing sits between
						    the heading and the one thing the page exists
						    to show. Purpose and re-verification status are
						    carried INSIDE the tag (see ChannelRow), so the
						    section description that used to repeat them is
						    gone. */}
						<SectionHeading
							id="channels-heading"
							eyebrow="01 — Channels"
							title="現在利用可能な channel"
							variant="default"
						/>
					</WorkshopInk>
					{empty ? (
						<div className={css({ marginBlockStart: '6' })}>
							<EmptyState unverifiable={unverifiableCount > 0} />
						</div>
					) : (
						<>
							{/* Issue #1266 round-2 design review — the contact
							    tag lands DIRECTLY under the heading: name and
							    link first, purpose + verification inside the
							    tag, the wood and the fastener focusing the
							    single destination. */}
							<Shelf className={css({ marginBlockStart: '6' })}>
								<ChannelList channels={channels} />
							</Shelf>
							{/* The aggregate re-verification notice sits
							    directly below the tag it qualifies. */}
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
						</>
					)}
					{/* The measuring-tape rule marks where the tag ends
					    and the wayfinding note begins. */}
					<RuleStrip className={css({ marginBlockStart: '8' })} />
					{/* Issue #1266 vision review — this wayfinding note
					    used to sit inside the hero, where its three
					    lines pushed the only verified channel below the
					    fold. As a footnote under the list it still
					    answers "how do I actually reach them" without
					    taxing the first view; it renders in the empty
					    state too, where the pointers matter most. */}
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '6',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.6',
							color: 'text.default',
							maxWidth: '640px',
						})}
					>
						連絡は掲載 channel のリンク先(GitHub の Issue / Discussion
						など)から行います。制作依頼の受付状況は
						<TextLink href="/commission">/commission</TextLink>
						を、公開アカウントの一覧は
						<TextLink href="/links">/links</TextLink>
						を参照してください。
					</p>
				</PageSection>
			</main>
		</>
	);
}

function ChannelList({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<Stack as="ul" gap="0" data-testid="contact-channels" className={listResetClassName}>
			{channels.map((ch, index) => (
				<ChannelRow key={ch.id} channel={ch} featured={index === 0} />
			))}
		</Stack>
	);
}

/**
 * The shared verified-label computation — extracted so the featured
 * board and the plain rows can never disagree about what a channel's
 * freshness claim says.
 */
function channelVerifiedLabel(channel: PublicContactChannel): string {
	const days = channel.verifiedDaysAgo;
	// Issue #300: `word-break: break-all` tore long links mid-segment
	// (「my-web-2/**026**」 on a 375px line — a three-character orphan).
	// A `<wbr>` after each "/" gives the line breaker a path-segment
	// boundary to prefer; `overflow-wrap: break-word` stays as the
	// fallback for a single segment wider than the column. `<wbr>`
	// (rather than an embedded U+200B) keeps the copyable text EXACTLY
	// the URL — selecting the rendered link yields no invisible
	// characters.
	// Issue #833: a `due` channel was verified to exist but its
	// audit window has elapsed. It stays listed — date age alone
	// must not remove a real route — with an explicit
	// re-verification note instead of a freshness claim.
	return channel.audit === 'due'
		? `${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`
		: Number.isNaN(days)
			? '検証日を確認できません / verification date unavailable'
			: days < 0
				? // Defensive only: `auditChannelState` reports a future
					// date as `unknown`, which never reaches the page.
					'検証日が未来です / verification date is in the future'
				: `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
}

function channelUrlSegments(channel: PublicContactChannel): string[] {
	return channel.url.split('/');
}

/**
 * The external-link body shared by the board and the rows: the URL
 * with `<wbr>` path-segment boundaries (Issue #300) and the
 * leave-site affordance. `prominent` scales the type for the board.
 */
function ChannelLink({
	channel,
	prominent = false,
}: {
	channel: PublicContactChannel;
	prominent?: boolean;
}) {
	const urlSegments = channelUrlSegments(channel);
	return (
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
				fontSize: prominent ? 'xl' : 'md',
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
			<span
				// Flex item inside the inline-flex anchor: a single
				// over-long URL segment must be allowed to shrink
				// below its min-content width, or the row overflows
				// at 375px instead of wrapping at a `<wbr>`.
				className={css({ minWidth: '0' })}
			>
				{urlSegments.map((segment, index) => (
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
			</span>
			<span aria-hidden="true">→</span>
		</a>
	);
}

function ChannelRow({
	channel,
	featured = false,
}: { channel: PublicContactChannel; featured?: boolean }) {
	const verifiedLabel = channelVerifiedLabel(channel);
	if (featured) {
		// Issue #1266 design-fix — the contact destination is the
		// protagonist: the first channel is the guidance board, a
		// clipped work order whose NAME and LINK lead and whose
		// conditions (purpose / verification) sit underneath, instead
		// of a list row the explanatory copy could bury (the L
		// review's contact finding).
		return (
			<li data-channel-id={channel.id} className={css({ position: 'relative', paddingBlock: '4' })}>
				{/* the index row's anchor target — same contract as the
				    plain rows below */}
				<span id={`contact-channel-${channel.id}`} className="sr-only" />
				<PinnedArtifact fastener="clip" tone="paperShade" tilt={-0.8}>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '4',
							minWidth: '0',
						})}
					>
						<span className={css(noteMonoSm)}>連絡先 / Contact channel</span>
						<div className={css(vStackGap1)}>
							<span
								lang="ja"
								className={css({
									fontFamily: 'sans',
									fontSize: { base: 'xl', lg: '2xl' },
									fontWeight: '700',
									lineHeight: '1.3',
									color: 'text.default',
								})}
							>
								{channel.label}
							</span>
							<span lang="en" className={css(noteMonoSm)}>
								{channel.labelEn}
							</span>
							{/* Issue #1266 round-3 review — the protagonist
							    group is name + purpose + link: what the
							    channel IS, what it is FOR, and the one
							    action. Verification freshness is a
							    CONDITION on that group, so it drops to
							    the ruled note underneath — one step down,
							    not a peer of the destination. */}
							<p className={css(bodySansMdReset)}>
								<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
								<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
							</p>
						</div>
						<ChannelLink channel={channel} prominent />
						<div
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'baseline',
								gap: '3',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
								paddingBlockStart: '3',
							})}
						>
							<span className={css(noteMonoSm)}>{verifiedLabel}</span>
						</div>
					</div>
				</PinnedArtifact>
			</li>
		);
	}
	return (
		// Issue #1266 (Proposal L) — each channel is an order slip on
		// the counter: pinned at the corner, not just listed. A pin,
		// not tape — a corner strip would overhang the full-width row
		// and break the no-horizontal-scroll contract.
		<Split
			as="li"
			rowGap="2"
			separated
			data-channel-id={channel.id}
			className={css({ position: 'relative', paddingInlineStart: '7' })}
		>
			<Pin color="red" />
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
					})}
				>
					{channel.label}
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
				<ChannelLink channel={channel} />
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
				marginBlockStart: '4',
				marginBlockEnd: '0',
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'solid',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				// Issue #1266 round-3 vision review — same legibility
				// floor as the section description above: muted ink
				// was too faint on the dark ground.
				color: 'mono.ink.secondary',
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
