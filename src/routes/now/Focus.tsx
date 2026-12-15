import { css, cx } from '../../../styled-system/css';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { noteMonoSm } from '../../editorial/primitives/type/shared-styles.ts';
import { metaRows } from '../../home/now/CurrentProjects.tsx';
import {
	SOURCE_LABELS,
	WEIGHT_LEVEL_LABELS,
	WEIGHT_LEVEL_ORDER,
} from '../../home/now/data/source.ts';
import type { CurrentProjectRecord } from '../../home/now/data/types.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import { NOW_FOCUS_LIMIT, type NowFocusItem, nowFocusLevelLabel } from './focus.ts';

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
	marginBlockStart: '2',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
	fontVariantNumeric: 'tabular-nums',
});

const factItemClassName = /* @__PURE__ */ css({
	display: 'inline-flex',
	flexWrap: { base: 'wrap', sm: 'nowrap' },
	alignItems: 'baseline',
	gap: '1',
	whiteSpace: { base: 'normal', sm: 'nowrap' },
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
	gap: '5',
	marginBlockStart: '2',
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
 * The typographic slip — rendered only when a coverless record also
 * carries no stage facts. Uses `note.stock` paper and hugs its
 * content rather than painting an empty grey 16/9 placeholder box.
 */
const plateClassName = /* @__PURE__ */ css({
	width: '100%',
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'center',
	gap: '2',
	backgroundColor: 'note.stock',
	border: '1px solid {colors.border.subtle}',
	borderRadius: 'sm',
	padding: '4',
	textAlign: 'left',
});

const plateNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.25',
	letterSpacing: '-0.01em',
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
				<span key={row.label} className={factItemClassName}>
					{index > 0 ? (
						<span aria-hidden="true" className={css({ marginInlineEnd: '1' })}>
							·
						</span>
					) : null}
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
	today,
}: {
	item: NowFocusItem;
	eager: boolean;
	/**
	 * `rich` renders the no-cover slot as an exhibit for the slots
	 * large enough to carry it (the lead focus record): the stage
	 * figure when the record has facts to draw, else the
	 * typographic plate. Compact cards keep the quiet name-only
	 * plate; their stage and essence already print in the card body
	 * beneath it.
	 */
	rich?: boolean;
	/** The loader's base date — needed to draw the stage figure's rail. */
	today?: string;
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
	// Round-17 review (Issue #1266, g04): the rich no-cover slot is a
	// FIGURE, not a grey text plate — the stage gauge + observed rail
	// draw what the record actually carries. Only a record with no
	// level and no observed date falls back to the typographic plate.
	if (rich && today && hasStageFacts(record)) {
		return <FocusStageFigure record={record} today={today} />;
	}
	const levelLabel = nowFocusLevelLabel(record);
	return (
		<div className={plateClassName} data-testid="now-focus-plate">
			{levelLabel ? <p className={plateStageClassName}>{`STAGE — ${levelLabel}`}</p> : null}
			<p className={plateNameClassName}>{record.name}</p>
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
/* FocusStageFigure — the no-cover record's structured diagram                */
/* (round-17 review, Issue #1266, g04): a record without a published cover   */
/* used to stop at a grey text plate — the second focus read as an empty     */
/* box with a sentence in it. The figure slot now carries a STAGE GAUGE      */
/* (the owner's four weight levels as a four-position instrument, the       */
/* record's own level marked) plus an OBSERVED rail (latest fact          */
/* observation → today), so 「いま何を作っているか」 is drawn, not typed.      */
/* Every mark is a real record fact — the gauge positions are the fixed      */
/* WEIGHT_LEVEL_ORDER and the rail dates are the facts' own observedOn —     */
/* so the diagram can never claim a stage or a measurement the record        */
/* does not carry. A record with neither a level nor an observed date        */
/* keeps the typographic plate.                                              */
/* -------------------------------------------------------------------------- */

const figureClassName = /* @__PURE__ */ css({
	margin: '0',
	width: '100%',
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'space-between',
	gap: '3',
	backgroundColor: 'note.stock',
	border: '1px solid {colors.border.subtle}',
	borderRadius: 'sm',
	padding: '4',
	minWidth: '0',
});

/* `plateStageClassName` already carries `margin: '0'` — reused as-is
   so the figure's eyebrow matches the plate it replaces. */
const figureEyebrowClassName = plateStageClassName;

const gaugeClassName = /* @__PURE__ */ css({
	display: 'grid',
	gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
	gap: '2',
});

const gaugeCellClassName = /* @__PURE__ */ css({
	paddingBlock: '2',
	paddingInline: '1',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	textAlign: 'center',
});

const gaugeLabelClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '400',
	lineHeight: '1.4',
	color: 'text.muted',
});

const gaugeCellActiveClassName = /* @__PURE__ */ css({
	borderColor: 'border.strong',
	backgroundColor: 'bg.surface',
});

const gaugeLabelActiveClassName = /* @__PURE__ */ css({
	fontWeight: '700',
	color: 'text.default',
});

const railClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	color: 'text.muted',
});

