import { css, cx } from '../../../styled-system/css';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { JobTicket, StencilTag } from '../../editorial/workshop/devices.tsx';
import { metaRows } from '../../home/now/CurrentProjects.tsx';
import { SOURCE_LABELS } from '../../home/now/data/source.ts';
import type { CurrentProjectRecord } from '../../home/now/data/types.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import { NOW_FOCUS_LIMIT, type NowFocusItem, nowFocusLevelLabel } from './focus';

/**
 * NowFocus — the `/now` "いまの焦点 / In focus" protagonist
 * (Issue #1316 band; promoted to the first view by Issue #1340;
 * Issue #1266 goal §15.4 Proposal L rework).
 *
 * Records with a published cover render as a pinned print on paper;
 * records without a cover render as a clean typographic workshop
 * `JobTicket` (status, weight, recorded dates, description, links)
 * — NEVER a grey placeholder box or "No cover published" label.
 */
export interface NowFocusProps {
	readonly items: readonly NowFocusItem[];
	/** The loader's base date — the same `today` the enumeration uses. */
	readonly today: string;
}

const FOCUS_MEDIA_RATIO = '16 / 9';

const levelTagClassName = /* @__PURE__ */ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.06em',
	color: 'text.muted',
});

const factsStripClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'sans',
	fontSize: 'xs',
	lineHeight: '1.55',
	color: 'text.muted',
	fontVariantNumeric: 'tabular-nums',
});

const factItemClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	columnGap: '1.5',
	rowGap: '0.5',
	minWidth: '0',
});

const factValueClassName = /* @__PURE__ */ css({
	color: 'text.default',
	whiteSpace: { base: 'normal', lg: 'nowrap' },
});

const sourceTagClassName = /* @__PURE__ */ css({
	fontSize: 'xs',
	color: 'text.muted',
	letterSpacing: '0.04em',
	whiteSpace: 'nowrap',
});

const linkRowClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: '5',
	paddingBlockStart: '2',
});

const mediaLinkClassName = /* @__PURE__ */ css({
	display: 'block',
	textDecoration: 'none',
	'& figure': {
		margin: '0',
	},
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '4px',
		borderRadius: '6px',
	},
});

const cardClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	alignSelf: 'start',
	minWidth: '0',
});

const cardInnerClassName = /* @__PURE__ */ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '4',
	minWidth: '0',
});

const cardNameClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.25',
	letterSpacing: '-0.01em',
});

const cardStatusClassName = /* @__PURE__ */ css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.65',
	color: 'text.default',
	textWrap: 'pretty',
});

/**
 * The compressed fact strip: the same measured rows the ledger
 * renders, folded to one line — `label value（source）` pieces
 * separated by a hairline dot. A record with no measured facts
 * renders no strip at all.
 */
export function FocusFacts({ record, today }: { record: CurrentProjectRecord; today: string }) {
	const rows = metaRows(record, today);
	if (rows.length === 0) return null;
	return (
		<p data-testid="now-focus-facts" className={factsStripClassName}>
			{rows.map((row) => (
				<span key={row.label} className={factItemClassName}>
					<span>{row.label}</span>
					<span className={factValueClassName}>{row.value}</span>
					<span className={sourceTagClassName}>{SOURCE_LABELS[row.source]}</span>
				</span>
			))}
		</p>
	);
}

function FocusCard({
	item,
	today,
	index,
}: {
	item: NowFocusItem;
	today: string;
	index: number;
}) {
	const { record, cover } = item;
	const levelLabel = nowFocusLevelLabel(record);
	const hasCover = Boolean(cover?.media);

	const body = (
		<Stack gap="3" className={css({ minWidth: '0' })}>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					alignItems: 'flex-start',
				})}
			>
				{levelLabel ? (
					hasCover ? (
						<span data-testid="now-focus-level" className={levelTagClassName}>
							{levelLabel}
						</span>
					) : (
						<StencilTag>
							<span data-testid="now-focus-level">{levelLabel}</span>
						</StencilTag>
					)
				) : null}
				<h3 className={cardNameClassName}>{record.name}</h3>
			</div>
			<p lang="ja" className={cardStatusClassName}>
				{record.statusJa}
			</p>
			<FocusFacts record={record} today={today} />
			<div className={linkRowClassName}>
				{record.link ? (
					<TextLink href={record.link.href} variant="standalone">
						<span>{record.link.label}</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
					</TextLink>
				) : null}
				{cover ? (
					<TextLink href={`/portfolio/${cover.slug}`} variant="standalone">
						<span>制作記録を見る</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
					</TextLink>
				) : null}
			</div>
		</Stack>
	);

	return (
		<li data-testid="now-focus-item" data-project-id={record.id} className={cardClassName}>
			{hasCover && cover?.media ? (
				<PinnedArtifact
					fastener="pin"
					tone="paper"
					tilt={index % 2 === 0 ? -0.5 : 0.5}
					className={cardInnerClassName}
				>
					<a
						href={`/portfolio/${cover.slug}`}
						className={mediaLinkClassName}
						data-testid="now-focus-cover-link"
					>
						<PortfolioMediaFigure
							media={cover.media}
							loading={index === 0 ? 'eager' : 'lazy'}
							frameAspectRatio={FOCUS_MEDIA_RATIO}
							captionFlush
						/>
					</a>
					{body}
				</PinnedArtifact>
			) : (
				<JobTicket
					tone="paper"
					tilt={index % 2 === 0 ? -0.4 : 0.5}
					data-testid="now-focus-ticket"
					className={cardInnerClassName}
				>
					{body}
				</JobTicket>
			)}
		</li>
	);
}

export function NowFocusGrid({ items, today }: NowFocusProps) {
	if (items.length === 0) return null;
	const shown = items.slice(0, NOW_FOCUS_LIMIT);
	if (shown.length === 2) {
		return (
			<ul
				data-testid="now-focus-grid"
				className={cx(
					listResetClassName,
					css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1.75fr) minmax(0, 1fr)' },
						gap: '6',
						margin: '0',
						padding: '0',
						alignItems: 'start',
					}),
				)}
			>
				{shown.map((item, index) => (
					<FocusCard key={item.record.id} item={item} today={today} index={index} />
				))}
			</ul>
		);
	}
	const columns = (shown.length <= 1 ? 1 : 3) as 1 | 3;
	return (
		<Grid
			as="ul"
			columns={columns}
			gap="6"
			data-testid="now-focus-grid"
			className={cx(listResetClassName, css({ margin: '0', padding: '0', alignItems: 'start' }))}
		>
			{shown.map((item, index) => (
				<FocusCard key={item.record.id} item={item} today={today} index={index} />
			))}
		</Grid>
	);
}
