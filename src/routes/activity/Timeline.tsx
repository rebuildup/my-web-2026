import { css, cx } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	ACTIVITY_TIMELINE_KINDS,
	type ActivityTimeline,
	type ActivityTimelineItem,
} from '../../activity/contract';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { noteSansMdPlain, tabularDateSm } from '../../editorial/primitives/type/shared-styles.ts';
import { PerforationRails, TimecodeChip } from '../../editorial/screening';

/**
 * ActivityTimeline — the unified read-only chronology of published
 * activity (Issue #352): GitHub releases, published articles and
 * approved works in one date-descending list.
 *
 * Honest-state rules (same vocabulary as `GitHubActivityCard`)
 * ----------------------------------------------------------------
 *   - `timeline === null` means the assembly could not run at all —
 *     the component says so instead of rendering an empty list that
 *     would read as "no activity".
 *   - Each source reports its own health (`観測中` / `未接続` /
 *     `取得失敗`); a failed source never silently becomes zero items.
 *   - `観測日` is the freshest `observedAt` any source carries (or the
 *     assembly instant when none do) — the page never claims to be
 *     fresher than its sources.
 *   - An item prints exactly what its source recorded: kind badge,
 *     出典 label, the authored date (`dateLabel` when the source
 *     authored a coarse period label, else the `at` day) and a real
 *     permalink when one exists.
 *
 * The chronology's shape (Issue #1165, L-C review F-14)
 * ------------------------------------------------------
 * The first cut was one flat run of small lines: date, kind, source
 * and title all at the same size, one per row, with nothing between
 * them. Twenty such rows read as a log dump — the reader could not
 * see the SHAPE of the archive (which month was busy, which entries
 * are the same kind, which title carries the weight).
 *
 * A chronology has three levels, and the surface now states them
 * (Issue #1297 re-cut the grouping year → month → row):
 *
 *   - the YEAR is a display-size heading with a rule under it, so
 *     the archive reads as a sequence of periods rather than a
 *     list; the MONTH is a quiet sub-label inside it;
 *   - the DATE is a column of its own (tabular mono), so the eye can
 *     find a day without reading the text;
 *   - the TITLE is the dominant element, with the kind and the
 *     source demoted to a quiet suffix — the subject of the entry is
 *     what the reader came for. Works that published a cover show
 *     it as a thumbnail, the one piece of media the sources record.
 */

const mutedClassName = css({
	color: 'text.muted',
});

const badgeClassName = css({
	display: 'inline-flex',
	alignItems: 'center',
	paddingInline: '2',
	paddingBlock: '1',
	borderRadius: 'full',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	fontFamily: 'sans',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.02em',
	lineHeight: '1.4',
	color: 'text.muted',
});

const linkClassName = css({
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	textDecorationThickness: '1px',
	_hover: { textDecorationThickness: '2px' },
});

const titleClassName = css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
});

/* Issue #1266 round-16 (g01) — an entry that carries a recorded
   cover is one of the archive's REPRESENTATIVE items (the source
   published media for it), so its title takes the heavier weight:
   the eye can find the milestones — the covered works — without
   reading every row. Rows without media keep the quiet weight. */
const coveredTitleClassName = css({
	fontWeight: '700',
});

/**
 * Issue #1319 — a release item's subject IS a repository id
 * (`owner/name`), so it prints in the mono face the platform uses
 * for identifiers. Works keep the sans title: their subject is a
 * work, not a repo path. This is the archive's kind differentiation
 * — shape (cover vs. none) plus typeface, never colour alone.
 */
const repoIdClassName = css({
	fontFamily: 'mono',
});

const relatedWorkLinkClassName = css({
	display: 'inline-flex',
	alignItems: 'baseline',
	gap: '1',
	fontFamily: 'sans',
	fontSize: 'xs',
	color: 'text.muted',
	textDecoration: 'none',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
	_hover: { color: 'text.default', textDecoration: 'underline' },
});

const dateClassName = css(tabularDateSm);

/**
 * Issue #1297 — the YEAR is the chronology's rhythm unit, so it
 * reads as a real heading now (heading face, display size) instead
 * of the mono micro-label it was. The month sits under it as a
 * quiet sub-label: year → month → row is the archive's three
 * levels, and each level has its own voice.
 */
const yearHeadingClassName = css({
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: '4',
	margin: '0',
	paddingBlock: '3',
	paddingBlockEnd: '2',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.strong',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	letterSpacing: '-0.01em',
	color: 'text.default',
});

const yearCountClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '400',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const monthLabelClassName = css({
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	margin: '0',
	marginBlockStart: '6',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	color: 'text.muted',
});

/* Issue #1266 round-16 (g01) — the month break now carries a
   density mark: a hairline track the month's share of the
   archive's busiest month fills. The shape of the accumulation —
   which months were busy, which were quiet — reads off the marks
   BEFORE any row is read. `aria-hidden`: the count text beside it
   already states the same number. */
const monthDensityTrackClassName = css({
	flex: '1 1 auto',
	minWidth: '6',
	height: '2',
	borderRadius: 'full',
	backgroundColor: 'bg.subtle',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	overflow: 'hidden',
	alignSelf: 'center',
});

const monthDensityFillClassName = css({
	display: 'block',
	height: '100%',
	backgroundColor: 'border.strong',
});

/** The kind wayfinding strip above the groups (Issue #1297). */
const kindCountsClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '3',
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const itemClassName = css({
	paddingBlock: '4',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	'&:last-child': {
		borderBottomWidth: '0',
	},
});

/* Issue #1266 round-18 (g01) — the strip's FIRST entry is the
   archive's headline frame: it sits on a subtle plate with a wider
   media track and a heavier title, so "which activity matters"
   reads from the composition before any row text is read. The
   rows below keep the fixed ledger columns and align under it. */
const featuredItemClassName = css({
	padding: '4',
	backgroundColor: 'bg.subtle',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
});

const featuredTitleClassName = css({
	fontSize: { base: 'lg', md: 'xl' },
	fontWeight: '700',
});

/**
 * Issue #1297 — the work cover thumbnail. A fixed 4:3 frame (the
 * same ratio the portfolio card grid uses) keeps the row's box
 * reserved before the bytes arrive; `object-fit: cover` crops to
 * it, and the intrinsic `width`/`height` attributes still travel
 * with the `<img>` for engines that derive the ratio themselves.
 */
const thumbClassName = css({
	display: 'block',
	width: '100%',
	aspectRatio: '4 / 3',
	objectFit: 'cover',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
});

const thumbLinkClassName = css({
	display: 'block',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
});

const metaCellClassName = css({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
	gap: '2',
});

const sourceRowClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '2',
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'xs',
	color: 'text.muted',
});

const statusStripClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '3',
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const statusItemClassName = css({
	display: 'inline-flex',
	alignItems: 'baseline',
	gap: '1',
});

const statusValueClassName = css({
	fontVariantNumeric: 'tabular-nums',
	color: 'text.default',
});

function isInternalHref(href: string): boolean {
	return href.startsWith('/');
}

function observedDay(timeline: ActivityTimeline): string {
	let latest: string | null = null;
	for (const source of timeline.sources) {
		if (source.observedAt && (!latest || source.observedAt > latest)) {
			latest = source.observedAt;
		}
	}
	return (latest ?? timeline.generatedAt).slice(0, 10);
}

/**
 * The per-source status strip.
 *
 * Issue #1163 — this is the page's own context: which source feeds
 * the chronology and how fresh each one is. Issue #1297 moved it
 * out of the hero's aside (where the table competed with the title)
 * into the chronology section as one quiet line.
 */
export function ActivitySourceStatus({ timeline }: { readonly timeline: ActivityTimeline | null }) {
	if (!timeline) {
		return <p className={css(noteSansMdPlain)}>観測状態を表示できません。</p>;
	}
	// Issue #1297 — the status used to be a bordered table in the
	// hero's right column, where it competed with the page's own
	// title for attention. It is context for the LIST, so it now
	// renders as one quiet mono line inside the chronology section:
	// same facts (per-source health + 観測日), no table chrome.
	return (
		<p className={statusStripClassName} data-testid="activity-source-status">
			{timeline.sources.map((source) => (
				<span key={source.id} className={statusItemClassName}>
					<span>{ACTIVITY_SOURCE_LABELS_JA[source.id] ?? source.id}</span>
					<span className={statusValueClassName}>
						{ACTIVITY_SOURCE_STATUS_LABELS_JA[source.status] ?? '不明'}
						{source.observedAt ? ` · ${source.observedAt.slice(0, 10)}` : ''}
					</span>
				</span>
			))}
			<span className={statusItemClassName}>
				<span>観測日</span>
				<span className={statusValueClassName}>{observedDay(timeline)}</span>
			</span>
		</p>
	);
}

