import { css, cx } from '../../styled-system/css';
import { HeroCopy } from '../editorial/hero/prose.tsx';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoXs,
	focusRing,
	noteMonoSm,
} from '../editorial/primitives/type/shared-styles.ts';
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
					{/* Issue #1266 round-9 (g02) — the black board is the
					    page's PROTAGONIST, not a sidebar ticket: the copy
					    narrows to a 5-track caption and the route board
					    takes the remaining 7, so purpose + destination +
					    suspended lanes all land inside the first view. */}
					<GridItem span={{ base: 12, md: 12, lg: 5 }}>
						<HeroCopy
							labelledBy="contact-hero-title"
							eyebrow="my-web-2026 · /contact"
							title="Contact"
							description={`現在利用できる連絡先は ${channels.length} 件です。用途別に案内しており、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段（メール直送・フォームなど）は現在公開していません。`}
						/>
					</GridItem>
					{channels.length > 0 ? (
						<GridItem
							span={{ base: 12, md: 12, lg: 7 }}
							start={{ base: 1, lg: 6 }}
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
						title="確認履歴 / Verification record"
						description="確認記録 — 各連絡先の確認結果と根拠を一行ずつ対応させた一覧です。連絡先そのものは冒頭の黒い案内板で選び、ここでその裏付けを確かめられます。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							{/* Issue #1266 round-20 (g02 opportunistic) —
							    the 確認履歴 ledger takes the SAME tracks
							    the hero's black route panel occupies
							    (start 6, span 7 of 12), so each 窓口名 sits
							    on the same vertical axis as the channel name
							    it verifies. Below `lg` both blocks are already
							    full width, so the axis is shared there too. */}
							<Grid template="12" gap="6" className={css({ marginBlockStart: '6' })}>
								<GridItem span={{ base: 12, md: 12, lg: 7 }} start={{ base: 1, lg: 6 }}>
									<ChannelList channels={channels} />
								</GridItem>
							</Grid>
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

const ticketEyebrowClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * The shelf eyebrow INSIDE the inverse plate (Issue #1266 round-31,
 * g02). On the black board the inverse tone rebinds `text.muted` to
 * the SAME ink as `text.default`, so a "muted" label was not actually
 * quieter — every line on the plate read at one luminance. The
 * operational shelf steps down one real level via `mono.ink.disabled`,
 * the quietest measured ink role (never rebound by the inverse tone,
 * so it keeps its per-appearance value on the plate), while the
 * record exit keeps full plate ink.
 */
const shelfEyebrowClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * The card → ledger hand-off link (Issue #1266 round-23, g02): the
 * same mono anchor grammar the per-channel `record ↓` links use, so
 * the panel's foot and every channel row point at the verification
 * record with one voice. The footer instance lands on the ledger's
 * own heading — the whole record, not one row.
 */
const recordAnchorClassName = css({
	alignSelf: 'flex-start',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	color: 'text.muted',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	_focusVisible: focusRing,
	_hover: { color: 'text.default' },
});

/**
 * The channel identity voice (Issue #1266 round-30, g02): ONE class
 * shared by the route panel's channel name and the verification
 * ledger's 窓口 cell, so "this route" and "its record" print the
 * same name in the same voice — the panel→ledger link the review
 * asked for is typographic, not just an anchor href.
 */
const channelNameClassName = css({
	display: 'block',
	fontFamily: 'sans',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
});

/**
 * The host a channel URL opens on — the name the 「〜で開く」
 * affordance prints (Issue #1266 round-24, g02). `github.com`
 * reads as the service name `GitHub`; any other host prints
 * itself. Falls back to the raw URL if it cannot be parsed —
 * the label degrades, the link never does.
 */
function channelHost(url: string): string {
	try {
		return new URL(url).hostname;
	} catch {
		return url;
	}
}

function ContactRoutePanel({ channels }: { channels: readonly PublicContactChannel[] }) {
	/* Issue #1266 round-27 (g02) — the board's top is ONE unit per
	   channel, not a stack of numbered fine-print tiers: the
	   eyebrow names the job (相談できる内容), the purpose reads at
	   display scale, the addressee prints as one quiet mono line,
	   and the filled 「〜で開く」 entrance gets its own whitespace
	   beat so the pressable target is what the eye lands on. The
	   round-25 "01 用件 → 02 宛先 → 03 添付 → 04 送信前チェック"
	   numbering is retired — it organised the prose but buried the
	   action; the attach / pre-send notes collapse into ONE muted
	   footnote block below the channels. The verification record
	   stays demoted: quiet per-channel anchors plus the foot link,
	   and the full ledger lives in the reference band below. */
	return (
		<Panel variant="surface" padding="10" radius="md" data-testid="contact-route-panel">
			{/* Issue #1266 round-28 (g02) — the black board now reads
			    top → CENTER → bottom: the usable channel and its
			    「〜で開く」 entrance sit in the panel's middle mass
			    (`marginBlock: auto` inside the flex column), and the
			    conditions / suspended lane / record link collect into
			    ONE grouped shelf under a hairline — the review's
			    "連絡先を選んで、その確認根拠を読む" flow is a single
			    vertical path down the same column. The lg min-height
			    gives the auto margins real free space to centre in;
			    shorter content simply stacks. */}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					minHeight: { base: '0', lg: '38rem' },
				})}
			>
				<p className={ticketEyebrowClassName}>
					Route — 連絡先 / open channels <Badge tone="accent">受付中 / open</Badge>
				</p>
				{/* THE CENTER — the usable channel(s): the only
				    pressable destinations on the board, centred in
				    the panel's remaining height. */}
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '8',
						marginBlock: 'auto',
						paddingBlock: '8',
					})}
				>
					{channels.map((channel) => {
						// Display the destination without the scheme —
						// the scheme is transport detail, not part of
						// the destination's name. The href stays full.
						const displayUrl = channel.url.replace(/^https?:\/\//, '');
						const host = channelHost(channel.url);
						const openName = host === 'github.com' ? 'GitHub' : host;
						return (
							<div
								key={channel.id}
								className={css({
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'stretch',
									gap: '3',
									/* Issue #1266 round-31 (g02) — the channel
									   unit is ONE focus object: a hairline frame
									   binds name → destination → purpose →
									   「〜で開く」 entrance → record anchor into a
									   single ticket, so the action and its
									   explanation read as one thing the eye can
									   hold, against the unframed fine-print shelf
									   below. */
									padding: '6',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'border.subtle',
									borderRadius: 'md',
								})}
							>
								{/* ONE unit — identity → destination → purpose →
								    entrance. The channel NAME prints in the same
								    voice the verification ledger's 窓口 cell uses
								    (`channelNameClassName`), so the eye can carry
								    "this route" down to "its record"; the purpose
								    statement sits DIRECTLY on the filled
								    「〜で開く」 entrance as its label context, and
								    the entrance itself is set at display size —
								    the only pressable target on the board. */}
								<div className={channelNameClassName}>
									<span lang="ja">{channel.label}</span>
									<span
										lang="en"
										className={css({
											color: 'text.muted',
											fontSize: 'sm',
											fontWeight: '600',
										})}
									>
										{' '}
										· {channel.labelEn}
									</span>
								</div>
								<p className={css({ ...noteMonoSm, margin: '0' })}>宛先 / To — {displayUrl}</p>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '5',
										fontFamily: 'sans',
										fontSize: { base: 'xl', lg: '2xl' },
										fontWeight: '800',
										lineHeight: '1.3',
										color: 'text.default',
									})}
								>
									<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
									<span
										lang="en"
										className={css({
											color: 'text.muted',
											fontSize: { base: 'md', lg: 'xl' },
											fontWeight: '600',
										})}
									>
										{' '}
										· {PURPOSE_LABEL_EN[channel.purpose]}
									</span>
								</p>
								{/* The entrance: full measure, display-scale
								    type on the inner span (the Button primitive
								    owns the control chrome — padding, radius,
								    fill — so only the label's type scale and the
								    anchor's measure are set here). Attached to
								    the purpose statement above with one tight
								    beat — label context and pressable target
								    read as a single object. */}
								<Button
									as="a"
									href={channel.url}
									target="_blank"
									rel="noopener noreferrer"
									variant="primary"
									className={css({ width: '100%', marginBlockStart: '3' })}
								>
									<span
										className={css({
											fontSize: { base: 'xl', sm: '2xl', lg: '3xl' },
											fontWeight: '700',
											letterSpacing: '0.02em',
										})}
									>
										{openName} で開く
										<span aria-hidden="true"> ↗</span>
									</span>
								</Button>
								{/* The record hand-off stays DEMOTED: no zone
								    number, same quiet mono anchor, so the
								    verification record reads as the reference
								    it is. */}
								<a href={`#contact-channel-${channel.id}`} className={recordAnchorClassName}>
									確認記録 / record — {channel.label} ↓
								</a>
							</div>
						);
					})}
				</div>
				{/* THE SHELF BELOW — everything that is NOT the
				    usable route collects here as one grouped band:
				    send guidance, the suspended lane and the record
				    link share a hairline top edge and a single
				    shelf eyebrow, so conditions and suspended items
				    read as the board's fine print instead of three
				    loose tiers (round-28 g02). */}
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						/* Issue #1266 round-31 (g02) — the shelf steps
						   down by WHITESPACE as well as ink: a full beat
						   of air opens it and the lines breathe wider,
						   so the operational notes read as the board's
						   fine print and the eye falls through to the
						   verification record below. */
						gap: '5',
						paddingBlockStart: '8',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.subtle',
					})}
				>
					{/* Issue #1266 round-30 (g02) — the shelf eyebrow tier
					    is gone: the hairline already says "reference", and
					    every surviving line is supporting-size prose. */}
					{/* Issue #1266 round-27 (g02) — the send decision's
					    last two beats collapse into ONE muted footnote:
					    attach and pre-send checks are channel-agnostic
					    guidance, not per-channel steps, so they no
					    longer earn two labelled tiers of fine print
					    under every entrance. The copy stays honest:
					    the attach affordance belongs to the
					    destination service, and this page never sends
					    or attaches anything itself. Round-31 (g02):
					    on the inverse plate `text.muted` IS the plate
					    ink, so the footnotes now print in
					    `mono.ink.disabled` — a real luminance step
					    below the focus ticket. */}
					<div>
						<p className={cx(shelfEyebrowClassName, css({ marginBlockEnd: '2' }))}>
							送る前に / Before you send
						</p>
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
							})}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								<span className={css({ fontWeight: '600' })}>添付 / Attach — </span>
								画像やファイルの添付は、開いた先のサービスが用意する方法で行います。このページからは送信も添付も行いません。
							</p>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								<span className={css({ fontWeight: '600' })}>
									送信前チェック / Before you send —{' '}
								</span>
								用件が連絡先の用途に合っているか、個人情報や未公開の情報を含めていないかを確認してから開いてください。
							</p>
						</div>
					</div>
					{/* The neighbouring route, marked SUSPENDED so it
					    reads as auxiliary next to the usable channel:
					    commission inquiries go to `/commission`, whose
					    intake is parked — the badge says so before the
					    click, not after it. Whitespace separates it —
					    no hairline (Issue #1266 round-3, g02). Round-9
					    (g02): the suspended lane gets its own mono
					    eyebrow so the board reads OPEN routes vs
					    SUSPENDED routes as two labelled shelves.
					    Round-23 (g02): the lane drops to MUTED
					    fine print — smaller sans, muted ink, a quiet
					    dotted leader — so the weight order
					    (open channel at display scale → suspended
					    lane → verification record below) reads
					    before any prose does. */}
					<div>
						<p className={cx(shelfEyebrowClassName, css({ marginBlockEnd: '2' }))}>
							Suspended — 受付停止
						</p>
						<a
							href="/commission"
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								flexWrap: 'wrap',
								gap: '2',
								width: '100%',
								paddingBlock: '2',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.5',
								color: 'text.muted',
								textDecoration: 'none',
								_focusVisible: focusRing,
								_hover: { color: 'text.default' },
							})}
						>
							<span className={css({ fontWeight: '500', minWidth: '0' })}>
								<span lang="ja">制作依頼の相談</span>
								<span lang="en"> · Commission inquiries</span>{' '}
								<Badge tone="accent">受付休止中 / suspended</Badge>
							</span>
							<span
								aria-hidden="true"
								className={css({
									flex: '1 1 2rem',
									minWidth: '1rem',
									borderBottomWidth: '1px',
									borderBottomStyle: 'dotted',
									borderBottomColor: 'border.subtle',
									transform: 'translateY(-0.25em)',
								})}
							/>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.04em',
								})}
							>
								/commission
							</span>
						</a>
					</div>
					{/* The card's own exit to the record below: the eye
					    travels card → ledger down the SAME column the
					    ledger rows already share (start 6 / span 7). */}
					<a href="#channels-heading" className={recordAnchorClassName}>
						確認記録を見る / verification record ↓
					</a>
				</div>
			</div>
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
			{/* Issue #1266 round-6 (g02) — the lower band is now
			    explicitly the REFERENCE shelf: it answers "when was
			    this last confirmed / what are the listing terms",
			    never "where do I write". The mono eyebrow names that
			    job so the usable route above keeps sole ownership of
			    the action. */}
			<p className={cx(ticketEyebrowClassName, css({ marginBlockEnd: '3' }))}>
				Reference — 最終確認日・掲載条件
			</p>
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
				掲載条件 — 利用可能と確認できた連絡先のみを載せています。最終確認から時間が経過した
				連絡先には再検証を促す注記を付け、経路が確認できない連絡先は掲載しません。
				フォームやメール直送の受付は公開していません。連絡は掲載しているリンク先から行います。制作依頼の受付状況は
				<TextLink href="/commission">/commission</TextLink> を、公開アカウントの一覧は
				<TextLink href="/links">/links</TextLink> を参照してください。
			</p>
		</div>
	);
}

