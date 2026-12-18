import type { ElementType, PropsWithChildren } from 'react';
import { cva, cx } from '../../../../styled-system/css';

/**
 * Semantic content width. Values resolve to `sizes.*` raw tokens
 * (Issue #1517, DS-1) — a page never carries its own width decision.
 *
 * - `default` — the reading measure (`sizes.measure`, 800px). Body
 *   copy, notices, editorial sections.
 * - `wide` — the page canvas (`sizes.page`, 1024px). Utility and
 *   index surfaces: lists, admin, dashboards, multi-column chrome.
 * - `fullBleed` — no width cap. Galleries and media-led bands that
 *   must span the viewport; the gutter ramp still applies so the
 *   content edges stay aligned with the page grid.
 */
export type ContainerVariant = 'default' | 'wide' | 'fullBleed';

export interface ContainerProps {
	/**
	 * Override the rendered tag. Use a semantic landmark
	 * (`section`, `header`, `footer`) when wrapping a logical
	 * region so the surrounding landmarks remain correct.
	 */
	as?: ElementType;
	/** Semantic content width — see {@link ContainerVariant}. */
	variant?: ContainerVariant;
	className?: string;
}

// A `cva` recipe, not a lookup record: Panda resolves recipe variants
// statically, while a `RECORD[prop]` indirection can emit the class
// name with no rule behind it (the same defect the `PageSection` tone
// map hit — Issue #1110).
const containerRecipe = cva({
	base: {
		width: '100%',
		marginInline: 'auto',
		// The page gutter ramp (Issue #1517, DS-1): 16 / 24 / 32 px via
		// `spacing.4 / 6 / 8` — the single source every page-level
		// margin reads.
		paddingInline: { base: '4', md: '6', lg: '8' },
	},
	variants: {
		variant: {
			default: { maxWidth: '{sizes.measure}' },
			wide: { maxWidth: '{sizes.page}' },
			fullBleed: { maxWidth: 'none' },
		},
	},
	defaultVariants: { variant: 'default' },
});

/**
 * Container — the page-width wrapper.
 *
 * Owns the horizontal coordinate system every public page composes
 * on: one of the semantic width variants (measures from
 * `sizes.measure` / `sizes.page`) plus the shared gutter ramp. A page
 * picks a variant by meaning; it never sets its own max-width.
 *
 * Use this as the outermost wrapper of any page section that should
 * participate in the shared grid. Feature-local containers (e.g. a
 * capability grid that needs a different canvas) must express that as
 * a variant here, not as a bespoke max-width.
 */
export function Container({
	as,
	variant = 'default',
	children,
	className,
}: PropsWithChildren<ContainerProps>) {
	const Tag: ElementType = as ?? 'div';
	return (
		<Tag data-container-variant={variant} className={cx(containerRecipe({ variant }), className)}>
			{children}
		</Tag>
	);
}
