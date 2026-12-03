import { css, cx } from '../../../styled-system/css';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import { PerforationRails } from '../../editorial/screening';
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

/* Issue #1266 design-expansion round 2 (g04 review) — the fact
   strip becomes a spec sheet: one labelled row per measured fact
   (`label — value (source)`) instead of a single wrapping line of
   dot-separated fragments. Two focus cards now line their 開始 /
   最終更新 / 直近 rows up vertically, so the roster reads as a
   comparison rather than two captions (the same instinct the
   review asked of proposal L's focus board). */
const factsListClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	margin: '0',
	marginBlockStart: '5',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	fontVariantNumeric: 'tabular-nums',
});

const factRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	minWidth: '0',
});

const factLabelClassName = /* @__PURE__ */ css({
	flexShrink: '0',
	minWidth: '4.5rem',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const factValueClassName = /* @__PURE__ */ css({
	margin: '0',
	color: 'text.default',
	overflowWrap: 'anywhere',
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
	// `auto` top margin pins the link row to the card's foot so two
	// focus cards' CTAs land on the same baseline however tall their
	// fact sheets run; the `2` padding keeps the 20 px minimum beat
	// the old fixed margin gave (the Stack's own gap adds on top).
	marginBlockStart: 'auto',
	paddingBlockStart: '2',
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

/**
 * The measured facts as a spec sheet: the same rows the ledger
 * renders, one per line with a fixed label column, so two focus
 * cards align fact-for-fact when scanned side by side. A record
 * with no measured facts renders no sheet at all.
 */
export function FocusFacts({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const rows = metaRows(record, today);
	if (rows.length === 0) return null;
	return (
		<dl data-testid="now-focus-facts" className={factsListClassName}>
			{rows.map((row) => (
				<div key={row.label} className={factRowClassName}>
					<dt className={factLabelClassName}>{row.label}</dt>
					<dd className={factValueClassName}>
						{row.value} <span className={sourceTagClassName}>{SOURCE_LABELS[row.source]}</span>
					</dd>
				</div>
			))}
		</dl>
	);
}

export function FocusMedia({ item, eager }: { item: NowFocusItem; eager: boolean }) {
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
	return (
		<div className={plateClassName} data-testid="now-focus-plate">
			<div>
				<p className={plateNameClassName}>{record.name}</p>
				<p className={plateNoteClassName}>No cover published</p>
			</div>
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
			{/* Each programme entry is a strip of film: the cover (or
			    the honest plate) runs through sprocket rails (Issue
			    #1266 design expansion). */}
			<PerforationRails>
				<FocusMedia item={item} eager={index === 0} />
			</PerforationRails>
			{/* `flex: 1` lets the column absorb the stretched card
			    height so the link row's auto margin has free space
			    to distribute — the CTA baseline then matches across
			    cards (Issue #1266 round 2). */}
			<Stack gap="3" className={css({ minWidth: '0', flex: '1 1 auto' })}>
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
	return (
		<Grid
			as="ul"
			columns={3}
			gap="6"
			data-testid="now-focus-grid"
			className={cx(listResetClassName, css({ margin: '0', padding: '0' }))}
		>
			{items.slice(0, NOW_FOCUS_LIMIT).map((item, index) => (
				<FocusCard key={item.record.id} item={item} today={today} index={index} />
			))}
			{/* C-8 — the rendered set is bounded by the focus limit. */}
		</Grid>
	);
}
