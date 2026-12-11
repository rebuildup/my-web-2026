import { css, cx } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	ACTIVITY_TIMELINE_KINDS,
	type ActivityHighlights,
	type ActivityTimeline,
	type ActivityTimelineItem,
} from '../../activity/contract';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { noteSansMdPlain, tabularDateSm } from '../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { StencilTag } from '../../editorial/workshop/devices.tsx';
import { formatActivityDate } from './dates';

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
	// Issue #1266 round-6 — same-month rows sit tighter so a month
	// reads as ONE cluster; the whitespace moved to the month
	// boundary (`monthGroupClassName`) where the eye needs it.
	paddingBlock: '3',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	'&:last-child': {
		borderBottomWidth: '0',
	},
});

/**
 * Issue #1266 round-6 — the month boundary IS whitespace: every
 * month group after the first inside its year gets a wide gap
 * before its label, so 「いつ、何が積み上がったか」 reads from the
 * air between clusters, not from rules.
 */
const monthGroupClassName = css({
	// `:first-of-type`, not `:first-child` — the year heading is the
	// group's first child, so the FIRST month div is the first DIV
	// of its type and must keep the tight gap under the year rule.
	'&:not(:first-of-type)': {
		marginBlockStart: '8',
	},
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
	// Issue #1266 round-5 — the observation day prints in the same
	// JA day format the rows use, not a raw ISO slice.
	return formatActivityDate(latest ?? timeline.generatedAt);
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
						{source.observedAt ? ` · ${formatActivityDate(source.observedAt)}` : ''}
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

/**
 * Issue #1266 round-5 — a milestone row. A work that published a
 * cover IS the record's landmark (the only media the sources
 * carry), so its row earns a wider frame, a larger title and more
 * air than the short text lines around it. `marked` adds the
 * highlight band's 「選定」 badge — the edited layer's pick,
 * visible in the record flow without leaving it.
 */
function TimelineItemRow({
	item,
	marked = false,
}: {
	readonly item: ActivityTimelineItem;
	readonly marked?: boolean;
}) {
	const dateText = item.dateLabel ?? formatActivityDate(item.at);
	const hasCover = item.cover !== undefined;
	// Issue #1266 round-6 — the highlight band's strong/weak reaches
	// the year table too: a marked row WITHOUT a cover still earns
	// the promoted title weight (cover rows already carry it via
	// their frame), so the edited layer's picks read at a glance in
	// the chronology, not only in the highlight band.
	const emphasized = marked && !hasCover;
	const promoted = hasCover || emphasized;
	return (
		<li
			className={cx(
				itemClassName,
				hasCover ? css({ paddingBlock: '5' }) : emphasized ? css({ paddingBlock: '4' }) : undefined,
			)}
			data-timeline-item={item.id}
		>
			<Grid template="12" columnGap="4" rowGap="2">
				<GridItem span={{ base: 12, md: 2 }} className={dateClassName}>
					{dateText}
				</GridItem>
				{hasCover ? (
					<GridItem span={{ base: 12, md: 3 }}>
						<CoverMedia item={item} />
					</GridItem>
				) : null}
				<GridItem span={{ base: 12, md: hasCover ? 5 : 8 }}>
					{item.href ? (
						<a
							href={item.href}
							className={cx(
								linkClassName,
								promoted ? css({ fontSize: 'lg', fontWeight: '700' }) : undefined,
								item.kind === 'release' ? repoIdClassName : undefined,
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
								promoted ? css({ fontSize: 'lg', fontWeight: '700' }) : undefined,
								item.kind === 'release' ? repoIdClassName : undefined,
							)}
						>
							{item.title}
						</span>
					)}
				</GridItem>
				<GridItem span={{ base: 12, md: 2 }} className={metaCellClassName}>
					<span className={badgeClassName}>{ACTIVITY_KIND_LABELS_JA[item.kind]}</span>
					{marked ? <span className={badgeClassName}>選定</span> : null}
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

export interface ActivityTimelineProps {
	readonly timeline: ActivityTimeline | null;
	/**
	 * Issue #1266 round-6 — the highlight band's picks, so the folded
	 * archive marks the same entries the edited layer selected (the
	 * 「選定」 badge + promoted title). Same contract as the latest
	 * strip: ids only, never a re-derived fact.
	 */
	readonly markedIds?: ReadonlySet<string>;
}

export function ActivityTimelineView({ timeline, markedIds }: ActivityTimelineProps) {
	if (!timeline) {
		return (
			<p className={css(noteSansMdPlain)} data-testid="activity-timeline">
				活動タイムラインを読み込めませんでした。
			</p>
		);
	}
	const noSourceOk =
		timeline.sources.length > 0 && timeline.sources.every((s) => s.status !== 'ok');
	return (
		<div
			className={css({ display: 'flex', flexDirection: 'column', gap: '6' })}
			data-testid="activity-timeline"
		>
			{/* Issue #1297 — the source-health strip renders for EVERY
			    assembled state (populated and empty alike): a failed
			    source must stay visible next to the list it feeds,
			    not only when the list happens to be empty. */}
			<ActivitySourceStatus timeline={timeline} />
			{timeline.items.length === 0 ? (
				<p className={mutedClassName}>
					{noSourceOk ? '活動ソースを取得できませんでした。' : '掲載できる活動はまだありません。'}
				</p>
			) : (
				<>
					<KindCounts items={timeline.items} />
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
						{groupByYearMonth(timeline.items).map((year) => (
							<div key={year.year}>
								<h3 className={yearHeadingClassName}>
									<span>{year.year}</span>
									<span className={yearCountClassName}>
										{`${year.months.reduce((total, m) => total + m.items.length, 0)} 件`}
									</span>
								</h3>
								{year.months.map((month) => (
									<div key={month.month} className={monthGroupClassName}>
										<h4 className={monthLabelClassName}>
											<span>{monthLabel(month.month)}</span>
											<span className={yearCountClassName}>{`${month.items.length} 件`}</span>
										</h4>
										<ul className={css({ margin: '0', padding: '0', listStyle: 'none' })}>
											{month.items.map((item) => (
												<TimelineItemRow
													key={item.id}
													item={item}
													marked={markedIds?.has(item.id) ?? false}
												/>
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
 * ActivityLatestEntries — the record flow's leading edge (Issue
 * #1266 round-4 review). The archive below folds the FULL chronology
 * behind a disclosure, so the page's core — what happened, newest
 * first — has to be readable without opening anything. This strip
 * prints the newest few items in the same row grammar the archive
 * uses (date column as the axis, kind badge, source, title), capped
 * so the hero stays an entry, not a second archive. The folded
 * archive still carries every item; nothing is filtered out, the
 * strip is a window onto the same record.
 */
export function ActivityLatestEntries({
	timeline,
	markedIds,
	excludeIds,
	limit = 8,
}: {
	readonly timeline: ActivityTimeline | null;
	/**
	 * Issue #1266 round-5 — the highlight band's picks, so the record
	 * flow marks the same entries the edited layer selected (the
	 * 「選定」 badge). Ids only; the strip never re-derives a fact.
	 */
	readonly markedIds?: ReadonlySet<string>;
	/**
	 * Issue #1266 round-6 — ids already featured above the strip (the
	 * lead record), so the newest-entries window never prints the
	 * same record twice in one view.
	 */
	readonly excludeIds?: ReadonlySet<string>;
	readonly limit?: number;
}) {
	if (!timeline || timeline.items.length === 0) return null;
	const latest = timeline.items.filter((item) => !excludeIds?.has(item.id)).slice(0, limit);
	return (
		<div data-testid="activity-latest" className={css({ marginBlockEnd: '10' })}>
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				最新の記録 — newest first
			</p>
			{/* Issue #1266 round-5 review — the strip used to be one
			    thin run of identical rows. It now speaks the archive's
			    own grammar — year → month → row — so the record flow
			    shows WHERE in the chronology the newest entries sit,
			    and milestone works (cover rows) get the large area the
			    shared row grammar already gives them. */}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '6',
					marginBlockStart: '6',
				})}
			>
				{groupByYearMonth(latest).map((year) => (
					<div key={year.year}>
						<h3 className={yearHeadingClassName}>
							<span>{year.year}</span>
							<span className={yearCountClassName}>
								{`${year.months.reduce((total, m) => total + m.items.length, 0)} 件`}
							</span>
						</h3>
						{year.months.map((month) => (
							<div key={month.month} className={monthGroupClassName}>
								<h4 className={monthLabelClassName}>
									<span>{monthLabel(month.month)}</span>
									<span className={yearCountClassName}>{`${month.items.length} 件`}</span>
								</h4>
								<ul
									className={css({
										margin: '0',
										padding: '0',
										listStyle: 'none',
										borderBlockStartWidth: '1px',
										borderBlockStartStyle: 'solid',
										borderBlockStartColor: 'border.subtle',
									})}
								>
									{month.items.map((item) => (
										<TimelineItemRow
											key={item.id}
											item={item}
											marked={markedIds?.has(item.id) ?? false}
										/>
									))}
								</ul>
							</div>
						))}
					</div>
				))}
			</div>
			<p
				className={css({
					...noteSansMdPlain,
					margin: '0',
					marginBlockStart: '6',
				})}
			>
				全 {timeline.items.length} 件の記録は下のアーカイブに畳んで保管しています。
			</p>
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

/* ------------------------------------------------------------------ */
/* The lead record (Issue #1266 round-6 review)                        */
/*                                                                     */
/* The page opens on ONE representative record — the newest          */
/* highlight-picked work with a cover when one exists — shown large  */
/* with its recorded context, so 「いつ、何が積み上がったか」 has a   */
/* protagonist before the year → month flow begins. The selection is */
/* a READ of the assembled model (marked ids + recorded cover),     */
/* never a new fact.                                                  */
/* ------------------------------------------------------------------ */

/**
 * The id set the highlight band marks — the same derivation
 * `ActivityPage` uses for `markedIds`. Kept here so the lead pick
 * and the strip marks can never disagree about what "selected"
 * means.
 */
function highlightMarkedIds(highlights: ActivityHighlights): ReadonlySet<string> {
	return new Set<string>([
		...highlights.releases.map((item) => item.id),
		...highlights.works.map((work) => `portfolio:${work.slug}`),
	]);
}

/**
 * Pick the record the page opens on: the newest item the edited
 * layer marked AND that carries a cover (a work the record both
 * selected and can show), else the newest cover item, else simply
 * the newest item. Date-descending input means `find` already
 * returns the freshest match — no sort, no fabrication.
 */
export function pickActivityLeadRecord(
	timeline: ActivityTimeline | null,
	highlights: ActivityHighlights,
): ActivityTimelineItem | null {
	if (!timeline || timeline.items.length === 0) return null;
	const marked = highlightMarkedIds(highlights);
	return (
		timeline.items.find((item) => marked.has(item.id) && item.cover !== undefined) ??
		timeline.items.find((item) => item.cover !== undefined) ??
		timeline.items[0] ??
		null
	);
}

const leadCoverClassName = css({
	display: 'block',
	width: '100%',
	aspectRatio: '16 / 10',
	objectFit: 'cover',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
});

const leadCoverLinkClassName = css({
	display: 'block',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
});

const leadContextClassName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.7',
	color: 'text.default',
	textWrap: 'pretty',
});

const leadLinksClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '4',
	margin: '0',
	marginBlockStart: '4',
});

const leadLinkClassName = css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.default',
	textDecoration: 'none',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
	_hover: { textDecoration: 'underline' },
});

/**
 * ActivityLeadRecord — the record's protagonist (Issue #1266
 * round-6). One entry, large: the recorded cover beside the date /
 * kind / source facts and the short context the highlight layer
 * already carries for that work (its editorial summary), so the
 * first view answers 「何が積み上がったか」 with a specimen, not a
 * strip of equals.
 */
export function ActivityLeadRecord({
	timeline,
	highlights,
}: {
	readonly timeline: ActivityTimeline | null;
	readonly highlights: ActivityHighlights;
}) {
	const item = pickActivityLeadRecord(timeline, highlights);
	if (!item) return null;
	const marked = highlightMarkedIds(highlights).has(item.id);
	// The short context is whatever the sources already recorded:
	// the highlight work's own summary when this item IS a selected
	// work, else the provable work join on a release.
	const work = highlights.works.find((w) => `portfolio:${w.slug}` === item.id);
	const dateText = item.dateLabel ?? formatActivityDate(item.at);
	const title = (
		<h2
			className={css({
				margin: '0',
				marginBlockStart: '3',
				fontFamily: 'heading',
				fontSize: 'xl',
				fontWeight: '700',
				letterSpacing: '-0.01em',
				lineHeight: '1.3',
				color: 'text.default',
			})}
		>
			{item.href ? (
				<a
					href={item.href}
					className={css({
						color: 'inherit',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						_hover: { textDecorationThickness: '2px' },
					})}
					{...(isInternalHref(item.href) ? {} : { rel: 'noopener noreferrer', target: '_blank' })}
				>
					{item.title}
				</a>
			) : (
				item.title
			)}
		</h2>
	);
	return (
		<div data-testid="activity-lead-record" className={css({ marginBlockEnd: '10' })}>
			<StencilTag>lead record — 代表の記録</StencilTag>
			{item.cover ? (
				<Grid
					template="12"
					gap="6"
					columnGap={{ base: '4', lg: '10' }}
					className={css({ marginBlockStart: '6' })}
				>
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						{/* The specimen print — pinned like the covers on
						    the cork wall below, but at record scale. */}
						<PinnedArtifact fastener="pin" tone="paper" tilt={0.8}>
							{item.href ? (
								<a
									href={item.href}
									className={leadCoverLinkClassName}
									aria-label={item.cover.alt}
									{...(isInternalHref(item.href)
										? {}
										: { rel: 'noopener noreferrer', target: '_blank' })}
								>
									<img
										src={item.cover.url}
										alt={item.cover.alt}
										width={item.cover.width ?? undefined}
										height={item.cover.height ?? undefined}
										loading="eager"
										className={leadCoverClassName}
									/>
								</a>
							) : (
								<img
									src={item.cover.url}
									alt={item.cover.alt}
									width={item.cover.width ?? undefined}
									height={item.cover.height ?? undefined}
									loading="eager"
									className={leadCoverClassName}
								/>
							)}
						</PinnedArtifact>
					</GridItem>
					<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
							<p className={dateClassName}>{dateText}</p>
							<p className={sourceRowClassName}>
								<span className={badgeClassName}>{ACTIVITY_KIND_LABELS_JA[item.kind]}</span>
								<span className={badgeClassName}>
									{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
								</span>
								{marked ? <span className={badgeClassName}>選定</span> : null}
							</p>
							{title}
							{work?.summary ? <p className={leadContextClassName}>{work.summary}</p> : null}
							{item.relatedWork ? (
								<a href={item.relatedWork.href} className={relatedWorkLinkClassName}>
									関連作品: {item.relatedWork.title}
								</a>
							) : null}
							<div className={leadLinksClassName}>
								{item.href ? (
									<a
										href={item.href}
										className={leadLinkClassName}
										{...(isInternalHref(item.href)
											? {}
											: { rel: 'noopener noreferrer', target: '_blank' })}
									>
										記録を開く
										<span aria-hidden="true"> ↗</span>
									</a>
								) : null}
								{work ? (
									<a href={work.href} className={leadLinkClassName}>
										case study
										<span aria-hidden="true"> →</span>
									</a>
								) : null}
							</div>
						</div>
					</GridItem>
				</Grid>
			) : (
				// No recorded cover — the record still leads, as a
				// pinned work-order with the same facts at title scale.
				<PinnedArtifact fastener="clip" tone="paperShade" tilt={-0.6}>
					<div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
						<p className={dateClassName}>{dateText}</p>
						<p className={sourceRowClassName}>
							<span className={badgeClassName}>{ACTIVITY_KIND_LABELS_JA[item.kind]}</span>
							<span className={badgeClassName}>
								{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
							</span>
							{marked ? <span className={badgeClassName}>選定</span> : null}
						</p>
						{title}
						{work?.summary ? <p className={leadContextClassName}>{work.summary}</p> : null}
						{item.relatedWork ? (
							<a href={item.relatedWork.href} className={relatedWorkLinkClassName}>
								関連作品: {item.relatedWork.title}
							</a>
						) : null}
					</div>
				</PinnedArtifact>
			)}
		</div>
	);
}
