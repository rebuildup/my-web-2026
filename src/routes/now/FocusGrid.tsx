import { css, cx } from '../../../styled-system/css';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { metaRows } from '../../home/now/CurrentProjects.tsx';
import { SOURCE_LABELS } from '../../home/now/data/source.ts';
import type { CurrentProjectRecord } from '../../home/now/data/types.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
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

const darkLevelTagClassName = /* @__PURE__ */ css({
	fontFamily: 'sans',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.08em',
	color: '#c5b6ff',
});

const darkFactLabelClassName = /* @__PURE__ */ css({
	flexShrink: '0',
	minWidth: '4.5rem',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: '#c4bad8',
});

const darkFactValueClassName = /* @__PURE__ */ css({
	margin: '0',
	color: '#f4f1fb',
	overflowWrap: 'anywhere',
});

const darkSourceTagClassName = /* @__PURE__ */ css({
	fontSize: 'xs',
	color: '#c4bad8',
	letterSpacing: '0.04em',
});

const darkProtagonistNameClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '1',
	fontFamily: 'heading',
	fontSize: { base: '2xl', lg: '3xl' },
	fontWeight: '700',
	color: '#ffffff',
	lineHeight: '1.2',
	letterSpacing: '-0.01em',
});

const darkLeadStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.7',
	color: '#e4dff0',
	textWrap: 'pretty',
});

/**
 * The measured facts as a spec sheet: the same rows the ledger
 * renders, one per line with a fixed label column, so two focus
 * cards align fact-for-fact when scanned side by side. A record
 * with no measured facts renders no sheet at all.
 */
export function FocusFacts({
	record,
	today,
	surface = 'light',
}: {
	record: CurrentProjectRecord;
	today: string;
	surface?: 'light' | 'dark';
}) {
	const rows = metaRows(record, today);
	if (rows.length === 0) return null;
	const isDark = surface === 'dark';
	return (
		<dl
			data-testid="now-focus-facts"
			className={cx(factsListClassName, isDark ? css({ marginBlockStart: '0' }) : undefined)}
		>
			{rows.map((row) => (
				<div key={row.label} className={factRowClassName}>
					<dt className={isDark ? darkFactLabelClassName : factLabelClassName}>{row.label}</dt>
					<dd className={isDark ? darkFactValueClassName : factValueClassName}>
						{row.value}{' '}
						<span className={isDark ? darkSourceTagClassName : sourceTagClassName}>
							{SOURCE_LABELS[row.source]}
						</span>
					</dd>
				</div>
			))}
		</dl>
	);
}

export function FocusMedia({ item, eager }: { item: NowFocusItem; eager: boolean }) {
	const { cover } = item;
	if (!cover?.media) return null;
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

/* -------------------------------------------------------------------------- */
/* NowFocusGrid — the hero roster (Issue #1340; weight-led Issue #1266 r7)    */
/* -------------------------------------------------------------------------- */

/* Issue #1266 round-7 (g04) — the roster is protagonist-first:
   主軸 records render as full-width feature rows (media beside the
   name, current work and facts in one sightline), while 並行
   records drop to a compact support ledger below. The area
   difference IS the weight declaration — the same rule the
   enumeration's `weightBands` applies, now carried by scale. */
const leadCardClassName = /* @__PURE__ */ css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
	gap: '6',
	alignItems: 'stretch',
	minWidth: '0',
});

const leadNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: { base: '2xl', lg: '3xl' },
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.2',
	letterSpacing: '-0.01em',
});

const leadStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.7',
	color: 'text.default',
	textWrap: 'pretty',
});

const supportListClassName = /* @__PURE__ */ css({
	margin: '0',
	padding: '0',
	listStyle: 'none',
	display: 'flex',
	flexDirection: 'column',
});

const supportRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	alignItems: 'flex-start',
	gap: '4',
	minWidth: '0',
	paddingBlock: '4',
	borderBlockStartWidth: '1px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.subtle',
});

const supportThumbClassName = /* @__PURE__ */ css({
	flexShrink: '0',
	width: { base: '6rem', sm: '8rem' },
	minWidth: '0',
});

const supportNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.3',
});

const supportStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
	textWrap: 'pretty',
});

function isPrimaryFocus(item: NowFocusItem): boolean {
	return item.record.weight?.level?.value === 'primary';
}

/**
 * The 主軸 feature row: cover (or honest plate) at frame scale on
 * the left, and on the right the level tag, the work's name at
 * display-adjacent size, the current-work sentence and the fact
 * sheet — name and 取り組み in the same sightline, as the review
 * asked.
 */
