import { cva } from '../../../styled-system/css';

/**
 * Default visual styles for the `<Breadcrumbs />` primitive
 * (Issue #199, coordinates re-anchored by Issue #1616).
 *
 * The component itself is style-agnostic (see `Breadcrumbs.tsx`) —
 * it renders only the semantic markup for the chain and accepts
 * styling via a `className` prop. This module is the design-system
 * helper that pages opt-in to when they want the standard breadcrumb
 * chrome without re-deriving every descendant selector. Pages with
 * a custom breadcrumb look pass their own `className` instead and
 * skip this import.
 *
 * The styled helper is intentionally kept in a SEPARATE file from
 * `Breadcrumbs.tsx` so the structural primitive carries no
 * styling-framework dependency. The component file is safe to
 * import from any styling context; this file is what couples
 * the design to Panda CSS.
 *
 * **Coordinate system (Issue #1616).** The chain no longer carries
 * its own fixed 1024px canvas. The public header (`PublicNav`) sits
 * on the default `Container` — the reading measure (`sizes.measure`)
 * with the shared gutter ramp — and the breadcrumb chain must land
 * on the same key line, not on the retired `wide` coordinate. The
 * presets mirror the `Container` variants so a page picks the one
 * its own body composes on; neither hardcodes a pixel width, both
 * resolve from the same `sizes.*` tokens `Container` reads:
 *
 *   - `breadcrumbsChrome` — the `default` (measure) coordinates.
 *     Matches every page whose body sits on the reading measure.
 *   - `breadcrumbsChromeWide` — the `wide` (page canvas) coordinates.
 *     For index surfaces whose body is `<Container variant="wide">`.
 *
 * A `cva` recipe, not a runtime factory: Panda resolves recipe
 * variants statically, while a function-of-a-parameter indirection
 * can emit the class name with no rule behind it (the same defect
 * the `PageSection` tone map hit — Issue #1110, the reason
 * `Container` itself is a recipe).
 *
 * The old full-bleed hairline under the band is gone with the old
 * chrome: the header above no longer draws a full-width rule, so a
 * breadcrumb band that still drew one cut the viewport in two under
 * a header that had stopped doing it. The chain now reads as a quiet
 * line of text on the page canvas, connected to the header above it
 * by the same measure and gutter — no rule of its own.
 *
 * **DOM structure** (matches the markup emitted by `Breadcrumbs`):
 *
 * ```html
 * <nav className={...}>
 *   <ol>
 *     <li>
 *       <a>...</a> / <span aria-current="page">...</span>
 *       <span aria-hidden="true">/</span>
 *     </li>
 *     ...
 *   </ol>
 * </nav>
 * ```
 */
const breadcrumbsRecipe = cva({
	base: {
		fontFamily: 'sans',
		color: 'text.muted',
		// Constant `xs` (12px) at every viewport — a breadcrumb that
		// grows with the screen reads as a header, not a navigation aid.
		fontSize: 'xs',
		lineHeight: '1.5',
		paddingBlock: '1',
		// Issue #1616: no ruling border. The band used to be the
		// full-bleed border owner; the rebuilt header draws no
		// full-width rule, so the chain connects to it by alignment
		// alone and the viewport-wide line is gone.
		'& ol': {
			// Issue #1616: the chain sits on the SAME coordinate system
			// as the page body and the header — the `Container` variant
			// token (`sizes.measure` / `sizes.page`), centred, with the
			// shared gutter ramp (16 / 24 / 32 px) as padding. No
			// hard-coded pixel width: a page picks the preset that
			// matches its own `Container` variant, so the first crumb
			// lands on the same left key line as the header brand above
			// it and the page title below it.
			marginInline: 'auto',
			paddingInline: { base: '4', md: '6', lg: '8' },
			display: 'flex',
			flexWrap: 'wrap',
			alignItems: 'center',
			gap: '1',
			marginBlock: '0',
			paddingBlock: '0',
			listStyle: 'none',
		},
		'& li': {
			display: 'inline-flex',
			alignItems: 'center',
			gap: '1',
			minWidth: '0',
		},
		// The crumb links carry `paddingInline: 1` (below) so the hover
		// and focus affordances have breathing room. On the FIRST item
		// that padding would push the first glyph 4px right of the
		// content edge the header brand aligns to — the brand cancels
		// the same 4px with a negative start margin, and the chain
		// mirrors that so the first glyph sits on the key line too.
		'& li:first-child': {
			marginInlineStart: '-4px',
		},
		'& a': {
			color: 'text.muted',
			// Direction B (Issue #887): `text.accent` is ink and a crumb is
			// muted ink, so the underline is the only rest-state clue that
			// this word goes somewhere. The current page is a plain `<span>`
			// (not a link), so it keeps no decoration — its weight and ink
			// already separate it from the links.
			textDecoration: 'underline',
			textUnderlineOffset: '0.18em',
			textDecorationThickness: '1px',
			borderRadius: 'sm',
			paddingInline: '1',
			paddingBlock: '1',
			transition: 'color 120ms ease',
			_hover: {
				color: 'text.default',
				textDecorationThickness: '2px',
			},
			// Issue #1616 inventory: the crumb was the one shared control
			// with no press feedback — every header control steps down 1px
			// on activation (the shared `controlMotionClass` press), so the
			// crumb mirrors that same 1px press. The `a` is a flex item of
			// the inline-flex `li`, so the transform applies.
			_active: {
				transform: 'translateY(1px)',
			},
			_focusVisible: {
				outline: '2px solid {colors.border.focus}',
				outlineOffset: '2px',
				color: 'text.default',
			},
		},
		'& [aria-current="page"]': {
			// `500` (medium) so the current page reads as the chain's
			// terminal without tipping into the 600/700 weight band that
			// headings occupy.
			color: 'text.default',
			fontWeight: '500',
			// Truncate an unexpectedly long project title so it does not
			// push the next viewport-overflow bug.
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',
			maxWidth: '100%',
		},
		'& [aria-hidden="true"]': {
			color: 'text.muted',
			userSelect: 'none',
		},
	},
	variants: {
		/** Mirrors `ContainerVariant` — the width the page body composes on. */
		variant: {
			default: { '& ol': { maxWidth: '{sizes.measure}' } },
			wide: { '& ol': { maxWidth: '{sizes.page}' } },
		},
	},
	defaultVariants: { variant: 'default' },
});

/**
 * Breadcrumb chrome on the DEFAULT (`Container` default) coordinates —
 * the 800px reading measure with the shared gutter ramp. This is the
 * preset for every page whose body composes on the reading measure
 * (about, links, activity, contact, tools, the portfolio index's
 * `PageSection`s, …). See the module docstring for the coordinate
 * contract (Issue #1616).
 */
export const breadcrumbsChrome = breadcrumbsRecipe();

/**
 * Breadcrumb chrome on the WIDE (`Container variant="wide"`) coordinates —
 * the 1024px page canvas with the same gutter ramp. For a page whose
 * BODY composes on `<Container variant="wide">` (a page that only wraps
 * a stray block in a wide `Container` keeps the default preset — the
 * chain follows the body's key line, not one widget's). No current
 * breadcrumb page sits on the wide canvas; the preset exists so the
 * coordinate system mirrors `Container`'s variants instead of forcing
 * one width on every page (Issue #1616).
 */
export const breadcrumbsChromeWide = breadcrumbsRecipe({ variant: 'wide' });
