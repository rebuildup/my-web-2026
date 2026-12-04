import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../styled-system/css';
import { FieldPaper, MarginNote, StampMark, Tape } from '../editorial/field-notes';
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
 * Round-14 review (Issue #1266): the hero still answered 「どこへ
 * 連絡するか」 inside a framed slip whose eyebrow / title / meta /
 * tape / stamp and three field labels scattered the gaze, so the
 * first operation was not the first thing seen. The hero now opens
 * on an UNFRAMED route field: the primary channel's link is the
 * largest element on the page, the pre-send checks sit directly
 * beneath it as one ruled strip (contact → checks in one
 * sightline), and any further channels are quiet ruled rows in the
 * same list. The framed 「連絡票」 sheet is gone; the list keeps
 * its `contact-channels` contract.
 *
 * Round-15 review (Issue #1266): the route field and the attach
 * guidance are ONE find → attach → send flow, carried by
 * whitespace and placement rather than by ruled strips and
 * headings. The hero now ends at the channel rows — the URL stays
 * the paper's protagonist with air around it — and the
 * 「送る前に添えるもの」 section opens with the attach scenarios,
 * then closes with the pre-send checks as the "send" step, so the
 * three beats read in order without a rule line between them.
 * The listing record drops its card frame and prints as the
 * page's lower annotation — one step lighter than the flow above.
 *
 * Round-16 review (Issue #1266): 入口・準備・参照 must read from
 * PLACEMENT AND WHITESPACE before any body text is read, and the
 * attach guidance used to sit as a second prose block at the same
 * weight as the record below it. The guidance is now a mounted
 * PREP SLIP — a `SpecimenSheet` whose three scenes are fill-in
 * fields (situation + what to attach, on dashed rules) and whose
 * foot carries the pre-send checks — so preparation is a distinct
 * OBJECT next to the route field, while the listing record stays
 * open marginalia one step lighter.
 *
 * Round-17 review (Issue #1266, g02 — eighth round): the mounted
 * prep slip had grown LARGER than the route field it serves, so
 * the page's biggest paper surface answered 「何を添えるか」
 * before 「どこへ連絡するか」 — the contact route and the
 * preparation read as two separate documents. The page is now ONE
 * reception slip (受付票): the addressee — the channel rows with
 * the GitHub link at route scale — stays the hero's protagonist,
 * and the attach fields hang directly beneath it as the slip's
 * subordinate foot (a hairline + a mono label, no sheet frame).
 * The pre-send checks keep their own light section as the "done"
 * beat, and the listing record stays marginalia at the foot.
 *
 * Round-21 review (Issue #1266, g02 — twelfth round): even merged
 * into one sightline, the r20 opening still read as link | prose —
 * the right column's conditions and the foot's listing record were
 * small text continuing the same voice, so the relation between
 * 宛先・用件・書き添え・確認 was not legible from the composition.
 * The opening is now ONE contact slip (連絡票) in the truest
 * sense: a single bordered `FieldPaper` plate, taped to the sheet,
 * whose contents are FIELDS of one form — 宛先 (the channel rows
 * with the GitHub link at route scale) → 用件 → 書き添えるもの →
 * 送る前の確認 — each a mono-eyebrow label over its value, ruled
 * apart inside the plate. The hero lede is gone (the fields carry
 * what it restated). The listing record drops to a `sunken` band —
 * a visibly different ground — so it reads as the slip's appendix,
 * not its continuation.
 *
 * Round-22 review (Issue #1266, g02 — thirteenth round): the r21
 * slip's fields still read as prose lines continuing at one
 * voice. The opening is re-weighted around the ANCHOR: the
 * primary channel row now carries its 用途 at body size directly
 * under the route-scale link (the separate 用件 field is gone —
 * it restated what the row now says), the 書き添え fields drop a
 * type step, and 送る前の確認 opens on a deeper whitespace beat.
 * The listing record stays on the `sunken` band below.
 *
 * Round-23 review (Issue #1266, g02 — fourteenth round): the slip
 * still failed on READING ORDER — 「どんな用件を送れるか」
 * 「どこから送るか」「何を添えるか」 were all the same-density
 * prose, so the send decision had to be assembled by reading. The
 * slip's fields are now ordered as the decision itself: ① 用件を
 * 照合 (the three acceptable request types as compact tag rows,
 * directly above the route) → ② 宛先 (the channel rows with the
 * GitHub link at route scale — the slip's ONE primary action,
 * independent of any prose) → ③ 書き添えるもの (the attach notes,
 * keyed by the same ordinals, gathered directly under the link)
 * → ④ 送る前の確認 (unchanged, last). A first-time reader can now
 * answer 「自分の用件をここに送れるか」 and 「どこから送るか」
 * from the composition before reading a sentence.
 *
 * Round-24 review (Issue #1266, g02 — fifteenth round): at FIRST
 * GLANCE the primary channel and its link still were not
 * findable — the 用件 field's three tag rows sat ABOVE the route,
 * so the eye met a checklist before the destination. The slip's
 * field order inverts: ① 宛先 (the channel rows with the GitHub
 * link at route scale — now literally the slip's first field, so
 * 「どこへ連絡するか」 is answered before any condition is read)
 * → ② 用件 (the three acceptable request types as compact tag
 * rows directly beneath the link — 「どこで、何を伝えればよいか」
 * in one glance) → ③ 書き添えるもの (unchanged, keyed by the same
 * ordinals) → ④ 送る前の確認 (unchanged, last — the cautions and
 * the 掲載記録 section stay below, readable only after the send
 * decision is made).
 *
 * Round-26 review (Issue #1266, g02 — seventeenth round): the
 * slip's opening zone is reordered to the decision's own
 * sequence — 用件を照合 (the three acceptable request types,
 * FIRST column) beside 宛先 (the channel rows with the GitHub
 * link, immediately adjacent) — and 送る前の確認 mounts as ONE
 * grouped `note.stock` caution band.
 *
 * Round-27 review (Issue #1266, g02 — eighteenth round): inside
 * that frame the fields still read as fine print, and the single
 * loudest object was the GitHub URL wrapped across three lines —
 * an address, not an action, so 「どの用件でどこへ進めるか」 had
 * to be assembled from prose. The route row now leads with the
 * ACTION: the link prints a short verb phrase
 * (`{channel.label}で相談する`) at action scale, and the raw URL
 * drops to a quiet mono sub-line beneath it. 用件 and 宛先 stay
 * adjacent as one composed answer; 書き添えるもの /
 * 送る前の確認 / 掲載記録 all remain below the route as
 * subordinate reference material.
 *
 * Round-28 review (Issue #1266, g02 — nineteenth round): inside
 * the frame the main link, the cautions and the supplements still
 * read at near-equal strength, so the first fixation was not
 * obvious. The slip's gaze order is now literal — 見出し →
 * 連絡先 → 確認事項: 宛先 is the opening zone's FIRST column, the
 * primary channel's `{label}で相談する` link prints at
 * display-adjacent scale (2xl → 3xl) as the page's single most
 * prominent operation, 用件 sits beside it as the "does my request
 * fit" answer, and 送る前の確認 mounts INSIDE the destination
 * column directly under the channel rows as the link's own
 * attached note — a hairline rule and quiet type instead of the
 * round-26 `note.stock` band that read at field strength.
 * 書き添えるもの and 掲載記録 stay below as the subordinate
 * reference fields.
 *
 * Layout (round-14 review, Issue #1266 — gaze order contact →
 * checks → attach → record; round-15 — contact → attach → send
 * → record; round-17 — ONE slip: 宛先 → 書き添え → 確認 → record;
 * round-20 — ONE opening unit: 送る先 | 送る条件(用途+書き添え
 * +送る前の確認) → record; round-21 — ONE bordered slip plate whose
 * fields are 宛先 → 用件 → 書き添え → 確認, record on a sunken band;
 * round-24 — 宛先 leads: the route-scale link is the slip's FIRST
 * field, 用件/書き添え/確認 follow as subordinate rows):
 *   - Hero: <h1> + ONE bordered slip plate (`FieldPaper` + tape)
 *     whose fields read 宛先 → 用件 → 書き添えるもの → 送る前の確認;
 *     each field is a mono-eyebrow label over its value, ruled
 *     apart inside the plate. The checks stay under their own
 *     `contact-postcard-heading` landmark (nested section, e2e
 *     contract unchanged)
 *   - Record: `spread` SectionHeading on a `sunken` band — heading
 *     cluster left, the listing record as a quiet annotation column
 *     beside it; the different ground marks it as the slip's
 *     appendix, not a continuation of the form
 *
 * Each row carries: label / label-en / the link (route scale on
 * the primary row) / purpose + verification state on one meta
 * line — the facts in the order a visitor needs them, with no
 * boxed field labels between the eye and the link.
 *
 * No JS interactivity. The page is fully static SSR.
 */
export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			{/* Round-15 review (Issue #1266): the hero is the route
			    field ALONE — eyebrow → channel name → the link at
			    route scale → one meta line, ending on whitespace so
			    the URL stays the page's protagonist. The ruled
			    pre-send strip that used to close the hero moved
			    into the guidance section as the flow's last beat. */}
			{/* Round-20 review (Issue #1266, g02 — eleventh round): the
			    opening is ONE reception slip — left 「送る先」 (the
			    channel rows with the GitHub link at route scale),
			    right 「送る条件」 (purpose + what to attach + the
			    pre-send checks as ONE checklist block). The r19 split
			    still parked 「送る前に確認」 a whole section below, so
			    the same send decision lived in two places; the checks
			    now ride inside the conditions column inside their own
			    `contact-postcard-heading` landmark, and the listing
			    record stays the later reference field. */}
			{/* Round-21 review (Issue #1266, g02 — twelfth round): the
			    r20 two-column slip still read as link | prose. The
			    opening is now ONE bordered contact slip — a single
			    `FieldPaper` plate whose fields (宛先 → 用件 →
			    書き添え → 確認) are rows of the same form, so the
			    relation between destination, conditions and checks
			    is carried by the plate's own structure. */}
			<PageSection rhythm="hero" hero="statement" labelledBy="contact-hero-title">
				<Grid template="12" gap="6">
					<GridItem span={{ base: 12, md: 12, lg: 8 }}>
						<HeroCopy
							labelledBy="contact-hero-title"
							eyebrow="FIELD LOG — CH.00 · /contact"
							title="Contact"
						/>
					</GridItem>
				</Grid>
				{/* Round-19 review (Issue #1266, g02 — tenth round): the
				    opening is ONE contact slip — the GitHub link as the
				    first action on the left, and IMMEDIATELY beside it
				    (same sightline, not a foot below) the channel's
				    purpose and what to attach on the right. The r18
				    checklist rail sat under the list, so 「どこから
				    連絡し、何を添えるか」 still had to be assembled
				    from separate blocks. */}
				{empty ? (
					<div className={css({ marginBlockStart: '8' })}>
						<p
							className={css({
								...noteMonoSm,
								margin: '0',
								marginBlockEnd: '4',
								letterSpacing: '0.08em',
								textTransform: 'uppercase',
							})}
						>
							連絡先 — CONTACT ROUTE / どこへ連絡するか
						</p>
						<p
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.6',
								color: 'text.muted',
								maxWidth: '40rem',
							})}
						>
							現在、掲載している連絡先はありません。掲載の基準と記録は下の参照欄を確認してください。
						</p>
					</div>
				) : (
					<ContactSlip channels={channels} />
				)}
			</PageSection>
			<main id="main">
				{/* Empty state keeps the pre-send landmark as a
				    standalone field — the checks are generic send
				    guidance even when no route is listed. */}
				{empty ? (
					<div className={css({ paddingBlock: { base: '8', lg: '12' } })}>
						<PreSendChecks />
					</div>
				) : null}
				{/* Round-14 review (Issue #1266): the listing record is
				    the page's REFERENCE field, not a third beat of the
				    contact flow — `spread` puts the heading cluster on
				    the left 4 columns and the record itself on the
				    right 8, so the record reads as an independent
				    column set off by whitespace and the section
				    hairline. Its priority is visibly lower than the
				    route field above. */}
				{/* Round-21 review (Issue #1266, g02 — twelfth round):
				    the listing record is the slip's APPENDIX — it drops
				    to a `sunken` band, a visibly different ground, so
				    the eye reads it as reference material below the
				    form, not as a continuation of it. */}
				<PageSection labelledBy="channels-heading" separator tone="sunken">
					<SectionHeading
						id="channels-heading"
						eyebrow="02 — Record"
						title="掲載の記録"
						titleEn="Listing record"
						description="連絡 route 欄の各行がどう選ばれ、どう確認されているかの記録です。掲載は実在が確認できる channel に限り、最終確認から監査期間を過ぎた channel は再確認の注記付きで残ります。確認できない channel はこのページに出ません。"
						variant="spread"
					>
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '6',
							})}
						>
							{/* The listing rule is the record field's own
							    annotation — it annotates the record column,
							    not the route field. */}
							<div
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									gap: '4',
									flexWrap: 'wrap',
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
						</div>
					</SectionHeading>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The ONE contact slip (round-21 review, Issue #1266 — twelfth
 * round; re-weighted in round-22, thirteenth round): a single
 * bordered `FieldPaper` plate, taped to the sheet, whose contents
 * are the FIELDS of one form, ordered as the send decision itself
 * (round-23, fourteenth round; inverted in round-24, fifteenth
 * round): 宛先 (channel rows; the GitHub link at route scale is
 * the slip's one primary action AND its first field) → 用件を照合
 * (compact purpose tags directly beneath the link) →
 * 書き添えるもの (attach notes keyed by the same ordinals,
 * gathered directly under the link) → 送る前の確認.
 * Round-22 demoted every supplement
 * one step so the ANCHOR — the channel rows with the GitHub link
 * at route scale and the primary row's 用途 at body size — is the
 * only thing read at full weight: the slip's fields are now
 * 宛先 (route + purpose) → 書き添えるもの (sm/xs supplement) →
 * 送る前の確認 (opened on a deeper whitespace beat). The r20
 * two-column split still read as link | prose; the plate's own
 * structure carries the relation between destination, conditions
 * and checks, so no paragraph has to restate it.
 *
 * Round-25 review (Issue #1266, g02 — sixteenth round): the four
 * ruled fields still read as one ledger. The opening zone is now
 * a headed two-column composition — the GitHub link stays the
 * protagonist while the 受付範囲 (the three acceptable 用件) sits
 * beside it in the same sightline — and 書き添えるもの /
 * 送る前の確認 stay subordinate ruled fields below.
 *
 * Round-27 review (Issue #1266, g02 — eighteenth round): the
 * protagonist is no longer the URL but the ACTION — each channel
 * row's link prints `{label}で相談する` and the address drops to
 * a mono sub-line, so 用件 → 宛先 → 行動 reads in one sightline.
 *
 * `data-testid="contact-channels"` and the per-row
 * `data-channel-id` / `contact-channel-link` hooks stay on the
 * 宛先 field's list — the e2e contract reads the slip's first
 * field, not a second ledger below.
 */
/**
 * The slip's three acceptable request types (round-23 review,
 * Issue #1266 — fourteenth round; repositioned in round-24,
 * fifteenth round). Each purpose prints TWICE by design: once as
 * a compact tag in the 用件 field (the "does my request fit"
 * check, read directly beneath the route since round-24) and once
 * as the ordinal key of its attach note in the 書き添えるもの
 * field — the same `01 / 02 / 03` ordinals bind the two fields
 * without repeating the titles.
 */
const SLIP_PURPOSES: ReadonlyArray<{ index: string; title: string; note: ReactNode }> = [
	{
		index: '01',
		title: '制作・修正を依頼したい',
		note: (
			<>
				依頼内容と希望を添える（受付状況は <TextLink href="/commission">/commission</TextLink>）
			</>
		),
	},
	{ index: '02', title: '掲載内容を訂正したい', note: '対象の URL と正しい内容を添える' },
	{ index: '03', title: '質問・不具合を報告したい', note: '再現条件を添える' },
];

function ContactSlip({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<FieldPaper className={css({ marginBlockStart: '8', padding: '0', overflow: 'hidden' })}>
			<Tape position="top-left" rotate={-6} width="72px" />
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					padding: { base: '5', md: '6' },
				})}
			>
				<header
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: '4',
						flexWrap: 'wrap',
					})}
				>
					<p
						className={css({
							...noteMonoSm,
							margin: '0',
							letterSpacing: '0.1em',
							textTransform: 'uppercase',
						})}
					>
						連絡票 — CONTACT SLIP
					</p>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.06em',
							color: 'text.muted',
						})}
					>
						宛先・用件 → 確認 → 書き添え
					</span>
				</header>
				{/* Round-24 review (Issue #1266, g02 — fifteenth
				    round): the fields now lead with the DESTINATION —
				    ① 宛先 (the channel rows; the GitHub link at route
				    scale is the slip's ONE primary action and its
				    first field, so 「どこへ連絡するか」 is the first
				    thing fixated) → ② 用件を照合 (the three
				    acceptable request types as compact tag rows
				    directly beneath the link — 「どこで、何を伝え
				    ればよいか」 in one glance) → ③ 書き添えるもの
				    (the attach notes keyed by the same ordinals)
				    → ④ 送る前の確認. The pre-send cautions and the
				    掲載記録 section stay below the decision. */}
				{/* Round-26 review (Issue #1266, g02 — seventeenth
				    round): the slip's opening zone now reads in the
				    decision's own order — ① 用件を照合 (the three
				    acceptable request types, FIRST column) → ② 宛先
				    (the channel rows with the GitHub link at route
				    scale, immediately beside the 用件 it accepts —
				    「何を連絡できるか → どこへ行くか」 in one
				    sightline) → ③ 書き添えるもの → ④ 送る前の確認,
				    which now mounts as ONE grouped caution band so
				    「公開前に何を確認するか」 is a single object,
				    not more same-density prose. */}
				{/* Round-27 review (Issue #1266, g02 — eighteenth
				    round): the zone's own display heading is gone —
				    the 用件 / 宛先 column labels already name the two
				    fields, and one more heading-size line inside the
				    slip was part of the fine-print stack the review
				    flagged. The pair now opens directly on its two
				    headed columns. */}
				<div className={css({ marginBlockStart: '6' })}>
					<Grid template="12" gap={{ base: '6', lg: '10' }}>
						{/* Round-28 review (Issue #1266, g02 — nineteenth
						    round): the ACTION leads the slip. 宛先 is now
						    the zone's FIRST column — the primary
						    channel's `{label}で相談する` link prints at
						    display-adjacent scale as the page's single
						    most prominent operation, with 送る前の確認
						    attached beneath it as a quiet note (the
						    `contact-postcard-heading` landmark keeps
						    its contract) — 見出し → 連絡先 → 確認事項
						    is the slip's gaze order. */}
						<GridItem span={{ base: 12, lg: 7 }}>
							<p
								className={css({
									...noteMonoSm,
									margin: '0',
									letterSpacing: '0.08em',
									textTransform: 'uppercase',
								})}
							>
								宛先 — DESTINATION / どこへ連絡するか
							</p>
							<ul
								data-testid="contact-channels"
								className={cx(
									listResetClassName,
									css({
										margin: '0',
										marginBlockStart: '3',
										display: 'flex',
										flexDirection: 'column',
									}),
								)}
							>
								{channels.map((ch, index) => (
									<SlipRow key={ch.id} channel={ch} primary={index === 0} />
								))}
							</ul>
							{/* The pre-send checks ride INSIDE the
							    destination column as the link's own
							    attached note — one step quieter than
							    the action (hairline rule, no plate),
							    so the slip's supplements stop competing
							    with the link for the first fixation. */}
							<PreSendChecks embedded />
						</GridItem>
						{/* 用件 — 「どんな用件を送れるか」 — sits
						    IMMEDIATELY beside the route it would be
						    sent to: 「どこで、何を伝えればよいか」 in
						    one glance, one step below the action. */}
						<GridItem span={{ base: 12, lg: 5 }}>
							<p
								className={css({
									...noteMonoSm,
									margin: '0',
									letterSpacing: '0.08em',
									textTransform: 'uppercase',
								})}
							>
								用件 — PURPOSE / どんな用件を送れるか
							</p>
							<ul
								className={css({
									margin: '0',
									marginBlockStart: '3',
									padding: '0',
									listStyle: 'none',
									display: 'flex',
									flexDirection: 'column',
									gap: '2',
								})}
							>
								{SLIP_PURPOSES.map((purpose) => (
									<PurposeTag key={purpose.index} index={purpose.index} title={purpose.title} />
								))}
							</ul>
						</GridItem>
					</Grid>
				</div>
				<SlipField label="書き添えるもの — WHAT TO ATTACH / 送る前に添える">
					<ul
						className={css({
							margin: '0',
							padding: '0',
							listStyle: 'none',
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
						})}
					>
						{SLIP_PURPOSES.map((purpose) => (
							<AttachNote key={purpose.index} index={purpose.index} note={purpose.note} />
						))}
					</ul>
				</SlipField>
			</div>
		</FieldPaper>
	);
}

