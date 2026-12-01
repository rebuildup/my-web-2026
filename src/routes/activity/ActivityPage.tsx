import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	type ActivityHighlights,
	type ActivityPageModel,
	type ActivityTimeline,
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
import {
	GrainOverlay,
	MeltyActor,
	SpatialRail,
	SpatialReveal,
	SpatialStage,
} from '../../editorial/spatial';
import { coverGrade } from '../../editorial/spatial/cover-grade';

/**
 * `/activity` — poster-plate redesign (Issue #1266, round 3).
 *
 * The page is an annual-report catalog, not a sectioned document:
 *   - SPREAD 00 is a frontispiece — the observation window printed
 *     as a display-size year range, the title set against it, and
 *     the highlights reduced to three specimen figures;
 *   - SPREAD 01 is the highlight plate — measured contributions,
 *     selected works and newest releases hung as plates at varied
 *     scales on one asymmetric field;
 *   - SPREAD 02… are the archive — one spread per year, each opened
 *     by a margin numeral the size of a plate mark, entries set as
 *     catalog lines with hairline rules;
 *   - the colophon closes the volume.
 *
 * Same `ActivityPageModel`; no fact is re-derived here.
 */

const spread = css({
	position: 'relative',
	paddingBlock: { base: '16', lg: '24' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const spreadTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.2em',
});

const displayYear = css({
	fontFamily: 'heading',
	fontSize: { base: '6xl', lg: '9xl' },
	fontWeight: '800',
	lineHeight: '0.9',
	letterSpacing: '-0.04em',
	fontVariantNumeric: 'tabular-nums',
});

const plateFrame = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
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

function CoverThumb({ item, ratio = '4 / 3' }: { item: ActivityTimelineItem; ratio?: string }) {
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
		<div className={cx(thumbBox, css({ aspectRatio: ratio }))}>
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

function yearRange(timeline: ActivityTimeline): string {
	const years = timeline.items
		.map((i) => i.at.slice(0, 4))
		.filter(Boolean)
		.sort();
	if (years.length === 0) return '—';
	const first = years[0];
	const last = years[years.length - 1];
	return first === last ? first : `${first}—${last.slice(2)}`;
}

/**
 * ChronologyRule — the whole archive on one printed rule (Issue
 * #1266 round 19). Every record's recorded `at` is plotted at its
 * proportional position between the first record and the
 * observation date; the mark's colour carries the kind. This is
 * the shape of the record before any year is opened — the same
 * items the archive lists, never a re-derived statistic.
 */
const KIND_VAR: Readonly<Record<ActivityTimelineKind, string>> = {
	release: 'var(--colors-accent-field-code)',
	article: 'var(--colors-accent-field-writing)',
	work: 'var(--colors-accent-field-design)',
};

/**
 * Kind is carried by FORM as well as colour — the archive is mostly
 * `work` records, so hue alone leaves the strip reading monochrome.
 * Diamond = release, circle = article, square = work: the same
 * registration-mark grammar the plates use.
 */
const KIND_FORM: Readonly<
	Record<ActivityTimelineKind, { transform: string; borderRadius?: string }>
> = {
	release: { transform: 'rotate(45deg)' },
	article: { transform: '', borderRadius: '50%' },
	work: { transform: '' },
};

const KIND_ORDER: readonly ActivityTimelineKind[] = ['release', 'article', 'work'];

function ChronologyRule({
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
	// vertical lanes, so co-located marks stay individually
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
	// a counted stack instead of a ladder of marks to count by eye.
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
	const LANE_H = 14;
	return (
		<div className={css({ paddingBlockStart: '12', paddingBlockEnd: '4' })}>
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
							left: `min(max(${pct(t)}%, 8px), calc(100% - 8px))`,
							bottom: `${10 + (laneOf.get(item.id) ?? 0) * LANE_H}px`,
							background: KIND_VAR[item.kind],
							transform: `translateX(-50%) ${KIND_FORM[item.kind].transform}`,
							borderRadius: KIND_FORM[item.kind].borderRadius,
						}}
						className={css({
							position: 'absolute',
							width: '8px',
							height: '8px',
						})}
					/>
				))}
				{stacks.map((s) => (
					<span
						key={`stack-${s.x}`}
						style={{
							left: `${Math.min(s.x, 95)}%`,
							bottom: `${20 + s.topLane * LANE_H}px`,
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
							width: '1px',
							height: '72px',
							background: 'border.strong',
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
								width: '7px',
								height: '7px',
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
							width: '0',
							height: '10px',
							borderLeftWidth: '1px',
							borderLeftStyle: 'solid',
							borderLeftColor: 'border.strong',
							marginInline: '1px',
						})}
					/>
					OBS
				</span>
				<span className={css({ ...noteMonoSm, marginInlineStart: 'auto', color: 'text.muted' })}>
					{pts[0].item.at.slice(0, 10)} — OBS {observedAt.slice(0, 10)}
				</span>
			</div>
		</div>
	);
}

