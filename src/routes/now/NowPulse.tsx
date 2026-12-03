import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { formatCount, formatDuration, formatRelativeDay } from '../../home/current/derive';
import { SOURCE_LABELS } from '../../home/current/source';
import type { CurrentProjectRecord, ProjectFactSource } from '../../home/current/types';
import { nowFocusLevelLabel } from './focus';

/**
 * NowPulse — the `/now` hero's second and third registers
 * (Issue #1266 round-19, g04).
 *
 * The round-19 review read the first screen as ONE reading — the
 * focus roster — and asked for the page's three questions to share
 * it at different scales: the 主軸 work keeps the covers, the
 * owner-picked 進行中の案件 becomes a COMPARABLE progress board
 * (same columns on every row, so 期間 / 直近活動 / 最終更新 scan
 * vertically), and the 直近の更新 becomes a chronological ledger
 * (date first, name second, volume last). The two registers below
 * the fold keep their own reading modes — this file only supplies
 * the first-screen pair.
 *
 * Everything here is presentation: the selections live in
 * `./focus.ts`, the records in `home/current`, every sentence
 * arrives as a prop from `now.tsx` (the stale-content registry's
 * path+expression records keep matching there).
 */

export interface NowPulseBoardProps {
	readonly items: readonly CurrentProjectRecord[];
	readonly today: string;
	/** Visible board title — rendered as the board's `<h3>`. */
	readonly title: string;
	/** English companion printed as the board's eyebrow. */
	readonly titleEn: string;
	readonly description: ReactNode;
	/** The `<h3>` id — supplied by the route so anchors stay stable. */
	readonly id: string;
}

const boardClassName = /* @__PURE__ */ css({
	minWidth: '0',
});

const boardEyebrowClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const boardTitleClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	letterSpacing: '-0.01em',
	lineHeight: '1.2',
	color: 'text.default',
});

const boardDescriptionClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.muted',
	textWrap: 'pretty',
});

const levelTagClassName = /* @__PURE__ */ css({
	fontFamily: 'sans',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.08em',
	color: 'text.muted',
});

/* The progress board's comparison grid: name+現況 on the left,
   then THREE fixed fact columns so 期間 / 直近活動 / 最終更新 read
   down the page like a spec sheet. On narrow measures the fact
   columns wrap under the name block. */
const progressGridStyles = {
	display: 'grid',
	gridTemplateColumns: {
		base: '1fr',
		lg: 'minmax(0, 5fr) repeat(3, minmax(0, 2fr))',
	},
	columnGap: '6',
	rowGap: '2',
	alignItems: 'baseline',
} as const;

const progressGridClassName = /* @__PURE__ */ css(progressGridStyles);

const progressListClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '6',
	padding: '0',
	listStyle: 'none',
	display: 'flex',
	flexDirection: 'column',
});

const progressRowClassName = /* @__PURE__ */ cx(
	progressGridClassName,
	css({
		paddingBlock: '4',
		borderBlockStartWidth: '1px',
		borderBlockStartStyle: 'solid',
		borderBlockStartColor: 'border.subtle',
		'&:first-child': { borderBlockStartWidth: '0' },
	}),
);

const progressNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'md',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.4',
});

const progressStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '1',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
	textWrap: 'pretty',
});

const factCellClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	minWidth: '0',
});

const factLabelClassName = /* @__PURE__ */ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	color: 'text.muted',
});

const factValueClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	lineHeight: '1.6',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

const factSourceClassName = /* @__PURE__ */ css({
	fontSize: 'xs',
	color: 'text.muted',
	letterSpacing: '0.04em',
});

/** One compared fact column: label is fixed per column, value may be absent. */
interface ProgressFact {
	readonly label: string;
	readonly value: string;
	readonly source: ProjectFactSource;
}

/**
 * The three comparison columns of the progress board, in fixed
 * order. A record that does not carry a fact yields `null` for that
 * column — the cell stays empty (aligned) and nothing is invented,
 * the same contract `metaRows` keeps for the enumerations.
 */
function progressFacts(
	record: CurrentProjectRecord,
	today: string,
): readonly (ProgressFact | null)[] {
	const startedOn = record.startedOn;
	const period: ProgressFact | null = startedOn
		? (() => {
				const duration = formatDuration(startedOn.value, today);
				return {
					label: '期間',
					value: duration === null ? startedOn.value : duration,
					source: startedOn.source,
				};
			})()
		: null;
	const activityFact = record.weight?.activity;
	const activity: ProgressFact | null = activityFact
		? (() => {
				const { commits, windowDays, pullRequests } = activityFact.value;
				const prs = pullRequests === undefined ? '' : ` · PR ${formatCount(pullRequests)}`;
				return {
					label: '直近活動',
					value: `${formatCount(commits)} commits / ${windowDays} 日${prs}`,
					source: activityFact.source,
				};
			})()
		: null;
	const updatedOn = record.updatedOn;
	const updated: ProgressFact | null = updatedOn
		? (() => {
				const relative = formatRelativeDay(updatedOn.value, today);
				return {
					label: '最終更新',
					value: relative === null ? updatedOn.value : `${updatedOn.value}（${relative}）`,
					source: updatedOn.source,
				};
			})()
		: null;
	return [period, activity, updated];
}