function FocusLeadCard({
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
	const hasMedia = Boolean(cover?.media);
	return (
		<li
			data-testid="now-focus-item"
			data-project-id={record.id}
			data-focus-weight="lead"
			className={hasMedia ? leadCardClassName : css({ display: 'block', minWidth: '0' })}
		>
			{hasMedia ? <FocusMedia item={item} eager={index === 0} /> : null}
			<Stack gap="3" className={css({ minWidth: '0', alignSelf: 'center' })}>
				<div>
					{levelLabel ? (
						<span data-testid="now-focus-level" className={levelTagClassName}>
							{levelLabel}
						</span>
					) : null}
					<h3 className={leadNameClassName}>{record.name}</h3>
				</div>
				<p lang="ja" className={leadStatusClassName}>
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
					{item.cover ? (
						<TextLink href={`/portfolio/${item.cover.slug}`} variant="standalone">
							<span>作品ページを見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</TextLink>
					) : null}
				</div>
			</Stack>
		</li>
	);
}

/**
 * The 並行 support row: a small cover thumb (or compact plate)
 * beside the name, the current-work sentence and the record's own
 * links — dense enough that several supporting projects still read
 * as one list under the lead rows.
 */
function FocusSupportRow({ item, index }: { item: NowFocusItem; index: number }) {
	const { record, cover } = item;
	const levelLabel = nowFocusLevelLabel(record);
	return (
		<li
			data-testid="now-focus-item"
			data-project-id={record.id}
			data-focus-weight="support"
			className={supportRowClassName}
		>
			{cover?.media ? (
				<div className={supportThumbClassName}>
					<a
						href={`/portfolio/${cover.slug}`}
						className={mediaLinkClassName}
						data-testid="now-focus-cover-link"
					>
						<PortfolioMediaFigure
							media={cover.media}
							loading={index === 0 ? 'eager' : 'lazy'}
							frameAspectRatio="4 / 3"
						/>
					</a>
				</div>
			) : null}
			<Stack gap="2" className={css({ minWidth: '0', flex: '1 1 auto' })}>
				<div>
					{levelLabel ? (
						<span data-testid="now-focus-level" className={levelTagClassName}>
							{levelLabel}
						</span>
					) : null}
					<h3 className={supportNameClassName}>{record.name}</h3>
				</div>
				<p lang="ja" className={supportStatusClassName}>
					{record.statusJa}
				</p>
				{record.link || cover ? (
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
				) : null}
			</Stack>
		</li>
	);
}

/**
 * NowProtagonist — the `/now` hero's single scene (Issue #1266
 * round-22, g04; cinema re-seat round-25, g04).
 *
 * The round-22 review asked for the page's strongest single scene:
 * the 主軸 project's 概要 (current-work sentence), 進捗 (the measured
 * fact sheet) and 詳細への導線 (record + case-study links). The
 * round-25 review then read the round-22 seating — a 7/5 media-info
 * split inside a 7-track card — as "the protagonist screen is small
 * and the narrow column stacks description and numbers", so the
 * first thing entering the eye was information volume, not the work.
 * The scene is now re-seated as a cinema frame: the cover (or the
 * honest plate) spans the FULL hero measure at 21/9, and the name /
 * sentence / links gather on the left under it while the fact sheet
 * takes the right — the screen is the protagonist, the facts are its
 * caption. The remaining focus records are not repeated here: they
 * stay in the named enumeration below, the complete record.
 */
/* Issue #1266 round-25 (g04) — the protagonist's frame is a
   CINEMA frame, not a card thumbnail: 21/9 across the full hero
   measure, so the work's screen is the largest single surface in
   the first view. `object-position: top` keeps the cover's title
   band inside the crop (same rule the portfolio posters use). */
const protagonistSceneClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '5',
	minWidth: '0',
});

const protagonistInfoClassName = /* @__PURE__ */ css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 3fr) minmax(0, 2fr)' },
	gap: '6',
	alignItems: 'start',
	minWidth: '0',
});

const protagonistNameClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'heading',
	fontSize: { base: '2xl', lg: '3xl' },
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.2',
	letterSpacing: '-0.01em',
});

/**
 * The protagonist's media at cinema scale (Issue #1266 round-25,
 * g04): the cover — or the honest typographic plate at the SAME
 * 21/9 frame — spans the full hero measure, so the work itself is
 * what the first view is about and the name / facts / links below
 * read as its caption block, not as a rival column of small text.
 */
function ProtagonistMedia({ item }: { item: NowFocusItem }) {
	const { cover } = item;
	if (!cover?.media) return null;
	return (
		<a
			href={`/portfolio/${cover.slug}`}
			className={mediaLinkClassName}
			data-testid="now-focus-cover-link"
		>
			<div
				className={css({
					borderRadius: 'sm',
					overflow: 'hidden',
					backgroundColor: '#0e0b16',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'rgba(223, 214, 255, 0.16)',
					'& figure': {
						gap: '0',
					},
					'& img': {
						maxHeight: { base: '220px', lg: '260px' },
						objectFit: 'cover',
						borderColor: 'transparent',
						borderRadius: '0',
					},
					'& figcaption': {
						backgroundColor: '#1e192d',
						color: '#e4dff0',
						paddingBlock: '2',
						paddingInline: '3',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'rgba(223, 214, 255, 0.14)',
						fontSize: 'xs',
						lineHeight: '1.5',
					},
				})}
			>
				<PortfolioMediaFigure
					media={cover.media}
					loading="eager"
					frameAspectRatio="16 / 9"
					frameObjectPosition="top"
				/>
			</div>
		</a>
	);
}

