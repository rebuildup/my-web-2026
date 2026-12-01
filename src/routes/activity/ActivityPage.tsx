import { css, cx } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	type ActivityHighlights,
	type ActivityPageModel,
	type ActivityTimelineItem,
	type ActivityTimelineKind,
} from '../../activity/contract';
import { Button } from '../../editorial/primitives/Button';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { toneRebinds } from '../../editorial/primitives/tone-styles';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansMdReset,
	focusRing,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
	tabularDateSm,
} from '../../editorial/primitives/shared-styles';
import { MeltyActor } from '../../editorial/spatial';
import { coverGrade } from '../../editorial/spatial/cover-grade';

/**
 * `/activity` — field-ledger redesign (Issue #1266, round 3).
 *
 * The page is a survey transect, not a sectioned document: a
 * measuring rail runs down the left edge of every sheet, stations
 * are pinned to it, and the record reads as instrument output —
 * mono readouts, hairline rules, squared plates, depth ticks.
 *
 *   - SHEET 00 is the instrument header: the observation window,
 *     repo counts and record total printed as readout values;
 *   - SHEET 01 is the observation board: measured contributions as
 *     ranked bars, selected works as specimen cards, newest
 *     releases as log lines;
 *   - SHEET 02… are transect stations, one per year, entries logged
 *     against the rail;
 *   - the end-of-transect band closes the sheet.
 *
 * Same `ActivityPageModel`; no fact is re-derived here.
 */

const sheet = css({
	position: 'relative',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: '88px minmax(0, 1fr)' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
});

const rail = css({
	position: 'relative',
	display: { base: 'none', lg: 'block' },
	borderInlineEndWidth: '1px',
	borderInlineEndStyle: 'solid',
	borderInlineEndColor: 'border.strong',
	// the survey tape: fine ticks down the rail
	backgroundImage:
		'repeating-linear-gradient(to bottom, var(--colors-border-subtle) 0 1px, transparent 1px 24px)',
});

const stationFlag = css({
	...noteMonoSm,
	writingMode: 'vertical-rl',
	position: 'absolute',
	top: '8',
	insetInlineStart: '4',
	letterSpacing: '0.2em',
	color: 'text.muted',
});

