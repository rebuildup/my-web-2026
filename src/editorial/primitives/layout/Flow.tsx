import type { ElementType, ReactNode } from 'react';
import { css, cx } from '../../../../styled-system/css';
import type { FlowGap } from './Grid.tsx';

/**
 * Stack / Cluster — the only owners of one-axis flow composition
 * (ADR-0022 C-4, layout-system.md §5.3).
 *
 * `Stack` is vertical flow; `Cluster` is inline flow with wrap.
 * Both take `gap` from the spacing-token rhythm set only — feature
 * code never writes ad-hoc `flexDirection` + `gap` pairs for layout.
 */

/**
 * `listResetClassName` — the owned reset for lists rendered through
 * `Stack`/`Cluster`/`Grid` with `as="ul"|"ol"`. Feature code composes
 * it via `cx(listResetClassName, …)` instead of re-declaring the
 * `listStyle`/`margin`/`padding` literal (ADR-0022 C-7).
 */
export const listResetClassName = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
});

export interface StackProps {
	/** Gap from the spacing-token rhythm set (default `4` = 16px). */
	gap?: FlowGap;
	as?: ElementType;
	className?: string;
	children?: ReactNode;
	'aria-label'?: string;
	/** BCP-47 language tag forwarded to the rendered element. */
	lang?: string;
	/** Pass-through `data-*` attributes for E2E/integration selectors. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

export function Stack({ gap = '4', as, className, children, ...rest }: StackProps) {
	const Tag: ElementType = as ?? 'div';
	return (
		<Tag
			{...rest}
			className={cx(
				css({
					display: 'flex',
					flexDirection: 'column',
					gap,
				}),
				className,
			)}
		>
			{children}
		</Tag>
	);
}

export type ClusterAlign = 'start' | 'center' | 'end' | 'baseline';
export type ClusterJustify = 'start' | 'center' | 'end' | 'between';

const ALIGN_MAP: Record<ClusterAlign, string> = {
	start: 'flex-start',
	center: 'center',
	end: 'flex-end',
	baseline: 'baseline',
};

const JUSTIFY_MAP: Record<ClusterJustify, string> = {
	start: 'flex-start',
	center: 'center',
	end: 'flex-end',
	between: 'space-between',
};

export interface ClusterProps {
	/** Gap from the spacing-token rhythm set (default `2` = 8px). */
	gap?: FlowGap;
	align?: ClusterAlign;
	justify?: ClusterJustify;
	as?: ElementType;
	className?: string;
	children?: ReactNode;
	'aria-label'?: string;
	/** BCP-47 language tag forwarded to the rendered element. */
	lang?: string;
	/** Pass-through `data-*` attributes for E2E/integration selectors. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

export function Cluster({
	gap = '2',
	align = 'center',
	justify = 'start',
	as,
	className,
	children,
	...rest
}: ClusterProps) {
	const Tag: ElementType = as ?? 'div';
	return (
		<Tag
			{...rest}
			className={cx(
				css({
					display: 'flex',
					flexWrap: 'wrap',
					gap,
					alignItems: ALIGN_MAP[align],
					justifyContent: JUSTIFY_MAP[justify],
				}),
				className,
			)}
		>
			{children}
		</Tag>
	);
}

/**
 * Page-composition track declarations (ADR-0022 C-4, Issue #1632).
 *
 * C-4 says a track definition "may be declared only inside `src/editorial/**`
 * and the page-composition allowlist" — this module is that first home. It is
 * for surfaces whose rhythm the `Grid` presets genuinely cannot express, and
 * each export must say why no preset covers it. Everything that a preset DOES
 * cover still goes through `Grid`.
 */

/**
 * The `/links` ledger face: ONE shared white surface holding three compact
 * rows, which stay one column on SP and split into three parallel columns at
 * `md` — the approved density decision ("SP reflows the same face into three
 * rows — never one big tile per link").
 *
 * No `Grid` preset covers it: preset `3` is 2 / 2 / 3 (the home Explore
 * destination grid, whose mobile pairing was an explicit v10 review decision),
 * so using it here would turn the SP rows into a two-column card block and
 * reverse the owner's density hold. The face also owns its own surface
 * (padding / radius / ground), which a preset does not.
 */
export const LEDGER_FACE = css.raw({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
	gap: '1',
	padding: '2',
	backgroundColor: 'bg.surface',
	borderRadius: 'md',
});

export const LEDGER_DESKTOP_2 = css.raw({
	gridTemplateColumns: { lg: 'repeat(2, minmax(0, 1fr))' },
});
export const LEDGER_DESKTOP_3 = css.raw({
	gridTemplateColumns: { lg: 'repeat(3, minmax(0, 1fr))' },
});
export const LEDGER_DESKTOP_4 = css.raw({
	gridTemplateColumns: { lg: 'repeat(4, minmax(0, 1fr))' },
});

/**
 * The reading column every page reads on — the Home route's own grid
 * (`src/routes/index.tsx`, the only approved visual reference): one 800px
 * measure between two flexible gutters, every direct child on column 2, on a
 * gutter ramp that inherits down to the content.
 *
 * `rowGap` is the page's chapter beat, so it is a named variant rather than a
 * parameter: a parameter would put the tracks back at the call site, which is
 * what C-4 forbids.
 */
export const PAGE_MEASURE_GRID = css.raw({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, var(--sizes-measure-fluid)) 1fr',
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '6', md: '8' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/**
 * The page CANVAS frame — the same three-track composition as
 * `PAGE_MEASURE_GRID`, on the wider `sizes.page-fluid` measure
 * (Issue #1657's index / gallery role).
 *
 * Why a second preset instead of a parameter: the track expression is
 * what changes, and a parameter would put the tracks back at the call
 * site (ADR-0022 C-4). Which one a page composes on is a decision about
 * the page's job — a reading surface takes the measure, an index or
 * gallery surface takes the canvas — not a tuning knob.
 *
 * The reading measure is still reachable INSIDE the canvas: a page caps
 * a block of prose at `{sizes.measure}` rather than nesting a second
 * `Container` (nesting subtracts another gutter — the defect #1657
 * removed).
 */
export const PAGE_CANVAS_GRID = css.raw({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, var(--sizes-page-fluid)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '8', md: '10' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/*
 * The `/portfolio` catalogue's four coordinate systems (Issue #1556).
 *
 * They live with the layout primitives because that is what C-4 asks for:
 * a page does not invent tracks. They are NOT the `Grid` presets because
 * the preset table cannot express these four compositions without
 * collapsing them into one another — the presets model "how many equal
 * cards", and the point of the rebuild is that the four views are not the
 * same card sheet. `all` keeps two thumbnails even at 390 (the density IS
 * that view) while preset 4 starts there from one column; `development`
 * is a 12-track exhibit row, `video` pairs 16:9 frames, `design` is a
 * CSS-column masonry.
 *
 * A named `css.raw` composition is the option C-4 leaves open: the owner
 * of the track vocabulary states the tracks, a caller picks the name.
 */
/** Keep the view names legible when text grows relative to the panel. */
export const CATALOGUE_HUB_GRID = css.raw({
	display: 'grid',
	gap: { base: '1', md: '2' },
	gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
	'@container (width < 17em)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
});

/**
 * `all` — two thumbnails on a phone, three on a tablet or in a short
 * desktop result, and four on desktop when at least four works are present.
 */
export const CATALOGUE_INDEX_GRID = css.raw({
	display: 'grid',
	gap: { base: '3', md: '4' },
	gridTemplateColumns: {
		base: 'repeat(2, minmax(0, 1fr))',
		md: 'repeat(3, minmax(0, 1fr))',
	},
	'@media (width < 22rem)': { gridTemplateColumns: 'minmax(0, 1fr)' },
	'&:has(> li:nth-child(4))': {
		gridTemplateColumns: { lg: 'repeat(4, minmax(0, 1fr))' },
	},
});

/** `video` — 16:9 watch frames, one per row on a phone, pairs above `md`. */
export const CATALOGUE_WATCH_GRID = css.raw({
	display: 'grid',
	gap: { base: '4', md: '6' },
	gridTemplateColumns: {
		base: 'minmax(0, 1fr)',
		md: 'repeat(2, minmax(0, 1fr))',
	},
});

/**
 * `development` — one exhibit per row, its 12 tracks only from `lg`.
 * Below that the exhibit is a single full-width column, which is the
 * mobile recomposition, not the desktop composition squeezed.
 */
export const CATALOGUE_EXHIBIT_GRID = css.raw({
	display: 'grid',
	gridTemplateColumns: {
		base: 'minmax(0, 1fr)',
		lg: 'repeat(12, minmax(0, 1fr))',
	},
});

/** The same column with a roomier chapter beat (`/now`). */
export const PAGE_MEASURE_GRID_ROOMY = css.raw({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, var(--sizes-measure-fluid)) 1fr',
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '10', md: '12' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/**
 * Shared one-axis recipes (ADR-0022 C-7, Issue #1632).
 *
 * These are the literals that `Stack`/`Cluster` do not cover because
 * they intentionally do NOT wrap (a baseline row that must stay one
 * line) or because the composition carries a track/gap ramp rather
 * than a preset. Each one is exported only because the same literal
 * appeared in three or more files with the same meaning.
 */

/** A non-wrapping inline row on the text baseline, 12px gap. */
export const rowBaselineGap3 = css.raw({ display: 'flex', alignItems: 'baseline', gap: '3' });

/** A non-wrapping inline row on the text baseline, 8px gap. */
export const rowBaselineGap2 = css.raw({ display: 'flex', alignItems: 'baseline', gap: '2' });

/** A non-wrapping centred inline row, 8px gap. */
export const rowGap2 = css.raw({ display: 'flex', alignItems: 'center', gap: '2' });

/** A wrapping inline row, 8px gap (no alignment claim — items centre by default). */
export const rowWrapGap2 = css.raw({ display: 'flex', flexWrap: 'wrap', gap: '2' });

/** A wrapping inline row on the text baseline, 12px gap. */
export const rowWrapBaselineGap3 = css.raw({
	display: 'flex',
	alignItems: 'baseline',
	flexWrap: 'wrap',
	gap: '3',
});

/** A vertical stack inside a grid cell: `Stack` plus the shrink fix the cell needs. */
export const vStackGap2Shrink = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
});

/** A grid whose children flow one per row (no declared tracks), 12px gap. */
export const gridFlowGap3 = css.raw({ display: 'grid', gap: '3' });
export const singleTrackFlow = css.raw({ gridTemplateColumns: 'minmax(0, 1fr)' });

/**
 * Responsive spacing ramps: the value, not the property. `spaceSection`
 * in `type/shared-styles.ts` is the same contract for the section beat;
 * a gap, a padding and a row gap may all take the same step.
 */
export const spaceRamp4to6 = { base: '4', md: '6' } as const;
export const spaceRamp6to8 = { base: '6', md: '8' } as const;

/** One column on phones, three from `md` (peer of `cols1to2`). */
export const cols1to3 = { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' } as const;
