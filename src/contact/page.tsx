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
import { CueTag, PerforationRails } from '../editorial/screening';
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
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="my-web-2026 · /contact"
				title="Contact"
				description={`現在 re-verified な連絡手段は ${channels.length} 件です。各 channel は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。`}
				asideLabel={channels.length > 0 ? 'Now showing — exit' : undefined}
				aside={channels.length > 0 ? <NowShowingChannel channel={channels[0]} /> : undefined}
			>
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.6',
						color: 'text.muted',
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
			</PageHero>
			<main id="main">
				{/* `compact` — the channels ARE the answer to the hero's
				    question, so the section takes the half-beat instead of
				    a full body beat (Issue #1266 vision review: the first
				    usable link sat a full viewport below the intro). */}
				<PageSection labelledBy="channels-heading" rhythm="compact">
					{/* Issue #1266 design expansion — the exit page's one
					    programme: the box-office window cue over the
					    channel list. */}
					<CueTag
						index={1}
						label="Box office"
						timecodeSeed={78}
						className={css({ marginBlockEnd: '4' })}
					/>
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
							<ChannelList channels={channels} />
						</>
					)}
				</PageSection>
			</main>
		</>
	);
}

/**
 * The hero's right column (Issue #1266 vision review): the first
 * verified channel as the "now showing" answer, so a visitor who
 * only reads the entry still reaches a usable link. It names ONE
 * channel — the full verified list stays below; this is the
 * screening-room "what's on now" card, not a second index.
 */
function NowShowingChannel({ channel }: { channel: PublicContactChannel }) {
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				minWidth: '0',
			})}
		>
			<a
				href={channel.url}
				rel="noopener noreferrer"
				target="_blank"
				data-testid="contact-now-showing-link"
				className={css({
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: '2',
					minWidth: '0',
					fontFamily: 'sans',
					fontSize: 'lg',
					fontWeight: '700',
					color: 'text.default',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '2px',
					_focusVisible: focusRing,
					_hover: { textDecorationColor: 'text.accent' },
				})}
			>
				<span lang="ja">{channel.label}</span>
				<span aria-hidden="true" className={css({ color: 'text.muted' })}>
					→
				</span>
			</a>
			<span className={css(noteMonoSm)}>
				{PURPOSE_LABEL_JA[channel.purpose]} · {PURPOSE_LABEL_EN[channel.purpose]}
			</span>
		</div>
	);
}

function ChannelList({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		// The window list is the programme's admissions strip: the
		// channels run between sprocket rails like film through the
		// gate (Issue #1266 design expansion).
		<PerforationRails>
			<Stack as="ul" gap="0" data-testid="contact-channels" className={listResetClassName}>
				{channels.map((ch) => (
					<ChannelRow key={ch.id} channel={ch} />
				))}
			</Stack>
		</PerforationRails>
	);
}

function ChannelRow({ channel }: { channel: PublicContactChannel }) {
	const days = channel.verifiedDaysAgo;
	// Issue #300: `word-break: break-all` tore long links mid-segment
	// (「my-web-2/**026**」 on a 375px line — a three-character orphan).
	// A `<wbr>` after each "/" gives the line breaker a path-segment
	// boundary to prefer; `overflow-wrap: break-word` stays as the
	// fallback for a single segment wider than the column. `<wbr>`
	// (rather than an embedded U+200B) keeps the copyable text EXACTLY
	// the URL — selecting the rendered link yields no invisible
	// characters.
	const urlSegments = channel.url.split('/');
	const verifiedLabel =
		channel.audit === 'due'
			? // Issue #833: a `due` channel was verified to exist but its
				// audit window has elapsed. It stays listed — date age alone
				// must not remove a real route — with an explicit
				// re-verification note instead of a freshness claim.
				`${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`
			: Number.isNaN(days)
				? '検証日を確認できません / verification date unavailable'
				: days < 0
					? // Defensive only: `auditChannelState` reports a future
						// date as `unknown`, which never reaches the page.
						'検証日が未来です / verification date is in the future'
					: `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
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