/**
 * The item's recorded cover (Issue #1297) — a real published image
 * or nothing. The thumbnail links to the same permalink the title
 * does; an internal href stays in-app, an external one opens in a
 * new tab with `noopener noreferrer`, exactly like the title link.
 */
function CoverMedia({ item }: { readonly item: ActivityTimelineItem }) {
	const cover = item.cover;
	if (!cover) return null;
	const img = (
		<img
			src={cover.url}
			alt={cover.alt}
			width={cover.width ?? undefined}
			height={cover.height ?? undefined}
			loading="lazy"
			className={thumbClassName}
		/>
	);
	if (!item.href) return img;
	return (
		<a
			href={item.href}
			className={thumbLinkClassName}
			{...(isInternalHref(item.href) ? {} : { rel: 'noopener noreferrer', target: '_blank' })}
		>
			{img}
		</a>
	);
}

function TimelineItemRow({
	item,
	featured = false,
}: {
	readonly item: ActivityTimelineItem;
	readonly featured?: boolean;
}) {
	const dateText = item.dateLabel ?? item.at.slice(0, 10);
	/* Issue #1266 round-7 (g01) — the archive's columns are FIXED:
	   date · media · title · meta always occupy the same four tracks,
	   so a row without a cover keeps its title and badge exactly
	   where a covered row's sit (日付・画像・作品名の位置を揃える).
	   The empty media cell is hidden on `base` so the mobile stack
	   gains no phantom row.
	   Issue #1266 round-18 (g01) — the FEATURED first row of the
	   recent strip widens its media track (2 → 4) and gives the
	   title the freed tracks (6 → 4): the headline frame is visibly
	   larger than the ledger rows it introduces. A featured row
	   without a cover keeps the standard tracks — an empty 4-track
	   media cell would be dead space, not a frame. */
	const wide = featured && item.cover !== null && item.cover !== undefined;
	return (
		<li
			className={cx(itemClassName, featured ? featuredItemClassName : undefined)}
			data-timeline-item={item.id}
		>
			<Grid template="12" columnGap="4" rowGap="2">
				<GridItem span={{ base: 12, md: 2 }} className={dateClassName}>
					{dateText}
				</GridItem>
				<GridItem
					span={{ base: 12, md: wide ? 4 : 2 }}
					className={
						item.cover ? undefined : css({ display: { base: 'none', md: 'block' }, minWidth: '0' })
					}
				>
					{item.cover ? <CoverMedia item={item} /> : null}
				</GridItem>
				<GridItem span={{ base: 12, md: wide ? 4 : 6 }} className={css({ minWidth: '0' })}>
					{item.href ? (
						<a
							href={item.href}
							className={cx(
								linkClassName,
								featured ? featuredTitleClassName : undefined,
								item.kind === 'release' ? repoIdClassName : undefined,
								item.cover ? coveredTitleClassName : undefined,
							)}
							{...(isInternalHref(item.href)
								? {}
								: { rel: 'noopener noreferrer', target: '_blank' })}
						>
							{item.title}
						</a>
					) : (
						<span
							className={cx(
								titleClassName,
								featured ? featuredTitleClassName : undefined,
								item.kind === 'release' ? repoIdClassName : undefined,
								item.cover ? coveredTitleClassName : undefined,
							)}
						>
							{item.title}
						</span>
					)}
				</GridItem>
				<GridItem span={{ base: 12, md: 2 }} className={metaCellClassName}>
					<span className={badgeClassName}>{ACTIVITY_KIND_LABELS_JA[item.kind]}</span>
					<span className={sourceRowClassName}>
						<span>{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}</span>
					</span>
					{/* Issue #1319 — the derived work join: present only
					    when the assembly proved the repository ↔ work
					    pairing; absent means "no provable link". */}
					{item.relatedWork ? (
						<a href={item.relatedWork.href} className={relatedWorkLinkClassName}>
							関連作品: {item.relatedWork.title}
						</a>
					) : null}
				</GridItem>
			</Grid>
		</li>
	);
}

/**
 * The year a row belongs to.
 *
 * The group is the SORT key's year (`at`), never the authored period
 * label: the chronology is ordered by what the sources recorded, and
 * the authored label ("2025-09 - present") is what the row itself
 * prints. The year is the group and the row keeps the full date, so
 * no information is printed twice.
 */
function yearOf(item: ActivityTimelineItem): string {
	return item.at.slice(0, 4);
}

