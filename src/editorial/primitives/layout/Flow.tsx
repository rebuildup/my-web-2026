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
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '6', md: '8' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/** The same column with a roomier chapter beat (`/now`). */
export const PAGE_MEASURE_GRID_ROOMY = css.raw({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '10', md: '12' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});
