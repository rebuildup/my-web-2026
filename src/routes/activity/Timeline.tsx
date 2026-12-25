import { useState } from 'react';
import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	ACTIVITY_TIMELINE_KINDS,
	type ActivityTimeline,
	type ActivityTimelineItem,
	type ActivityTimelineKind,
} from '../../activity/contract.ts';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_BACK_PATH,
	ARROW_FORWARD_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { noteSansMdPlain } from '../../editorial/primitives/type/shared-styles.ts';
import { collectKinds, collectYears, filterItems, paginateItems } from './explore.ts';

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
 *   - An item prints exactly what its source recorded: 種別 badge,
 *     出典 label, the authored date (`dateLabel` when the source
 *     authored a coarse period label, else the `at` day) and a real
 *     permalink when one exists.
 *
 * The chronology as a timeline DIAGRAM under the reader's control
 * (Issue #1567 round 4)
 * ------------------------------------------------------
 * The previous cut stacked year / month headings over hairline-
 * separated rows on the bare page ground: a text pile with
 * full-bleed rules, where every entry carried the same visual
 * weight no matter how recent it was. A chronology is a timeline —
 * a vertical AXIS with NODES — and the surface now draws it as
 * one, SPLIT so the reader controls exploration:
 *
 *   - 近況 (`ActivityRecent`) is the protagonist: the latest
 *     `RECENT_COUNT` items on the axis, the first as the FEATURE
 *     entry (larger title, accent node, accent kind badge, real
 *     cover). Fixed content — the reader's question ("what has
 *     this person published lately?") is answered before any
 *     control appears;
 *   - アーカイブ (`ActivityArchive`) is the full history under
 *     selection: 年 / 区分 `FilterChip`s (active state carried by
 *     `aria-pressed`) and pagination at `ARCHIVE_PAGE_SIZE`, so a
 *     74-item history never becomes an unbounded scroll while
 *     「すべて」+ paging keeps the whole history reachable. The
 *     whole set still arrives from the route loader — filtering
 *     here never re-derives a fact. On phones (`base`) the archive's
 *     recorded covers demote to small auxiliary thumbnails (the
 *     2026-12-23 audit HOLD: 20 near-full-width covers repeated the
 *     近況 works at full strength across 7854px of SP scroll) — the
 *     protagonist block keeps its strength, the archive does not
 *     repeat it, and from `md` up the passing composition is
 *     untouched;
 *   - both blocks sit on ONE white rounded Panel each (the Home
 *     card face), the axis runs INSIDE, and each year change is a
 *     small marker pill ON the axis — the year rhythm is the
 *     browsing path through the archive, not a display-size
 *     heading pile.
 */

const dateClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	lineHeight: '1.8',
});

const featureDateClassName = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

const titleLinkClassName = css({
	fontSize: 'md',
	fontWeight: '600',
});

const featureTitleLinkClassName = css({
	fontSize: 'lg',
	fontWeight: '700',
	letterSpacing: '-0.01em',
});

const titleClassName = css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
});

const featureTitleClassName = css({
	fontFamily: 'sans',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
});

const metaRowClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: '2',
	margin: '0',
});

const sourceLabelClassName = css({
	fontFamily: 'sans',
	fontSize: 'xs',
	color: 'text.muted',
});

/**
 * The compact row: no hairline separators — the axis and the row
 * spacing carry the rhythm. Rows are items on ONE shared axis, so
 * the list itself is position:relative and the axis is its ::before.
 */
const compactItemClassName = css({
	position: 'relative',
	paddingBlock: '3',
	paddingInlineStart: '6',
	'&::before': {
		content: '""',
		position: 'absolute',
		left: '1',
		top: '17px',
		width: '2',
		height: '2',
		borderRadius: 'full',
		backgroundColor: 'border.strong',
	},
});

/**
 * The feature entry — the chronology's subject. The accent node and
 * the larger type promote it above the compact rows without any
 * enclosing box of its own (the Panel is the surface; boxing every
 * entry would be the mechanical repetition the page brief bans).
 */
const featureItemClassName = css({
	position: 'relative',
	paddingBlockStart: '2',
	paddingBlockEnd: '5',
	paddingInlineStart: '6',
	'&::before': {
		content: '""',
		position: 'absolute',
		left: '0.5',
		top: '19px',
		width: '3',
		height: '3',
		borderRadius: 'full',
		backgroundColor: 'bg.accent',
	},
});

