import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	eyebrowMonoXs,
	noteSansSm,
	rowWrapGap3,
	sizeTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { GITHUB_PROJECT_ID_PREFIX } from '../../home/feed/live/state.ts';
import { currentProjectsSummary } from '../../home/now/CurrentProjects.tsx';
import {
	daysBetween,
	formatCount,
	formatDuration,
	formatRelativeDay,
	parseIsoDate,
} from '../../home/now/data/derive.ts';
import { SOURCE_LABELS, selectPublishedProjects } from '../../home/now/data/source.ts';
import { WEIGHT_LEVEL_LABELS } from '../../home/now/data/source.ts';
import type { CurrentProjectRecord } from '../../home/now/data/types.ts';

/**
 * `/now` page composition (Issue #1108, ADR-0022 C-8; redesigned
 * Issue #1557 — round 4, audit comment 2026-12-21T05:46Z).
 *
 * Presentation only — the assembled project list arrives through the
 * route loader (`now.tsx`), which reads the same roster + generated
 * git snapshot the home section projects (`getCurrentProjects`).
 * Committed artefacts only, no runtime fetch.
 *
 * Round 4 rebuild — the round-3 figure direction (主軸 1 件 → 名前付き
 * 補助群 → 相対量バー) is kept; this pass makes each figure's internal
 * structure comparative instead of enumerated, and states the
 * observation window explicitly:
 *
 *   1. Entry band — the page's h1 and the scale sentence, plus the
 *      page MAP: a three-cell summary strip on the bare ground
 *      (公開中 / 計測窓 / 観測) that names the two figures below and
 *      the observation day every measured value was taken on. The
 *      観測 cell prints the MISSING-DATA state explicitly
 *      （「以降の公開観測は未取得」）when the freshest observation is
 *      older than the loader's base date — a stale snapshot is shown
 *      as stale, never as current.
 *   2. 進行中のプロジェクト — the 主役大 + 補助小 split. The 主軸
 *      record's three measured facts (start / last update / window
 *      activity) render as ONE comparative strip — three aligned
 *      cells with equal column widths on EVERY width, PC and SP —
 *      so the group reads as a single figure, not a stacked list.
 *      The remaining named records are compact divider rows on the
 *      bare ground (no plane of their own: they are the enumeration,
 *      not a card).
 *   3. GitHub で観測されたリポジトリ — the ranked activity figure,
 *      one white panel with the window stated ONCE at the top
 *      （「計測窓 start → end（N 日）・観測 day 時点・出所 GitHub」).
 *      Density follows content: rows carrying a substantial share of
 *      the window's busiest contribution render as full ranked rows
 *      with a ratio bar; the low-measured tail compresses into a
 *      two-column (one-column on SP) compact grid whose rank numbers
 *      continue the sequence. Rows the measurement did not run for
 *      print 未計測 instead of a zero. The anonymous private
 *      aggregate keeps its 「非公開」-badged row inside the ranking
 *      (counts are publishable, identities are not).
 *   4. Closing — the next-step note and the boxed `Button` pair
 *      (contact / portfolio), the same ghost-row idiom the approved
 *      pages close on.
 *
 * The `gh-` id namespace (`GITHUB_PROJECT_ID_PREFIX`, documented by
 * `src/home/feed/live/state.ts`) still partitions the published set:
 * every record lands in exactly one figure, nothing renders twice.
 * Measured values keep their source word (`手書き` / `git` /
 * `GitHub`) and the observation day (`…時点`) — the protection rule
 * (#1551) keeps every fact; only the per-row repetition is cut.
 */

/** The page reads on the home route's exact column (AboutPage recipe). */
const pageGrid = css({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	// The chapter gap: one step per section boundary. In-group
	// proximity is each section's own row rhythm (see the row/metric
	// styles below), so the three spacing levels stay distinct.
	rowGap: { base: '10', md: '12' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/** Section heading — full width, the home title voice, with its count. */
const sectionHeading = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'lg',
	lineHeight: '1.4',
	letterSpacing: '-0.01em',
});

/** Small Japanese section note (the home muted note voice). */
const sectionNote = css(noteSansSm, {
	margin: '0',
});

/** The scale sentence — mono, tabular, the measured-count voice. */
const summaryClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/**
 * The page map — the entry band's summary strip. PC and up: three
 * equal columns (the same 3-cell rhythm the 主軸 card's fact strip
 * uses below, so the page previews its own figure language). On SP
 * the same three cells transpose into one bundled row-table — label
 * left, value right-aligned in the mono voice, the footnote under
 * it — so a date never breaks mid-digit inside a ~110px cell and
 * the band stays one compact, comparable table instead of stacked
 * wrapped fragments. On the bare ground: it is a summary, not a card.
 */
const summaryBand = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
	gap: { base: '0', md: '3' },
	margin: '0',
	paddingBlockStart: '3',
	borderBlockStart: '1px solid {colors.border.subtle}',
});