/**
 * One field of the contact slip (round-21 review, Issue #1266):
 * the mono-eyebrow label over its value, ruled from the field
 * above — the label → value row grammar of a paper form, so the
 * slip reads as ONE document to complete rather than a stack of
 * prose blocks. Round-25: the slip's protagonist zone (宛先 +
 * 受付範囲) no longer uses this ruled field — it is a headed,
 * two-column composition — so `SlipField` now serves only the
 * subordinate 書き添えるもの field and always carries its rule.
 */
function SlipField({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div
			className={css({
				paddingBlock: '5',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
				})}
			>
				{label}
			</p>
			<div className={css({ marginBlockStart: '3' })}>{children}</div>
		</div>
	);
}

/**
 * One acceptable request type in the slip's 用件 field (round-23
 * review, Issue #1266 — fourteenth round; moved beneath the route
 * in round-24, fifteenth round): a compact tag row — mono ordinal
 * plus the request type in a hairline chip — so the reader can
 * match their own 用件 against the list in one glance, directly
 * under the link they would send to. Short lines, not prose.
 */
function PurposeTag({ index, title }: { index: string; title: string }) {
	return (
		<li
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '2',
				minWidth: '0',
			})}
		>
			<span aria-hidden="true" className={css({ ...noteMonoSm, flexShrink: '0' })}>
				{index}
			</span>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'sm',
					fontWeight: '600',
					lineHeight: '1.6',
					color: 'text.default',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: '2px',
					paddingInline: '2',
					paddingBlock: '1',
				})}
			>
				{title}
			</span>
		</li>
	);
}

