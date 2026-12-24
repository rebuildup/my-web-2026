import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Divider } from '../../editorial/primitives/blocks/Divider.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import {
	Cluster,
	listResetClassName,
	rowBaselineGap3,
	spaceRamp4to6,
} from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	COMPUTER_PATH,
	INFO_PATH,
	PUBLIC_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	focusRing,
	noteMonoSm,
	noteSansSm,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { PublicDataLifecycleEntry } from '../../privacy/data-lifecycle.ts';
import { BilingualPassage, inlineCode } from './inline-code.tsx';
import type { PrivacyNoticeData } from './load.ts';

/**
 * The /privacy registry composition (Issue #1559) — round-4
 * recomposition (Issue #1551).
 *
 * What round 4 found
 * ------------------
 * The previous composition rendered the legal body as a grid of
 * half-width cards: long bilingual definition prose squeezed into
 * `md: 6` columns, panels of different heights leaving holes, and the
 * whole thing stacked into a 10,000 px-plus wall (PC). The overview
 * shared the same defect one level up — the deletion panel and the
 * index sat inside `SectionHeading`'s `spread` 8/12 column, so the
 * index rendered as one thin elongated chip column. Reading and
 * findability had lost to card-ification; round 2 again.
 *
 * The recomposition
 * -----------------
 * The legal body is a READER surface, so it composes on the page
 * ground (no `tone="sunken"` plate, no per-item cards): the ground
 * runs unbroken from the overview through both group sections, and a
 * surface appears only where it names a relationship the reader acts
 * on.
 *
 * - **Overview (要点)** — a full-measure `SectionHeading variant=
 *   "default"` cluster, then the ONE operation face: the deletion
 *   request channel as a full-measure white `Panel` (the page's only
 *   content surface — it marks the one action: 利用者の選択/削除),
 *   then the index as a full-measure two-group chip grid on the
 *   ground. Summary, deletion channel and index are scannable in one
 *   look; nothing is squeezed into a side column.
 * - **Registry (本文)** — each entry is its own native `<details>`
 *   (the 展開/索引 the round-4 conditions ask for), full-measure at
 *   the 800 px reading measure — never a half-width column of stacked
 *   long prose. Items separate by whitespace alone at one beat; the
 *   only rule inside the registry is the content-width `Divider`
 *   between the two send-scope groups (Divider.tsx contract).
 * - **Rhythm** — three tiers, role-declared: PageSection's `body`
 *   beat (3/4), the item beat (`6` between details, `4` from a group
 *   heading to its first item, `3` inside an item). No equal-interval
 *   accumulation, no full-bleed rule.
 * - **色面** — the ground is the base; `bg.surface` appears exactly
 *   twice, both times naming an operation (the deletion panel, the
 *   summary control face). No alternating bands, no same-rank colour
 *   boxes, no isolated white strip.
 *
 * What is preserved (the round-4 acceptance conditions)
 * -----------------------------------------------------
 * Every legal meaning, required disclosure, deletion path, both
 * languages and existing anchor: the sentences still come only from
 * the projection (`entries` / `deletionRequestChannel`), the strings
 * written here stay structural glue (group headings, the five
 * per-question labels, counts) — no storage, retention, deletion or
 * transfer claim is authored here, so the wording cannot drift from
 * `src/privacy/data-lifecycle.ts`. The anchors hold: the outer
 * `<details open id="data-notice">` the compact pointers link to
 * (`/privacy#data-notice`), each entry's `lifecycle-<id>` target and
 * `data-lifecycle-id` hook, and the two group sections' aria-labels
 * in their published order.
 *
 * Fail-closed publication
 * -----------------------
 * The filter already ran inside `getPrivacyNoticeData()`: what
 * arrives is exactly the approved set. This component renders the
 * entries it is given and adds nothing about the pending ones.
 *
 * Disclosure
 * ----------
 * The outer registry stays one native `<details open>` — open by
 * default because the overview above it is the page's summary; each
 * entry inside collapses to its own `<details>`, the same no-JS
 * interaction, and nothing here scripts a custom control.
 *
 * Language of parts
 * -----------------
 * Document language is `ja`, so every English passage is wrapped in
 * `lang="en"` and no Japanese passage is tagged — same contract as
 * `PrivacyNotice` (`src/i18n/locale/parts.ts`, SC 3.1.2).
 */

