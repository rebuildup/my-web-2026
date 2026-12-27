import { css } from '../../../styled-system/css';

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
 * Header, breadcrumbs and prose share the same reading column.
 * Only galleries can expand to the wider page measure (Issue #1657).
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
export const breadcrumbsChrome = css({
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
		maxWidth: '{sizes.measure-fluid}',
		marginInline: 'auto',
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
});
