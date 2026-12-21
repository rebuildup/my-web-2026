import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import {
	ACTIVITY_KIND_LABELS_JA,
	ACTIVITY_SOURCE_LABELS_JA,
	ACTIVITY_SOURCE_STATUS_LABELS_JA,
	ACTIVITY_TIMELINE_KINDS,
	type ActivityTimeline,
	type ActivityTimelineItem,
} from '../../activity/contract.ts';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { noteSansMdPlain } from '../../editorial/primitives/type/shared-styles.ts';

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
 * The chronology as a timeline DIAGRAM (Issue #1567)
 * ------------------------------------------------------
 * The previous cut stacked year / month headings over hairline-
 * separated rows on the bare page ground: a text pile with
 * full-bleed rules, where every entry carried the same visual
 * weight no matter how recent it was. A chronology is a timeline —
 * a vertical AXIS with NODES — and the surface now draws it as
 * one:
 *
 *   - the whole chronology sits on ONE white rounded Panel (the
 *     Home card face), and the axis runs INSIDE it, so the page
 *     keeps the off-white ground / white face rhythm of Home and
 *     no rule ever bleeds to the viewport edges;
 *   - the most recent item is the FEATURE entry: a larger title,
 *     an accent node and the kind badge in the accent tone — the
 *     reader's question ("what has this person published lately?")
 *     is answered before they read anything else;
 *   - older entries are compact rows on the same axis, and each
 *     year change is a small marker pill ON the axis — the year
 *     rhythm is the browsing path through a long archive, not a
 *     display-size heading pile. This highlighted-vs-quiet split
 *     is the information-design move the 2025 site used for its
 *     history rows (highlighted entries vs muted groups).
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

/** A compact row — an older entry on the same axis. */
function CompactItemRow({ item }: { readonly item: ActivityTimelineItem }) {
	const dateText = item.dateLabel ?? item.at.slice(0, 10);
	const hasCover = item.cover !== undefined;
	return (
		<li className={compactItemClassName} data-timeline-item={item.id}>
			<Grid template="12" columnGap="4" rowGap="1">
				<GridItem span={{ base: 12, md: 2 }} className={dateClassName}>
					{dateText}
				</GridItem>
				<GridItem span={{ base: 12, md: hasCover ? 8 : 10 }}>
					<div>{itemTitle(item, false)}</div>
					<div className={css({ marginBlockStart: '1' })}>
						<ItemMeta item={item} feature={false} />
					</div>
				</GridItem>
				{hasCover ? (
					<GridItem span={{ base: 12, md: 2 }}>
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

export function ActivityTimelineView({ timeline }: ActivityTimelineProps) {
	if (!timeline) {
		// Issue #1522 (DS-3 §4.4) — the unreadable timeline is an
		// independent state block: it must read apart from the page, so
		// it is the one place the chronology earns a surface
		// (`Panel variant="subtle"`). The populated list stays the
		// single white Panel below.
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
	if (timeline.items.length === 0) {
		// Issue #1522 (DS-3 §4.4) — the empty state is the second
		// state block: a quiet subtle surface, still refusing to
		// fabricate items. The 取得失敗 sentence (a failed source,
		// not an empty archive) reads in the same block.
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
	return (
		<Panel variant="surface" padding="6" data-testid="activity-timeline">
			{/* Issue #1297 — the source-health strip renders for EVERY
			    assembled state (populated and empty alike): a failed
			    source must stay visible next to the list it feeds,
			    not only when the list happens to be empty. It is the
			    Panel's context header, next to the axis it feeds. */}
			<div className={panelHeaderClassName}>
				<ActivitySourceStatus timeline={timeline} />
				<KindCounts items={timeline.items} />
			</div>
			<ol className={`${listResetClassName} ${axisListClassName}`}>
				{(() => {
					let first = true;
					const rows: ReactNode[] = [];
					for (const year of groupByYear(timeline.items)) {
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
