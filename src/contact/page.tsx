import { Fragment } from 'react';
import { css } from '../../styled-system/css';
import { HeroCopy } from '../editorial/hero/copy';
import { Badge } from '../editorial/primitives/Badge';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem, Split } from '../editorial/primitives/Grid';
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
import { CreditLine, CueTag, PerforationRails } from '../editorial/screening';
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
			{/* Issue #1266 design-fix round 2 (g02) — the hero copy
			    grammar is shared (`HeroCopy`), but the composition is
			    this page's own: the usable contact ROUTE now leads the
			    first view as a composed panel ("何を・どこに送るか"),
			    and the conditions (purpose / verified / listing rules)
			    sit BELOW it in the channels ledger. The section count
			    stays at two (`contact-hero-title` + `channels-heading`),
			    the e2e contract. */}
			<PageSection
				rhythm="hero"
				hero="statement"
				labelledBy="contact-hero-title"
				// Issue #1266 round-3 (g02) — tighten the beats around
				// the first action: the EXIT band hands off to the
				// inverse route plate with less air above and below,
				// so the usable link is what the first view is about.
				className={css({
					paddingBlockStart: { base: '8', lg: '12' },
					paddingBlockEnd: { base: '8', lg: '14' },
				})}
			>
				<Grid template="12" gap="6">
					<GridItem span={{ base: 12, md: 12, lg: 7 }}>
						<HeroCopy
							labelledBy="contact-hero-title"
							eyebrow="my-web-2026 · /contact"
							title="Contact"
							description={`現在 re-verified な連絡手段は ${channels.length} 件です。各 channel は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。`}
						/>
					</GridItem>
					{channels.length > 0 ? (
						<GridItem
							span={{ base: 12, md: 12, lg: 5 }}
							start={{ base: 1, lg: 8 }}
							className={css({ alignSelf: 'end' })}
						>
							<ContactRoutePanel channels={channels} />
						</GridItem>
					) : null}
				</Grid>
			</PageSection>
			<main id="main">
				{/* `compact` — the channels ARE the answer to the hero's
				    question, so the section takes the half-beat instead of
				    a full body beat (Issue #1266 vision review: the first
				    usable link sat a full viewport below the intro). */}
				<PageSection
					labelledBy="channels-heading"
					rhythm="compact"
					className={css({ paddingBlockStart: { base: '2', lg: '4' } })}
				>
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
						description="各 channel には用途を明示しています。掲載中の channel は実在が確認されたものです。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							<ChannelList channels={channels} />
							<ConditionsNote />
						</>
					)}
				</PageSection>
			</main>
		</>
	);
}

/**
 * The freshness sentence a channel row and the box-office ticket
 * share (Issue #833): a `due` channel was verified to exist but its
 * audit window has elapsed — it stays listed with an explicit
 * re-verification note instead of a freshness claim. Extracted so
 * the ticket and the ledger row can never drift apart.
 */