/**
 * One summary/metric cell. PC and up: the label-over-value-over-
 * footnote column. On SP: a row — the label and the value share the
 * first line (value right-aligned so the three rows compare against
 * one edge), the footnote sits under the value in the second column;
 * a divider separates the rows into one readable table.
 */
const summaryCell = css({
	display: 'grid',
	alignContent: 'start',
	alignItems: 'baseline',
	minWidth: '0',
	gridTemplateColumns: { base: 'auto minmax(0, 1fr)', md: 'minmax(0, 1fr)' },
	columnGap: { base: '3', md: '0' },
	rowGap: '1',
	'& + &': {
		borderBlockStart: { base: '1px solid {colors.border.subtle}', md: 'none' },
		paddingBlockStart: { base: '2', md: '0' },
	},
});

const summaryLabel = css({
	margin: '0',
	gridRow: { base: '1', md: 'auto' },
	fontFamily: 'sans',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const summaryValue = css({
	margin: '0',
	gridColumn: { base: '2', md: 'auto' },
	gridRow: { base: '1', md: 'auto' },
	justifySelf: { base: 'end', md: 'start' },
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.default',
	lineHeight: '1.5',
	// SP rows are wide enough for the whole value; never let a date
	// break mid-digit the way the narrow 3-cell strip forced it.
	whiteSpace: { base: 'nowrap', md: 'normal' },
});

const summaryFootnote = css({
	margin: '0',
	gridColumn: { base: '2', md: 'auto' },
	justifySelf: { base: 'end', md: 'start' },
	fontSize: 'xs',
	color: 'text.muted',
	letterSpacing: '0.02em',
	lineHeight: '1.5',
	overflowWrap: 'anywhere',
	textAlign: { base: 'right', md: 'left' },
});

/** A heading's count annotation (mono, muted, right of the title). */
const headingCount = css({
	marginInlineStart: '2',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	fontWeight: '400',
	color: 'text.muted',
	whiteSpace: 'nowrap',
});

/** The compact named rows below the 主軸 card — divider rows on the ground. */
const rowList = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	display: 'grid',
});

const rowItem = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	columnGap: '4',
	rowGap: '2',
	minWidth: '0',
	paddingBlock: '3',
	'& + &': {
		borderBlockStart: '1px solid {colors.border.subtle}',
	},
});

const rowName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '700',
	color: 'text.default',
});

const rowNote = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.6',
	minWidth: '0',
	flexBasis: { base: '100%', sm: 'auto' },
	flexGrow: '1',
});

const rowFacts = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	whiteSpace: 'nowrap',
});

/** The GitHub figure's window meta line — the observation stated once. */
const observedMeta = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	lineHeight: '1.7',
});

/** The full ranked rows (substantial contribution share). */
const rankList = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	display: 'grid',
	gap: '4',
});

const rankItem = css({
	display: 'grid',
	gap: '2',
	minWidth: '0',
	paddingBlockEnd: '4',
	'& + &': {
		borderBlockStart: '1px solid {colors.border.subtle}',
		paddingBlockStart: '4',
	},
});

const rankHeader = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '2',
	minWidth: '0',
});

const rankNumber = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	flexShrink: '0',
});

const rankName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
	minWidth: '0',
	overflowWrap: 'anywhere',
});

const rankUpdated = css({
	marginInlineStart: 'auto',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/**
 * The contribution ratio bar. The track is `bg.subtle`, the fill is the
 * code-category hue (the same hue the approved pages give code marks);
 * the number itself is printed beside it, so the bar is a comparison
 * aid, never the only carrier of the value.
 */
const barTrack = css({
	position: 'relative',
	display: 'block',
	height: '6px',
	borderRadius: 'full',
	backgroundColor: 'bg.subtle',
	overflow: 'hidden',
});

const barFill = css({
	position: 'absolute',
	insetBlock: '0',
	insetInlineStart: '0',
	borderRadius: 'full',
	backgroundColor: 'accent.category.code',
});

const rankValue = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/**
 * The compact tail grid — the low-measured rows, denser than the
 * ranked rows: two columns from `sm` (one on SP), rank + name + the
 * measured counts + the last-active day on as few lines as the
 * content needs. The rank numbers continue the ranked sequence, so
 * the order survives the density change.
 */
const compactList = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	display: 'grid',
	gap: '2',
});