const protagonistPlateClassName = /* @__PURE__ */ css({
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
	padding: { base: '4', lg: '6' },
	minWidth: '0',
});

const protagonistDarkPlateClassName = /* @__PURE__ */ css({
	backgroundColor: '#211b33',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'rgba(223, 214, 255, 0.2)',
	borderRadius: 'md',
	padding: { base: '4', lg: '6' },
	minWidth: '0',
});

const darkProtagonistLinkClassName = /* @__PURE__ */ css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	color: '#dfd6ff',
	textDecoration: 'underline',
	textUnderlineOffset: '0.2em',
	_hover: { color: '#ffffff' },
});

export function NowProtagonist({
	item,
	today,
	surface = 'light',
}: {
	item: NowFocusItem;
	today: string;
	surface?: 'light' | 'dark';
}) {
	const { record } = item;
	const levelLabel = nowFocusLevelLabel(record);
	const isDark = surface === 'dark';
	return (
		<div
			className={isDark ? protagonistDarkPlateClassName : protagonistPlateClassName}
			data-testid="now-protagonist"
		>
			<div
				data-testid="now-focus-item"
				data-project-id={record.id}
				data-focus-weight="lead"
				className={protagonistSceneClassName}
			>
				<ProtagonistMedia item={item} />
				<div
					className={
						isDark
							? css({
									display: 'flex',
									flexDirection: 'column',
									gap: '4',
									minWidth: '0',
								})
							: protagonistInfoClassName
					}
				>
					<div className={css({ minWidth: '0' })}>
						{levelLabel ? (
							<span
								data-testid="now-focus-level"
								className={isDark ? darkLevelTagClassName : levelTagClassName}
							>
								{levelLabel}
							</span>
						) : null}
						<h3 className={isDark ? darkProtagonistNameClassName : protagonistNameClassName}>
							{record.name}
						</h3>
						<p lang="ja" className={isDark ? darkLeadStatusClassName : leadStatusClassName}>
							{record.statusJa}
						</p>
					</div>
					<FocusFacts record={record} today={today} surface={surface} />
					<div className={linkRowClassName}>
						{record.link ? (
							isDark ? (
								<a href={record.link.href} className={darkProtagonistLinkClassName}>
									<span>{record.link.label}</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</a>
							) : (
								<TextLink href={record.link.href} variant="standalone">
									<span>{record.link.label}</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</TextLink>
							)
						) : null}
						{item.cover ? (
							isDark ? (
								<a href={`/portfolio/${item.cover.slug}`} className={darkProtagonistLinkClassName}>
									<span>作品ページを見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</a>
							) : (
								<TextLink href={`/portfolio/${item.cover.slug}`} variant="standalone">
									<span>作品ページを見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</TextLink>
							)
						) : null}
					</div>
				</div>
			</div>
		</div>
	);
}

export function NowFocusGrid({ items, today }: NowFocusProps) {
	const shown = items.slice(0, NOW_FOCUS_LIMIT);
	if (shown.length === 0) return null;
	/* 主軸 leads; when no record declares 主軸 the first in-focus
	   record still takes the lead row so the roster always has a
	   protagonist (並行-only selections degrade to one lead + the
	   rest as support). */
	const declaredLeads = shown.filter(isPrimaryFocus);
	const leadItems = declaredLeads.length > 0 ? declaredLeads : shown.slice(0, 1);
	const leadIds = new Set(leadItems.map((item) => item.record.id));
	const supportItems = shown.filter((item) => !leadIds.has(item.record.id));
	return (
		<div
			data-testid="now-focus-grid"
			className={css({ display: 'flex', flexDirection: 'column', gap: '10', minWidth: '0' })}
		>
			<Stack as="ul" gap="6" className={cx(listResetClassName, css({ margin: '0', padding: '0' }))}>
				{leadItems.map((item, index) => (
					<FocusLeadCard key={item.record.id} item={item} today={today} index={index} />
				))}
			</Stack>
			{supportItems.length > 0 ? (
				<ul className={supportListClassName}>
					{supportItems.map((item, index) => (
						<FocusSupportRow key={item.record.id} item={item} index={index} />
					))}
				</ul>
			) : null}
			{/* C-8 — the rendered set is bounded by the focus limit. */}
		</div>
	);
}