/** The newest `observedOn` any of the record's facts carries, or null. */
function latestObservedOn(record: CurrentProjectRecord): string | null {
	const stamps = [
		record.startedOn?.observedOn,
		record.updatedOn?.observedOn,
		record.weight?.level?.observedOn,
		record.weight?.activity?.observedOn,
	].filter((value): value is string => typeof value === 'string');
	if (stamps.length === 0) return null;
	return stamps.reduce((latest, value) => (value > latest ? value : latest));
}

/** Whether the record carries anything the stage figure can draw. */
function hasStageFacts(record: CurrentProjectRecord): boolean {
	return record.weight?.level !== undefined || latestObservedOn(record) !== null;
}

function FocusStageFigure({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const level = record.weight?.level?.value;
	const observedOn = latestObservedOn(record);
	return (
		<figure data-testid="now-focus-figure" className={figureClassName}>
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
				<p className={figureEyebrowClassName}>STAGE GAUGE — 進行段階 / weight</p>
				{level ? (
					<div className={gaugeClassName}>
						{WEIGHT_LEVEL_ORDER.map((candidate) => {
							const active = candidate === level;
							return (
								<div
									key={candidate}
									className={cx(gaugeCellClassName, active ? gaugeCellActiveClassName : undefined)}
								>
									<p
										className={cx(
											gaugeLabelClassName,
											active ? gaugeLabelActiveClassName : undefined,
										)}
									>
										{active ? '● ' : ''}
										{WEIGHT_LEVEL_LABELS[candidate]}
									</p>
								</div>
							);
						})}
					</div>
				) : null}
				{observedOn ? (
					<p className={railClassName}>
						OBSERVED {observedOn} → TODAY {today}
					</p>
				) : null}
			</div>
		</figure>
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
			<Grid template="12" gap="4" columnGap={{ base: '4', lg: '6' }}>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
					<FocusMedia item={item} eager rich today={today} />
				</GridItem>
				<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
					<Stack gap="2" className={css({ minWidth: '0' })}>
						<div>
							{levelLabel ? (
								<span data-testid="now-focus-level" className={levelTagClassName}>
									{levelLabel}
								</span>
							) : null}
							<h3 className={featureNameClassName}>{record.name}</h3>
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
									<span>作品ページを見る</span>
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
							<span>作品ページを見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</TextLink>
					) : null}
				</div>
			</Stack>
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* FocusStageIndex — 進行段階 beside いまの焦点 (round-18 review, Issue       */
/* #1266, g04): the stage/progress figure used to live only INSIDE the       */
/* lead card's media slot, so 「いまの焦点」 and the records' 進行段階 read   */
/* as two separated objects. The strip prints every focus record's weight    */
/* level as a four-position gauge DIRECTLY under the focus heading — the    */
/* opening unit is now heading → stage rail → roster, in one sightline.      */
/* -------------------------------------------------------------------------- */

const stageIndexClassName = /* @__PURE__ */ css({
	margin: '0',
	padding: '0',
	listStyle: 'none',
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	marginBlockStart: '3',
});

const stageRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	flexWrap: 'wrap',
	minWidth: '0',
});

const stageNameClassName = /* @__PURE__ */ css({
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	lineHeight: '1.6',
	color: 'text.default',
});

const stageTagClassName = /* @__PURE__ */ css({
	display: 'inline-flex',
	alignItems: 'center',
	paddingBlock: '0',
	paddingInline: '2',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: '2px',
	backgroundColor: 'note.stock',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	lineHeight: '1.5',
	letterSpacing: '0.04em',
	color: 'text.muted',
	whiteSpace: 'nowrap',
});

const stageTagPrimaryClassName = /* @__PURE__ */ css({
	borderColor: 'note.flag.reference',
	color: 'note.flag.reference',
	backgroundColor: 'note.paper',
});

const stageMetaClassName = /* @__PURE__ */ css({
	...noteMonoSm,
	letterSpacing: '0.04em',
	whiteSpace: 'nowrap',
});

/**
 * The compact stage rail under 「いまの焦点」: one row per focus
 * record — an explicit text weight tag (`主軸` / `並行` / etc.),
 * project name, and latest observed update date. Every mark is a
 * real record fact, with explicit Japanese text tags instead of
 * ambiguous dot glyphs.
 */
export function FocusStageIndex({ items }: NowFocusProps) {
	if (items.length === 0) return null;
	return (
		<ul className={stageIndexClassName} data-testid="now-focus-stage-index">
			{items.map(({ record }) => {
				const level = record.weight?.level?.value;
				const updatedOn = record.updatedOn?.value;
				return (
					<li key={record.id} className={stageRowClassName}>
						<span
							className={cx(
								stageTagClassName,
								level === 'primary' ? stageTagPrimaryClassName : undefined,
							)}
						>
							{level ? WEIGHT_LEVEL_LABELS[level] : '—'}
						</span>
						<span className={stageNameClassName}>{record.name}</span>
						{updatedOn ? <span className={stageMetaClassName}>{`更新 ${updatedOn}`}</span> : null}
					</li>
				);
			})}
		</ul>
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