function verifiedLabel(channel: PublicContactChannel): string {
	const days = channel.verifiedDaysAgo;
	if (channel.audit === 'due') {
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

/**
 * The URL text with `<wbr>` after each "/" — the Issue #300 fix that
 * keeps `overflow-wrap: break-word` from tearing a long link
 * mid-segment. `<wbr>` (rather than an embedded U+200B) keeps the
 * copyable text EXACTLY the URL.
 */
function UrlSegments({ url }: { url: string }) {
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

const ticketEyebrowClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * The contact ROUTE panel (Issue #1266 design-expansion round 2,
 * g02 review): the page's job is "what do I send, and where does it
 * go" — so the first view answers with a routing table, not a
 * repository intro card. Each row is a CreditLine: the purpose on
 * the left, a dotted leader, the destination on the right, the whole
 * row one link. The verified channel rows come first (they are the
 * usable routes); the commission row is the site's own next step,
 * demoted to the same quiet ledger grammar rather than a second
 * protagonist. The channel ledger below keeps the full conditions;
 * this panel is the "what's on now" answer, not a second index.
 */
function ContactRoutePanel({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		/* Issue #1266 round-3 (g02) — the route panel IS the EXIT
		   band's continuation: an inverse plate (the same ink the
		   attract band carries) so the eye travels from the marquee
		   straight into the first action, and each channel row puts
		   the DESTINATION at display size with its purpose as the
		   quiet line above — what to send and where it goes, in one
		   place. */
		<Panel variant="inverse" padding="10" radius="md" data-testid="contact-route-panel">
			<Stack gap="4">
				<div>
					<p className={ticketEyebrowClassName}>Route — 何を・どこへ</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '2',
							fontFamily: 'sans',
							fontSize: 'lg',
							fontWeight: '700',
							lineHeight: '1.35',
							color: 'text.default',
						})}
					>
						何を・どこに送るか
					</p>
					<p lang="en" className={css({ ...noteMonoSm, margin: '0', marginBlockStart: '1' })}>
						What to send, where it goes
					</p>
				</div>
				<div>
					{channels.map((channel) => {
						// Display the destination without the scheme —
						// the scheme is transport detail, not part of
						// the destination's name. The href stays full.
						const displayUrl = channel.url.replace(/^https?:\/\//, '');
						return (
							<a
								key={channel.id}
								href={channel.url}
								target="_blank"
								rel="noopener noreferrer"
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '1',
									paddingBlock: '4',
									color: 'inherit',
									textDecoration: 'none',
									_focusVisible: focusRing,
									_hover: {
										'& [data-route-destination]': {
											textDecoration: 'underline',
											textUnderlineOffset: '0.12em',
											textDecorationThickness: '2px',
										},
									},
								})}
							>
								<span
									className={css({
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.5',
										color: 'text.muted',
									})}
								>
									<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
									<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
								</span>
								{/* Issue #1266 round-4 (g02 defect) — the URL
								    must stay on ONE line: `my-web-2026` used
								    to break at its hyphen mid-word. `nowrap`
								    forbids every soft break; `overflowX:
								    auto` is the last-resort guard so an
								    over-long destination scrolls inside
								    its own box instead of tearing or
								    pushing the panel. */}
								<span
									data-route-destination
									// biome-ignore lint/a11y/noNoninteractiveTabindex: the overflow-x scroll region needs keyboard access (axe scrollable-region-focusable)
									tabIndex={0}
									className={css({
										display: 'block',
										maxWidth: '100%',
										overflowX: 'auto',
										whiteSpace: 'nowrap',
										fontFamily: 'sans',
										fontSize: { base: 'md', lg: 'xl' },
										fontWeight: '700',
										lineHeight: '1.35',
										color: 'text.default',
									})}
								>
									{displayUrl}
								</span>
								<span className={css(noteMonoSm)}>{verifiedLabel(channel)}</span>
							</a>
						);
					})}
					{/* The neighbouring route, marked SUSPENDED so it
					    reads as auxiliary next to the usable channel:
					    commission inquiries go to `/commission`, whose
					    intake is parked — the badge says so before the
					    click, not after it. Whitespace separates it —
					    no hairline (Issue #1266 round-3, g02). */}
					<div className={css({ paddingBlockStart: '4' })}>
						<CreditLine
							title={
								<>
									<span lang="ja">制作依頼の相談</span>
									<span lang="en"> · Commission inquiries</span>{' '}
									<Badge tone="accent">受付休止中 / suspended</Badge>
								</>
							}
							meta="/commission"
							href="/commission"
						/>
					</div>
				</div>
			</Stack>
		</Panel>
	);
}

/**
 * The listing conditions, consolidated under the channel ledger
 * (Issue #1266 design-fix): what qualifies a channel for the page,
 * and where the neighbouring surfaces live. This replaces the
 * guidance paragraph that used to hang under the hero — the same
 * sentences now sit below the content they condition.
 */
function ConditionsNote() {
	return (
		<div
			className={css({
				marginBlockStart: '8',
				paddingBlockStart: '6',
				borderBlockStart: '1px solid {colors.border.subtle}',
			})}
		>
			<p
				lang="ja"
				className={css({
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.7',
					color: 'text.muted',
					maxWidth: '640px',
				})}
			>
				掲載条件 — active で検証済みの channel のみを載せています。最終確認から時間が経過した
				channel には再検証を促す注記を付け、経路が確認できない channel
				は掲載しません。フォームやメール直送の受付は公開していません。連絡は掲載 channel
				のリンク先から行います。制作依頼の受付状況は
				<TextLink href="/commission">/commission</TextLink> を、公開アカウントの一覧は
				<TextLink href="/links">/links</TextLink> を参照してください。
			</p>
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
	const label = verifiedLabel(channel);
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
						<UrlSegments url={channel.url} />
					</span>
					<span aria-hidden="true">→</span>
				</a>
				<span className={css(noteMonoSm)}>{label}</span>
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
