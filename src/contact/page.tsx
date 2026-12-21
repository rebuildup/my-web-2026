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
 * `/contact` page composition (Issue #103; visual refresh #1558).
 *
 * Information design: the CONTACT ROUTE is the protagonist. The
 * hero states the fail-closed contract (verified-only, count) and
 * carries the "before you write" panel in its right column — the
 * two adjacent surfaces (/commission for commission intake, /links
 * for the public-account index) — so the hero band answers "where
 * do I write?" and the section below answers "which channel is
 * live?" without repeating one another.
 *
 * The channel list sits on ONE white rounded Panel (the Home card
 * basis): the freshest channel is the large primary entry, any
 * further channels are compact entries separated by content-width
 * hairlines inside the same panel — 主役大 + 補助小, never a
 * uniform row repetition.
 *
 * Each channel entry carries: label / label-en / purpose label
 * (用途) / verified-relative date with a StateMark status cue /
 * external link with safe rel-target attrs. No JS interactivity —
 * the page is fully static SSR.
 */
export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	const auditDue = !empty && channels.some((ch) => ch.audit === 'due');
	return (
		<>
			<SkipLink />
			{/* The hero band (sunken plate + wash) states the CONTRACT;
			    the aside panel carries the destinations. The two columns
			    read as one entry band (PageHero, Issue #1553 basis). */}
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="my-web-2026 · /contact"
				title="Contact"
				description={`現在掲載している連絡手段は ${channels.length} 件です。いずれも公開前に実在を確認した channel で、最終確認から時間が経過したものには要再検証の注記を付けています。メール直送やフォームなど、掲載されていない手段は現在公開していません。`}
				asideLabel="連絡の前に / Before you write"
				aside={<BeforeYouWritePanel />}
			/>
			<main id="main">
				<PageSection labelledBy="channels-heading" name="contact">
					<SectionHeading
						id="channels-heading"
						eyebrow="Channels"
						title="現在利用可能な channel"
						description="各 channel には用途を明示しています。連絡も返信も、掲載先（GitHub の Issue / Discussion など）の公開の場で行われます。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<Stack gap="3">
							{auditDue ? <AuditDueNotice /> : null}
							<ChannelPanel channels={channels} />
						</Stack>
					)}
				</PageSection>
			</main>
		</>
	);
}

/**
 * The hero's right-column panel: the two adjacent destinations and
 * the boundary of this page, as labelled rows instead of a bare
 * paragraph (every link states WHAT it is for).
 */
function BeforeYouWritePanel() {
	return (
		<Panel variant="surface" padding="4" radius="md" data-testid="contact-before-panel">
			<Stack as="ul" gap="3" className={listResetClassName}>
				<li className={css(vStackGap1)}>
					<span lang="ja" className={css(noteSansSm, { fontWeight: '600' })}>
						制作依頼・受付状況
					</span>
					<TextLink href="/commission" data-testid="contact-commission-link">
						/commission
					</TextLink>
				</li>
				<li className={css(vStackGap1)}>
					<span lang="ja" className={css(noteSansSm, { fontWeight: '600' })}>
						公開アカウントの一覧
					</span>
					<TextLink href="/links" data-testid="contact-links-link">
						/links
					</TextLink>
				</li>
			</Stack>
			<p lang="ja" className={css(noteSansSm, { margin: '0', marginBlockStart: '3' })}>
				上記以外の連絡経路は、このページの channel からご利用ください。
			</p>
		</Panel>
	);
}

/**
 * The one channel panel. `freshest` order is the data layer's
 * listing order; the first entry renders large, the rest compact.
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
									marginBlockStart: '6',
									paddingBlockStart: '6',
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

/** The single-entry anchor target (the link lives in the entry). */
function ChannelEntry({ channel, primary }: { channel: PublicContactChannel; primary: boolean }) {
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
	const verified = verifiedLabel(channel);
	return (
		<>
			{/* the index row's anchor target — the link lives in the entry
			    column, the destination lives here. It sits OUTSIDE the
			    entry's grid: a visually-hidden but in-flow child would
			    still claim the first grid cell and flip the columns. */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: {
						base: 'minmax(0, 1fr)',
						lg: primary ? 'minmax(0, 5fr) minmax(0, 7fr)' : 'minmax(0, 1fr)',
					},
					columnGap: '6',
					rowGap: { base: '3', lg: '2' },
					alignItems: 'start',
				})}
			>
				<div className={css(vStackGap1)}>
					<span
						lang="ja"
						className={css({
							fontFamily: 'sans',
							fontSize: primary ? 'xl' : 'md',
							fontWeight: '700',
							color: 'text.default',
							lineHeight: '1.3',
						})}
					>
						{channel.label}
					</span>
					<span lang="en" className={css(noteMonoSm)}>
						{channel.labelEn}
					</span>
					{primary ? (
						<p
							lang="ja"
							className={css(bodySansMdReset, {
								margin: '0',
								marginBlockStart: '3',
								color: 'text.muted',
							})}
						>
							<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
							<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
						</p>
					) : (
						<p lang="ja" className={css(noteSansSm, { margin: '0' })}>
							<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
							<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
						</p>
					)}
				</div>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
						minWidth: '0',
					})}
				>
					{/* Issue #1524 — the external-link affordance is the
				    TextLink primitive's (DS-2 C-6): ink + underline + hover
				    ink step + focus ring are the same contract the Home
				    rows use — `standalone` is the row-level variant. The
				    safe `rel`/`target` pair and the `→` leave-site mark are
				    unchanged. */}
					<TextLink
						variant="standalone"
						href={channel.url}
						rel="noopener noreferrer"
						target="_blank"
						data-testid="contact-channel-link"
					>
						<span
							// Flex item inside the inline-flex link: a single
							// over-long URL segment must be allowed to shrink
							// below its min-content width, or the row overflows
							// at 375px instead of wrapping at a `<wbr>`.
							className={css({ minWidth: '0', overflowWrap: 'break-word' })}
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
					</TextLink>
					<span className={css(noteMonoSm)}>{verified}</span>
				</div>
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
		return `${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`;
	}
	if (Number.isNaN(days)) {
		return '検証日を確認できません / verification date unavailable';
	}
	if (days < 0) {
		// Defensive only: `auditChannelState` reports a future date as
		// `unknown`, which never reaches the page.
		return '検証日が未来です / verification date is in the future';
	}
	return `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
}

function AuditDueNotice() {
	return (
		<Panel
			as="p"
			variant="subtle"
			padding="4"
			radius="md"
			data-testid="contact-audit-due"
			className={css({
				margin: '0',
				display: 'flex',
				alignItems: 'center',
				gap: '3',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			<StateMark kind="unobserved" size="sm" />
			<span>
				最終確認から時間が経過した channel があります。
				経路の実在は確認済みですが、最新の状態は未確認です。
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