const sheetTag = css({
	...noteMonoSm,
	position: { base: 'static', lg: 'absolute' },
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const readout = css({
	fontFamily: 'mono',
	fontVariantNumeric: 'tabular-nums',
	fontWeight: '700',
	lineHeight: '1',
});

const panel = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const logLine = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: '8rem 7rem minmax(0,1fr) auto' },
	gap: { base: '2', md: '5' },
	alignItems: 'baseline',
	paddingBlock: '3',
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const entryLink = css({
	...bodySansMdReset,
	fontWeight: '600',
	color: 'text.default',
	textDecoration: 'underline',
	textUnderlineOffset: '3px',
	'&:hover': { color: 'text.accent' },
	'&:focus-visible': { ...focusRing },
});

const thumbBox = css({
	position: 'relative',
	overflow: 'hidden',
	background: 'bg.subtle',
	aspectRatio: '4 / 3',
});

const thumbImg = css({
	...coverGrade,
	position: 'absolute',
	inset: '0',
	width: '100%',
	height: '100%',
	objectFit: 'cover',
});

function isInternalHref(href: string): boolean {
	return href.startsWith('/');
}

function externalAttrs(href: string) {
	return isInternalHref(href) ? {} : { rel: 'noopener noreferrer', target: '_blank' as const };
}

function itemDate(item: ActivityTimelineItem): string {
	return item.dateLabel ?? item.at.slice(0, 10);
}

function yearOf(item: ActivityTimelineItem): string {
	return item.at.slice(0, 4);
}

function groupByYear(items: readonly ActivityTimelineItem[]): [string, ActivityTimelineItem[]][] {
	const map = new Map<string, ActivityTimelineItem[]>();
	for (const item of items) {
		const y = yearOf(item);
		const bucket = map.get(y);
		if (bucket) bucket.push(item);
		else map.set(y, [item]);
	}
	return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

function CoverThumb({ item }: { item: ActivityTimelineItem }) {
	const cover = item.cover;
	if (!cover) return null;
	const img = (
		<img
			src={cover.url}
			alt={cover.alt}
			width={cover.width ?? undefined}
			height={cover.height ?? undefined}
			loading="lazy"
			className={thumbImg}
		/>
	);
	return (
		<div className={thumbBox}>
			{item.href ? (
				<a
					href={item.href}
					className={css({ display: 'block', width: '100%', height: '100%' })}
					{...externalAttrs(item.href)}
				>
					{img}
				</a>
			) : (
				img
			)}
		</div>
	);
}

export function ActivityPage({ model }: { model: ActivityPageModel }) {
	const { timeline, highlights } = model;
	const years = groupByYear(timeline.items);
	return (
		<>
			<SkipLink />

			{/* SHEET 00 — instrument header */}
			<header className={sheet}>
				<div className={rail} aria-hidden="true">
					<span className={stationFlag}>FIELD RECORD · ACTIVITY</span>
				</div>
				<div className={css({ padding: { base: '10 5', lg: '14 10' }, position: 'relative' })}>
					<span className={sheetTag}>SHT.00 / HEADER</span>
					<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /activity · TR-00</p>
					<h1
						id="activity-hero-title"
						className={css(pageTitleFlush, {
							marginBlockStart: '4',
							fontSize: { base: '3xl', lg: '5xl' },
						})}
					>
						活動の記録{' '}
						<span className={css({ fontFamily: 'mono', fontSize: '0.4em', color: 'text.muted' })}>
							/ ACTIVITY — EDITED RECORD
						</span>
					</h1>
					<p
						className={css(ledeSansLg, {
							marginBlockStart: '6',
							maxWidth: '38rem',
							textWrap: 'pretty',
						})}
					>
						GitHub のリリースと Portfolio
						の公開作品を一つの記録に編集した観測帳です。数値は観測スナップショット、日付は各ソースが記録した値だけを表示します。
					</p>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
							gap: '4',
							marginBlockStart: '10',
						})}
					>
						<Readout
							label="OBS WINDOW"
							value={highlights.windowDays !== null ? `${highlights.windowDays}d` : '—'}
						/>
						<Readout
							label="REPOS"
							value={
								highlights.repoCount
									? String(highlights.repoCount.public + highlights.repoCount.private)
									: '—'
							}
						/>
						<Readout label="RECORDS" value={String(timeline.items.length)} />
						<Readout label="GENERATED" value={timeline.generatedAt.slice(0, 10)} small />
					</div>
				</div>
			</header>

			<main id="main">
				{/* SHEET 01 — observation board */}
				<section className={sheet} aria-labelledby="activity-highlights-heading">
					<div className={rail} aria-hidden="true">
						<span className={stationFlag}>OBSERVATION BOARD</span>
					</div>
					<div
						data-testid="activity-highlights"
						className={css({ padding: { base: '10 5', lg: '14 10' }, position: 'relative' })}
					>
						<span className={sheetTag}>SHT.01 / OBSERVED</span>
						<p className={css({ ...noteMonoSm, margin: '0' })}>HIGHLIGHTS</p>
						<h2
							id="activity-highlights-heading"
							className={css(pageTitleFlush, {
								marginBlockStart: '3',
								fontSize: { base: '2xl', lg: '3xl' },
							})}
						>
							この活動が示すこと
						</h2>
						<ObservationBoard highlights={highlights} sources={timeline.sources} />
						{/* the recorder — Melty works the observation board
						    while the visitor reads the readings. */}
						<MeltyActor
							schedule={[
								{ until: 0.35, strip: 'look' },
								{ until: 0.65, strip: 'run-right' },
								{ until: 1, strip: 'wave' },
							]}
							width={88}
							height={96}
							className={css({
								position: 'absolute',
								right: { base: '4%', lg: '8%' },
								bottom: '10%',
								pointerEvents: 'none',
							})}
						/>
					</div>
				</section>

				{/* SHEET 01b — the transect profile: log entries per year
				    drawn as instrument bars, so the archive's density is
				    measured before any station is opened. */}
				<section className={sheet} aria-labelledby="activity-profile-heading">
					<div className={rail} aria-hidden="true">
						<span className={stationFlag}>TRANSECT PROFILE</span>
					</div>
					<div className={css({ padding: { base: '10 5', lg: '14 10' }, position: 'relative' })}>
						<span className={sheetTag}>SHT.01b / PROFILE</span>
						<p className={css({ ...noteMonoSm, margin: '0' })}>DENSITY BY YEAR</p>
						<h2
							id="activity-profile-heading"
							className={css(pageTitleFlush, {
								marginBlockStart: '3',
								fontSize: { base: '2xl', lg: '3xl' },
							})}
						>
							年ごとの記録密度
						</h2>
						<YearProfile years={years} />
					</div>
				</section>

				{/* SHEET 01c — the transect tape: every record's date as
				    a stake on one measured line, before any station. */}
				<section className={sheet} aria-labelledby="activity-tape-heading">
					<div className={rail} aria-hidden="true">
						<span className={stationFlag}>TRANSECT TAPE</span>
					</div>
					<div className={css({ padding: { base: '10 5', lg: '14 10' }, position: 'relative' })}>
						<span className={sheetTag}>SHT.01c / TAPE</span>
						<p className={css({ ...noteMonoSm, margin: '0' })}>ONE BASELINE</p>
						<h2
							id="activity-tape-heading"
							className={css(pageTitleFlush, {
								marginBlockStart: '3',
								fontSize: { base: '2xl', lg: '3xl' },
							})}
						>
							通しの基線
						</h2>
						<TransectTape items={timeline.items} observedAt={timeline.generatedAt} />
					</div>
				</section>

				{/* SHEET 02… — transect stations, folded to one disclosure
				    (Issue #1319): the full record stays in the DOM but the
				    stations open on demand. */}
				<div data-testid="activity-timeline">
					<div
						data-testid="activity-source-status"
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							gap: '6',
							alignItems: 'baseline',
							paddingBlock: '3',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.strong',
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
						})}
					>
						{timeline.sources.map((s) => (
							<span key={s.id} className={css({ ...noteMonoSm, margin: '0' })}>
								{ACTIVITY_SOURCE_LABELS_JA[s.id] ?? s.id}
								<span className={css({ color: 'text.muted' })}>
									{' '}
									· {ACTIVITY_SOURCE_STATUS_LABELS_JA[s.status]}
								</span>
							</span>
						))}
						<span className={css({ ...noteMonoSm, margin: '0', color: 'text.muted' })}>
							観測日 {timeline.generatedAt.slice(0, 10)}
						</span>
					</div>
					<Disclosure
						id="activity-archive"
						data-testid="activity-archive"
						summary={
							<span className={css({ display: 'flex', gap: '4', alignItems: 'baseline' })}>
								<span className={sheetTag}>FIELD ARCHIVE</span>
								<span className={css(noteMonoSm)}>
									全 {timeline.items.length} LOG ENTRIES · {years.length} STATIONS
								</span>
							</span>
						}
					>
						{years.map(([year, items], i) => (
							<section
								key={year}
								id={`activity-year-${year}`}
								className={sheet}
								aria-label={`${year} transect`}
								data-testid="activity-page"
								style={{ scrollMarginBlockStart: '6' }}
							>
								<div className={rail} aria-hidden="true">
									<span className={stationFlag}>
										TR-{String(i + 2).padStart(2, '0')} · {year}
									</span>
								</div>
								<div
									className={css({ padding: { base: '10 5', lg: '14 10' }, position: 'relative' })}
								>
									<span className={sheetTag}>
										SHT.{String(i + 2).padStart(2, '0')} / {items.length} LOG
									</span>
									<p className={css({ ...noteMonoSm, margin: '0' })}>{year} — survey station</p>
									<div className={css({ marginBlockStart: '8' })}>
										{items.map((item) => (
											<LogLine key={item.id} item={item} />
										))}
									</div>
								</div>
							</section>
						))}
					</Disclosure>
				</div>

				{/* end of transect */}
				<section
					className={cx(
						sheet,
						css({ background: 'bg.inverse', color: 'text.inverse', borderTopColor: 'transparent' }),
					)}
				>
					<div className={rail} aria-hidden="true" />
					<div style={toneRebinds('inverse')}>
						<div className={css({ padding: { base: '10 5', lg: '14 10' }, maxWidth: '44rem' })}>
							<span className={cx(sheetTag, css({ color: 'text.default' }))}>END OF TRANSECT</span>
							<h2
								className={css(pageTitleFlush, {
									marginBlockStart: '3',
									fontSize: { base: '2xl', lg: '3xl' },
								})}
							>
								この活動について話す
							</h2>
							<p className={css({ marginBlockStart: '4', opacity: 0.85 })}>
								記録の元データは portfolio の case study
								と現在地の記録にも展開しています。仕事の相談・掲載の訂正は contact の verified
								channel からどうぞ。
							</p>
							<div className={css({ marginBlockStart: '8' })}>
								<Button as="a" href="/contact" variant="primary">
									<span lang="ja">Contact を見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
								</Button>
							</div>
						</div>
					</div>
				</section>
			</main>
		</>
	);
}

