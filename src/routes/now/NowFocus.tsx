import { css, cx } from '../../../styled-system/css';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { metaRows } from '../../home/current/CurrentProjects';
import { SOURCE_LABELS } from '../../home/current/source';
import type { CurrentProjectRecord } from '../../home/current/types';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import { NOW_FOCUS_LIMIT, type NowFocusItem, nowFocusLevelLabel } from './focus';

/**
 * NowFocus — the `/now` "いまの焦点 / In focus" protagonist
 * (Issue #1316 band; promoted to the first view by Issue #1340).
 *
 * The page's job is to say what the owner is focused on NOW, and the
 * enumeration below only proves it exists. This module is the
 * editorial answer: the records the owner marked 主軸 / 並行, with
 * the portfolio cover as evidence where a case study is mapped
 * (`NOW_FOCUS_PORTFOLIO_SLUGS`). A record without evidence keeps its
 * slot as a typographic plate at the SAME 16/9 frame, so the roster
 * never reflows around missing imagery and never borrows an unrelated
 * cover to look complete.
 *
 * `NowFocusGrid` is the wave-3 arrangement — a media roster that IS
 * the page's first view (`NowHero`). The wave-2 reading-row band was
 * removed when the roster moved up; the shared pieces (`FocusMedia`,
 * `FocusFacts`, the plate) are unchanged.
 *
 * Everything here is presentation: the selection rule lives in
 * `./focus.ts`, the records in `home/current`, the covers in
 * `portfolio`. This component only arranges them.
 */
export interface NowFocusProps {
	readonly items: readonly NowFocusItem[];
	/** The loader's base date — the same `today` the enumeration uses. */
	readonly today: string;
}

const FOCUS_MEDIA_RATIO = '16 / 9';

const levelTagClassName = /* @__PURE__ */ css({
	fontFamily: 'sans',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.08em',
	color: 'text.muted',
});

const factsStripClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '2',
	margin: '0',
	marginBlockStart: '5',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
	fontVariantNumeric: 'tabular-nums',
});

const factValueClassName = /* @__PURE__ */ css({
	color: 'text.default',
});

const sourceTagClassName = /* @__PURE__ */ css({
	fontSize: 'xs',
	color: 'text.muted',
	letterSpacing: '0.04em',
});

const linkRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: '6',
	marginBlockStart: '5',
});

const mediaLinkClassName = /* @__PURE__ */ css({
	display: 'block',
	textDecoration: 'none',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '4px',
		borderRadius: '6px',
	},
});

/**
 * The typographic plate — the media column's honest empty state.
 * Same 16/9 frame as a cover, so the grid never shifts; the plate
 * carries the project's own name at display scale instead of
 * pretending to be a screenshot.
 */
const plateClassName = /* @__PURE__ */ css({
	aspectRatio: FOCUS_MEDIA_RATIO,
	width: '100%',
	display: 'grid',
	placeItems: 'center',
	backgroundColor: 'bg.subtle',
	border: '1px solid {colors.border.subtle}',
	borderRadius: '6px',
	padding: '6',
	textAlign: 'center',
});

const plateNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	color: 'text.muted',
	lineHeight: '1.2',
	letterSpacing: '-0.01em',
});

const plateNoteClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/* Round-9 review (Issue #1266): on the RICH plate (the lead focus
   record's media slot) a record without a public image stops being
   an empty frame — 進行段階 (the owner-declared focus level) and
   取り組みの要点 (`statusJa`) become the plate's content, so the
   absence of imagery reads as a typographic exhibit, not a hole. */
const plateStageClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.1em',
	color: 'text.muted',
});

const plateStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
	textWrap: 'pretty',
});

/**
 * The compressed fact strip: the same measured rows the ledger
 * renders, folded to one line — `label value（source）` pieces
 * separated by a hairline dot. A record with no measured facts
 * renders no strip at all.
 */
