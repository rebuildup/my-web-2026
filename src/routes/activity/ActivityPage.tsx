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
import { coverGrade } from '../../editorial/venue/cover-grade';
import { VenueRoom } from '../../editorial/venue/floor-plan';

/**
 * `/activity` — the-venue redesign (Issue #1266, round 3).
 *
 * The page is a retrospective wing, not a sectioned document:
 *   - the ENTRANCE HALL states the exhibition — wall text, the
 *     observation figures, and the highlights hung as the lobby
 *     vitrine;
 *   - each YEAR is a gallery room (`VenueRoom` threshold + door
 *     plate), its entries hung as pieces — covers as artworks,
 *     releases/articles as didactic panels — with museum labels;
 *     - the EXIT passes through to contact.
 *
 * Same `ActivityPageModel`; no fact is re-derived here.
 */

const hall = css({
	position: 'relative',
	paddingBlock: { base: '14', lg: '24' },
	// The entrance hall runs full-measure, so on wide viewports its
	// wall text must clear the fixed floor plan card on the left.
	paddingInlineStart: { base: '0', lg: '12rem' },
});

const wallText = css({ maxWidth: '44rem' });

const vitrine = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const pieceFrame = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.canvas',
	padding: '3',
});

const mat = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
	padding: '3',
});