/**
 * YearProfile — records-per-year as instrument tapes, each divided
 * into twelve month columns (Issue #1266 round 5/6). Real counts
 * from `groupByYear`; mono readout cells on a survey-tape track,
 * matching the field-ledger sheet grammar. Tape length is the
 * year's share of the busiest year; column height is that month's
 * share of the busiest month anywhere in the archive, so intensity
 * compares ACROSS transects. Columns always run JAN→DEC — position,
 * not hue, is the non-colour channel; the ink fill only reinforces.
 */
const monthGridStyle = css({
	display: 'grid',
	gridTemplateColumns: 'repeat(12, 1fr)',
	gap: '1px',
	height: '100%',
});

const monthCellStyle = css({
	display: 'flex',
	alignItems: 'flex-end',
	height: '100%',
	minWidth: 0,
});

const monthBarStyle = css({
	display: 'block',
	width: '100%',
	backgroundColor: 'bg.accent',
});

const MONTH_KEYS = [
	'JAN',
	'FEB',
	'MAR',
	'APR',
	'MAY',
	'JUN',
	'JUL',
	'AUG',
	'SEP',
	'OCT',
	'NOV',
	'DEC',
] as const;

/**
 * TransectTape — the whole archive plotted on one survey tape
 * (Issue #1266 round 19). Every record's recorded `at` becomes a
 * stake at its proportional position between the first record
 * and the observation mark; stake colour carries the kind. The
 * archive's density is measured before any station is opened.
 */