const compactItem = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	columnGap: '2',
	rowGap: '1',
	minWidth: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

const compactName = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	color: 'text.default',
	minWidth: '0',
	overflowWrap: 'anywhere',
});

/** The GitHub-observed half of the published list (`gh-*` ids). */
function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

/** The day `deltaDays` from an ISO day (UTC), or null when unusable. */
function shiftIsoDay(day: string, deltaDays: number): string | null {
	const date = parseIsoDate(day);
	if (!date) return null;
	date.setUTCDate(date.getUTCDate() + deltaDays);
	return date.toISOString().slice(0, 10);
}

/** Every observation day one record's facts carry. */
function recordObservedDays(record: CurrentProjectRecord): readonly string[] {
	const days: string[] = [];
	for (const fact of [
		record.startedOn,
		record.updatedOn,
		record.weight?.level,
		record.weight?.activity,
	]) {
		if (fact) days.push(fact.observedOn);
	}
	return days;
}

/** The freshest observation day across records, or null when none carries one. */
function freshestObservedDay(records: readonly CurrentProjectRecord[]): string | null {
	let freshest: string | null = null;
	for (const record of records) {
		for (const day of recordObservedDays(record)) {
			if (freshest === null || day > freshest) freshest = day;
		}
	}
	return freshest;
}

/**
 * How the observation stands against the base date — the honest
 * state the page prints instead of an unqualified number. The day
 * itself is the value cell's job; this note states the GAP (or its
 * absence) so a stale snapshot reads as stale, never as current.
 */
function observationGapNote(observedDay: string | null, today: string): string {
	if (observedDay === null) return '公開観測は未取得（欠測）';
	const gap = daysBetween(observedDay, today);
	if (!Number.isFinite(gap) || gap <= 0) return '当日の公開観測まで反映';
	return `それ以降の公開観測は未取得（${today} 時点）`;
}

/** One summary/metric cell: label, value, and the footnote under it. */
function SummaryCell({
	label,
	value,
	footnote,
}: {
	label: string;
	value: string;
	footnote?: string;
}) {
	return (
		<div className={summaryCell}>
			<p className={summaryLabel}>{label}</p>
			<p className={summaryValue}>{value}</p>
			{footnote ? <p className={summaryFootnote}>{footnote}</p> : null}
		</div>
	);
}

/**
 * The 主軸 card: the record the owner weights primary is the page's
 * figure-head — its name, its sentence, and its measured facts as ONE
 * comparative strip. PC and up: three equal columns, each cell label
 * → value → footnote. On SP the same three facts transpose into the
 * shared bundled row-table (label left, value right-aligned, the
 * footnote under the value) so the reader still compares the three
 * facts against one aligned edge without a ~95px cell breaking a
 * date mid-digit. A list with no 主軸 level renders the first record
 * instead: the split is the layout's, never a claim the data did not
 * make (the level Badge then prints the record's own level).
 */
function PrimaryCard({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const level = record.weight?.level?.value;
	const activity = record.weight?.activity?.value;
	const duration = record.startedOn ? formatDuration(record.startedOn.value, today) : null;
	const updatedRelative = record.updatedOn
		? formatRelativeDay(record.updatedOn.value, today)
		: null;
	return (
		<Panel
			data-testid="now-primary-card"
			data-project-id={record.id}
			variant="surface"
			radius="lg"
			padding="6"
		>
			<div className={css({ display: 'grid', gap: '3', minWidth: '0' })}>
				<div
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'baseline',
						gap: '3',
						minWidth: '0',
					})}
				>
					<h3
						className={css({
							margin: '0',
							fontFamily: 'heading',
							// Issue #1618 — the primary card is the page's one
							// explicit hero work, so its name may step above the
							// named-row face (md / 16px) to `lg` (18px), but the
							// pre-#1618 `2xl` (32px) / 700 face out-shouted the
							// page h1 on SP and is not a size the Home basis
							// gives any card.
							fontSize: 'lg',
							fontWeight: '700',
							lineHeight: '1.3',
							color: 'text.default',
							overflowWrap: 'anywhere',
						})}
					>
						{record.name}
					</h3>
					{level ? <Badge tone="accent">{WEIGHT_LEVEL_LABELS[level]}</Badge> : null}
				</div>
				<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
					{record.statusJa}
				</p>
				{record.link ? (
					<TextLink variant="standalone" href={record.link.href}>
						<span>{record.link.label}</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
					</TextLink>
				) : null}
				<dl className={statStrip}>
					{record.startedOn ? (
						<SummaryCell
							label="開始"
							value={record.startedOn.value}
							footnote={`${duration ?? ''}・${SOURCE_LABELS[record.startedOn.source]}`}
						/>
					) : null}
					{record.updatedOn ? (
						<SummaryCell
							label="最終更新"
							value={record.updatedOn.value}
							footnote={`${updatedRelative ?? ''}・${SOURCE_LABELS[record.updatedOn.source]}`}
						/>
					) : null}
					{activity ? (
						<SummaryCell
							label={`直近 ${activity.windowDays} 日`}
							value={formatCount(activity.commits)}
							footnote={`commits・${record.weight?.activity?.observedOn ?? ''} 時点・${
								SOURCE_LABELS[record.weight?.activity?.source ?? 'git']
							}`}
						/>
					) : null}
				</dl>
			</div>
		</Panel>
	);
}