/** The registry ids whose entry summary leads with a glyph. */
const LEAD_ITEM_GLYPH: Record<string, string> = {
	'actor-cookie': COMPUTER_PATH,
	'analytics-events': PUBLIC_PATH,
};

/**
 * The overview index: one ground-level chip list per send-scope
 * group, counting its entries and linking to each item below (the
 * 視線誘導 into the registry).
 */
function GroupIndexList({
	entries,
	title,
}: {
	entries: readonly PublicDataLifecycleEntry[];
	title: string;
}) {
	return (
		<div className={css({ minWidth: '0' })}>
			<header className={css(rowBaselineGap3)}>
				<h3 className={groupTitleClass}>{title}</h3>
				<span className={css(noteMonoSm, { whiteSpace: 'nowrap' })}>{entries.length} 件</span>
			</header>
			<Cluster as="ul" gap="2" className={cx(listResetClassName, chipListClass)}>
				{entries.map((entry) => (
					<li key={entry.id}>
						<TextLink href={`#lifecycle-${entry.id}`}>{inlineCode(entry.label.ja)}</TextLink>
					</li>
				))}
			</Cluster>
		</div>
	);
}

/**
 * One send-scope group: its heading, then the per-item disclosures —
 * one native `<details>` per entry, on the ground, at the reading
 * measure.
 */
function GroupSection({
	entries,
	title,
}: {
	entries: readonly PublicDataLifecycleEntry[];
	title: string;
}) {
	return (
		<section aria-label={title} className={css({ minWidth: '0' })}>
			<h3 className={groupTitleClass}>{title}</h3>
			<div className={itemStackClass}>
				{entries.map((entry) => (
					<ItemDisclosure key={entry.id} entry={entry} />
				))}
			</div>
		</section>
	);
}

/**
 * One store's lifecycle as a per-item disclosure. `data-lifecycle-id`
 * is the contract hook the served-document assertions key on; the
 * `id` gives the overview index chips their in-page target.
 */
function ItemDisclosure({ entry }: { entry: PublicDataLifecycleEntry }) {
	const glyph = LEAD_ITEM_GLYPH[entry.id];
	return (
		<details
			id={`lifecycle-${entry.id}`}
			data-lifecycle-id={entry.id}
			className={itemDisclosureClass}
		>
			<summary className={itemSummaryClass}>
				{glyph ? (
					<span className={css({ display: 'inline-flex', color: 'text.muted', flexShrink: '0' })}>
						<MaterialSymbol d={glyph} size={20} />
					</span>
				) : null}
				{/* `summary` accepts phrasing content *intermixed with heading
			    content* (tests/contract/edge/html-standards), so the item title
			    is a real <h4>: the aria-level role it used to carry imitated a
			    heading the document did not actually have. */}
				<h4 className={itemTitleClass}>
					<Bilingual ja={entry.label.ja} en={entry.label.en} />
				</h4>
				<span
					data-item-marker=""
					aria-hidden="true"
					className={css({
						display: 'inline-flex',
						marginInlineStart: 'auto',
						color: 'text.muted',
					})}
				>
					<MaterialSymbol d={ARROW_FORWARD_PATH} size={20} />
				</span>
			</summary>
			<div className={itemBodyClass}>
				<LifecycleFields entry={entry} />
				<SenderScopes entry={entry} />
			</div>
		</details>
	);
}

const itemStackClass = css({
	marginBlockStart: '4',
	display: 'grid',
	gap: '6',
	minWidth: '0',
});

const itemDisclosureClass = css({
	minWidth: '0',
	'&[open] [data-item-marker]': { transform: 'rotate(90deg)' },
});

const itemSummaryClass = css({
	display: 'flex',
	alignItems: 'center',
	gap: '3',
	paddingBlock: '3',
	cursor: 'pointer',
	listStyle: 'none',
	_focusVisible: focusRing,
	'&::-webkit-details-marker': { display: 'none' },
	// The row hairline sits inside the item, never full-bleed.
	borderBlockEndWidth: '1px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.subtle',
});

const itemTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
	lineHeight: '1.4',
	textWrap: 'balance',
	minWidth: '0',
});

const itemBodyClass = css({
	marginBlockStart: '3',
	minWidth: '0',
});

const groupTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
});

/**
 * The overview chip row's own spacing — the wrap layout belongs to `Cluster`
 * (C-5), so this constant never declares `display`.
 */
const chipListClass = css({
	marginBlockStart: '3',
});

const fieldLabelClass = css(eyebrowMonoXs, { whiteSpace: 'nowrap' });

const fieldBodyClass = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.default',
	minWidth: '0',
});

const definitionListClass = css({
	margin: '0',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'auto 1fr' },
	columnGap: '5',
	rowGap: '3',
	alignItems: 'baseline',
});

/**
 * One bilingual `ja` + `lang="en"` passage pair, the unit every registry
 * sentence renders as. `BilingualPassage` also renders the data's backtick-marked
 * identifiers as `<code>` (Issue #1559).
 */
const Bilingual = BilingualPassage;

/** The five questions the registry answers, as one definition grid. */
function LifecycleFields({ entry }: { entry: PublicDataLifecycleEntry }) {
	const rows = [
		{ label: '保存項目:', text: entry.stores },
		{ label: '保持期間:', text: entry.retention.statement },
		{ label: '削除:', text: entry.deletion.statement },
		{ label: '外部送信:', text: entry.transfer.statement },
		{ label: '公開範囲:', text: entry.visibility },
	] as const;
	return (
		<dl className={definitionListClass}>
			{rows.map((row) => (
				<Fragment key={row.label}>
					<dt className={fieldLabelClass}>{row.label}</dt>
					<dd className={fieldBodyClass}>
						<Bilingual ja={row.text.ja} en={row.text.en} />
					</dd>
				</Fragment>
			))}
		</dl>
	);
}