function groupByYear(items: readonly ActivityTimelineItem[]): [string, ActivityTimelineItem[]][] {
	const map = new Map<string, ActivityTimelineItem[]>();
	for (const item of items) {
		const y = item.at.slice(0, 4);
		const bucket = map.get(y);
		if (bucket) bucket.push(item);
		else map.set(y, [item]);
	}
	return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

export function ActivityPage({ model }: { model: ActivityPageModel }) {
	const { timeline, highlights } = model;
	const years = groupByYear(timeline.items);
	return (
		<>
			<SkipLink />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />

				{/* SPREAD 00 — frontispiece */}
				<header
					className={cx(
						spread,
						css({
							minHeight: { lg: '78vh' },
							display: 'flex',
							flexDirection: 'column',
							justifyContent: 'flex-end',
						}),
					)}
				>
					<span className={spreadTag}>SP.00 / FRONTISPIECE</span>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
							gap: { base: '8', lg: '12' },
							alignItems: 'end',
						})}
					>
						<div>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /activity</p>
							<h1
								id="activity-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '4',
									fontSize: { base: '4xl', lg: '7xl' },
								})}
							>
								活動の記録
								<span
									className={css({ display: 'block', fontSize: '0.35em', color: 'text.muted' })}
								>
									Activity — an edited record
								</span>
							</h1>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '6',
									maxWidth: '34rem',
									textWrap: 'pretty',
								})}
							>
								GitHub のリリースと Portfolio
								の公開作品を一つの記録に編集した年鑑です。数値は観測スナップショット、作品は
								editorial selection、日付は各ソースが記録した値だけを印刷します。
							</p>
						</div>
						<div className={css({ textAlign: { lg: 'end' } })}>
							<p className={displayYear} aria-hidden="true">
								{yearRange(timeline)}
							</p>
							<p className={css({ ...noteMonoSm, marginBlockStart: '3' })}>
								{timeline.items.length} records · observed {timeline.generatedAt.slice(0, 10)}
							</p>
						</div>
					</div>
					{/* the proofreader's assistant — Melty walks the
					    frontispiece while the visitor reads the record. */}
					<MeltyActor
						schedule={[
							{ until: 0.4, strip: 'run-left' },
							{ until: 0.7, strip: 'wave' },
							{ until: 1, strip: 'peek' },
						]}
						width={88}
						height={96}
						className={css({
							position: 'absolute',
							right: { base: '4%', lg: '8%' },
							bottom: '14%',
							pointerEvents: 'none',
						})}
					/>
				</header>

				<main id="main">
					{/* SPREAD 01 — the edited record */}
					<section className={spread} aria-labelledby="activity-highlights-heading">
						<span className={spreadTag}>SP.01 / THE EDITED RECORD</span>
						<SpatialReveal>
							<div
								data-testid="activity-highlights"
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
									gap: { base: '8', lg: '12' },
								})}
							>
								<div>
									<p className={css({ ...noteMonoSm, margin: '0' })}>HIGHLIGHTS</p>
									<h2
										id="activity-highlights-heading"
										className={css(pageTitleFlush, {
											marginBlockStart: '3',
											fontSize: { base: '2xl', lg: '4xl' },
										})}
									>
										この活動が示すこと
									</h2>
									<p
										className={css({
											...bodySansMdReset,
											marginBlockStart: '4',
											color: 'text.muted',
											maxWidth: '30rem',
										})}
									>
										生の時系列を読む前に、この記録が実際に観測・計測したことだけを編集して置きます。
									</p>
								</div>
								<HighlightPlates highlights={highlights} />
							</div>
						</SpatialReveal>
					</section>

					{/* SPREAD 01b — the year index: records per year drawn
					    as proportional bars from the same model, so the
					    archive's shape is visible before it is opened. */}
					<section className={spread} aria-labelledby="activity-years-heading">
						<span className={spreadTag}>SP.01b / YEAR INDEX</span>
						<SpatialReveal>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
									gap: { base: '8', lg: '12' },
									alignItems: 'start',
								})}
							>
								<div>
									<p className={css({ ...noteMonoSm, margin: '0' })}>BY YEAR</p>
									<h2
										id="activity-years-heading"
										className={css(pageTitleFlush, {
											marginBlockStart: '3',
											fontSize: { base: '2xl', lg: '4xl' },
										})}
									>
										年別の記録量
									</h2>
									<p
										className={css({
											...bodySansMdReset,
											marginBlockStart: '4',
											color: 'text.muted',
											maxWidth: '30rem',
										})}
									>
										各年の帯は左から1〜12月。帯の長さがその年の記録量、各列の高さがその月の記録数です。全件は下のアーカイブを開くと年ごとに並びます。
									</p>
								</div>
								<YearIndex years={years} />
							</div>
						</SpatialReveal>
					</section>

					{/* SPREAD 01c — the whole record on one rule: every
					    item's recorded date plotted between the first
					    record and the observation date. */}
					<section className={spread} aria-labelledby="activity-chronology-heading">
						<span className={spreadTag}>SP.01c / CHRONOLOGY</span>
						<SpatialReveal>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '4fr 8fr' },
									gap: { base: '8', lg: '12' },
									alignItems: 'start',
								})}
							>
								<div>
									<p className={css({ ...noteMonoSm, margin: '0' })}>ONE RULE</p>
									<h2
										id="activity-chronology-heading"
										className={css(pageTitleFlush, {
											marginBlockStart: '3',
											fontSize: { base: '2xl', lg: '4xl' },
										})}
									>
										通しの年表
									</h2>
									<p
										className={css({
											...bodySansMdReset,
											marginBlockStart: '4',
											color: 'text.muted',
											maxWidth: '30rem',
										})}
									>
										全記録を一つの罫に並べました。印の形と色が記録の種類、位置が記録日、右端の縦罫が観測日です。各年の内訳は下のアーカイブを開くと読めます。
									</p>
								</div>
								<ChronologyRule items={timeline.items} observedAt={timeline.generatedAt} />
							</div>
						</SpatialReveal>
					</section>

					{/* SPREAD 02… — the archive, folded to one disclosure
					    (Issue #1319): the full record stays in the DOM but
					    the year spreads open on demand. */}
					<div data-testid="activity-timeline">
						<div
							data-testid="activity-source-status"
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								gap: '6',
								alignItems: 'baseline',
								paddingBlock: '4',
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'border.subtle',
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
							className={css({ borderTopColor: 'border.strong' })}
							summary={
								<span className={css({ display: 'flex', gap: '4', alignItems: 'baseline' })}>
									<span className={spreadTag}>ARCHIVE</span>
									<span className={css(noteMonoSm)}>
										時系列アーカイブ — 全 {timeline.items.length} 件 · {years.length} 年分
									</span>
								</span>
							}
						>
							{years.map(([year, items], i) => (
								<section
									key={year}
									id={`activity-year-${year}`}
									className={spread}
									aria-label={`${year} archive`}
									data-testid="activity-page"
									style={{ scrollMarginBlockStart: '6' }}
								>
									<span className={spreadTag}>
										SP.{String(i + 2).padStart(2, '0')} / {year}
									</span>
									<div
										className={css({
											display: 'grid',
											gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
											gap: { base: '6', lg: '10' },
										})}
									>
										<p className={cx(displayYear, css({ color: 'text.muted' }))} aria-hidden="true">
											{year}
										</p>
										<div>
											<p className={css({ ...noteMonoSm, margin: '0 0 6' })}>
												{items.length} entries
											</p>
											{items.map((item, j) => (
												<CatalogRow
													key={item.id}
													item={item}
													lead={item.cover ? <CoverThumb item={item} ratio="16 / 10" /> : null}
													wide={j % 3 === 0 && !!item.cover}
												/>
											))}
										</div>
									</div>
								</section>
							))}
						</Disclosure>
					</div>

					{/* COLOPHON */}
					<section
						className={cx(
							spread,
							css({
								background: 'bg.inverse',
								color: 'text.inverse',
								borderTopColor: 'transparent',
							}),
						)}
						aria-labelledby="activity-closing-heading"
					>
						<div style={toneRebinds('inverse')}>
							<span className={cx(spreadTag, css({ color: 'text.default' }))}>COLOPHON</span>
							<div className={css({ maxWidth: '44rem' })}>
								<p className={css({ ...noteMonoSm, margin: '0', color: 'text.default' })}>FIN</p>
								<h2
									id="activity-closing-heading"
									className={css(pageTitleFlush, {
										marginBlockStart: '3',
										fontSize: { base: '2xl', lg: '4xl' },
									})}
								>
									この活動について話す
								</h2>
								<p className={css({ marginBlockStart: '4', maxWidth: '36rem', opacity: 0.85 })}>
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
			</SpatialStage>
		</>
	);
}