/**
 * The 主軸 card's comparative fact strip — the shared bundled
 * row-table on SP, three equal columns on PC and up.
 */
const statStrip = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
	gap: { base: '0', md: '3' },
	margin: '0',
	paddingBlockStart: '3',
	borderBlockStart: '1px solid {colors.border.subtle}',
});

/**
 * The compact rows for the records that are NOT the figure-head —
 * divider rows on the bare ground (the enumeration needs no plane of
 * its own; the 主役 card above is the plane). Name + level on the
 * line, the one-liner under it, the last-update fact (with its
 * source word) right-aligned in the mono voice.
 */
function NamedRows({
	records,
	today,
}: { records: readonly CurrentProjectRecord[]; today: string }) {
	return (
		<ul data-testid="now-named-rows" className={cx(rowList, listResetClassName)}>
			{records.map((record) => {
				const level = record.weight?.level?.value;
				const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
				return (
					<li key={record.id} data-project-id={record.id} className={rowItem}>
						<div className={css({ display: 'grid', gap: '1', minWidth: '0' })}>
							<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>
								<h3 className={rowName}>{record.name}</h3>
								{level ? <Badge>{WEIGHT_LEVEL_LABELS[level]}</Badge> : null}
							</div>
							<p lang="ja" className={rowNote}>
								{record.statusJa}
							</p>
						</div>
						{record.updatedOn ? (
							<p className={rowFacts}>
								最終更新 {record.updatedOn.value}
								{relative ? `（${relative}）` : ''}・{SOURCE_LABELS[record.updatedOn.source]}
							</p>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}

/**
 * How much of the window's busiest contribution a row carries. Rows
 * at or above this share render as full ranked rows with a bar; the
 * tail compresses. A content-driven threshold, not a fixed row
 * count: a snapshot where every repo worked equally renders every
 * row full, and one where two repos dominate compresses the rest.
 */
const FULL_ROW_SHARE = 0.2;

/** The measured contribution a row is ranked by (commits + PRs in the window). */
function contributionOf(record: CurrentProjectRecord): number {
	const activity = record.weight?.activity?.value;
	if (!activity) return 0;
	return activity.commits + (activity.pullRequests ?? 0);
}

/**
 * The ranked GitHub figure. The observation window and day are
 * stated ONCE at the top; the rows below carry only what varies
 * (rank, name, counts, last-active day). Rows whose share of the
 * busiest contribution is substantial render full with a ratio bar;
 * the tail compresses into the compact grid, ranks continuing.
 * Bars only ever compare values measured in the SAME window, so a
 * stale row never reads as smaller activity. The anonymous private
 * aggregate keeps its row inside the ranking (counts are
 * publishable, identities are not) under the 「非公開」 badge.
 */
function ObservedFigure({
	records,
	today,
}: { records: readonly CurrentProjectRecord[]; today: string }) {
	const maxContribution = Math.max(...records.map(contributionOf), 0);
	const measured = records.filter((record) => record.weight?.activity !== undefined);
	const windowDays = measured.find((record) => record.weight?.activity)?.weight?.activity?.value
		.windowDays;
	const observedDay = freshestObservedDay(measured);
	const windowStart =
		windowDays !== undefined && observedDay !== null
			? shiftIsoDay(observedDay, -(windowDays - 1))
			: null;
	const fullRows = records.filter(
		(record) => maxContribution > 0 && contributionOf(record) >= maxContribution * FULL_ROW_SHARE,
	);
	const compactRows = records.filter((record) => !fullRows.includes(record));
	const renderRow = (record: CurrentProjectRecord, index: number) => {
		const activity = record.weight?.activity?.value;
		const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
		const isPrivateAggregate = record.name === '非公開プロジェクト';
		const level = record.weight?.level?.value;
		const contribution = contributionOf(record);
		const ratio =
			activity && maxContribution > 0
				? Math.max(4, Math.round((contribution / maxContribution) * 100))
				: 0;
		return (
			<li key={record.id} data-project-id={record.id} className={rankItem}>
				<div className={rankHeader}>
					<span className={rankNumber} aria-hidden="true">
						{String(index + 1).padStart(2, '0')}
					</span>
					<p className={rankName}>{record.name}</p>
					{isPrivateAggregate ? <Badge>非公開</Badge> : null}
					{level ? <Badge>{WEIGHT_LEVEL_LABELS[level]}</Badge> : null}
					{record.updatedOn ? (
						<p className={rankUpdated}>
							最終 {record.updatedOn.value}
							{relative ? `（${relative}）` : ''}
						</p>
					) : null}
				</div>
				{activity ? (
					<>
						<span data-testid="now-activity-bar" aria-hidden="true" className={barTrack}>
							<span className={barFill} style={{ width: `${ratio}%` }} />
						</span>
						<p className={rankValue}>
							{formatCount(activity.commits)} commits
							{activity.pullRequests !== undefined
								? ` / PR ${formatCount(activity.pullRequests)}`
								: ''}
						</p>
					</>
				) : (
					<p className={rankValue}>未計測（この窓の貢献計測は実行されていません）</p>
				)}
			</li>
		);
	};
	const renderCompact = (record: CurrentProjectRecord, index: number) => {
		const activity = record.weight?.activity?.value;
		const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
		return (
			<li key={record.id} data-project-id={record.id} className={compactItem}>
				<span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
				<span className={compactName}>{record.name}</span>
				<span>
					{activity
						? `${formatCount(activity.commits)} commits${
								activity.pullRequests !== undefined
									? ` / PR ${formatCount(activity.pullRequests)}`
									: ''
							}`
						: '未計測'}
				</span>
				{record.updatedOn ? (
					<span>
						最終 {record.updatedOn.value}
						{relative ? `（${relative}）` : ''}
					</span>
				) : null}
			</li>
		);
	};
	return (
		<Panel variant="surface" radius="lg" padding="6">
			<div className={css({ display: 'grid', gap: '4', minWidth: '0' })}>
				<p data-testid="now-observed-meta" className={observedMeta}>
					{windowDays !== undefined && windowStart && observedDay
						? `計測窓 ${windowStart} → ${observedDay}（${windowDays} 日）・観測 ${observedDay} 時点・出所 GitHub`
						: '貢献計測はまだ実行されていません（欠測）'}
					{`・${observationGapNote(observedDay, today)}`}
				</p>
				{fullRows.length > 0 ? (
					<ol data-testid="now-observed-rows" className={cx(rankList, listResetClassName)}>
						{fullRows.map((record, index) => renderRow(record, index))}
					</ol>
				) : null}
				{compactRows.length > 0 ? (
					<ol data-testid="now-observed-compact" className={cx(compactList, listResetClassName)}>
						{compactRows.map((record, index) => renderCompact(record, fullRows.length + index))}
					</ol>
				) : null}
			</div>
		</Panel>
	);
}

export function NowPage({
	projects,
	today,
}: {
	projects: readonly CurrentProjectRecord[];
	today: string;
}) {
	const summary = currentProjectsSummary(projects, today);
	const published = selectPublishedProjects(projects, today);
	const named = published.filter((record) => !isGithubObserved(record));
	const observed = published.filter(isGithubObserved);
	// The figure-head: the record the owner weights 主軸, else the
	// order's first named record (orderProjects already put the
	// strongest record first).
	const primary = named.find((record) => record.weight?.level?.value === 'primary') ?? named[0];
	const rest = primary ? named.filter((record) => record.id !== primary.id) : [];
	// The page map's observation cells: the freshest observation day
	// across every published record, and the GitHub measurement's
	// window (the two figures below report their own observation state
	// from the same facts).
	const observedDay = freshestObservedDay(published);
	const ghActivity = observed
		.map((record) => record.weight?.activity)
		.find((activity) => activity !== undefined);
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/mascot/behavior/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<main id="main" className={pageGrid}>
				{/* Entry band: the page's h1 + the scale sentence + the page map. */}
				<header className={css({ display: 'grid', gap: '2', minWidth: '0' })}>
					<p className={css(eyebrowMonoXs, { margin: '0' })}>/now</p>
					<div
						className={css({ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '3' })}
					>
						<h1 className={css(sizeTitle, { margin: '0', fontWeight: '700', lineHeight: '1.3' })}>
							現在地
						</h1>
						<span lang="en" className={css(noteSansSm)}>
							Where I am now
						</span>
					</div>
					<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
						続けているプロジェクトの現在地。始めた日・最後に動いた日・そこに入れている量を、出所（手書き
						/ git / GitHub）付きで示します。
					</p>
					{/* The page map: the two figures below, and the observation
					    day every measured value was taken on. The 観測 cell
					    prints the missing-data state instead of a stale claim. */}
					<div data-testid="now-summary-band" className={summaryBand}>
						<SummaryCell
							label="公開中"
							value={`${published.length} 件`}
							footnote={`名前付き ${named.length} ・ GitHub 観測 ${observed.length}`}
						/>
						<SummaryCell
							label="計測窓"
							value={ghActivity ? `直近 ${ghActivity.value.windowDays} 日` : '未計測（欠測）'}
							footnote="GitHub の貢献計測の窓"
						/>
						<SummaryCell
							label="観測"
							value={observedDay ? `${observedDay} 時点` : '未取得'}
							footnote={observationGapNote(observedDay, today)}
						/>
					</div>
					{summary ? (
						<p data-testid="home-current-projects-summary" className={summaryClassName}>
							{summary}
						</p>
					) : null}
				</header>

				{/* Named records: 主役大 + 補助小. */}
				<section
					data-testid="now-named-section"
					aria-labelledby="now-named-heading"
					className={css({ display: 'grid', gap: '3', minWidth: '0' })}
				>
					<h2 id="now-named-heading" className={sectionHeading}>
						名付けたプロジェクト
						<span className={headingCount}>{`${named.length} 件`}</span>
					</h2>
					{named.length === 0 ? (
						<p lang="ja" data-testid="now-named-empty" className={sectionNote}>
							現在、公開している名前のある進行中プロジェクトはありません。
						</p>
					) : (
						<>
							{primary ? <PrimaryCard record={primary} today={today} /> : null}
							{rest.length > 0 ? <NamedRows records={rest} today={today} /> : null}
						</>
					)}
				</section>

				{/* GitHub-observed records: the ranked contribution figure. */}
				<section
					data-testid="now-observed-section"
					aria-labelledby="now-observed-heading"
					className={css({ display: 'grid', gap: '3', minWidth: '0' })}
				>
					<h2 id="now-observed-heading" className={sectionHeading}>
						GitHub で観測されたリポジトリ
						<span className={headingCount}>{`${observed.length} 件`}</span>
					</h2>
					<p lang="ja" className={sectionNote}>
						GitHub の公開イベントとコミット計測から自動選定。順位は計測窓における貢献量（commits +
						PR）順で、量の多い行はバー付きで詳しく、少ない行は簡潔に並べています。
					</p>
					{observed.length === 0 ? (
						<p lang="ja" data-testid="now-observed-empty" className={sectionNote}>
							観測された公開リポジトリはまだありません。
						</p>
					) : (
						<ObservedFigure records={observed} today={today} />
					)}
				</section>

				{/* Closing: the next step, not a dead end. */}
				<section
					aria-labelledby="now-closing-heading"
					className={css({ display: 'grid', gap: '3', minWidth: '0' })}
				>
					<h2 id="now-closing-heading" className={sectionHeading}>
						この活動について話す
					</h2>
					<p lang="ja" className={sectionNote}>
						現在地の記録は portfolio の case study
						と活動タイムラインにも展開しています。仕事の相談・掲載の訂正は contact の verified
						channel からどうぞ。
					</p>
					<nav aria-label="次のページ" className={css(rowWrapGap3)}>
						<Button as="a" href="/contact" variant="secondary" frame="subtle" size="sm">
							<span lang="ja">Contact を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
						</Button>
						<Button as="a" href="/portfolio" variant="ghost" size="sm">
							<span lang="ja">作品を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
						</Button>
					</nav>
				</section>
			</main>
			<PetCompanion />
		</div>
	);
}
