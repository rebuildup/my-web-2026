import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../styled-system/css';
import { MarginNote, Postcard, SpecimenSheet, StampMark } from '../editorial/field-notes';
import { HeroCopy } from '../editorial/hero/copy';
import { listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { TextLink } from '../editorial/primitives/TextLink';
import { focusRing, noteMonoSm } from '../editorial/primitives/shared-styles';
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
 * `/contact` page composition (Issue #103; round-7 rebuild, Issue #1266).
 *
 * Round-7 review verdict: the round-6 page still showed the same
 * GitHub route three times — the hero route card, the channel ledger
 * row and the postcard's pointer — so "where do I write" had to be
 * reassembled by reading. The page now opens on ONE contact slip
 * (連絡票): every published channel is a slip row carrying its
 * 用途 / 窓口 / 確認状態 in a single sightline, and that slip IS the
 * channel list (`contact-channels` lives inside the hero section).
 *
 * The middle section no longer repeats the routes — it records HOW
 * the slip was assembled (the listing criteria and the verification
 * state), which is content the slip itself does not carry. Round-11
 * review moved 「何を添えて連絡するか」 INTO the slip as its own
 * foot; round-13 review (Issue #1266) stripped the slip back to
 * the route rows alone — the attach guidance now sits inside the
 * pre-write card as its first step, so the card reads
 * 「用途を判断する → 書く前に確認する」 as one sequential object.
 *
 * Layout (round-13 review, Issue #1266 — gaze order contact →
 * purpose → checks → record):
 *   - Hero: <h1> + the contact slip (the only route surface,
 *     stripped to rows — the primary GitHub route stays the
 *     protagonist directly under the title)
 *   - Postcard: 受け付ける内容 + 書く前の確認 — purpose judgment
 *     and pre-write checks adjacent in one card, `paired` to the
 *     hero so the shared beat collapses to a grid gap
 *   - SectionHeading (eyebrow / title / description) + the
 *     listing-rule annotation + listing record, set off by a
 *     hairline as the page's short record field
 *
 * Each slip row carries: label / label-en / purpose label (用途) /
 * external link with safe rel-target attrs / verification state.
 *
 * No JS interactivity. The page is fully static SSR.
 */
export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			{/* Round-13 review (Issue #1266): round-12 still crowded
			    the slip — 用途 / 補足 / 記録 note all inside one panel —
			    and left a full rhythm beat of air before the pre-write
			    card. The slip now carries ONLY the route rows (find the
			    contact), the card directly below carries the attach
			    guidance and the checks as one sequential object
			    (judge the purpose → check before writing), and the
			    listing rule annotates the record field at the foot.
			    `paired` collapses the shared beat so the three gaze
			    steps read as one unbroken sightline. */}
			<PageSection rhythm="hero" hero="statement" labelledBy="contact-hero-title" paired="next">
				<Grid template="12" gap="6">
					<GridItem span={{ base: 12, md: 12, lg: 8 }}>
						<HeroCopy
							labelledBy="contact-hero-title"
							eyebrow="FIELD LOG — CH.00 · /contact"
							title="Contact"
							description="連絡は冒頭の連絡票から。掲載しているのは実在が確認できた channel のみで、各行に用途・窓口・確認状態を添えています。"
						/>
					</GridItem>
					<GridItem span={12} className={css({ marginBlockStart: '2' })}>
						{/* Round-13 review (Issue #1266): the slip is stripped
						    to its essentials — route rows only. The attach
						    guidance and the listing-rule note moved OUT of
						    the panel: the guidance now sits inside the
						    pre-write card directly below (用途を判断する),
						    and the listing rule annotates the 掲載の記録
						    field at the foot of the page. */}
						<ContactSlip channels={channels} empty={empty} />
					</GridItem>
				</Grid>
			</PageSection>
			<main id="main">
				{/* Round-13 review (Issue #1266): gaze order contact →
				    purpose → checks → record, each step spatially
				    sequential. The card holds BOTH 「何を添えて連絡するか」
				    (judge the purpose) and 「書く前の確認」 (check before
				    writing) as one object directly under the slip —
				    `paired="prev"` closes the air the round-12 rhythm
				    left between them. The 掲載の記録 drops below as the
				    page's short record field, marked off by whitespace,
				    a hairline and its own listing-rule annotation
				    (主従 by余白と罫線). */}
				<PageSection labelledBy="contact-postcard-heading" paired="prev">
					<Postcard
						eyebrow="POST CARD — SUPPLEMENT"
						title="書く前の確認 / Before you write"
						headingId="contact-postcard-heading"
						stamp="POST"
					>
						<p lang="ja">
							窓口は冒頭の連絡票が正本です。書き始める前に、受け付ける内容を選び、次の三点を確認してください。
						</p>
						{/* Step 2 — 用途を判断する: what each write-scenario
						    carries. Moved here from the slip's foot so the
						    card reads purpose → checks in order. */}
						<div
							className={css({
								marginBlockStart: '5',
								paddingBlockStart: '4',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
								display: 'grid',
								gap: '3',
							})}
						>
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								01 — 受け付ける内容 / WHAT TO ATTACH — 窓口へ、場面に合った内容を添えて
							</p>
							<ul
								className={css({
									margin: '0',
									padding: '0',
									listStyle: 'none',
									display: 'grid',
									gap: '2',
								})}
							>
								<ContactScene
									index="1"
									text={
										<>
											制作・修正を依頼したい — 依頼内容と希望を添える（受付状況は{' '}
											<TextLink href="/commission">/commission</TextLink>）
										</>
									}
								/>
								<ContactScene
									index="2"
									text="掲載内容を訂正したい — 対象の URL と正しい内容を添える"
								/>
								<ContactScene index="3" text="質問・不具合を報告したい — 再現条件を添える" />
							</ul>
						</div>
						{/* Step 3 — 書く前に確認する: the three checks, one
						    hairline under the attach guidance so the card
						    reads as a single sequence. */}
						<div
							className={css({
								marginBlockStart: '5',
								paddingBlockStart: '4',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
								display: 'grid',
								gap: '3',
							})}
						>
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								02 — 書く前の確認 / BEFORE YOU WRITE
							</p>
							<ul
								className={css({
									margin: '0',
									padding: '0',
									listStyle: 'none',
									display: 'grid',
									gap: '3',
								})}
							>
								<ContactScene
									index="01"
									text="連絡票の先頭行が primary route — VERIFIED の channel へ書く"
								/>
								<ContactScene
									index="02"
									text={
										<>
											制作・修正の依頼は <TextLink href="/commission">/commission</TextLink>{' '}
											の受付状況を確認してから
										</>
									}
								/>
								<ContactScene index="03" text="公開アカウントの一覧は /links にまとめています" />
							</ul>
						</div>
						<p lang="ja">
							掲載 channel 以外の連絡手段は現在公開していません —
							連絡票にない経路は案内していません。
						</p>
					</Postcard>
				</PageSection>
				<PageSection labelledBy="channels-heading" separator>
					<SectionHeading
						id="channels-heading"
						eyebrow="02 — Record"
						title="掲載の記録"
						titleEn="Listing record"
						description="連絡票の各行がどう選ばれ、どう確認されているかの記録です。掲載は実在が確認できる channel に限り、最終確認から監査期間を過ぎた channel は再確認の注記付きで残ります。確認できない channel はこのページに出ません。"
						variant="default"
					/>
					{/* Round-13 review (Issue #1266): the listing rule is
					    the record field's own annotation — it moved off
					    the slip's foot so the hero panel stays stripped
					    to the routes it lists. */}
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '4',
							flexWrap: 'wrap',
							marginBlockEnd: '6',
						})}
					>
						<MarginNote flag="reference">
							VERIFIED ONLY — 実在が確認できた channel
							のみ掲載。確認できない経路はこのページに出ません。
						</MarginNote>
						<span className={css(noteMonoSm)}>
							監査期間を過ぎた channel は再確認の注記付きで残ります
						</span>
					</div>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							<ListingRecord channels={channels} />
						</>
					)}
				</PageSection>
			</main>
		</>
	);
}