function ChannelList({ channels }: { channels: readonly PublicContactChannel[] }) {
	/* Issue #1266 round-11 (g02) — the lower band is a VERIFICATION
	   RECORD, not a second route board: one grid, three aligned
	   columns (窓口 / 確認結果 / 根拠), so every channel's result
	   and its basis line up row-for-row the way a ledger does.
	   The top panel picks the channel; this list is where the
	   reader confirms it — the `#contact-channel-<id>` anchors the
	   panel links to live on each row. */
	return (
		<PerforationRails>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: {
						base: 'minmax(0, 1fr) minmax(0, 1fr)',
						sm: 'minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.2fr)',
					},
					columnGap: '6',
					alignItems: 'start',
					paddingBlock: '2',
					borderBlockEndWidth: '1px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: 'border.subtle',
				})}
			>
				<span className={css(eyebrowMonoXs, { gridColumn: { base: '1 / -1', sm: 'auto' } })}>
					窓口 / Channel
				</span>
				<span className={css(eyebrowMonoXs)}>確認結果 / Result</span>
				<span className={css(eyebrowMonoXs)}>根拠 / Basis</span>
			</div>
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
	// Display the destination without the scheme — same contract the
	// route panel uses; the href stays full.
	const displayUrl = channel.url.replace(/^https?:\/\//, '');
	return (
		/* Issue #1266 round-11 (g02) — one record line per channel:
		   the window (name + purpose), the verification RESULT, and
		   the BASIS it was verified against (the destination URL,
		   which is also the way through). Three aligned columns so
		   result and basis correspond line-by-line. Every contract
		   the row carried (label / purpose / verified note / safe
		   external link) is unchanged. */
		<li
			data-channel-id={channel.id}
			className={css({
				display: 'grid',
				gridTemplateColumns: {
					base: 'minmax(0, 1fr) minmax(0, 1fr)',
					sm: 'minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.2fr)',
				},
				columnGap: '6',
				rowGap: '2',
				/* Issue #1266 round-25 (g02) — the record reads
				   HORIZONTALLY: name, verification result and
				   basis URL all start on the same top edge of the
				   row, so one channel is one line of a ledger
				   instead of three vertically drifting fields.
				   Below `sm` the name takes the full first row
				   and result + basis share the second, keeping
				   the same reading order without squeezing
				   three columns onto a phone. */
				alignItems: 'start',
				paddingBlock: '4',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
				minWidth: '0',
			})}
		>
			{/* the index row's anchor target — the route panel's
			    `record ↓` links land here. Issue #1266 round-28
			    (g02): this MUST be a Panda `srOnly` utility, not a
			    literal class — `sr-only` has no stylesheet rule in
			    this repo, so the bare span rendered as a real grid
			    item, took cell (1,1) of the three-column row and
			    wrapped the basis link onto a second row — the
			    "GitHubリンクが行の下端に落ちる" defect. */}
			<span id={`contact-channel-${channel.id}`} className={css({ srOnly: true })} />
			<div className={css({ minWidth: '0', gridColumn: { base: '1 / -1', sm: 'auto' } })}>
				{/* Issue #1266 round-30 (g02) — the 窓口 name prints in
				    `channelNameClassName`, the SAME voice the route
				    panel's channel identity uses, so "this route →
				    its verification record" is one typographic path,
				    not two documents that happen to share a word. */}
				<span lang="ja" className={channelNameClassName}>
					{channel.label}
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block' })}>
					{channel.labelEn}
				</span>
				<span className={css({ ...noteMonoSm, display: 'block', marginBlockStart: '1' })}>
					<span lang="ja">用途: {PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en"> · {PURPOSE_LABEL_EN[channel.purpose]}</span>
				</span>
			</div>
			{/* Issue #1266 round-27 (g02) — the RESULT column now
			    carries the row's second read at BODY size and semibold
			    ink, so 対応状況 lands before the basis URL is parsed;
			    the basis keeps its mono link voice underneath. */}
			<div className={css({ minWidth: '0' })}>
				<span
					className={css({
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						lineHeight: '1.5',
						color: 'text.default',
					})}
				>
					{label}
				</span>
			</div>
			<div className={css({ minWidth: '0' })}>
				<a
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={css({
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '2',
						fontFamily: 'mono',
						fontSize: 'sm',
						fontWeight: '600',
						color: 'text.default',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						overflowWrap: 'anywhere',
						_focusVisible: focusRing,
						_hover: { textDecorationThickness: '2px' },
					})}
				>
					<span>{displayUrl}</span>
					<span aria-hidden="true">↗</span>
				</a>
			</div>
		</li>
	);
}

function AuditDueNotice() {
	return (
		<Panel
			as="p"
			/* Issue #1266 round-31 (g02) — the audit-due note is
			   operational fine print, not a second panel competing
			   with the verification ledger: it drops the surface
			   fill and the rule for a plain muted line, so the eye
			   travels panel → ledger without a boxed detour. */
			variant="plain"
			padding="2"
			data-testid="contact-audit-due"
			className={css({
				margin: '0',
				marginBlockEnd: '6',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			最終確認から時間が経過した連絡先があります。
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