function ProgressFactCell({ fact }: { fact: ProgressFact | null }) {
	return (
		<div className={factCellClassName} data-testid="now-progress-fact">
			{fact ? <span className={factLabelClassName}>{fact.label}</span> : null}
			{fact ? (
				<p className={factValueClassName}>
					{fact.value} <span className={factSourceClassName}>{SOURCE_LABELS[fact.source]}</span>
				</p>
			) : null}
		</div>
	);
}

/**
 * 進行中の案件 — the comparable-progress register. Every row puts
 * name + level + 現況 on the left and the same three measured
 * columns on the right, so the owner-picked projects compare like
 * spec rows instead of reading as three captions.
 */
export function NowProgressBoard({
	items,
	today,
	title,
	titleEn,
	description,
	id,
}: NowPulseBoardProps) {
	if (items.length === 0) return null;
	return (
		<div className={boardClassName} data-testid="now-progress-board">
			<p className={boardEyebrowClassName}>{titleEn}</p>
			<h3 id={id} className={boardTitleClassName}>
				{title}
			</h3>
			<p className={boardDescriptionClassName}>{description}</p>
			<ul className={progressListClassName}>
				{items.map((record) => {
					const levelLabel = nowFocusLevelLabel(record);
					const facts = progressFacts(record, today);
					return (
						<li
							key={record.id}
							data-testid="now-progress-item"
							data-project-id={record.id}
							className={progressRowClassName}
						>
							<div className={css({ minWidth: '0' })}>
								{levelLabel ? (
									<span data-testid="now-progress-level" className={levelTagClassName}>
										{levelLabel}
									</span>
								) : null}
								<p className={progressNameClassName}>{record.name}</p>
								<p lang="ja" className={progressStatusClassName}>
									{record.statusJa}
								</p>
							</div>
							{facts.map((fact, factIndex) => (
								<ProgressFactCell key={fact?.label ?? `empty-${factIndex}`} fact={fact} />
							))}
						</li>
					);
				})}
			</ul>
		</div>
	);
}

/* The recent-updates ledger: date-led rows, newest first. The date
   column is mono/tabular so the chronology scans vertically; the
   trailing volume cell carries the measured window only when the
   record has one (a named record without a measurement shows an
   empty cell, never a zero). */
const recentListClassName = /* @__PURE__ */ css({
	margin: '0',
	marginBlockStart: '6',
	padding: '0',
	listStyle: 'none',
	display: 'flex',
	flexDirection: 'column',
});

const recentRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	alignItems: 'baseline',
	flexWrap: 'wrap',
	rowGap: '1',
	columnGap: '4',
	paddingBlock: '3',
	borderBlockStartWidth: '1px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.subtle',
	'&:first-child': { borderBlockStartWidth: '0' },
});

const recentDateClassName = /* @__PURE__ */ css({
	flexShrink: '0',
	minWidth: '7.5rem',
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.default',
});

const recentRelativeClassName = /* @__PURE__ */ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

const recentNameClassName = /* @__PURE__ */ css({
	flex: '1 1 auto',
	minWidth: '0',
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

const recentMetaClassName = /* @__PURE__ */ css({
	display: 'inline-flex',
	alignItems: 'baseline',
	gap: '3',
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
	fontVariantNumeric: 'tabular-nums',
});

/**
 * 直近の更新 — the chronological register. One row per freshest
 * `updatedOn` fact across named AND observed records; the source
 * tag keeps 手書き / git / GitHub provenance visible per row.
 */
export function NowRecentLedger({
	items,
	today,
	title,
	titleEn,
	description,
	id,
}: NowPulseBoardProps) {
	if (items.length === 0) return null;
	return (
		<div className={boardClassName} data-testid="now-recent-ledger">
			<p className={boardEyebrowClassName}>{titleEn}</p>
			<h3 id={id} className={boardTitleClassName}>
				{title}
			</h3>
			<p className={boardDescriptionClassName}>{description}</p>
			<ul className={recentListClassName}>
				{items.map((record) => {
					const updatedOn = record.updatedOn;
					if (updatedOn === undefined) return null;
					const relative = formatRelativeDay(updatedOn.value, today);
					const activity = record.weight?.activity;
					const volume =
						activity === undefined
							? null
							: `${formatCount(activity.value.commits)} commits / ${activity.value.windowDays} 日`;
					return (
						<li
							key={record.id}
							data-testid="now-recent-item"
							data-project-id={record.id}
							className={recentRowClassName}
						>
							<span className={recentDateClassName}>
								{updatedOn.value}
								{relative !== null ? (
									<span className={recentRelativeClassName}>（{relative}）</span>
								) : null}
							</span>
							<p className={recentNameClassName}>{record.name}</p>
							<span className={recentMetaClassName}>
								<span>{SOURCE_LABELS[updatedOn.source]}</span>
								{volume !== null ? <span>{volume}</span> : null}
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