/**
 * One ordinal row — the mono number plus the situation or check it
 * carries. Shared by the postcard's attach guidance (WHAT to attach
 * per scene) and its pre-write checks, so both read as the same
 * field-notes grammar without restating routes.
 */
function ContactScene({ index, text }: { index: string; text: ReactNode }) {
	return (
		<li
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '3',
				fontFamily: 'sans',
				fontSize: 'sm',
				lineHeight: '1.6',
				color: 'text.default',
			})}
		>
			<span aria-hidden="true" className={css({ ...noteMonoSm, flexShrink: '0' })}>
				{index}
			</span>
			<span>{text}</span>
		</li>
	);
}

/**
 * The contact slip (round-7 review, Issue #1266): ONE sheet that IS
 * the channel list. Each row answers 「何について連絡できるか」
 * (用途)、「どこへ」(窓口) and 「どのくらい確かか」(確認状態) in a
 * single sightline — the three facts a visitor needs before
 * writing, in the order they need them.
 *
 * `data-testid="contact-channels"` and the per-row
 * `data-channel-id` / `contact-channel-link` hooks live here now:
 * the slip is the canonical record, so the e2e contract reads the
 * hero, not a second ledger below.
 */
function ContactSlip({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	return (
		// Round-10: the slip now spans the hero's full measure, so the
		// top margin only needs to clear the grid's own gap.
		<div className={css({ marginBlockStart: '2' })}>
			<SpecimenSheet
				eyebrow="連絡票 — CONTACT SLIP"
				title="連絡票"
				titleLevel="h2"
				meta={empty ? '0 channel' : `${channels.length} channel 掲載`}
				tape="top-right"
				rotate={0.5}
			>
				{empty ? (
					<p
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						連絡票は空です — 掲載 channel の有無は下の記録を確認してください。
					</p>
				) : (
					<>
						<ul
							data-testid="contact-channels"
							className={cx(
								listResetClassName,
								css({ margin: '0', display: 'flex', flexDirection: 'column' }),
							)}
						>
							{channels.map((ch, index) => (
								<SlipRow key={ch.id} channel={ch} first={index === 0} primary={index === 0} />
							))}
						</ul>
					</>
				)}
			</SpecimenSheet>
		</div>
	);
}

/**
 * One slip row: the channel's name and verification stamp on the
 * header line, then the three fields — 用途 / 窓口 / 確認状態 — as a
 * labelled record. The link carries the destination URL (broken at
 * path segments via `<wbr>`, Issue #300) so the route is readable
 * before the click.
 */
function SlipRow({
	channel,
	first,
	primary,
}: {
	channel: PublicContactChannel;
	first: boolean;
	/**
	 * Round-9 review (Issue #1266): the FIRST published channel is
	 * the page's primary route — the hero must answer 「どこへ連絡
	 * するか」 at a glance, so that row renders at route scale
	 * (larger name, larger link, a PRIMARY tag) while the rest stay
	 * quiet ledger rows. Channel order in `channels.json` is the
	 * editorial order; the first visible entry IS the primary.
	 */
	primary: boolean;
}) {
	const due = channel.audit === 'due';
	return (
		<li
			data-channel-id={channel.id}
			className={css({
				paddingBlock: primary ? '6' : '5',
				borderBlockStartWidth: first ? '0' : '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{/* the index row's anchor target — kept from the round-5
			    directory grammar */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			{primary ? (
				<p className={css({ ...noteMonoSm, margin: '0', color: 'text.default' })}>
					PRIMARY ROUTE — まずここへ
				</p>
			) : null}
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '3',
					flexWrap: 'wrap',
					marginBlockStart: primary ? '2' : '0',
				})}
			>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: primary ? { base: 'lg', md: 'xl' } : 'lg',
						fontWeight: '600',
						color: 'text.default',
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '2',
						flexWrap: 'wrap',
					})}
				>
					<span lang="ja">{channel.label}</span>
					<span lang="en" className={css(noteMonoSm)}>
						{channel.labelEn}
					</span>
				</p>
				<span aria-hidden="true">
					<StampMark flag={due ? 'important' : 'done'} rotate={-3}>
						{due ? '要再検証' : primary ? 'PRIMARY' : 'VERIFIED'}
					</StampMark>
				</span>
			</div>
			<dl
				className={css({
					margin: '0',
					marginBlockStart: '3',
					display: 'grid',
					gridTemplateColumns: {
						base: '1fr',
						// Round-10 review (Issue #1266): the primary row's
						// 窓口 field takes a wider share — the GitHub URL
						// must read in one breath, not wrap to four lines.
						md: primary
							? 'minmax(0, 7rem) minmax(0, 3fr) minmax(0, 1fr)'
							: 'minmax(0, 9rem) minmax(0, 1.6fr) minmax(0, 1fr)',
					},
					columnGap: '6',
					rowGap: '3',
				})}
			>
				<SlipField term="用途 / Purpose">
					<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en" className={css({ ...noteMonoSm, marginInlineStart: '2' })}>
						{PURPOSE_LABEL_EN[channel.purpose]}
					</span>
				</SlipField>
				<SlipField term="窓口 / Route">
					<a
						href={channel.url}
						rel="noopener noreferrer"
						target="_blank"
						data-testid="contact-channel-link"
						className={css({
							display: 'inline-flex',
							alignItems: 'baseline',
							gap: '2',
							// Round-10: the primary route's arrow stays on the
							// URL's line — `nowrap` keeps the ↗ from dropping
							// to a second row while the <wbr>-broken URL text
							// inside still wraps when it must.
							flexWrap: primary ? 'nowrap' : 'wrap',
							fontFamily: 'sans',
							// Round-9 review (Issue #1266): the primary
							// route's link is the page's most prominent
							// element — it prints at title-adjacent
							// scale so 「どこへ連絡するか」 is answered
							// before any field label is read.
							fontSize: primary ? { base: 'lg', md: 'xl' } : 'md',
							fontWeight: primary ? '700' : '600',
							color: 'text.accent',
							textDecoration: 'underline',
							textUnderlineOffset: '0.18em',
							textDecorationThickness: '1px',
							_hover: { textDecorationThickness: '2px' },
							_focusVisible: focusRing,
						})}
					>
						<span className={css({ minWidth: '0' })}>
							<BrokenUrl url={channel.url} />
						</span>
						<span aria-hidden="true">↗</span>
					</a>
				</SlipField>
				<SlipField term="確認状態 / Status">
					<span className={css(noteMonoSm)}>{channelVerifiedLabel(channel)}</span>
				</SlipField>
			</dl>
		</li>
	);
}

