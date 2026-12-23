import { css } from '../../../../styled-system/css';

// Compact control and feedback chrome, not section-scale surfaces.
//
// Panda's static extractor cannot follow imported style objects, so
// every export is wrapped in `css.raw()` — an identity function whose
// argument the extractor DOES see (Issue #1512). Nested values such as
// the shared transition and focus ring are inlined as literals for the
// same reason. The 150ms step is the `durations.control` raw token
// (Issue #1484), so the shared control contract has one duration source.
export const SHARE_CONTROL_CHROME = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: '8',
	height: '8',
	padding: '0',
	borderRadius: 'full',
	borderWidth: '0',
	position: 'relative',
	overflow: 'hidden',
	backgroundColor: 'bg.surface',
	color: 'text.muted',
	cursor: 'pointer',
	transition:
		'background-color {durations.control} ease, color {durations.control} ease, border-color {durations.control} ease, transform {durations.control} ease, box-shadow {durations.control} ease',
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
	_active: { transform: 'translateY(1px)' },
	_hover: {
		boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)',
		color: 'text.default',
	},
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
});

export const TOAST_STYLE = css.raw({
	position: 'absolute',
	bottom: '-14px',
	left: '50%',
	transform: 'translateX(-50%)',
	backgroundColor: 'bg.accent',
	color: 'text.inverse',
	borderRadius: 'full',
	paddingBlock: '1',
	paddingInline: '3',
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	// No `white-space: nowrap`: the reflow gate (Issue #400) refuses
	// unbreakable runs, and a mutation error can outgrow the pill —
	// the toast wraps inside the footnote's measure instead.
	width: 'max-content',
	maxWidth: 'min(100%, 18rem)',
	textAlign: 'center',
	boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)',
	pointerEvents: 'none',
});

// The "?" affordance that reveals a tooltip on hover / focus. A real
// <button type="button"> so the Tab-order contract sees an interactive
// control; the UA chrome is reset and the 6x6 glyph box is the whole
// hit area.
export const infoTooltipTrigger = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: '6',
	height: '6',
	padding: '0',
	border: '0',
	background: 'transparent',
	color: 'text.muted',
	cursor: 'help',
	_hover: { color: 'text.default' },
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
});

export const privacyTooltip = css.raw({
	position: 'absolute',
	bottom: '100%',
	left: '50%',
	transform: 'translateX(-50%)',
	marginBlockEnd: '1.5',
	width: 'max-content',
	maxWidth: { base: 'min(100%, 16rem)', md: '64' },
	paddingBlock: '2',
	paddingInline: '3',
	borderRadius: 'sm',
	background: 'bg.accent',
	color: 'text.inverse',
	fontSize: 'xs',
	lineHeight: 'normal',
	textAlign: 'center',
	whiteSpace: 'normal',
	opacity: '0',
	pointerEvents: 'none',
	transition: 'opacity 150ms',
	_groupHover: { opacity: '1' },
	_groupFocusWithin: { opacity: '1' },
});

export const liveIndicator = css.raw({
	display: 'inline-block',
	width: '2',
	height: '2',
	borderRadius: 'full',
	backgroundColor: 'bg.accent',
});

// A count / stat chip (hero rows, section counts). Compact chrome: a mono
// label on a subtle ground with tight block padding — deliberately NOT a
// section band, so it must live here rather than at the page that uses it
// (Issue #1632).
export const COUNT_CHIP = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	paddingInline: '2',
	paddingBlock: '1',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	color: 'text.muted',
});

// The facet toggle of the portfolio index: a pressable chip that carries its
// selected state in `aria-pressed` (never hue alone). Owned here so the index
// route composes a control instead of restating padding / radius / border /
// background per call site (C-6).
export const FACET_CHIP = css.raw({
	display: 'grid',
	gap: '1.5',
	justifyItems: 'start',
	textAlign: 'start',
	paddingInline: '3',
	paddingBlock: '2',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderRadius: 'md',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.surface',
	color: 'text.default',
	cursor: 'pointer',
	fontFamily: 'sans',
	fontWeight: '500',
	flexShrink: '0',
	whiteSpace: 'nowrap',
	fontSize: 'xs',
	// Selected state is carried by `aria-pressed`, never by hue alone — the
	// same contract `ToggleChip` binds. Declaring it here is what keeps the
	// call site from restating border / background / colour per state (C-6).
	'&[aria-pressed="true"]': {
		borderColor: 'transparent',
		backgroundColor: 'bg.accent',
		color: 'text.inverse',
		fontWeight: '700',
	},
});

// The numbered step marker of an ordered procedure: a small circle on the
// page ground. Compact chrome (a 6x6 token box), not a section surface, so it
// is declared here instead of painting `bg.canvas` at the call site
// (Issue #1632).
export const STEP_MARKER = css.raw({
	flexShrink: '0',
	width: '6',
	height: '6',
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '700',
	backgroundColor: 'bg.canvas',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'full',
});

// The anchor whose content is media, not text (the portfolio card's
// thumbnail link, Home's cover-frame links). `ControlLink` binds the control
// interaction contract; this export owns the box — the radius exists so the
// focus ring follows the image's rounded corners (Issue #1632).
export const MEDIA_LINK_CHROME = css.raw({
	display: 'block',
	minWidth: '0',
	borderRadius: 'md',
});