/** A year marker pill sitting ON the axis — the pill itself is the node. */
const yearMarkerClassName = css({
	position: 'relative',
	paddingInlineStart: '6',
	paddingBlockStart: '3',
	paddingBlockEnd: '1',
});

const yearPillClassName = css({
	display: 'inline-block',
	paddingInline: '2',
	paddingBlock: '0.5',
	borderRadius: 'full',
	backgroundColor: 'bg.subtle',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/**
 * The axis line. It lives on the list wrapper so it runs behind the
 * nodes continuously across year groups, and it stays INSIDE the
 * Panel — the page keeps its full-bleed rule ban.
 */
const axisListClassName = css({
	position: 'relative',
	'&::before': {
		content: '""',
		position: 'absolute',
		left: '7px',
		top: '6px',
		bottom: '6px',
		width: '1px',
		backgroundColor: 'border.subtle',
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

const panelHeaderClassName = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	paddingBlockEnd: '4',
	marginBlockEnd: '5',
	// The header's quiet rule is INSIDE the panel (an inset rule
	// between the context strip and the axis, not a full-bleed one).
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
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
 * the chronology and how fresh each one is. It renders as one quiet
 * mono line at the TOP of the chronology Panel — same facts
 * (per-source health + 観測日), no table chrome.
 */
export function ActivitySourceStatus({ timeline }: { readonly timeline: ActivityTimeline | null }) {
	if (!timeline) {
		return <p className={css(noteSansMdPlain)}>観測状態を表示できません。</p>;
	}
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
		// Issue #1522 (DS-2) — the cover link's CONTENT is media, not
		// text, so the anchor shape is `ControlLink` (the media-content
		// control): the shared focus ring and control motion come from
		// the primitive; the outer sizing stays here.
		<ControlLink
			href={item.href}
			className={thumbLinkClassName}
			{...(isInternalHref(item.href) ? {} : { rel: 'noopener noreferrer', target: '_blank' })}
		>
			{img}
		</ControlLink>
	);
}

function itemTitle(item: ActivityTimelineItem, feature: boolean) {
	const titleClass = feature ? featureTitleClassName : titleClassName;
	const linkClass = feature ? featureTitleLinkClassName : titleLinkClassName;
	if (item.href) {
		return (
			<TextLink
				href={item.href}
				className={linkClass}
				data-timeline-link={item.id}
				{...(isInternalHref(item.href) ? {} : { rel: 'noopener noreferrer', target: '_blank' })}
			>
				{item.title}
			</TextLink>
		);
	}
	return <span className={titleClass}>{item.title}</span>;
}

function ItemMeta({
	item,
	feature,
}: { readonly item: ActivityTimelineItem; readonly feature: boolean }) {
	return (
		<p className={metaRowClassName}>
			<Badge tone={feature ? 'accent' : 'neutral'}>{ACTIVITY_KIND_LABELS_JA[item.kind]}</Badge>
			<span className={sourceLabelClassName}>
				{ACTIVITY_SOURCE_LABELS_JA[item.source] ?? item.source}
			</span>
		</p>
	);
}

/**
 * The FEATURE entry — the most recent item. The title is the
 * dominant element of the whole chronology; the recorded cover (the
 * one piece of media the sources publish) rides beside it when the
 * source recorded one.
 */
function FeatureItemRow({ item }: { readonly item: ActivityTimelineItem }) {
	const dateText = item.dateLabel ?? item.at.slice(0, 10);
	const hasCover = item.cover !== undefined;
	return (
		<li className={featureItemClassName} data-timeline-item={item.id}>
			<Grid template="12" columnGap="4" rowGap="3">
				<GridItem span={{ base: 12, md: hasCover ? 8 : 12 }}>
					<p className={featureDateClassName}>{dateText}</p>
					<div className={css({ marginBlockStart: '1' })}>{itemTitle(item, true)}</div>
					<div className={css({ marginBlockStart: '2' })}>
						<ItemMeta item={item} feature={true} />
					</div>
				</GridItem>
				{hasCover ? (
					<GridItem span={{ base: 12, md: 4 }}>
						<CoverMedia item={item} />
					</GridItem>
				) : null}
			</Grid>
		</li>
	);
}

/**
 * Which block a compact row serves. The two blocks share the row
 * component and the axis, but not the same visual duty:
 *
 * - `recent` (近況): the protagonist block keeps its recorded cover at
 *   full row width on phones — the audit's SP evidence reads those
 *   covers as intentional media, and the protagonist block's visual
 *   strength is protected as-is.
 * - `archive` (アーカイブ): the 2026-12-23 audit HOLD found the archive
 *   repeating 20 near-full-width covers (7854px of SP scroll) right
 *   after the same works had just appeared in 近況. At the `base`
 *   breakpoint the archive cover demotes to a small auxiliary
 *   thumbnail (3 of 12 tracks, same 4:3 frame, same permalink); from
 *   `md` up — the composition that already passed — the row is
 *   untouched.
 */
type CompactRowVariant = 'recent' | 'archive';

/** A compact row — an older entry on the same axis. */
function CompactItemRow({
	item,
	variant = 'recent',
}: {
	readonly item: ActivityTimelineItem;
	readonly variant?: CompactRowVariant;
}) {
	const dateText = item.dateLabel ?? item.at.slice(0, 10);
	const hasCover = item.cover !== undefined;
	const coverSpan = variant === 'archive' ? { base: 3, md: 2 } : ({ base: 12, md: 2 } as const);
	const textSpan = hasCover
		? variant === 'archive'
			? ({ base: 9, md: 8 } as const)
			: ({ base: 12, md: 8 } as const)
		: ({ base: 12, md: 10 } as const);
	return (
		<li className={compactItemClassName} data-timeline-item={item.id}>
			<Grid template="12" columnGap="4" rowGap="1">
				<GridItem span={{ base: 12, md: 2 }} className={dateClassName}>
					{dateText}
				</GridItem>
				<GridItem span={textSpan}>
					<div>{itemTitle(item, false)}</div>
					<div className={css({ marginBlockStart: '1' })}>
						<ItemMeta item={item} feature={false} />
					</div>
				</GridItem>
				{hasCover ? (
					<GridItem span={coverSpan}>
						<CoverMedia item={item} />
					</GridItem>
				) : null}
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

interface YearGroup {
	readonly year: string;
	readonly items: ActivityTimelineItem[];
}

/**
 * The chronology groups by YEAR only (Issue #1567): the input is
 * already date-descending, so consecutive runs of the same year
 * merge without a sort. The month sub-headings the previous cut used
 * were scaffolding for a four-item page — the year marker on the
 * axis is the period rhythm a reader actually navigates by, and the
 * compact rows carry their own full dates.
 */
function groupByYear(items: readonly ActivityTimelineItem[]): YearGroup[] {
	const years: YearGroup[] = [];
	for (const item of items) {
		const year = yearOf(item);
		const last = years[years.length - 1];
		if (last && last.year === year) {
			last.items.push(item);
			continue;
		}
		years.push({ year, items: [item] });
	}
	return years;
}

export interface ActivityTimelineProps {
	readonly timeline: ActivityTimeline | null;
}

/**
 * The state block (Issue #1522 DS-3 §4.4): the unreadable timeline and
 * the empty archive are independent states on a quiet subtle surface —
 * they never read as "no activity", and a failed source says so in the
 * same block. The populated page renders the two sections below
 * instead.
 */
export function ActivityTimelineStateBlock({ timeline }: ActivityTimelineProps) {
	if (!timeline) {
		return (
			<Panel variant="subtle" data-testid="activity-timeline">
				<p
					data-testid="activity-timeline-unavailable"
					className={css({ ...noteSansMdPlain, margin: 0 })}
				>
					活動タイムラインを読み込めませんでした。
				</p>
			</Panel>
		);
	}
	const noSourceOk =
		timeline.sources.length > 0 && timeline.sources.every((s) => s.status !== 'ok');
	return (
		<Panel variant="subtle" data-testid="activity-timeline">
			<ActivitySourceStatus timeline={timeline} />
			<p
				data-testid="activity-timeline-empty"
				className={css({ ...noteSansMdPlain, margin: 0, marginBlockStart: '3' })}
			>
				{noSourceOk ? '活動ソースを取得できませんでした。' : '掲載できる活動はまだありません。'}
			</p>
		</Panel>
	);
}

/** Latest-items count of the 近況 block — the page's protagonist. */
export const RECENT_COUNT = 5;
/** Rows per page of the paginated archive. */
export const ARCHIVE_PAGE_SIZE = 20;

/**
 * 近況 — the protagonist block (Issue #1567 round 4). The latest
 * `RECENT_COUNT` items on the axis: the first as the FEATURE entry,
 * the rest as compact rows. Fixed content, no selection — the reader's
 * question ("what has this person published lately?") is answered
 * before any control appears.
 */
export function ActivityRecent({ timeline }: { readonly timeline: ActivityTimeline }) {
	const recent = timeline.items.slice(0, RECENT_COUNT);
	return (
		<Panel variant="surface" padding="6" data-testid="activity-recent">
			<ol className={`${listResetClassName} ${axisListClassName}`}>
				{(() => {
					let first = true;
					const rows: ReactNode[] = [];
					for (const year of groupByYear(recent)) {
						rows.push(
							<li key={year.year} className={yearMarkerClassName}>
								<span className={yearPillClassName}>{year.year}</span>
							</li>,
						);
						for (const item of year.items) {
							const feature = first;
							first = false;
							rows.push(
								feature ? (
									<FeatureItemRow key={item.id} item={item} />
								) : (
									<CompactItemRow key={item.id} item={item} />
								),
							);
						}
					}
					return rows;
				})()}
			</ol>
		</Panel>
	);
}

/** The pure rendering of one archive state — `ActivityArchive` drives it. */
export interface ArchiveViewProps {
	readonly timeline: ActivityTimeline;
	/** Selected year, or `null` for すべて. */
	readonly year: string | null;
	/** Selected kind, or `null` for すべて. */
	readonly kind: ActivityTimelineKind | null;
	/** 0-based page index. */
	readonly page: number;
	readonly onYear: (year: string | null) => void;
	readonly onKind: (kind: ActivityTimelineKind | null) => void;
	readonly onPage: (page: number) => void;
}

const filterRowClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '2',
	// <fieldset> reset — the group is a fieldset (Biome's semantic-
	// element rule), so strip the UA chrome.
	borderWidth: '0',
	padding: '0',
	margin: '0',
	minInlineSize: '0',
});

const filterRowLabelClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
	marginInlineEnd: '1',
});

/**
 * The selected state a filter chip and a pager's current page share:
 * the accent fill is the selected face, `aria-pressed` / `aria-current`
 * carries the state to assistive tech — never hue alone.
 */
const chipSelectedClassName = css({
	'&[aria-pressed="true"], &[aria-current="page"]': {
		backgroundColor: 'bg.accent',
		color: 'text.inverse',
	},
	'&[aria-pressed="true"] [data-btn-frame], &[aria-current="page"] [data-btn-frame]': {
		borderColor: 'border.strong',
	},
});

// The archive's year / kind filter chip — the `Button` primitive's
// `secondary`/`pill` face (the Home hairline chip), whose selected state
// is carried by `aria-pressed`, never hue alone. Only the selected delta
// is page-owned; the control's geometry and frame stay the primitive's
// (ADR-0022 C-6).

function FilterChip({
	active,
	onClick,
	children,
}: {
	active: boolean;
	onClick: () => void;
	children: ReactNode;
}) {
	return (
		<Button
			variant="secondary"
			size="sm"
			shape="pill"
			frame="subtle"
			aria-pressed={active}
			onClick={onClick}
			className={chipSelectedClassName}
		>
			{children}
		</Button>
	);
}

const resultLineClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	letterSpacing: '0.04em',
	color: 'text.muted',
	margin: '0',
	marginBlockStart: '4',
});