/**
 * YearIndex — records-per-year as proportional strips, each divided
 * into twelve month columns (Issue #1266 round 5/6). Real counts
 * from the same `groupByYear` model; the strip is ink on a sunken
 * track, the year and count set in mono. This is the page's data
 * graphic — the archive's shape AND its seasonal rhythm readable at
 * a glance: strip length is the year's share of the busiest year,
 * column height is that month's share of the busiest month
 * anywhere in the archive, so intensity compares ACROSS years.
 * Columns always run JAN→DEC — position is the non-colour channel;
 * the ink fill only reinforces it.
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

function monthCounts(items: readonly ActivityTimelineItem[]): number[] {
	const counts = new Array<number>(12).fill(0);
	for (const item of items) {
		const month = Number.parseInt(item.at.slice(5, 7), 10);
		if (month >= 1 && month <= 12) counts[month - 1] += 1;
	}
	return counts;
}

function YearIndex({
	years,
}: { years: readonly (readonly [string, readonly ActivityTimelineItem[]])[] }) {
	const max = Math.max(1, ...years.map(([, items]) => items.length));
	const monthMax = Math.max(1, ...years.flatMap(([, items]) => monthCounts(items)));
	return (
		<ol
			className={css({
				listStyle: 'none',
				margin: '0',
				padding: '0',
				display: 'grid',
				gap: '4',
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
								gridTemplateColumns: { base: '3.5rem 1fr 3rem', lg: '4.5rem 1fr 4rem' },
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
									height: '1.5rem',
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
	);
}

function HighlightPlates({ highlights }: { highlights: ActivityHighlights }) {
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' },
				gap: '5',
			})}
		>
			{/* measures — the big figures */}
			<div className={cx(plateFrame, css({ gridColumn: { lg: 'span 7' }, padding: '6' }))}>
				<p className={css({ ...noteMonoSm, margin: '0' })}>
					MEASURED · {highlights.windowDays ?? '—'} DAYS
				</p>
				{highlights.repoCount ? (
					<p
						className={cx(
							displayYear,
							css({ fontSize: { base: '4xl', lg: '6xl' }, marginBlockStart: '4' }),
						)}
					>
						{highlights.repoCount.public + highlights.repoCount.private}
						<span className={css({ fontSize: '0.3em', color: 'text.muted' })}> repos observed</span>
					</p>
				) : (
					<p className={css({ ...bodySansMdReset, marginBlockStart: '4', color: 'text.muted' })}>
						GitHub read unavailable.
					</p>
				)}
				{highlights.measures.length > 0 ? (
					<ul className={css({ listStyle: 'none', margin: '6 0 0', padding: '0' })}>
						{highlights.measures.slice(0, 4).map((m) => (
							<li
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
									{m.commits} commits · {m.pullRequests ?? 0} PRs
								</span>
							</li>
						))}
					</ul>
				) : null}
			</div>
			{/* works — selected plates */}
			<div
				className={css({
					gridColumn: { lg: 'span 5' },
					display: 'flex',
					flexDirection: 'column',
					gap: '5',
				})}
			>
				{highlights.works.slice(0, 2).map((w, i) => (
					<a
						key={w.slug}
						href={w.href}
						className={cx(
							plateFrame,
							css({ display: 'block', textDecoration: 'none', color: 'inherit' }),
						)}
					>
						{w.cover ? (
							<div className={thumbBox}>
								<img src={w.cover.url} alt={w.cover.alt} loading="lazy" className={thumbImg} />
							</div>
						) : null}
						<div className={css({ padding: '4' })}>
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								SELECTED {String(i + 1).padStart(2, '0')}
							</p>
							<p className={css({ ...bodySansMdReset, fontWeight: '700', marginBlockStart: '2' })}>
								{w.title}
							</p>
							{w.periodLabel ? (
								<p className={css({ ...noteMonoSm, margin: '2 0 0', color: 'text.muted' })}>
									{w.periodLabel}
								</p>
							) : null}
						</div>
					</a>
				))}
			</div>
			{/* newest releases — ruled list */}
			<div className={cx(plateFrame, css({ gridColumn: { lg: 'span 12' }, padding: '6' }))}>
				<p className={css({ ...noteMonoSm, margin: '0 0 4' })}>NEWEST RELEASES</p>
				{highlights.releases.length === 0 ? (
					<p className={css({ color: 'text.muted', margin: '2 0 0' })}>
						記録されたリリースはありません。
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
			</div>
		</div>
	);
}

function CatalogRow({
	item,
	lead,
	wide,
}: { item: ActivityTimelineItem; lead?: ReactNode; wide?: boolean }) {
	return (
		<article
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', md: wide ? '5fr 7fr' : '2fr 3fr 7fr' },
				gap: { base: '3', md: '6' },
				paddingBlock: '5',
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.subtle',
				alignItems: 'start',
			})}
			data-timeline-item={item.id}
		>
			{lead ? (
				<div
					className={css({ gridColumn: { md: '1 / -1' }, maxWidth: wide ? '24rem' : undefined })}
				>
					{lead}
				</div>
			) : null}
			<span className={css({ ...tabularDateSm, fontFamily: 'mono', color: 'text.muted' })}>
				{itemDate(item)}
			</span>
			<div>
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
				<p className={css({ ...noteMonoSm, margin: '2 0 0' })}>
					{ACTIVITY_KIND_LABELS_JA[item.kind]} ·{' '}
					{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
				</p>
			</div>
		</article>
	);
}