/**
 * One attach note in the slip's 書き添えるもの field (round-23
 * review, Issue #1266 — fourteenth round): the ordinal re-keys the
 * note to its 用件 tag above, and the note itself is the only
 * content — what to attach, gathered directly under the route
 * link. One step quieter than the tag rows so the link stays the
 * field's protagonist.
 */
function AttachNote({ index, note }: { index: string; note: ReactNode }) {
	return (
		<li
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '3',
				minWidth: '0',
			})}
		>
			<span aria-hidden="true" className={css({ ...noteMonoSm, flexShrink: '0' })}>
				{index}
			</span>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
					textWrap: 'pretty',
				})}
			>
				{note}
			</span>
		</li>
	);
}

/**
 * The pre-send confirmations (round-20 review, Issue #1266 —
 * eleventh round; moved into the slip's last field in round-21):
 * they used to sit in their own PageSection a full beat below the
 * slip, so the send decision's facts were split across the page.
 * They now render as the contact slip's LAST FIELD — still under
 * their own `contact-postcard-heading` landmark (the e2e section
 * contract is unchanged), the section's hairline doubling as the
 * field rule. `embedded` tightens the beat to the slip's field
 * padding.
 *
 * In the empty state the same landmark renders standalone in
 * `<main>` — the checks are generic send guidance even when no
 * route is listed.
 */