export function FocusFacts({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const rows = metaRows(record, today);
	if (rows.length === 0) return null;
	return (
		<p data-testid="now-focus-facts" className={factsStripClassName}>
			{rows.map((row, index) => (
				<span key={row.label} style={{ display: 'contents' }}>
					{index > 0 ? <span aria-hidden="true">·</span> : null}
					<span>{row.label}</span>
					<span className={factValueClassName}>{row.value}</span>
					<span className={sourceTagClassName}>{SOURCE_LABELS[row.source]}</span>
				</span>
			))}
		</p>
	);
}

export function FocusMedia({
	item,
	eager,
	rich = false,
}: {
	item: NowFocusItem;
	eager: boolean;
	/**
	 * `rich` renders the no-cover plate as a typographic exhibit —
	 * stage label + name + the work's essence — for the slots large
	 * enough to carry it (the lead focus record). Compact cards keep
	 * the quiet name-only plate; their stage and essence already
	 * print in the card body beneath it.
	 */
	rich?: boolean;
}) {
	const { record, cover } = item;
	if (cover?.media) {
		return (
			<a
				href={`/portfolio/${cover.slug}`}
				className={mediaLinkClassName}
				data-testid="now-focus-cover-link"
			>
				<PortfolioMediaFigure
					media={cover.media}
					loading={eager ? 'eager' : 'lazy'}
					frameAspectRatio={FOCUS_MEDIA_RATIO}
				/>
			</a>
		);
	}
	const levelLabel = nowFocusLevelLabel(record);
	return (
		<div className={plateClassName} data-testid="now-focus-plate">
			{rich ? (
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '3',
						maxWidth: '36rem',
						textAlign: 'center',
					})}
				>
					{levelLabel ? <p className={plateStageClassName}>{`STAGE — ${levelLabel}`}</p> : null}
					<p className={plateNameClassName}>{record.name}</p>
					<p className={plateStatusClassName}>{record.statusJa}</p>
					<p className={plateNoteClassName}>No cover published</p>
				</div>
			) : (
				<div>
					<p className={plateNameClassName}>{record.name}</p>
					<p className={plateNoteClassName}>No cover published</p>
				</div>
			)}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* NowFocusGrid — the hero roster (Issue #1340)                               */
/* -------------------------------------------------------------------------- */

/**
 * The `/now` first-view protagonist: the focus selection as a media
 * roster — cover (or honest plate) on top, name at card scale, the
 * compressed fact strip and the record's own links below. Same
 * records, same evidence rules and the same `now-focus-*` hooks as
 * the feature band; only the arrangement changes, from reading rows
 * to a shelf the first view can be recognised by.
 */
const cardClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '4',
	minWidth: '0',
});

const cardNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.25',
	letterSpacing: '-0.01em',
});

const cardStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
	textWrap: 'pretty',
});

/* -------------------------------------------------------------------------- */
/* FocusVitals — the featured record's measured facts as an instrument       */
/* ledger (round-3 review, Issue #1266): the same `metaRows` the compact     */
/* strip folds to one line, here laid out as labelled readouts so 「何が     */
/* どれだけ最近動いたか」 reads at a glance beside the main activity.        */
/* -------------------------------------------------------------------------- */

const vitalsClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '5',
	padding: '4',
	backgroundColor: 'note.stock',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
});

const vitalsEyebrowClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.1em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const vitalsRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	flexWrap: 'wrap',
	paddingBlock: '1',
});

const vitalsLabelClassName = /* @__PURE__ */ css({
	flexShrink: '0',
	minWidth: '5.5rem',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	color: 'text.muted',
});

const vitalsValueClassName = /* @__PURE__ */ css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	lineHeight: '1.5',
	color: 'text.default',
	fontVariantNumeric: 'tabular-nums',
	textWrap: 'pretty',
});