/** The per-sender split (Issue #662), one lighter passage per sender. */
function SenderScopes({ entry }: { entry: PublicDataLifecycleEntry }) {
	if (entry.transfer.senders.length === 0) return null;
	return (
		<div
			className={css({
				marginBlockStart: '4',
				paddingBlockStart: '3',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<p className={cx(fieldLabelClass, css({ margin: '0' }))}>送信者:</p>
			<div className={css({ display: 'grid', gap: '3', marginBlockStart: '3', minWidth: '0' })}>
				{entry.transfer.senders.map((sender) => (
					<div key={sender.sender} className={css({ minWidth: '0' })}>
						<p className={css({ margin: '0' })}>
							<strong className={css({ fontWeight: '600', color: 'text.default' })}>
								<Bilingual ja={sender.label.ja} en={sender.label.en} />
							</strong>
						</p>
						<p className={cx(fieldBodyClass, css({ marginBlockStart: '2' }))}>
							<Bilingual ja={sender.statement.ja} en={sender.statement.en} />
						</p>
					</div>
				))}
			</div>
		</div>
	);
}

/**
 * The /privacy page body: the overview (the one deletion operation and
 * the two-group index) and the full registry inside the `data-notice`
 * disclosure, composed as a reader structure on the page ground,
 * grouped by whether data leaves the deployment.
 *
 * The grouping is derived, not authored: the registry's own send-scope
 * rule (Issue #662) makes `transfer.senders.length > 0` the exact
 * boundary of "something leaves this deployment", so the split can
 * never disagree with the entries it groups.
 */
export function PrivacyRegistry({ entries, deletionRequestChannel }: PrivacyNoticeData) {
	const local = entries.filter((entry) => entry.transfer.senders.length === 0);
	const outbound = entries.filter((entry) => entry.transfer.senders.length > 0);
	return (
		<>
			<PageSection labelledBy="privacy-summary-title" rhythm="body" containerVariant="default">
				{/* `default` has no children slot — the cluster and the
				    blocks below it render as siblings, each at the full
				    reading measure. */}
				<SectionHeading id="privacy-summary-title" eyebrow="最初に" title="要点" />
				{/* The ONE operation face: the deletion request channel. */}
				<Panel variant="surface" padding="6" radius="md" as="section" aria-label="削除について">
					<header className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
						<span className={css({ display: 'inline-flex', color: 'text.muted', flexShrink: '0' })}>
							<MaterialSymbol d={INFO_PATH} size={20} />
						</span>
						<h3
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontWeight: '600',
								fontSize: 'sm',
								color: 'text.default',
							})}
						>
							削除について
						</h3>
					</header>
					<p
						className={css(bodySansSmLoose, {
							margin: '0',
							marginBlockStart: '3',
							color: 'text.default',
						})}
					>
						<Bilingual
							ja={deletionRequestChannel.statement.ja}
							en={deletionRequestChannel.statement.en}
						/>
					</p>
				</Panel>
				{/* The index: full-measure, two balanced chip groups on the ground. */}
				<Grid
					template="12"
					gap={{ base: '6', md: '4' }}
					className={css({ marginBlockStart: '6', minWidth: '0' })}
				>
					<GridItem span={{ base: 12, md: 6 }}>
						<GroupIndexList entries={local} title="このサイトの中で完結するもの" />
					</GridItem>
					<GridItem span={{ base: 12, md: 6 }}>
						<GroupIndexList entries={outbound} title="このサイトの外へ出るもの" />
					</GridItem>
				</Grid>
			</PageSection>
			<details open id="data-notice" className={disclosureClass}>
				{/* `summary` takes phrasing content intermixed with heading
				    content (tests/contract/edge/html-standards), but a heading
				    nested inside a <span> would be invalid HTML — so the
				    Container IS the <summary> and the face classes ride on it,
				    which keeps the real <h2> a direct child instead of a span
				    imitating one with role="heading". */}
				<Container as="summary" variant="default" className={summaryFaceClass}>
					{/* The eyebrow + chevron ride ONE row above the title, the
					    shape every other section header on the page uses.
					    They used to share a row WITH the `<h2>`, so the
					    disclosure's own section title drew at x=519 instead of
					    the page key line (x=240 @1280 / x=16 @390) and the
					    document outline no longer matched the page's left edge
					    — caught by the widened `scripts/layout/audit-check.mjs`
					    coordinate gate (Issue #1657 / #1559). */}
					<span className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
						<span className={css(noteSansSm)}>
							データと保持期間 / <span lang="en">Data and retention</span>
						</span>
						<span
							data-summary-marker=""
							aria-hidden="true"
							className={css({
								display: 'inline-flex',
								marginInlineStart: 'auto',
								color: 'text.muted',
							})}
						>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={20} />
						</span>
					</span>
					<h2
						id="privacy-registry-title"
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontWeight: '700',
							fontSize: { base: 'lg', md: 'xl' },
							lineHeight: '1.4',
							color: 'text.default',
						})}
					>
						保存しているデータとその扱い
					</h2>
				</Container>
				<PageSection labelledBy="privacy-registry-title" rhythm="body" containerVariant="default">
					<GroupSection entries={local} title="このサイトの中で完結するもの" />
					<Divider decorative className={css({ marginBlock: '8' })} />
					<GroupSection entries={outbound} title="このサイトの外へ出るもの" />
				</PageSection>
			</details>
		</>
	);
}

const disclosureClass = css({
	minWidth: '0',
	'&[open] [data-summary-marker]': { transform: 'rotate(90deg)' },
});

/**
 * The face of the `<summary>` that fronts the registry. It rides on the
 * Container that IS the summary, so it carries the disclosure interaction
 * (cursor / marker removal / focus ring) as well as the surface panel the
 * reader sees — one element, one face.
 */
const summaryFaceClass = css({
	display: 'grid',
	gap: '2',
	cursor: 'pointer',
	listStyle: 'none',
	_focusVisible: focusRing,
	'&::-webkit-details-marker': { display: 'none' },
	// A hairline boundary, not a padded card: this disclosure is a
	// section of the page and must read on the page's own key line
	// (x=240 @1280), so the block padding never becomes horizontal
	// inset (Issue #1657 / #1559).
	paddingBlock: spaceRamp4to6,
	borderBlockStart: '1px solid {colors.border.subtle}',
});
