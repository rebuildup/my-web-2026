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
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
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
 * a page does not invent tracks, and a preset cannot express these. Each
 * view is DELIBERATELY a different composition — that is the whole point
 * of the rebuild — so one preset table would have to collapse them back
 * into the single card grid the owner rejected.
 *
 * They are also `css.raw` constants rather than values passed through the
 * `Grid` primitive on purpose: Panda extracts a style object it can SEE.
 * A track value reached through a lookup table (`COLUMN_TRACKS[columns]`)
 * emits the class at runtime but no rule, which is why `Grid
 * columns={4}` renders two tracks at 1280 — measured on this build, and
 * reproduced on the pre-existing `/design-system` specimen, so it is a
 * primitive-level defect to fix where the primitive is owned, not by
 * every caller. Declaring the literal here keeps the rule and the class
 * together.
 */

/** The hub's four faces: one column, pairs on `sm`, four across on `lg`. */
export const CATALOGUE_HUB_GRID = css.raw({
	display: 'grid',
	gap: { base: '2', md: '3' },
	gridTemplateColumns: {
		base: '1fr',
		sm: 'repeat(2, minmax(0, 1fr))',
		lg: 'repeat(4, minmax(0, 1fr))',
	},
});

/**
 * `all` — the dense overview: two thumbnails on a phone, three on a
 * tablet, four on desktop. The density IS the view (a visitor scanning
 * for a known work), which is why this one keeps two columns at 390.
 */
export const CATALOGUE_INDEX_GRID = css.raw({
	display: 'grid',
	gap: { base: '3', md: '4' },
	gridTemplateColumns: {
		base: 'repeat(2, minmax(0, 1fr))',
		md: 'repeat(3, minmax(0, 1fr))',
		lg: 'repeat(4, minmax(0, 1fr))',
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
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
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

/**
 * Responsive spacing ramps: the value, not the property. `spaceSection`
 * in `type/shared-styles.ts` is the same contract for the section beat;
 * a gap, a padding and a row gap may all take the same step.
 */
export const spaceRamp4to6 = { base: '4', md: '6' } as const;
export const spaceRamp6to8 = { base: '6', md: '8' } as const;

/** One column on phones, three from `md` (peer of `cols1to2`). */
export const cols1to3 = { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' } as const;