const KIND_VAR: Readonly<Record<ActivityTimelineKind, string>> = {
	release: 'var(--colors-accent-field-code)',
	article: 'var(--colors-accent-field-writing)',
	work: 'var(--colors-accent-field-design)',
};

/**
 * Kind is carried by FORM as well as colour — the archive is mostly
 * `work` records, so hue alone leaves the tape reading monochrome.
 * Triangle = release, stake = article, diamond = work: survey
 * markers, not just paint.
 */
const KIND_FORM: Readonly<
	Record<
		ActivityTimelineKind,
		{ clipPath?: string; transform: string; width?: string; height?: string }
	>
> = {
	release: {
		clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)',
		transform: '',
	},
	article: { transform: '' },
	work: { transform: 'rotate(45deg)', width: '10px', height: '10px' },
};

const KIND_ORDER: readonly ActivityTimelineKind[] = ['release', 'article', 'work'];

function TransectTape({
	items,
	observedAt,
}: {
	items: readonly ActivityTimelineItem[];
	observedAt: string;
}) {
	const pts = items
		.map((item) => ({ item, t: Date.parse(item.at) }))
		.filter((p) => !Number.isNaN(p.t))
		.sort((a, b) => a.t - b.t);
	if (pts.length < 2) return null;
	const t0 = pts[0].t;
	const genT = Date.parse(observedAt);
	const t1 = Math.max(pts[pts.length - 1].t, Number.isNaN(genT) ? 0 : genT);
	const span = Math.max(1, t1 - t0);
	const pct = (t: number) => Math.min(99.4, Math.max(0.6, ((t - t0) / span) * 100));
	const yearTicks = [...new Set(pts.map((p) => new Date(p.t).getUTCFullYear()))].sort(
		(a, b) => a - b,
	);
	// Lane packing — records nearer than LANE_GAP percent share
	// vertical lanes, so co-located stakes stay individually
	// distinguishable instead of collapsing into one blob.
	const LANE_GAP = 1.6;
	const laneEnds: number[] = [];
	const laneOf = new Map<string, number>();
	let maxLane = 0;
	for (const p of pts) {
		const x = pct(p.t);
		let lane = laneEnds.findIndex((end) => x - end >= LANE_GAP);
		if (lane === -1) lane = laneEnds.length;
		laneEnds[lane] = x;
		laneOf.set(p.item.id, lane);
		if (lane > maxLane) maxLane = lane;
	}
	// Stack counts — runs of ≥5 records at nearly the same position
	// get a ×N label above the tallest lane, so a dense day reads as
	// a counted stack instead of a ladder of stakes to count by eye.
	const STACK_GAP = 1.0;
	const stacks: { x: number; count: number; topLane: number }[] = [];
	let cur: { firstX: number; lastX: number; count: number; topLane: number } | null = null;
	for (const p of pts) {
		const x = pct(p.t);
		const lane = laneOf.get(p.item.id) ?? 0;
		if (cur && x - cur.lastX <= STACK_GAP) {
			cur.lastX = x;
			cur.count += 1;
			cur.topLane = Math.max(cur.topLane, lane);
		} else {
			if (cur && cur.count >= 5)
				stacks.push({ x: cur.firstX, count: cur.count, topLane: cur.topLane });
			cur = { firstX: x, lastX: x, count: 1, topLane: lane };
		}
	}
	if (cur && cur.count >= 5) stacks.push({ x: cur.firstX, count: cur.count, topLane: cur.topLane });
	const LANE_H = 15;
	return (
		<div className={css({ paddingBlockStart: '10', paddingBlockEnd: '4' })}>
			<div
				className={css({ position: 'relative' })}
				style={{ height: `${96 + maxLane * LANE_H}px` }}
			>
				{yearTicks.map((y) => {
					const first = Date.UTC(y, 0, 1);
					if (first < t0 || first > t1) return null;
					return (
						<span key={y}>
							<span
								style={{ left: `${pct(first)}%` }}
								className={css({
									...noteMonoSm,
									position: 'absolute',
									top: '0',
									transform: 'translateX(-50%)',
								})}
							>
								{y}
							</span>
							<span
								aria-hidden="true"
								style={{ left: `${pct(first)}%` }}
								className={css({
									position: 'absolute',
									top: '18px',
									width: '1px',
									height: '6px',
									transform: 'translateX(-50%)',
									background: 'border.strong',
								})}
							/>
						</span>
					);
				})}
				<div
					className={css({
						position: 'absolute',
						left: '0',
						right: '0',
						bottom: '10px',
						height: '0',
						borderTopWidth: '2px',
						borderTopStyle: 'dashed',
						borderTopColor: 'border.strong',
					})}
				/>
				{pts.map(({ item, t }) => (
					<span
						key={item.id}
						title={`${item.at.slice(0, 10)} — ${item.title}`}
						style={{
							left: `min(max(${pct(t)}%, 8px), calc(100% - 8px))`,
							bottom: `${10 + (laneOf.get(item.id) ?? 0) * LANE_H}px`,
							background: KIND_VAR[item.kind],
							clipPath: KIND_FORM[item.kind].clipPath,
							width: KIND_FORM[item.kind].width,
							height: KIND_FORM[item.kind].height,
							transform: `translateX(-50%) ${KIND_FORM[item.kind].transform}`,
						}}
						className={css({
							position: 'absolute',
							width: '6px',
							height: '14px',
						})}
					/>
				))}
				{stacks.map((s) => (
					<span
						key={`stack-${s.x}`}
						style={{
							left: `${Math.min(s.x, 95)}%`,
							bottom: `${26 + s.topLane * LANE_H}px`,
						}}
						className={css({
							...noteMonoSm,
							position: 'absolute',
							transform: 'translateX(-50%)',
							color: 'text.muted',
						})}
					>
						×{s.count}
					</span>
				))}
				{!Number.isNaN(genT) && genT >= t0 && genT <= t1 ? (
					<span
						style={{ left: `min(max(${pct(genT)}%, 8px), calc(100% - 8px))` }}
						className={css({
							position: 'absolute',
							bottom: '10px',
							width: '8px',
							height: '8px',
							transform: 'translate(-50%, -50%) rotate(45deg)',
							background: 'text.default',
						})}
					/>
				) : null}
			</div>
			<div
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					gap: '6',
					alignItems: 'center',
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.subtle',
					paddingBlockStart: '3',
				})}
			>
				{KIND_ORDER.map((kind) => (
					<span
						key={kind}
						className={css({
							...noteMonoSm,
							display: 'inline-flex',
							alignItems: 'center',
							gap: '2',
						})}
					>
						<span
							aria-hidden="true"
							style={{
								background: KIND_VAR[kind],
								clipPath: KIND_FORM[kind].clipPath,
								transform: KIND_FORM[kind].transform || undefined,
								width: KIND_FORM[kind].transform ? '8px' : undefined,
								height: KIND_FORM[kind].transform ? '8px' : undefined,
							}}
							className={css({
								display: 'inline-block',
								width: '6px',
								height: '10px',
							})}
						/>
						{ACTIVITY_KIND_LABELS_JA[kind]}
					</span>
				))}
				<span
					className={css({
						...noteMonoSm,
						display: 'inline-flex',
						alignItems: 'center',
						gap: '2',
						color: 'text.muted',
					})}
				>
					<span
						aria-hidden="true"
						className={css({
							display: 'inline-block',
							width: '8px',
							height: '8px',
							transform: 'rotate(45deg)',
							background: 'text.default',
						})}
					/>
					OBS
				</span>
				<span className={css({ ...noteMonoSm, marginInlineStart: 'auto', color: 'text.muted' })}>
					{pts[0].item.at.slice(0, 10)} → OBS {observedAt.slice(0, 10)}
				</span>
			</div>
		</div>
	);
}

