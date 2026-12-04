import { css, cx } from '../../styled-system/css';
import { HeroCopy } from '../editorial/hero/copy';
import { Badge } from '../editorial/primitives/Badge';
import { Button } from '../editorial/primitives/Button';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { TextLink } from '../editorial/primitives/TextLink';
import { eyebrowMonoXs, focusRing, noteMonoSm } from '../editorial/primitives/shared-styles';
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
							description={`現在 re-verified な連絡手段は ${channels.length} 件です。各 channel は用途別にラベル付けし、最終確認から時間が経過したものには要再検証の注記を付けています。掲載されていない手段(メール直送・フォームなど)は現在公開していません。`}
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
						description="確認記録 — 各 channel の確認結果と根拠を一行ずつ対応させた一覧です。連絡先そのものは冒頭の黒い案内板で選び、ここでその裏付けを確かめられます。"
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
	/* Issue #1266 round-25 (g02) — the black board is ONE send-
	   decision unit, not a channel card: the numbered beats walk
	   the reader through the whole order — 01 judge what you can
	   ask (the purpose, at display scale) → 02 open the window
	   (the repository name demoted to the 宛先 / Addressee line,
	   the filled 「〜で開く」 operation as the protagonist link)
	   → 03 添付 / Attach → 04 送信前チェック / Before you send —
	   so 「どこへ進めばよいか」 is answered by the board's own
	   structure. The verification record stays demoted: quiet
	   per-channel anchors inside each block plus the foot link,
	   and the full ledger lives in the reference band below.
	   Round-24 had already made purpose + open-action the two
	   protagonists; round-25 completes the sequence the reviewer
	   asked for (attach + pre-send checks were missing, so the
	   board still read as stacked fine print). */
	return (
		<Panel variant="inverse" padding="10" radius="md" data-testid="contact-route-panel">
			<Stack gap="6">
				<div>
					<p className={ticketEyebrowClassName}>
						Route — 連絡先 / open channels <Badge tone="accent">受付中 / open</Badge>
					</p>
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
						ここから連絡できます
					</p>
					<p lang="en" className={css({ ...noteMonoSm, margin: '0', marginBlockStart: '1' })}>
						Pick a channel — the record below verifies it
					</p>
				</div>
				<div>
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
									gap: '4',
									paddingBlock: '5',
								})}
							>
								{/* 01 — 相談内容を判断する: WHAT can be asked
								    here is the protagonist, set at display
								    scale (the round-24 ask), not a fine-print
								    footnote under a repository name. */}
								<div>
									<p className={css({ ...eyebrowMonoXs, margin: '0' })}>
										01 · 相談できる内容 / You can ask about
									</p>
									<p
										className={css({
											margin: '0',
											marginBlockStart: '2',
											fontFamily: 'sans',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '800',
											lineHeight: '1.25',
											color: 'text.default',
										})}
									>
										<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
										<span
											lang="en"
											className={css({
												color: 'text.muted',
												fontSize: 'md',
												fontWeight: '600',
											})}
										>
											{' '}
											· {PURPOSE_LABEL_EN[channel.purpose]}
										</span>
									</p>
								</div>
								{/* 02 — 窓口を開く: the repository name is the
								    ADDRESSEE (宛先), printed small in mono;
								    the action itself is the filled 「〜で
								    開く」 operation — the panel's protagonist
								    link, not the channel's own name. */}
								<div>
									<p className={css({ ...eyebrowMonoXs, margin: '0' })}>02 · 宛先 / Addressee</p>
									<p
										className={css({
											...noteMonoSm,
											margin: '0',
											marginBlockStart: '2',
										})}
									>
										{channel.label} · {displayUrl}
									</p>
									<Button
										as="a"
										href={channel.url}
										target="_blank"
										rel="noopener noreferrer"
										variant="primary"
										className={css({ marginBlockStart: '3', alignSelf: 'flex-start' })}
									>
										<span>
											{openName} で開く
											<span aria-hidden="true"> ↗</span>
										</span>
									</Button>
								</div>
								{/* Issue #1266 round-25 (g02) — the record
								    hand-off is DEMOTED inside the send
								    sequence: no zone number, same quiet
								    mono anchor, so the numbered beats
								    (01 用件 → 02 宛先 → 03 添付 →
								    04 送信前チェック) own the decision
								    and the verification record reads as
								    the reference it is. */}
								<a href={`#contact-channel-${channel.id}`} className={recordAnchorClassName}>
									確認記録 / record — {channel.label} ↓
								</a>
							</div>
						);
					})}
					{/* Issue #1266 round-25 (g02) — the send decision's
					    last two beats, shared by every channel so the
					    board reads as ONE sequence (用件 → 宛先 →
					    添付 → 送信前チェック) instead of a stack of
					    per-channel fine print. The copy stays
					    channel-agnostic on purpose: the attach
					    affordance belongs to the destination service,
					    not to this page, and this page never sends
					    or attaches anything itself. */}
					<div className={css({ paddingBlockStart: '5' })}>
						<p className={cx(ticketEyebrowClassName, css({ marginBlockEnd: '3' }))}>
							送る前に / Before you send
						</p>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', sm: '1fr 1fr' },
								gap: '5',
							})}
						>
							<div>
								<p className={css({ ...eyebrowMonoXs, margin: '0' })}>03 · 添付 / Attach</p>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.7',
										color: 'text.default',
									})}
								>
									画像やファイルの添付は、開いた先のサービスが用意する方法で行います。このページからは送信も添付も行いません。
								</p>
							</div>
							<div>
								<p className={css({ ...eyebrowMonoXs, margin: '0' })}>
									04 · 送信前チェック / Before you send
								</p>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.7',
										color: 'text.default',
									})}
								>
									用件が channel
									の用途に合っているか、個人情報や未公開の情報を含めていないかを確認してから開いてください。
								</p>
							</div>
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
					<div className={css({ paddingBlockStart: '4' })}>
						<p className={cx(ticketEyebrowClassName, css({ marginBlockEnd: '2' }))}>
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
			    `record ↓` links land here */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div className={css({ minWidth: '0', gridColumn: { base: '1 / -1', sm: 'auto' } })}>
				<span
					lang="ja"
					className={css({
						display: 'block',
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						color: 'text.default',
					})}
				>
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
			<div className={css({ minWidth: '0' })}>
				<span className={css(noteMonoSm)}>{label}</span>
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
