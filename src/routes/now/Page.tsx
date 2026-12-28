import { css, cx } from '../../../styled-system/css';
import { PetCompanion } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import {
	cols1to3,
	listResetClassName,
	rowWrapBaselineGap3,
	rowWrapGap2,
} from '../../editorial/primitives/layout/Flow.tsx';
import { PAGE_MEASURE_GRID_ROOMY } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	eyebrowMonoXs,
	noteSansSm,
	rowWrapGap3,
	sizeTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { GITHUB_PROJECT_ID_PREFIX, compareGithubRecords } from '../../home/feed/live/state.ts';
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
import type { CurrentProjectRecord, ProjectActivity } from '../../home/now/data/types.ts';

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
 *      the GitHub contribution observation day. The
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
 *   3. GitHub で観測されたリポジトリ — the activity figure ranks only
 *      records measured in the same window, stated at the top.
 *      Density follows content: rows carrying a substantial share of
 *      the window's busiest contribution render as full ranked rows
 *      with a ratio bar; the low-measured tail compresses into a
 *      two-column (one-column on SP) compact grid whose rank numbers
 *      continue the sequence for measured records. Different windows
 *      use unranked compact rows that state their own dates and durations.
 *      Unmeasured rows print 未計測; the private aggregate carries a
 *      「非公開」 badge and no link.
 *   4. Closing — links to the activity record, portfolio and contact.
 *
 * The `gh-` id namespace (`GITHUB_PROJECT_ID_PREFIX`, documented by
 * `src/home/feed/live/state.ts`) still partitions the published set:
 * every record lands in exactly one figure, nothing renders twice.
 * Measured values keep their source word (`手書き` / `git` /
 * `GitHub`) and the observation day (`…時点`) — the protection rule
 * (#1551) keeps every fact; only the per-row repetition is cut.
 */

/** The page reads on the home route's exact column (AboutPage recipe). */
const pageGrid = css(PAGE_MEASURE_GRID_ROOMY);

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
 * The comparative strip — ONE recipe for both strips on this page: the
 * entry band's ページマップ and the 主軸 card's fact strip below it.
 * They carry the same figure language (three equal cells on PC and up,
 * one bundled row-table on SP), so they are the same composition and
 * must not drift apart.
 *
 * PC and up: three equal columns. On SP the same three cells transpose into one bundled row-table — label
 * left, value right-aligned in the mono voice, the footnote under it — so
 * a date never breaks mid-digit inside a ~110px cell and the band stays
 * one compact, comparable table instead of stacked wrapped fragments. On the bare ground: it is a summary, not a card.
 */
const comparisonStrip = css({
	display: 'grid',
	gridTemplateColumns: cols1to3,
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

function githubObservationWindow(records: readonly CurrentProjectRecord[]) {
	const measured = records.flatMap(({ weight }) => (weight?.activity ? [weight.activity] : []));
	const periods = new Set(
		measured.map(({ observedOn, value }) => `${observedOn}/${value.windowDays}`),
	);
	const comparable = periods.size <= 1;
	return {
		comparable,
		observedDay: comparable ? (measured[0]?.observedOn ?? null) : null,
		windowDays: comparable ? measured[0]?.value.windowDays : undefined,
	};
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
		<li className={summaryCell}>
			<p className={summaryLabel}>{label}</p>
			<p className={summaryValue}>{value}</p>
			{footnote ? <p className={summaryFootnote}>{footnote}</p> : null}
		</li>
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
				<ul className={cx(comparisonStrip, listResetClassName)} data-testid="now-comparison-strip">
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
				</ul>
			</div>
		</Panel>
	);
}

function ProjectName({ record }: { record: CurrentProjectRecord }) {
	if (!record.link || record.id === 'gh-private') return record.name;
	return <TextLink href={record.link.href}>{record.name}</TextLink>;
}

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
		<Grid as="ul" data-testid="now-named-rows" columns={1} gap="0" className={listResetClassName}>
			{records.map((record) => {
				const level = record.weight?.level?.value;
				const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
				return (
					<li key={record.id} data-project-id={record.id} className={rowItem}>
						<div className={css({ display: 'grid', gap: '1', minWidth: '0' })}>
							<div className={css(rowWrapGap2)}>
								<h3 className={rowName}>
									<ProjectName record={record} />
								</h3>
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
		</Grid>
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
function contributionOf(activity: ProjectActivity): number {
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
	observation: { comparable, observedDay, windowDays },
}: {
	records: readonly CurrentProjectRecord[];
	today: string;
	observation: ReturnType<typeof githubObservationWindow>;
}) {
	const windowStart =
		windowDays !== undefined && observedDay !== null
			? shiftIsoDay(observedDay, -(windowDays - 1))
			: null;
	const measuredRows = comparable
		? records.flatMap((record) => {
				const activity = record.weight?.activity?.value;
				return activity ? [{ record, activity }] : [];
			})
		: [];
	const maxContribution = Math.max(
		0,
		...measuredRows.map(({ activity }) => contributionOf(activity)),
	);
	const fullRows =
		maxContribution > 0
			? measuredRows.filter(
					({ activity }) => contributionOf(activity) >= maxContribution * FULL_ROW_SHARE,
				)
			: [];
	const compactRows = records.slice(fullRows.length);
	const renderRow = ({ record, activity }: (typeof fullRows)[number], index: number) => {
		const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
		const level = record.weight?.level?.value;
		const ratio = Math.max(4, Math.round((contributionOf(activity) / maxContribution) * 100));
		return (
			<li key={record.id} data-project-id={record.id} className={rankItem}>
				<div className={rankHeader}>
					<span className={rankNumber} aria-hidden="true">
						{String(index + 1).padStart(2, '0')}
					</span>
					<p className={rankName}>
						<ProjectName record={record} />
					</p>
					{record.id === 'gh-private' ? <Badge>非公開</Badge> : null}
					{level ? <Badge>{WEIGHT_LEVEL_LABELS[level]}</Badge> : null}
					{record.updatedOn ? (
						<p className={rankUpdated}>
							最終 {record.updatedOn.value}
							{relative ? `（${relative}）` : ''}
						</p>
					) : null}
				</div>
				<span data-testid="now-activity-bar" aria-hidden="true" className={barTrack}>
					<span className={barFill} style={{ width: `${ratio}%` }} />
				</span>
				<p className={rankValue}>
					{formatCount(activity.commits)} commits
					{activity.pullRequests !== undefined ? ` / PR ${formatCount(activity.pullRequests)}` : ''}
				</p>
			</li>
		);
	};
	const renderCompact = (record: CurrentProjectRecord, index: number) => {
		const measurement = record.weight?.activity;
		const activity = measurement?.value;
		const relative = record.updatedOn ? formatRelativeDay(record.updatedOn.value, today) : null;
		return (
			<li key={record.id} data-project-id={record.id} className={compactItem}>
				{comparable && activity ? (
					<span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
				) : null}
				<span className={compactName}>
					<ProjectName record={record} />
				</span>
				{record.id === 'gh-private' ? <Badge>非公開</Badge> : null}
				<span>
					{activity
						? `${formatCount(activity.commits)} commits${
								activity.pullRequests !== undefined
									? ` / PR ${formatCount(activity.pullRequests)}`
									: ''
							}`
						: '未計測'}
				</span>
				{!comparable && measurement ? (
					<span>
						{measurement.observedOn} 時点・{measurement.value.windowDays} 日（UTC）
					</span>
				) : null}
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
					{!comparable
						? '集計期間が異なるため、順位は表示していません。'
						: windowStart && observedDay
							? `計測窓 ${windowStart} → ${observedDay}（UTC）`
							: '貢献計測はまだ実行されていません（欠測）'}
				</p>
				{windowStart && observedDay ? (
					<p lang="ja" className={sectionNote}>
						コミットと期間中に更新された本人の PR の合計が多い順です。
					</p>
				) : null}
				{fullRows.length > 0 ? (
					<Grid
						as="ol"
						data-testid="now-observed-rows"
						columns={1}
						gap="4"
						className={listResetClassName}
					>
						{fullRows.map((record, index) => renderRow(record, index))}
					</Grid>
				) : null}
				{compactRows.length > 0 ? (
					/*
					 * The tail of the ranking is SHORT rows (rank, name, commits,
					 * last update), so on a wide viewport they pair up instead of
					 * running as a single column — the PC composition uses the
					 * width the row does not need, while the phone keeps the
					 * single stack (Issue #1557, #1551 requirement 2: the mobile
					 * stack is not the PC layout).
					 */
					<Grid
						as="ul"
						data-testid="now-observed-compact"
						columns={2}
						gap="2"
						className={listResetClassName}
					>
						{compactRows.map((record, index) => renderCompact(record, fullRows.length + index))}
					</Grid>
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
	const observation = githubObservationWindow(observed);
	if (observation.comparable) observed.sort(compareGithubRecords);
	// The figure-head: the record the owner weights 主軸, else the
	// order's first named record (orderProjects already put the
	// strongest record first).
	const primary = named.find((record) => record.weight?.level?.value === 'primary') ?? named[0];
	const rest = primary ? named.filter((record) => record.id !== primary.id) : [];
	const { comparable, observedDay, windowDays } = observation;
	return (
		<>
			<SkipLink />
			<main id="main" className={pageGrid}>
				{/* Entry band: the page's h1 + the scale sentence + the page map. */}
				<header className={css({ display: 'grid', gap: '2', minWidth: '0' })}>
					<p className={css(eyebrowMonoXs, { margin: '0' })}>/now</p>
					<div className={css(rowWrapBaselineGap3)}>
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
					<ul data-testid="now-summary-band" className={cx(comparisonStrip, listResetClassName)}>
						<SummaryCell
							label="公開中"
							value={`${published.length} 件`}
							footnote={`名前付き ${named.length} ・ GitHub 観測 ${observed.length}`}
						/>
						<SummaryCell
							label="計測窓"
							value={
								!comparable
									? 'リポジトリごと'
									: windowDays !== undefined
										? `直近 ${windowDays} 日`
										: '未計測（欠測）'
							}
							footnote="GitHub の貢献計測の窓"
						/>
						<SummaryCell
							label="観測"
							value={!comparable ? '個別に表示' : observedDay ? `${observedDay} 時点` : '未取得'}
							footnote={
								comparable ? observationGapNote(observedDay, today) : '計測の基準日は下の各行に表示'
							}
						/>
					</ul>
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
					{observed.length === 0 ? (
						<p lang="ja" data-testid="now-observed-empty" className={sectionNote}>
							観測された公開リポジトリはまだありません。
						</p>
					) : (
						<ObservedFigure records={observed} today={today} observation={observation} />
					)}
				</section>

				{/* Closing: the next step, not a dead end. */}
				<section
					aria-labelledby="now-closing-heading"
					className={css({ display: 'grid', gap: '3', minWidth: '0' })}
				>
					<h2 id="now-closing-heading" className={sectionHeading}>
						活動記録とお問い合わせ
					</h2>
					<p lang="ja" className={sectionNote}>
						これまでの作品やリリースは活動記録からも探せます。
					</p>
					<nav aria-label="次のページ" className={css(rowWrapGap3)}>
						<Button as="a" href="/activity" variant="secondary" frame="subtle" size="sm">
							<span lang="ja">活動記録を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
						</Button>
						<Button as="a" href="/portfolio" variant="ghost" size="sm">
							<span lang="ja">作品を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
						</Button>
						<Button as="a" href="/contact" variant="ghost" size="sm">
							<span lang="ja">お問い合わせを見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
						</Button>
					</nav>
				</section>
			</main>
			<PetCompanion />
		</>
	);
}