/** One labelled field of the slip's 3-column record. */
function SlipField({ term, children }: { term: string; children: ReactNode }) {
	return (
		<div className={css({ minWidth: '0' })}>
			<dt className={css({ ...noteMonoSm, color: 'text.muted', margin: '0' })}>{term}</dt>
			<dd
				className={css({
					margin: '0',
					marginBlockStart: '1',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
					color: 'text.default',
				})}
			>
				{children}
			</dd>
		</div>
	);
}

/**
 * The middle section's non-duplicate content (round-7 review,
 * Issue #1266): the slip above carries the routes, so this block
 * records only what the slip does not say — how many channels are
 * listed and what state their verification is in.
 */
function ListingRecord({ channels }: { channels: readonly PublicContactChannel[] }) {
	const dueCount = channels.filter((ch) => ch.audit === 'due').length;
	return (
		<Panel
			as="div"
			variant="surface"
			padding="4"
			className={css({
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'solid',
			})}
		>
			<dl
				className={css({
					margin: '0',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', sm: 'auto 1fr' },
					columnGap: '6',
					rowGap: '2',
				})}
			>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>掲載 channel</dt>
				<dd className={css({ margin: '0', fontSize: 'md' })}>
					{channels.length} 件 — 連絡票の行数と一致
				</dd>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>確認状態</dt>
				<dd className={css({ margin: '0', fontSize: 'md' })}>
					{dueCount === 0
						? 'すべて確認済み — VERIFIED'
						: `うち ${dueCount} 件に再確認の注記 — 最終確認から監査期間を経過`}
				</dd>
			</dl>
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
				経路の実在は確認済みの channel
				のみが残ります。監査期間を過ぎても削除はせず、注記だけを新しくします — 確認できない channel
				は掲載自体を止めます。
			</p>
			{/* Round-9 review (Issue #1266): the slip's row-structure
			    note lives here — it describes the RECORD, so it sits
			    with the listing record, not inside the hero slip. */}
			<p
				className={css({
					margin: '0',
					marginBlockStart: '3',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.04em',
					color: 'text.muted',
				})}
			>
				連絡票の各行は「用途・窓口・確認状態」の3項目で構成 —
				窓口のリンクが実際の連絡経路です。先頭行が primary route です。
			</p>
		</Panel>
	);
}

/**
 * The channel's verification sentence — the single source the slip
 * row and any future record surface share, so the two can never
 * drift apart.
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
