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
 *
 * The two capped variants resolve to the **Home coordinate formula**
 * (Issue #1657), which lives in ONE place — the fluid measure tokens
 * `sizes.measure-fluid` / `sizes.page-fluid`
 * (`src/editorial/type/tokens.ts`). Each is
 * `min(<measure>, calc(100% - var(--gutter) * 2))`: the measure, never
 * wider than the viewport minus one gutter per side. On a 1280px
 * viewport `default` therefore spans exactly Home's reading column
 * (800px, edges at 240 and 1040) and `wide` spans 1024px (edges at 128
 * and 1152) — the deliberate gallery / index canvas. On a 390px
 * viewport both resolve to 358px (edges at 16 and 374), Home's gutter.
 * See `docs/domain/surface/page-coordinates.md`.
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
	},
	variants: {
		variant: {
			// Home's own expression (`src/routes/index.tsx`), owned by the
			// fluid token: the measure, capped by the viewport minus one
			// gutter per side. The gutter lives in the WIDTH, never in
			// `padding-inline` on top of a max-width — that combination
			// subtracted the gutter twice as soon as a surface wrapped its
			// content in a second Container (Issue #1657: `/portfolio`
			// measured 736px and drew its text at 272 instead of Home's
			// 240).
			default: { maxWidth: '{sizes.measure-fluid}' },
			wide: { maxWidth: '{sizes.page-fluid}' },
			// The only variant that needs the gutter as PADDING: it has no
			// width cap, so the padding is what keeps a full-bleed band's
			// content off the viewport edge.
			fullBleed: {
				maxWidth: 'none',
				paddingInline: { base: '4', md: '6', lg: '8' },
			},
		},
	},
	defaultVariants: { variant: 'default' },
});

/**
 * Container — the page-width wrapper.
 *
 * Owns the horizontal coordinate system every public page composes
 * on: one of the semantic width variants. A page picks a variant by
 * meaning; it never sets its own max-width.
 *
 * Two traps this file exists to encode (Issue #1657, both measured)
 * -----------------------------------------------------------------
 * 1. A style VALUE must be statically readable, so a variant writes the
 *    token name (`'{sizes.measure-fluid}'`), never an imported
 *    TypeScript constant. `maxWidth: MEASURE_WIDTH` rendered the class
 *    name into the DOM and emitted no CSS rule, leaving the element at
 *    `max-width: none` — the "class name shipped but the rule did not"
 *    family of Issue #1110.
 * 2. The token interpolates `var(--gutter)`, and a custom property that
 *    references an undefined variable is invalid at computed-value time.
 *    `--gutter` is therefore declared once on the ROOT
 *    (`panda.config.ts#globalCss`), not on this element. Declaring it
 *    here instead made every capped container compute
 *    `--sizes-measure-fluid: ''`.
 *
 *
 * Use this as the outermost wrapper of any page section that should
 * participate in the shared grid. Feature-local containers (e.g. a
 * capability grid that needs a different canvas) must express that as
 * a variant here, not as a bespoke max-width.
 *
 * Nesting (Issue #1657)
 * ---------------------
 * A Container measures against its CONTAINING BLOCK, so two nested
 * Containers still compound: the inner one caps at 100% of the outer
 * one's content box and loses another gutter. Every surface therefore
 * places exactly ONE capped Container per width decision:
 *
 * - `PageSection` / `PageHero` already render one — a page puts its
 *   content directly inside, never inside a second `<Container>`;
 * - a closing band is `PageClosing`, not a hand-rolled
 *   `<Container>` — it owns the same measure and the same place;
 * - a full-bleed band that needs the reading measure re-applies
 *   `Container` once, and nothing inside it re-applies it again.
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