const labelPlate = css({
	...noteMonoSm,
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
	paddingBlockStart: '2',
	marginBlockStart: '2',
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

/**
 * The wing directory's composition key (Issue #1266 round 6): each
 * room card carries a twelve-column strip — one column per month,
 * height the month's share of the busiest month in the archive —
 * so the directory reads WHEN each year held its records, not only
 * how many. Columns always run JAN→DEC; position, not hue, is the
 * non-colour channel and the ink fill only reinforces it.
 */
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

/**
 * CorridorTimeline — the whole archive hung along one corridor
 * wall (Issue #1266 round 19). Every record's recorded `at` is a
 * wall label at its proportional position between the first
 * record and the observation mark; label colour carries the
 * kind. The wing's full chronology is on the wall before any
 * room is opened.
 */
const KIND_VAR: Readonly<Record<ActivityTimelineKind, string>> = {
	release: 'var(--colors-accent-field-code)',
	article: 'var(--colors-accent-field-writing)',
	work: 'var(--colors-accent-field-design)',
};

/**
 * Kind is carried by FORM as well as colour — the archive is mostly
 * `work` records, so hue alone leaves the corridor reading
 * monochrome. Round plinth = release, square plinth = article,
 * diamond = work: the vitrine's object shapes.
 */
const KIND_FORM: Readonly<
	Record<ActivityTimelineKind, { transform: string; borderRadius: string }>
> = {
	release: { transform: '', borderRadius: '50%' },
	article: { transform: '', borderRadius: '0' },
	work: { transform: 'rotate(45deg)', borderRadius: '0' },
};

const KIND_ORDER: readonly ActivityTimelineKind[] = ['release', 'article', 'work'];

function CorridorTimeline({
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
	// vertical lanes, so co-located plinths stay individually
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
	// a counted stack instead of a plinth ladder to count by eye.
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
	const LANE_H = 13;
	return (
		<div className={css({ padding: '6' })}>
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
				{/* the corridor floor line */}
				<div
					className={css({
						position: 'absolute',
						left: '0',
						right: '0',
						bottom: '14px',
						height: '0',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'border.strong',
					})}
				/>
				{pts.map(({ item, t }) => (
					<span
						key={item.id}
						title={`${item.at.slice(0, 10)} — ${item.title}`}
						style={{
							left: `min(max(${pct(t)}%, 10px), calc(100% - 10px))`,
							bottom: `${9 + (laneOf.get(item.id) ?? 0) * LANE_H}px`,
							background: KIND_VAR[item.kind],
							transform: `translateX(-50%) ${KIND_FORM[item.kind].transform}`,
							borderRadius: KIND_FORM[item.kind].borderRadius,
						}}
						className={css({
							position: 'absolute',
							width: '10px',
							height: '10px',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.strong',
						})}
					/>
				))}
				{stacks.map((s) => (
					<span
						key={`stack-${s.x}`}
						style={{
							left: `${Math.min(s.x, 95)}%`,
							bottom: `${21 + s.topLane * LANE_H}px`,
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
						style={{ left: `min(max(${pct(genT)}%, 10px), calc(100% - 10px))` }}
						className={css({
							position: 'absolute',
							bottom: '8px',
							width: '12px',
							height: '12px',
							transform: 'translateX(-50%)',
							borderRadius: 'full',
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
								transform: KIND_FORM[kind].transform || undefined,
								borderRadius: KIND_FORM[kind].borderRadius,
							}}
							className={css({
								display: 'inline-block',
								width: '8px',
								height: '8px',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.strong',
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
							width: '10px',
							height: '10px',
							borderRadius: 'full',
							background: 'text.default',
						})}
					/>
					OBS
				</span>
				<span className={css({ ...noteMonoSm, marginInlineStart: 'auto', color: 'text.muted' })}>
					{pts[0].item.at.slice(0, 10)} — OBSERVED {observedAt.slice(0, 10)}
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

function MonthStrip({
	items,
	monthMax,
}: {
	items: readonly ActivityTimelineItem[];
	monthMax: number;
}) {
	const months = monthCounts(items);
	return (
		<span aria-hidden="true" className={css({ display: 'block' })}>
			<span
				className={css({
					display: 'grid',
					gridTemplateColumns: 'repeat(12, 1fr)',
					gap: '1px',
					height: '1.5rem',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					padding: '1px',
				})}
			>
				{MONTH_KEYS.map((key, month) => (
					<span key={key} className={monthCellStyle}>
						{months[month] > 0 ? (
							<span
								className={monthBarStyle}
								style={{ height: `${Math.max(10, (months[month] / monthMax) * 100)}%` }}
							/>
						) : null}
					</span>
				))}
			</span>
			<span
				className={css({
					display: 'grid',
					gridTemplateColumns: 'repeat(12, 1fr)',
					gap: '1px',
					marginBlockStart: '1',
					fontFamily: 'mono',
					fontSize: '2xs',
					letterSpacing: '0.04em',
					color: 'text.muted',
					textAlign: 'center',
				})}
			>
				{MONTH_KEYS.map((key) => (
					<span key={key}>{key.slice(0, 1)}</span>
				))}
			</span>
		</span>
	);
}

function PieceImage({ item, tall }: { item: ActivityTimelineItem; tall?: boolean }) {
	const cover = item.cover;
	if (!cover) return null;
	const img = (
		<img
			src={cover.url}
			alt={cover.alt}
			width={cover.width ?? undefined}
			height={cover.height ?? undefined}
			loading="lazy"
			className={css({
				...coverGrade,
				display: 'block',
				width: '100%',
				height: '100%',
				objectFit: 'cover',
			})}
		/>
	);
	return (
		<div
			className={css({
				background: 'bg.subtle',
				aspectRatio: tall ? '3 / 4' : '4 / 3',
				overflow: 'hidden',
			})}
		>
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
	const monthMax = Math.max(1, ...years.flatMap(([, items]) => monthCounts(items)));
	return (
		<>
			<SkipLink />

			{/* ENTRANCE HALL */}
			<header className={hall}>
				<div className={wallText}>
					<p className={css({ ...noteMonoSm, margin: '0' })}>
						my-web-2026 · /activity · Retrospective Wing
					</p>
					<h1
						id="activity-hero-title"
						className={css(pageTitleFlush, {
							marginBlockStart: '4',
							fontSize: { base: '3xl', lg: '6xl' },
						})}
					>
						活動の記録
						<span
							className={css({
								display: 'block',
								fontFamily: 'mono',
								fontSize: '0.3em',
								fontWeight: '400',
								color: 'text.muted',
								letterSpacing: '0.1em',
							})}
						>
							THE RETROSPECTIVE WING — AN EDITED RECORD
						</span>
					</h1>
					<p className={css(ledeSansLg, { marginBlockStart: '6', textWrap: 'pretty' })}>
						GitHub のリリースと Portfolio
						の公開作品を一つの記録に編集した回顧展です。観測窓の計測値・選定作品・直近のリリースをロビーのヴァitrine
						に掲げ、全記録は年ごとの展示室に年代順で配しています。
					</p>
					<div
						className={css({ display: 'flex', gap: '8', flexWrap: 'wrap', marginBlockStart: '8' })}
					>
						<Figure
							value={highlights.windowDays !== null ? `${highlights.windowDays}` : '—'}
							label="day observation window"
						/>
						<Figure
							value={
								highlights.repoCount
									? String(highlights.repoCount.public + highlights.repoCount.private)
									: '—'
							}
							label="repositories observed"
						/>
						<Figure value={String(timeline.items.length)} label="records on view" />
					</div>
				</div>
				<div className={css({ marginBlockStart: '12' })}>
					<Vitrine highlights={highlights} sources={timeline.sources} />
				</div>
				{/* the curator's round — Melty takes the hall on his
				    rounds while the visitor reads the wall. */}
				<MeltyActor
					schedule={[
						{ until: 0.3, strip: 'run-left' },
						{ until: 0.7, strip: 'dash-turn' },
						{ until: 1, strip: 'wave' },
					]}
					width={96}
					height={104}
					className={css({
						position: 'absolute',
						right: { base: '6%', lg: '10%' },
						bottom: '10%',
						pointerEvents: 'none',
					})}
				/>
			</header>

			<main id="main" className={css({ paddingInlineStart: { base: '0', lg: '12rem' } })}>
				{/* the wing — one room per year, folded to one disclosure
				    (Issue #1319): the full record stays in the DOM but the
				    rooms open on demand. */}
				<div data-testid="activity-timeline">
					<div
						data-testid="activity-source-status"
						className={cx(
							vitrine,
							css({
								display: 'flex',
								flexWrap: 'wrap',
								gap: '6',
								alignItems: 'baseline',
								padding: '4',
								marginBlock: '8',
							}),
						)}
					>
						{timeline.sources.map((s) => (
							<span
								key={s.id}
								className={css({
									...noteMonoSm,
									margin: '0',
									paddingInlineEnd: '5',
									borderRightWidth: '1px',
									borderRightStyle: 'solid',
									borderRightColor: 'border.subtle',
								})}
							>
								{ACTIVITY_SOURCE_LABELS_JA[s.id] ?? s.id}
								<span className={css({ color: 'text.muted' })}>
									{' '}
									· {ACTIVITY_SOURCE_STATUS_LABELS_JA[s.status]}
								</span>
							</span>
						))}
						<span
							className={css({
								...noteMonoSm,
								margin: '0',
								color: 'text.muted',
								paddingInlineStart: '5',
							})}
						>
							観測日 {timeline.generatedAt.slice(0, 10)}
						</span>
					</div>
					{/* the wing directory — every year's room listed with
					    its piece count, so the archive's shape is on the
					    wall before any door is opened. */}
					<nav aria-label="Archive wing directory" className={css({ marginBlock: '8' })}>
						<p className={css({ ...noteMonoSm, margin: '0 0 4' })}>
							WING DIRECTORY
							<span className={css({ marginInlineStart: '5' })}>
								strip columns run JAN→DEC — height is the month's record count
							</span>
						</p>
						<ol
							className={css({
								listStyle: 'none',
								margin: '0',
								padding: '0',
								display: 'grid',
								gridTemplateColumns: {
									base: 'repeat(2, 1fr)',
									sm: 'repeat(3, 1fr)',
									lg: 'repeat(6, 1fr)',
								},
								gap: '3',
							})}
						>
							{years.map(([year, items], i) => (
								<li key={year}>
									<a
										href={`#activity-year-${year}`}
										onClick={() => {
											const archive = document.getElementById('activity-archive');
											if (archive instanceof HTMLDetailsElement) archive.open = true;
										}}
										className={cx(
											vitrine,
											css({
												display: 'flex',
												flexDirection: 'column',
												gap: '1',
												padding: '4',
												textDecoration: 'none',
												color: 'inherit',
												_hover: { borderColor: 'border.strong' },
												_focusVisible: focusRing,
											}),
										)}
									>
										<span className={css({ ...noteMonoSm, fontFamily: 'mono' })}>
											R.{String(i + 1).padStart(2, '0')} · {year}
										</span>
										<span
											className={css({
												fontFamily: 'heading',
												fontSize: 'xl',
												fontWeight: '700',
												fontVariantNumeric: 'tabular-nums',
											})}
										>
											{items.length}
											<span className={css({ ...noteMonoSm, fontFamily: 'sans' })}>
												{items.length === 1 ? ' work' : ' works'}
											</span>
										</span>
										<MonthStrip items={items} monthMax={monthMax} />
									</a>
								</li>
							))}
						</ol>
					</nav>
					{/* the corridor wall — every record hung along one
					    timeline before any year's room is opened. */}
					<div className={cx(vitrine, css({ marginBlock: '8' }))}>
						<p className={css({ ...noteMonoSm, margin: '0', padding: '4 6 0' })}>
							CORRIDOR TIMELINE
							<span className={css({ marginInlineStart: '5', color: 'text.muted' })}>
								each marker is one record — position is its recorded date
							</span>
						</p>
						<CorridorTimeline items={timeline.items} observedAt={timeline.generatedAt} />
					</div>
					<Disclosure
						id="activity-archive"
						data-testid="activity-archive"
						summary={
							<span className={css({ display: 'flex', gap: '4', alignItems: 'baseline' })}>
								<span className={cx(vitrine, css({ padding: '1 3' }))}>ARCHIVE WING</span>
								<span className={css(noteMonoSm)}>
									全 {timeline.items.length} WORK{timeline.items.length === 1 ? '' : 'S'} ·{' '}
									{years.length} ROOM{years.length === 1 ? '' : 'S'}
								</span>
							</span>
						}
					>
						{years.map(([year, items], i) => (
							<VenueRoom
								key={year}
								code={`R.${String(i + 1).padStart(2, '0')}`}
								label={year}
								no={`/ ${items.length} WORK${items.length === 1 ? '' : 'S'}`}
							>
								<section
									id={`activity-year-${year}`}
									className={css({
										paddingBlock: { base: '12', lg: '16' },
										paddingInline: { base: '5', lg: '10' },
										scrollMarginBlockStart: '6',
									})}
									aria-label={`${year} gallery`}
									data-testid="activity-page"
								>
									<div className={wallText}>
										<p className={css({ ...noteMonoSm, margin: '0' })}>DIDACTIC LABEL</p>
										<h2
											className={css(pageTitleFlush, {
												marginBlockStart: '2',
												fontSize: { base: 'xl', lg: '2xl' },
											})}
										>
											{year} — {items.length} records
										</h2>
									</div>
									<div
										className={css({
											display: 'grid',
											gridTemplateColumns: {
												base: '1fr',
												sm: 'repeat(2, 1fr)',
												lg: 'repeat(3, 1fr)',
											},
											gap: '6',
											marginBlockStart: '8',
										})}
									>
										{items.map((item, j) => (
											<Piece key={item.id} item={item} tall={j % 3 === 1} />
										))}
									</div>
								</section>
							</VenueRoom>
						))}
					</Disclosure>
				</div>

				{/* EXIT */}
				<VenueRoom code="EXIT" label="Contact" no="/ NEXT">
					<section
						className={css({
							paddingBlock: { base: '12', lg: '16' },
							paddingInline: { base: '5', lg: '10' },
							maxWidth: '44rem',
						})}
						aria-labelledby="activity-closing-heading"
					>
						<p className={css({ ...noteMonoSm, margin: '0' })}>EXIT THROUGH THE LOBBY</p>
						<h2
							id="activity-closing-heading"
							className={css(pageTitleFlush, {
								marginBlockStart: '3',
								fontSize: { base: '2xl', lg: '4xl' },
							})}
						>
							この活動について話す
						</h2>
						<p className={css({ marginBlockStart: '4', opacity: 0.85 })}>
							記録の元データは portfolio の case study
							と現在地の記録にも展開しています。仕事の相談・掲載の訂正は contact の verified channel
							からどうぞ。
						</p>
						<div className={css({ marginBlockStart: '8' })}>
							<Button as="a" href="/contact" variant="primary">
								<span lang="ja">Contact を見る</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
							</Button>
						</div>
					</section>
				</VenueRoom>
			</main>
		</>
	);
}

function Figure({ value, label }: { value: string; label: string }) {
	return (
		<div className={cx(vitrine, css({ padding: '5', minWidth: '9rem' }))}>
			<p
				className={css({
					fontFamily: 'heading',
					fontSize: { base: '3xl', lg: '5xl' },
					fontWeight: '800',
					lineHeight: '1',
					fontVariantNumeric: 'tabular-nums',
					margin: '0',
				})}
			>
				{value}
			</p>
			<p className={cx(labelPlate, css({ marginBlockStart: '3' }))}>{label}</p>
		</div>
	);
}

function Vitrine({
	highlights,
	sources,
}: { highlights: ActivityHighlights; sources: ActivityPageModel['timeline']['sources'] }) {
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
				gap: '6',
			})}
		>
			{/* the vitrine — measured contributions as the display */}
			<div data-testid="activity-highlights" className={cx(vitrine, css({ padding: '6' }))}>
				<p className={css({ ...noteMonoSm, margin: '0' })}>THE VITRINE — WHAT THE RECORD PROVES</p>
				{highlights.measures.length > 0 ? (
					<div className={css({ marginBlockStart: '5' })}>
						{highlights.measures.slice(0, 3).map((m) => (
							<div
								key={m.name}
								className={css({
									display: 'flex',
									justifyContent: 'space-between',
									gap: '4',
									paddingBlock: '2',
									borderTopWidth: '1px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.subtle',
								})}
							>
								<span className={css(bodySansMdReset)}>{m.name}</span>
								<span className={css({ ...tabularDateSm, fontFamily: 'mono' })}>
									{m.commits} commits · {m.pullRequests ?? 0} PRs / {m.windowDays}d
								</span>
							</div>
						))}
					</div>
				) : (
					<p className={css({ ...noteMonoSm, color: 'text.muted', marginBlockStart: '4' })}>
						no measurements in window
					</p>
				)}
				{highlights.works.length > 0 ? (
					<div className={css({ marginBlockStart: '6' })}>
						{highlights.works.slice(0, 2).map((w) => (
							<a
								key={w.slug}
								href={w.href}
								className={css({
									display: 'block',
									textDecoration: 'none',
									color: 'inherit',
									marginBlockEnd: '4',
								})}
							>
								{w.cover ? (
									<div
										className={css({
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'border.strong',
											padding: '2',
											background: 'bg.surface',
										})}
									>
										<img
											src={w.cover.url}
											alt={w.cover.alt}
											loading="lazy"
											className={css({
												...coverGrade,
												display: 'block',
												width: '100%',
												aspectRatio: '16 / 9',
												objectFit: 'cover',
											})}
										/>
									</div>
								) : null}
								<p
									className={css({ ...bodySansMdReset, fontWeight: '700', marginBlockStart: '2' })}
								>
									{w.title}
								</p>
								{w.periodLabel ? (
									<p className={css({ ...noteMonoSm, color: 'text.muted', margin: '1 0 0' })}>
										{w.periodLabel}
									</p>
								) : null}
							</a>
						))}
					</div>
				) : null}
			</div>
			{/* newest releases — the desk ledger */}
			<div className={cx(vitrine, css({ padding: '6' }))}>
				<p className={css({ ...noteMonoSm, margin: '0' })}>NEWEST RELEASES</p>
				{highlights.releases.length === 0 ? (
					<p className={css({ ...noteMonoSm, color: 'text.muted', marginBlockStart: '4' })}>
						no releases recorded
					</p>
				) : (
					highlights.releases.map((r) => (
						<div
							key={r.id}
							className={css({
								display: 'flex',
								gap: '4',
								alignItems: 'baseline',
								paddingBlock: '2',
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'border.subtle',
							})}
						>
							<span
								className={css({
									...tabularDateSm,
									fontFamily: 'mono',
									color: 'text.muted',
									flexShrink: 0,
								})}
							>
								{itemDate(r)}
							</span>
							{r.href ? (
								<a href={r.href} className={entryLink} {...externalAttrs(r.href)}>
									{r.title}
								</a>
							) : (
								<span className={css(bodySansMdReset)}>{r.title}</span>
							)}
						</div>
					))
				)}
				<div
					className={css({
						marginBlockStart: '6',
						paddingBlockStart: '4',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'border.subtle',
					})}
				>
					<p className={css({ ...noteMonoSm, margin: '0 0 3' })}>SOURCES ON VIEW</p>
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

function Piece({ item, tall }: { item: ActivityTimelineItem; tall?: boolean }) {
	return (
		<figure className={css({ margin: '0' })} data-timeline-item={item.id}>
			<div className={pieceFrame}>
				<PieceImage item={item} tall={tall} />
				{item.relatedWork ? (
					<TextLink
						href={item.relatedWork.href}
						className={css({ display: 'inline-block', marginBlockStart: '2' })}
					>
						関連作品: {item.relatedWork.title}
					</TextLink>
				) : null}
			</div>
			<figcaption className={mat}>
				{item.href ? (
					<a href={item.href} className={entryLink} {...externalAttrs(item.href)}>
						{item.title}
					</a>
				) : (
					<span className={css({ ...bodySansMdReset, fontWeight: '600' })}>{item.title}</span>
				)}
				<p className={labelPlate}>
					{itemDate(item)} · {ACTIVITY_KIND_LABELS_JA[item.kind]} ·{' '}
					{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
				</p>
			</figcaption>
		</figure>
	);
}