function monthCounts(items: readonly ActivityTimelineItem[]): number[] {
	const counts = new Array<number>(12).fill(0);
	for (const item of items) {
		const month = Number.parseInt(item.at.slice(5, 7), 10);
		if (month >= 1 && month <= 12) counts[month - 1] += 1;
	}
	return counts;
}

function YearProfile({
	years,
}: {
	years: readonly (readonly [string, readonly ActivityTimelineItem[]])[];
}) {
	const max = Math.max(1, ...years.map(([, items]) => items.length));
	const monthMax = Math.max(1, ...years.flatMap(([, items]) => monthCounts(items)));
	return (
		<div>
			<p className={css({ ...noteMonoSm, margin: '8 0 0' })}>
				TAPE COLUMNS JAN→DEC · HEIGHT = MONTHLY COUNT
			</p>
			<ol
				className={css({
					listStyle: 'none',
					margin: '8 0 0',
					padding: '0',
					display: 'grid',
					gap: '3',
				})}
			>
				{years.map(([year, items]) => {
					const months = monthCounts(items);
					return (
						<li key={year}>
							<a
								href={`#activity-year-${year}`}
								onClick={() => {
									const archive = document.getElementById('activity-archive');
									if (archive instanceof HTMLDetailsElement) archive.open = true;
								}}
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '3.5rem 1fr 3rem', lg: '5rem 1fr 4rem' },
									gap: '4',
									alignItems: 'center',
									color: 'inherit',
									textDecoration: 'none',
									_hover: { color: 'text.accent' },
									_focusVisible: focusRing,
								})}
							>
								<span className={css({ ...noteMonoSm, fontFamily: 'mono' })}>{year}</span>
								<span
									aria-hidden="true"
									className={css({
										display: 'block',
										height: '1.25rem',
										backgroundColor: 'bg.subtle',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: 'border.subtle',
										position: 'relative',
									})}
								>
									<span
										className={css({
											position: 'absolute',
											insetBlock: '0',
											insetInlineStart: '0',
											padding: '1px',
										})}
										style={{ width: `${Math.max(4, (items.length / max) * 100)}%` }}
									>
										<span className={monthGridStyle}>
											{MONTH_KEYS.map((key, month) => (
												<span key={key} className={monthCellStyle}>
													{months[month] > 0 ? (
														<span
															className={monthBarStyle}
															style={{
																height: `${Math.max(8, (months[month] / monthMax) * 100)}%`,
															}}
														/>
													) : null}
												</span>
											))}
										</span>
									</span>
								</span>
								<span
									className={css({
										...noteMonoSm,
										fontFamily: 'mono',
										textAlign: 'end',
										fontVariantNumeric: 'tabular-nums',
									})}
								>
									{items.length}
								</span>
							</a>
						</li>
					);
				})}
			</ol>
		</div>
	);
}