function PreSendChecks({ embedded = false }: { embedded?: boolean }) {
	return (
		<section
			aria-labelledby="contact-postcard-heading"
			className={cx(
				css({
					margin: '0',
					// `embedded` — inside the contact slip the checks are
					// the link's own attached NOTE (round-28, g02 —
					// nineteenth round): a hairline rule and quiet type,
					// one step below the action, so the slip's
					// supplements stop competing with the link for the
					// first fixation. The round-26 `note.stock` band
					// read at the same strength as the fields it was
					// meant to subordinate.
					marginBlockStart: embedded ? '5' : '6',
				}),
				embedded
					? css({
							paddingBlockStart: '4',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
						})
					: css({
							paddingBlockStart: '6',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
						}),
			)}
		>
			<h2
				id="contact-postcard-heading"
				className={css({
					margin: '0',
					fontFamily: 'heading',
					// Attached-note scale inside the slip; the
					// standalone (empty-state) rendering keeps the
					// section heading it always had.
					fontSize: embedded ? 'md' : 'lg',
					fontWeight: '700',
					lineHeight: '1.4',
					color: 'text.default',
					display: 'flex',
					alignItems: 'baseline',
					gap: '2',
					flexWrap: 'wrap',
				})}
			>
				<span lang="ja">送る前に確認</span>
				<span lang="en" className={css(noteMonoSm)}>
					Before you send
				</span>
			</h2>
			<ul
				className={css({
					margin: '0',
					marginBlockStart: '3',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gap: '3',
				})}
			>
				<ContactScene
					index="01"
					text="書き込み先は route 欄の先頭行 — primary route の channel のみ"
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
				掲載 channel 以外の連絡手段は現在公開していません — route 欄にない経路は案内していません。
			</p>
		</section>
	);
}