const resultValueClassName = css({
	color: 'text.default',
});

const pagerRowClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '2',
	margin: '0',
	marginBlockStart: '5',
});

/**
 * アーカイブ — the full history under the reader's control (Issue
 * #1567 round 4). The 年 / 区分 chips are `FilterChip`s (active state
 * carried by `aria-pressed`, never hue alone); the rows paginate at
 * `ARCHIVE_PAGE_SIZE` so a 74-item history never becomes an
 * unbounded scroll, and 「すべて」+ paging keeps the whole history
 * reachable. The filtered set is computed from the loader's list —
 * nothing is re-fetched or re-derived.
 */
export function ArchiveView({
	timeline,
	year,
	kind,
	page,
	onYear,
	onKind,
	onPage,
}: ArchiveViewProps) {
	// The archive's domain is the history BEFORE the 近況 window: the
	// input is date-descending, so `slice(RECENT_COUNT)` hands the
	// archive exactly the items the protagonist block does not already
	// show. Every item still appears exactly once — the latest
	// `RECENT_COUNT` in 近況, the rest here — and the filters, the
	// counts and the pager all measure the same domain, so a filtered
	// count can never disagree with the rows it produced (2026-12-25
	// audit: the unfiltered first page repeated 近況's five rows
	// verbatim).
	const items = timeline.items.slice(RECENT_COUNT);
	const filtered = filterItems(items, { year, kind });
	const slice = paginateItems(filtered, page, ARCHIVE_PAGE_SIZE);
	const showYearMarkers = year === null;
	return (
		<Panel variant="surface" padding="6" data-testid="activity-archive">
			<div className={panelHeaderClassName}>
				<KindCounts items={items} />
			</div>
			{/* The per-source 観測状態 / 観測日 strip is provenance, not
			    list content — folded so the chronology starts higher
			    (2026-12-25 audit). It stays one disclosure away on every
			    filtered view. */}
			<Disclosure summary="観測状態" data-testid="activity-archive-provenance">
				<ActivitySourceStatus timeline={timeline} />
			</Disclosure>
			<fieldset aria-label="年で絞り込み" className={filterRowClassName}>
				<span aria-hidden="true" className={filterRowLabelClassName}>
					年
				</span>
				<FilterChip active={year === null} onClick={() => onYear(null)}>
					すべて
				</FilterChip>
				{collectYears(items).map((y) => (
					<FilterChip key={y} active={year === y} onClick={() => onYear(y)}>
						{y}
					</FilterChip>
				))}
			</fieldset>
			<fieldset aria-label="種別で絞り込み" className={filterRowClassName}>
				<span aria-hidden="true" className={filterRowLabelClassName}>
					区分
				</span>
				<FilterChip active={kind === null} onClick={() => onKind(null)}>
					すべて
				</FilterChip>
				{collectKinds(items).map((k) => (
					<FilterChip key={k} active={kind === k} onClick={() => onKind(k)}>
						{ACTIVITY_KIND_LABELS_JA[k]}
					</FilterChip>
				))}
			</fieldset>
			{slice.total === 0 ? (
				<p
					data-testid="activity-archive-empty"
					className={css({ ...noteSansMdPlain, margin: 0, marginBlockStart: '4' })}
				>
					この条件に一致する活動はありません。
				</p>
			) : (
				<>
					<p className={resultLineClassName} data-testid="activity-archive-count">
						<span className={resultValueClassName}>{slice.total}</span> 件中{' '}
						<span className={resultValueClassName}>
							{slice.start}–{slice.end}
						</span>{' '}
						件目
					</p>
					<ol className={`${listResetClassName} ${axisListClassName}`}>
						{(() => {
							const rows: ReactNode[] = [];
							let lastYear: string | null = null;
							for (const item of slice.items) {
								const itemYear = item.at.slice(0, 4);
								if (showYearMarkers && itemYear !== lastYear) {
									lastYear = itemYear;
									rows.push(
										<li key={`year-${itemYear}`} className={yearMarkerClassName}>
											<span className={yearPillClassName}>{itemYear}</span>
										</li>,
									);
								}
								rows.push(<CompactItemRow key={item.id} item={item} variant="archive" />);
							}
							return rows;
						})()}
					</ol>
					{slice.pageCount > 1 ? (
						<nav
							aria-label="ページ送り"
							className={pagerRowClassName}
							data-testid="activity-archive-pager"
						>
							<Button
								variant="secondary"
								size="sm"
								disabled={slice.page === 0}
								onClick={() => onPage(slice.page - 1)}
								icon={<MaterialSymbol d={ARROW_BACK_PATH} size={14} />}
								aria-label="前のページ"
							>
								前へ
							</Button>
							{Array.from({ length: slice.pageCount }, (_, index) => index).map((p) => (
								<Button
									key={p}
									variant="secondary"
									size="sm"
									shape="pill"
									aria-current={p === slice.page ? 'page' : undefined}
									aria-label={`${p + 1} ページ目`}
									onClick={() => onPage(p)}
									className={chipSelectedClassName}
								>
									{p + 1}
								</Button>
							))}
							<Button
								variant="secondary"
								size="sm"
								disabled={slice.page + 1 >= slice.pageCount}
								onClick={() => onPage(slice.page + 1)}
								icon={<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />}
								aria-label="次のページ"
							>
								次へ
							</Button>
						</nav>
					) : null}
				</>
			)}
		</Panel>
	);
}

/** The stateful wrapper — selection state lives here, rendering is `ArchiveView`. */
export function ActivityArchive({ timeline }: { readonly timeline: ActivityTimeline }) {
	const [year, setYear] = useState<string | null>(null);
	const [kind, setKind] = useState<ActivityTimelineKind | null>(null);
	const [page, setPage] = useState(0);
	return (
		<ArchiveView
			timeline={timeline}
			year={year}
			kind={kind}
			page={page}
			onYear={(y) => {
				setYear(y);
				setPage(0);
			}}
			onKind={(k) => {
				setKind(k);
				setPage(0);
			}}
			onPage={setPage}
		/>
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