function Readout({ label, value, small }: { label: string; value: string; small?: boolean }) {
	return (
		<div className={cx(panel, css({ padding: '4' }))}>
			<p className={css({ ...noteMonoSm, margin: '0' })}>{label}</p>
			<p
				className={cx(
					readout,
					css({ fontSize: small ? 'lg' : { base: '2xl', md: '4xl' }, marginBlockStart: '2' }),
				)}
			>
				{value}
			</p>
		</div>
	);
}

function ObservationBoard({
	highlights,
	sources,
}: { highlights: ActivityHighlights; sources: ActivityPageModel['timeline']['sources'] }) {
	const maxCommits = Math.max(1, ...highlights.measures.map((m) => m.commits));
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: '6fr 6fr' },
				gap: '8',
				marginBlockStart: '8',
			})}
		>
			<div>
				<p className={css({ ...noteMonoSm, margin: '0 0 4' })}>MEASURED CONTRIBUTIONS</p>
				{highlights.measures.length === 0 ? (
					<p className={css({ ...noteMonoSm, color: 'text.muted' })}>no measurements in window</p>
				) : (
					highlights.measures.slice(0, 6).map((m) => (
						<div key={m.name} className={css({ marginBlockEnd: '4' })}>
							<div
								className={css({
									display: 'flex',
									justifyContent: 'space-between',
									gap: '4',
									...noteMonoSm,
								})}
							>
								<span>{m.name}</span>
								<span className={css({ fontFamily: 'mono' })}>
									{m.commits}c · {m.pullRequests ?? 0}pr
								</span>
							</div>
							<div
								className={css({
									height: '10px',
									background: 'bg.subtle',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'border.subtle',
									marginBlockStart: '1',
								})}
							>
								<div
									className={css({
										height: '100%',
										background: 'bg.inverse',
									})}
									style={{
										width: `${Math.round((m.commits / maxCommits) * 100)}%`,
									}}
								/>
							</div>
						</div>
					))
				)}
				<p className={css({ ...noteMonoSm, margin: '8 0 4' })}>SELECTED WORKS</p>
				{highlights.works.slice(0, 3).map((w) => (
					<a
						key={w.slug}
						href={w.href}
						className={cx(
							panel,
							css({
								display: 'block',
								textDecoration: 'none',
								color: 'inherit',
								marginBlockEnd: '3',
							}),
						)}
					>
						{/* the card itself is the link — the thumb must not
						    nest a second anchor inside it. */}
						{w.cover ? (
							<div className={thumbBox}>
								<img src={w.cover.url} alt={w.cover.alt} loading="lazy" className={thumbImg} />
							</div>
						) : null}
						<div className={css({ padding: '3' })}>
							<p className={css({ ...bodySansMdReset, fontWeight: '700', margin: '0' })}>
								{w.title}
							</p>
							{w.periodLabel ? (
								<p className={css({ ...noteMonoSm, margin: '1 0 0', color: 'text.muted' })}>
									{w.periodLabel}
								</p>
							) : null}
						</div>
					</a>
				))}
			</div>
			<div>
				<p className={css({ ...noteMonoSm, margin: '0 0 4' })}>NEWEST RELEASES</p>
				{highlights.releases.length === 0 ? (
					<p className={css({ ...noteMonoSm, color: 'text.muted' })}>no releases recorded</p>
				) : (
					highlights.releases.map((r) => <LogLine key={r.id} item={r} compact />)
				)}
				<p className={css({ ...noteMonoSm, margin: '8 0 4' })}>SOURCE STATUS</p>
				<div className={cx(panel, css({ padding: '4' }))}>
					{sources.map((s) => (
						<p
							key={s.id}
							className={css({
								...noteMonoSm,
								margin: '1 0',
								display: 'flex',
								justifyContent: 'space-between',
								gap: '4',
							})}
						>
							<span>{ACTIVITY_SOURCE_LABELS_JA[s.id] ?? s.id}</span>
							<span className={css({ fontFamily: 'mono' })}>
								{ACTIVITY_SOURCE_STATUS_LABELS_JA[s.status]}
							</span>
						</p>
					))}
				</div>
			</div>
		</div>
	);
}

