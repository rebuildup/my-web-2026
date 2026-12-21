import { Fragment } from 'react';
import { css } from '../../styled-system/css';
import { PageHero } from '../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import {
	bodySansMdReset,
	noteMonoSm,
	noteSansSm,
	noteSansSmBare,
	vStackGap1,
} from '../editorial/primitives/type/shared-styles.ts';
import { PURPOSE_LABEL_EN, PURPOSE_LABEL_JA } from './labels.ts';
import type { PublicContactChannel } from './public.ts';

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
 * `/contact` page composition (Issue #103; round-4 re-submission of
 * the Issue #1558 refresh — the round-3 audit verdict is about the
 * ORDER: the contact route surfaced only after a long lead, a
 * full-width band and a right panel, explanations and the freshness
 * note; on SP the prose outweighed the route; the raw address and
 * the re-verification circumstances carried too much weight).
 *
 * The composition now answers "how do I reach the owner?" FIRST:
 *
 *   1. the hero is a compact TITLE BAND — the eyebrow, the h1 and
 *      one short lead (the count + the fail-closed fact, once).
 *      `PageHero` endorses the title-led variant when a page has
 *      nothing for the right column (activity / privacy), so the
 *      band reads as one small entry unit and the empty right
 *      half is a deliberate title page, not a hole;
 *   2. the channel card is the page's PROTAGONIST: the first
 *      content block under the band, full reading measure. The
 *      route's display name IS the action link — the first thing
 *      a visitor can read is also the first thing they can
 *      click. The address and the verification facts follow as
 *      small meta (reference / status), never the headline;
 *   3. the freshness note sits AFTER the card (compact), not
 *      before it;
 *   4. /commission and /links close the page as clearly
 *      auxiliary text rows — 補助導線, one quiet block, no
 *      second card (one protagonist face, no equal-rank boxes).
 *
 * Facts kept: fail-closed display validity (only verified
 * channels listed), publication conditions (what is NOT listed),
 * the freshness contract (re-verification note for `due`
 * channels). What was consolidated: the count / verification
 * sentences the hero, the section heading and the aside each
 * repeated — every fact now appears exactly once, in the block
 * the visitor reads it in.
 */

/**
 * The hero lead: the count and the fail-closed fact, in two short
 * sentences. The empty case renders no lead at all — the
 * empty-state panel below carries the sentence, and the hero stays
 * a bare title page.
 */
function heroLead(channels: readonly PublicContactChannel[]): string | undefined {
	if (channels.length === 0) return undefined;
	return `連絡先は ${channels.length} 件です。実在を確認できた channel だけを掲載しています。`;
}

export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	const auditDue = !empty && channels.some((ch) => ch.audit === 'due');
	return (
		<>
			<SkipLink />
			{/* Issue #1553 basis: the compact title band. The contact card
			    right below it is the protagonist — the band stays an entry
			    unit, never an essay before the route. */}
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="my-web-2026 · /contact"
				title="Contact"
				description={heroLead(channels)}
			/>
			<main id="main">
				<PageSection labelledBy="channels-heading" name="contact">
					<SectionHeading
						id="channels-heading"
						eyebrow="Channels"
						title="連絡先"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<Stack gap="4">
							{/* 主役大: the route card, first in the reading order. */}
							<ChannelPanel channels={channels} />
							{/* the freshness note follows the route it describes. */}
							{auditDue ? <AuditDueNote /> : null}
							{/* 補助導線: auxiliary routes as quiet text rows. */}
							<OtherRoutes />
						</Stack>
					)}
				</PageSection>
			</main>
		</>
	);
}

/**
 * 補助導線. The two destinations adjacent to this page, as quiet
 * text rows — not a second card, so the page keeps ONE protagonist
 * face and the auxiliary tier never reads as an equal-rank box.
 */
function OtherRoutes() {
	return (
		<div data-testid="contact-other-routes" className={css(vStackGap1)}>
			<p lang="ja" className={css(noteSansSmBare, { margin: '0' })}>
				ほかの入り口
			</p>
			<Stack as="ul" gap="2" className={listResetClassName}>
				<li className={css(noteSansSm)}>
					<span lang="ja">制作依頼・受付状況 — </span>
					<TextLink href="/commission" data-testid="contact-commission-link">
						/commission
					</TextLink>
				</li>
				<li className={css(noteSansSm)}>
					<span lang="ja">公開アカウントの一覧 — </span>
					<TextLink href="/links" data-testid="contact-links-link">
						/links
					</TextLink>
				</li>
			</Stack>
			{/* the boundary of this page, stated once: what is NOT listed. */}
			<p lang="ja" className={css(noteSansSmBare, { margin: '0' })}>
				メール直送やフォームなど、上記以外の連絡手段は現在公開していません。
			</p>
		</div>
	);
}

/**
 * The channel card. `freshest` order is the data layer's listing
 * order; the first entry renders large, the rest compact — 主役大 +
 * 補助小, never a uniform row repetition.
 */