export function FocusVitals({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const rows = metaRows(record, today);
	if (rows.length === 0) return null;
	return (
		<div data-testid="now-focus-facts" className={vitalsClassName}>
			<p className={vitalsEyebrowClassName}>観測値 — measured</p>
			<dl className={css({ margin: '0', display: 'flex', flexDirection: 'column' })}>
				{rows.map((row) => (
					<div key={row.label} className={vitalsRowClassName}>
						<dt className={vitalsLabelClassName}>{row.label}</dt>
						<dd
							className={css({
								margin: '0',
								display: 'flex',
								alignItems: 'baseline',
								gap: '2',
								flexWrap: 'wrap',
							})}
						>
							<span className={vitalsValueClassName}>{row.value}</span>
							<span className={sourceTagClassName}>{SOURCE_LABELS[row.source]}</span>
						</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* FocusFeature — the ONE main activity (round-3 review): the first focus    */
/* record at plate scale beside its vitals ledger, so 「いま何が動いているか」 */
/* is answered inside the first view. The remaining focus records keep the   */
/* compact card below as the comparison set.                                */
/* -------------------------------------------------------------------------- */

const featureNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.2',
	letterSpacing: '-0.01em',
	textWrap: 'balance',
});

function FocusFeature({ item, today }: { item: NowFocusItem; today: string }) {
	const { record, cover } = item;
	const levelLabel = nowFocusLevelLabel(record);
	return (
		<li
			data-testid="now-focus-item"
			data-project-id={record.id}
			className={cx(
				cardClassName,
				css({
					// The featured record spans the roster's full measure;
					// the compact cards share the tracks below it.
					gridColumn: '1 / -1',
				}),
			)}
		>
			<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
				<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
					{/* Round-9 review (Issue #1266): `rich` — a record
					    without a public image gets the typographic
					    plate (stage + essence), not an empty frame. */}
					<FocusMedia item={item} eager rich />
				</GridItem>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
					<Stack gap="3" className={css({ minWidth: '0' })}>
						<div>
							{levelLabel ? (
								<span data-testid="now-focus-level" className={levelTagClassName}>
									{levelLabel}
								</span>
							) : null}
							<h3 className={featureNameClassName}>{record.name}</h3>
						</div>
						{/* The essence prints ONCE: inside the rich
						    plate when there is no cover, here when a
						    cover figure carries the media slot. */}
						{cover?.media ? (
							<p lang="ja" className={cardStatusClassName}>
								{record.statusJa}
							</p>
						) : null}
						<FocusVitals record={record} today={today} />
						<div className={linkRowClassName}>
							{record.link ? (
								<TextLink href={record.link.href} variant="standalone">
									<span>{record.link.label}</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</TextLink>
							) : null}
							{cover ? (
								<TextLink href={`/portfolio/${cover.slug}`} variant="standalone">
									<span>case study を読む</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</TextLink>
							) : null}
						</div>
					</Stack>
				</GridItem>
			</Grid>
		</li>
	);
}

function FocusCard({
	item,
	today,
	index,
}: {
	item: NowFocusItem;
	today: string;
	index: number;
}) {
	const { record, cover } = item;
	const levelLabel = nowFocusLevelLabel(record);
	return (
		<li data-testid="now-focus-item" data-project-id={record.id} className={cardClassName}>
			<FocusMedia item={item} eager={index === 0} />
			<Stack gap="3" className={css({ minWidth: '0' })}>
				<div>
					{levelLabel ? (
						<span data-testid="now-focus-level" className={levelTagClassName}>
							{levelLabel}
						</span>
					) : null}
					<h3 className={cardNameClassName}>{record.name}</h3>
				</div>
				<p lang="ja" className={cardStatusClassName}>
					{record.statusJa}
				</p>
				<FocusFacts record={record} today={today} />
				<div className={linkRowClassName}>
					{record.link ? (
						<TextLink href={record.link.href} variant="standalone">
							<span>{record.link.label}</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</TextLink>
					) : null}
					{cover ? (
						<TextLink href={`/portfolio/${cover.slug}`} variant="standalone">
							<span>case study を読む</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</TextLink>
					) : null}
				</div>
			</Stack>
		</li>
	);
}

export function NowFocusGrid({ items, today }: NowFocusProps) {
	if (items.length === 0) return null;
	const [main, ...rest] = items.slice(0, NOW_FOCUS_LIMIT);
	// Round-9 review (Issue #1266): a SINGLE secondary record used to
	// land alone in one third of the roster's tracks — 「AI coding
	// agent」 read as an orphan in wide whitespace. When the
	// comparison set is one record, it takes the feature composition
	// (full measure, plate-scale media or rich typographic plate)
	// so it reads as the second focus it is, not a leftover card.
	const lone = rest.length === 1 ? rest[0] : null;
	const cards = lone ? [] : rest;
	return (
		<Grid
			as="ul"
			columns={3}
			gap="6"
			data-testid="now-focus-grid"
			className={cx(listResetClassName, css({ margin: '0', padding: '0' }))}
		>
			{/* Round-3 review (Issue #1266): the FIRST focus record is
			    the page's main activity — one large plate beside its
			    vitals ledger (更新日 / 直近活動量 at a glance). The
			    remaining records keep the compact card as the
			    comparison set underneath. */}
			{main ? <FocusFeature key={main.record.id} item={main} today={today} /> : null}
			{lone ? <FocusFeature key={lone.record.id} item={lone} today={today} /> : null}
			{cards.map((item, index) => (
				<FocusCard key={item.record.id} item={item} today={today} index={index + 1} />
			))}
			{/* C-8 — the rendered set is bounded by the focus limit. */}
		</Grid>
	);
}