/** The month a row belongs to, inside its year group (same `at` rule). */
function monthOf(item: ActivityTimelineItem): string {
	return item.at.slice(5, 7);
}

/** `"09"` → `"9月"` — the month sub-label inside a year group. */
function monthLabel(month: string): string {
	return `${Number.parseInt(month, 10)}月`;
}

interface MonthGroup {
	readonly month: string;
	readonly items: ActivityTimelineItem[];
}

interface YearGroup {
	readonly year: string;
	readonly months: MonthGroup[];
}

/**
 * Issue #1297 — the chronology groups year → month → row. The input
 * is already date-descending, so consecutive runs of the same
 * (year, month) merge without a sort; a month boundary inside a
 * year starts a sub-label, and a year boundary starts the rhythm
 * heading.
 */
function groupByYearMonth(items: readonly ActivityTimelineItem[]): YearGroup[] {
	const years: { year: string; months: MonthGroup[] }[] = [];
	for (const item of items) {
		const year = yearOf(item);
		const month = monthOf(item);
		let yearGroup = years[years.length - 1];
		if (!yearGroup || yearGroup.year !== year) {
			yearGroup = { year, months: [] };
			years.push(yearGroup);
		}
		const lastMonth = yearGroup.months[yearGroup.months.length - 1];
		if (lastMonth && lastMonth.month === month) {
			lastMonth.items.push(item);
			continue;
		}
		yearGroup.months.push({ month, items: [item] });
	}
	return years;
}

/**
 * Issue #1266 round-3 (g01) — the archive's subject is the
 * ACCUMULATION of activity, so the newest entries must be readable
 * before the fold: the first `RECENT_ENTRY_COUNT` rows render as a
 * dated, sourced strip ABOVE the disclosure (each row still carries
 * its kind badge, 出典 label, recorded date and permalink through the
 * shared `TimelineItemRow`). The strip is a preview, not a second
 * record — the disclosure below still holds EVERY item, so nothing
 * is filtered out or duplicated out of the archive itself.
 */
const RECENT_ENTRY_COUNT = 5;