/**
 * One ordinal row — the mono number plus the situation or check it
 * carries. Shared by the attach foot's fields and the send-check
 * section's confirmations, so both read as the same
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
 * One route row (round-14 review, Issue #1266; re-anchored in
 * round-27): the framed 「連絡票」 sheet is gone — the list is an
 * open ruled column on the paper. Each row answers 「どこへ・何を
 * するか」(the ACTION link — `{label}で相談する`, with the raw
 * URL demoted to a mono sub-line) then 「何について・どのくらい
 * 確かか」(purpose + verification state) on ONE meta line, so no
 * boxed field label sits between the eye and the action.
 *
 * `data-testid="contact-channels"` and the per-row
 * `data-channel-id` / `contact-channel-link` hooks live on this
 * list — the e2e contract reads the hero route field, not a
 * second ledger below.
 */
function SlipRow({ channel, primary }: { channel: PublicContactChannel; primary: boolean }) {
	const due = channel.audit === 'due';
	return (
		<li
			data-channel-id={channel.id}
			className={css({
				paddingBlock: primary ? '6' : '4',
				borderBlockEndWidth: '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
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
			{/* Round-27 review (Issue #1266, g02 — eighteenth round):
			    the link IS the row's operation, and it now prints as
			    the ACTION — a short verb phrase
			    (`{channel.label}で相談する`) — not the raw address.
			    The URL used to be the slip's largest object and
			    wrapped across three lines, so the reader had to
			    assemble 「どの用件でどこへ」 from prose; now the
			    action phrase is what the eye lands on, and the
			    address drops to a quiet mono sub-line underneath
			    as the information that supports the decision. */}
			<p className={css({ margin: '0', marginBlockStart: '3' })}>
				<a
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={css({
						fontFamily: 'sans',
						// Round-28 review (Issue #1266, g02 — nineteenth
						// round): the primary action is now the slip's
						// ONE protagonist at display-adjacent scale —
						// clearly the first thing fixated under the
						// heading, one full step above the secondary
						// rows. The phrase is short and wraps as text,
						// never as a URL block.
						fontSize: primary ? { base: '2xl', md: '3xl' } : 'lg',
						fontWeight: primary ? '700' : '600',
						lineHeight: '1.35',
						color: 'text.accent',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						_hover: { textDecorationThickness: '2px' },
						_focusVisible: focusRing,
					})}
				>
					{channel.label}で相談する
					<span aria-hidden="true" className={css({ marginInlineStart: '2' })}>
						↗
					</span>
				</a>
			</p>
			{/* The address itself — supporting information, one
			    step quieter than the action: mono, xs, muted,
			    `<wbr>`-broken so it can never force horizontal
			    scroll (Issue #300 grammar kept). */}
			<p
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'mono',
					fontSize: 'xs',
					lineHeight: '1.6',
					letterSpacing: '0.02em',
					color: 'text.muted',
					overflowWrap: 'anywhere',
				})}
			>
				<BrokenUrl url={channel.url} />
			</p>
			{/* Round-22 review (Issue #1266, g02 — thirteenth round):
			    on the primary row the 用途 is promoted OUT of the mono
			    meta line into a body-size line directly under the
			    link — 「どこへ送るか・何のためか」 is the slip's
			    anchor, read in one glance before any supplement.
			    Secondary rows keep the quiet combined meta line. */}
			{primary ? (
				<p
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						lineHeight: '1.6',
						color: 'text.default',
					})}
				>
					<span className={css({ ...noteMonoSm, fontWeight: '400', color: 'text.muted' })}>
						用途 —{' '}
					</span>
					<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en" className={css({ ...noteMonoSm, marginInlineStart: '2' })}>
						/ {PURPOSE_LABEL_EN[channel.purpose]}
					</span>
				</p>
			) : null}
			{/* One meta line carries the remaining facts — 用途 (on
			    secondary rows) and 確認状態 — so the boxed 用途 /
			    窓口 / 確認状態 labels that used to compete with the
			    link are gone. */}
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					marginBlockStart: '3',
					color: 'text.muted',
				})}
			>
				{primary ? null : (
					<>
						<span lang="ja">用途 — {PURPOSE_LABEL_JA[channel.purpose]}</span>
						<span lang="en" className={css({ marginInlineStart: '2' })}>
							{PURPOSE_LABEL_EN[channel.purpose]}
						</span>
						<span aria-hidden="true" className={css({ marginInline: '2' })}>
							·
						</span>
					</>
				)}
				{channelVerifiedLabel(channel)}
			</p>
		</li>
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
	// Round-15 review (Issue #1266): the record is the page's lower
	// ANNOTATION, not a third beat of the contact flow — the Panel
	// card is gone and the whole block prints one step lighter
	// (smaller type, muted ink, no frame), so weight alone tells
	// the reader this is reference material beneath the flow.
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
				maxWidth: '44rem',
			})}
		>
			<dl
				className={css({
					margin: '0',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', sm: 'auto 1fr' },
					columnGap: '6',
					rowGap: '2',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
				})}
			>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>掲載 channel</dt>
				<dd className={css({ margin: '0' })}>{channels.length} 件 — 連絡票の行数と一致</dd>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>確認状態</dt>
				<dd className={css({ margin: '0' })}>
					{dueCount === 0
						? 'すべて確認済み — VERIFIED'
						: `うち ${dueCount} 件に再確認の注記 — 最終確認から監査期間を経過`}
				</dd>
			</dl>
			<p
				className={css({
					margin: '0',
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
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.04em',
					color: 'text.muted',
				})}
			>
				連絡票の各行は「用途・窓口・確認状態」の3項目で構成 —
				窓口のリンクが実際の連絡経路です。先頭行が primary route です。
			</p>
		</div>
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