function ChannelPanel({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<Panel
			as="ul"
			variant="surface"
			padding="6"
			radius="md"
			data-testid="contact-channels"
			className={listResetClassName}
		>
			{channels.map((channel, index) => (
				<li
					key={channel.id}
					data-channel-id={channel.id}
					className={
						index > 0
							? css({
									marginBlockStart: '4',
									paddingBlockStart: '4',
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderBlockStartColor: 'border.subtle',
								})
							: undefined
					}
				>
					<ChannelEntry channel={channel} primary={index === 0} />
				</li>
			))}
		</Panel>
	);
}

function ChannelEntry({ channel, primary }: { channel: PublicContactChannel; primary: boolean }) {
	// Issue #300: `word-break: break-all` tore long links mid-segment
	// (「my-web-2/**026**」 on a 375px line — a three-character orphan).
	// A `<wbr>` after each "/" gives the line breaker a path-segment
	// boundary to prefer; `overflow-wrap: break-word` stays as the
	// fallback for a single segment wider than the column. `<wbr>`
	// (rather than an embedded U+200B) keeps the copyable text EXACTLY
	// the URL — selecting the rendered address yields no invisible
	// characters.
	const urlSegments = channel.url.split('/');
	const verified = verifiedLabel(channel);
	return (
		<>
			{/* the entry's anchor target — the link lives in the entry.
			    It sits OUTSIDE the entry's flow: a visually-hidden but
			    in-flow child would still claim the first flex cell and
			    shift the content. */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '2', minWidth: '0' })}>
				{/* The route itself is the ACTION: the channel's display
				    name is the link, so the first thing a visitor can READ
				    is the first thing they can CLICK (the round-4 fix). The
				    address follows as a small meta note — reference and
				    copyable, never the headline. */}
				<TextLink
					variant="standalone"
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={css({
						alignSelf: 'flex-start',
						fontFamily: 'sans',
						fontSize: primary ? 'xl' : 'md',
						fontWeight: '700',
						lineHeight: '1.3',
					})}
				>
					{channel.label}
					<span aria-hidden="true">→</span>
				</TextLink>
				<span lang="en" className={css(noteMonoSm)}>
					{channel.labelEn}
				</span>
				<p
					lang="ja"
					className={css(primary ? bodySansMdReset : noteSansSm, {
						margin: '0',
						color: primary ? 'text.muted' : undefined,
					})}
				>
					<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
				</p>
				{primary ? (
					<p
						lang="ja"
						className={css(noteSansSm, {
							margin: '0',
							color: 'text.muted',
						})}
					>
						連絡も返信も、掲載先の公開の場で行われます。
					</p>
				) : null}
				{/* the address — reference meta, small and copyable */}
				<span className={css(noteMonoSm)}>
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
				<span lang="ja" className={css(noteMonoSm, { color: 'text.muted' })}>
					{verified}
				</span>
			</div>
		</>
	);
}

function verifiedLabel(channel: PublicContactChannel): string {
	const days = channel.verifiedDaysAgo;
	if (channel.audit === 'due') {
		// Issue #833: a `due` channel was verified to exist but its
		// audit window has elapsed. It stays listed — date age alone
		// must not remove a real route — with an explicit
		// re-verification note instead of a freshness claim.
		return `最終確認 ${days} 日前 — 要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago · re-verification due`;
	}
	if (Number.isNaN(days)) {
		return '検証日を確認できません / verification date unavailable';
	}
	if (days < 0) {
		// Defensive only: `auditChannelState` reports a future date as
		// `unknown`, which never reaches the page.
		return '検証日が未来です / verification date is in the future';
	}
	return `最終確認 ${days} 日前 / last verified ${days} day${days === 1 ? '' : 's'} ago`;
}

/**
 * The freshness note — compact, AFTER the card, one sentence per
 * fact. The shared-data retention prose the earlier audit recorded
 * at the page end is #1593's surface and stays untouched by this
 * PR (the reactions widget and its privacy pointer in the route
 * file are likewise unchanged).
 */
function AuditDueNote() {
	return (
		<Panel
			as="p"
			variant="subtle"
			padding="3"
			radius="md"
			data-testid="contact-audit-due"
			className={css({
				margin: '0',
				display: 'flex',
				alignItems: 'center',
				gap: '2',
				fontFamily: 'sans',
				fontSize: 'sm',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			<StateMark kind="unobserved" size="sm" />
			<span lang="ja">
				最終確認から時間が経過した channel があります。経路の実在は確認済みです。
			</span>
		</Panel>
	);
}

function EmptyState({ unverifiable }: { unverifiable: boolean }) {
	return (
		<Panel
			variant="surface"
			padding="10"
			radius="md"
			frame
			data-testid="contact-empty"
			data-empty-reason={unverifiable ? 'unverifiable' : 'none'}
			className={css({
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