const recentEyebrowClassName = css({
	display: 'flex',
	alignItems: 'baseline',
	flexWrap: 'wrap',
	gap: '3',
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * The aggregate stats demoted to auxiliary (Issue #1266 round-3,
 * g01): the kind counts and the per-source health strip are context
 * for the LIST, so they sit as one quiet cluster BETWEEN the recent
 * strip and the folded archive — readable, never the protagonist.
 */
function AuxiliaryStats({
	timeline,
	items,
}: {
	readonly timeline: ActivityTimeline;
	readonly items: readonly ActivityTimelineItem[];
}) {
	return (
		<div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
			<KindCounts items={items} />
			<ActivitySourceStatus timeline={timeline} />
		</div>
	);
}

function RecentEntries({ items }: { readonly items: readonly ActivityTimelineItem[] }) {
	if (items.length === 0) return null;
	return (
		<div data-testid="activity-recent">
			<p className={recentEyebrowClassName}>
				<span>直近の記録 / Recent entries</span>
				<span aria-hidden="true">—</span>
				<span>日付と出典つきで先に読める冒頭の記録</span>
			</p>
			{/* The recent strip runs through sprocket rails like the
			    highlight reel above it — the archive's first frames
			    are film, the folded record stays the ledger. */}
			<PerforationRails className={css({ marginBlockStart: '3' })}>
				<ul className={css({ margin: '0', padding: '0', listStyle: 'none' })}>
					{items.map((item, index) => (
						/* Issue #1266 round-18 (g01) — the newest entry is
						   the strip's headline frame; the rest stay the
						   ledger rows it introduces. */
						<TimelineItemRow key={item.id} item={item} featured={index === 0} />
					))}
				</ul>
			</PerforationRails>
		</div>
	);
}

export interface ActivityTimelineProps {
	readonly timeline: ActivityTimeline | null;
}

export function ActivityTimelineView({ timeline }: ActivityTimelineProps) {
	if (!timeline) {
		return (
			<p className={css(noteSansMdPlain)} data-testid="activity-timeline">
				活動タイムラインを読み込めませんでした。
			</p>
		);
	}
	const noSourceOk =
		timeline.sources.length > 0 && timeline.sources.every((s) => s.status !== 'ok');
	const yearGroups = groupByYearMonth(timeline.items);
	/* Issue #1266 round-16 (g01) — the density marks compare across
	   the WHOLE archive: the busiest month anywhere sets the scale,
	   so a heavy month in 2025 and a heavy month in 2026 fill the
	   same share of the track. */
	let monthPeak = 0;
	for (const year of yearGroups) {
		for (const month of year.months) {
			if (month.items.length > monthPeak) monthPeak = month.items.length;
		}
	}
	return (
		<div
			className={css({ display: 'flex', flexDirection: 'column', gap: '6' })}
			data-testid="activity-timeline"
		>
			{timeline.items.length === 0 ? (
				<>
					{/* Issue #1297 — the source-health strip renders for
					    EVERY assembled state (populated and empty alike):
					    a failed source must stay visible next to the
					    list it feeds, not only when the list happens to
					    be empty. On a populated timeline it moves into
					    the auxiliary cluster below the recent strip
					    (Issue #1266 round-3, g01). */}
					<ActivitySourceStatus timeline={timeline} />
					<p className={mutedClassName}>
						{noSourceOk ? '活動ソースを取得できませんでした。' : '掲載できる活動はまだありません。'}
					</p>
				</>
			) : (
				<>
					{/* Issue #1266 round-3 (g01) — the accumulation is the
					    protagonist: dated, sourced entries lead the section,
					    the aggregate stats drop to one auxiliary cluster,
					    and the full record stays folded below. */}
					<RecentEntries items={timeline.items.slice(0, RECENT_ENTRY_COUNT)} />
					<AuxiliaryStats timeline={timeline} items={timeline.items} />
					{/* Issue #1319 — the chronology is the ARCHIVE now, not
					    the page's protagonist: the edited highlight band
					    leads and the full record stays one disclosure
					    away. Every item remains in the DOM and in the
					    record — nothing is filtered out, only folded. */}
					<Disclosure
						data-testid="activity-archive"
						summary={
							<span>
								時系列アーカイブ（全 {timeline.items.length} 件）
								<span className={mutedClassName}>
									{' '}
									— 展開すると全記録を日付の新しい順に読めます
								</span>
							</span>
						}
					>
						{yearGroups.map((year) => (
							<div key={year.year}>
								<h3 className={yearHeadingClassName}>
									<span>{year.year}</span>
									{/* Issue #1266 design expansion — each year
									    on the ledger carries the reel's
									    timecode, like a changeover mark on a
									    showtimes board. */}
									<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '3' })}>
										<TimecodeChip seed={Number.parseInt(year.year, 10)} />
										<span className={yearCountClassName}>
											{`${year.months.reduce((total, m) => total + m.items.length, 0)} 件`}
										</span>
									</span>
								</h3>
								{year.months.map((month) => (
									<div key={month.month}>
										<h4 className={monthLabelClassName}>
											<span>{monthLabel(month.month)}</span>
											<span className={yearCountClassName}>{`${month.items.length} 件`}</span>
											{/* The month's density mark — how
											    busy this stretch of the archive
											    was, at a glance. Decorative:
											    the 件 count states the number. */}
											<span aria-hidden="true" className={monthDensityTrackClassName}>
												<span
													className={monthDensityFillClassName}
													style={{
														width: `${
															monthPeak > 0
																? Math.max(6, Math.round((month.items.length / monthPeak) * 100))
																: 0
														}%`,
													}}
												/>
											</span>
										</h4>
										<ul className={css({ margin: '0', padding: '0', listStyle: 'none' })}>
											{month.items.map((item) => (
												<TimelineItemRow key={item.id} item={item} />
											))}
										</ul>
									</div>
								))}
							</div>
						))}
					</Disclosure>
				</>
			)}
		</div>
	);
}

/**
 * The kind wayfinding strip (Issue #1297): the chronology is
 * text-uniform, so a quiet count line — リリース 2 · 作品 4 · 記事 1 —
 * tells the reader the archive's composition before they start
 * reading. Only kinds that actually occur are listed; a zero would
 * be noise, not information. Order follows the contract's kind
 * union, never the items' order.
 */
function KindCounts({ items }: { readonly items: readonly ActivityTimelineItem[] }) {
	const counts = new Map<string, number>();
	for (const item of items) {
		counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
	}
	const parts = ACTIVITY_TIMELINE_KINDS.filter((kind) => (counts.get(kind) ?? 0) > 0).map(
		(kind) => `${ACTIVITY_KIND_LABELS_JA[kind]} ${counts.get(kind)}`,
	);
	if (parts.length === 0) return null;
	return <p className={kindCountsClassName}>{parts.join(' · ')}</p>;
}