function WorkThumb({
	cover,
	href,
}: { cover: NonNullable<ActivityTimelineItem['cover']>; href: string }) {
	const img = <img src={cover.url} alt={cover.alt} loading="lazy" className={thumbImg} />;
	return (
		<div className={thumbBox}>
			<a
				href={href}
				className={css({ display: 'block', width: '100%', height: '100%' })}
				{...externalAttrs(href)}
			>
				{img}
			</a>
		</div>
	);
}

function LogLine({ item, compact }: { item: ActivityTimelineItem; compact?: boolean }) {
	return (
		<div className={logLine} data-timeline-item={item.id}>
			<span className={css({ ...tabularDateSm, fontFamily: 'mono', color: 'text.muted' })}>
				{itemDate(item)}
			</span>
			<span className={css({ ...noteMonoSm, fontFamily: 'mono' })}>
				{ACTIVITY_KIND_LABELS_JA[item.kind]}·{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
			</span>
			<div className={css({ minWidth: '0' })}>
				{item.href ? (
					<a href={item.href} className={entryLink} {...externalAttrs(item.href)}>
						{item.title}
					</a>
				) : (
					<span className={css({ ...bodySansMdReset, fontWeight: '600' })}>{item.title}</span>
				)}
				{item.relatedWork ? (
					<TextLink
						href={item.relatedWork.href}
						className={css({ display: 'inline-block', marginBlockStart: '1' })}
					>
						関連作品: {item.relatedWork.title}
					</TextLink>
				) : null}
			</div>
			{!compact && item.cover ? (
				<div className={css({ width: { md: '7rem' } })}>
					<CoverThumb item={item} />
				</div>
			) : null}
		</div>
	);
}
