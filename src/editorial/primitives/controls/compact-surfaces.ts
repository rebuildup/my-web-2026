import { controlTransition, focusRing } from '../type/shared-styles';

// Compact control and feedback chrome, not section-scale surfaces.
export const SHARE_CONTROL_CHROME = {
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
	transition: controlTransition,
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
	_active: { transform: 'translateY(1px)' },
	_hover: {
		boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)',
		color: 'text.default',
	},
	_motionReduce: { _hover: { backgroundColor: 'bg.subtle', color: 'text.default' } },
	_focusVisible: focusRing,
} as const;

export const TOAST_STYLE = {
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
} as const;

export const privacyTooltip = {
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
} as const;

export const liveIndicator = {
	display: 'inline-block',
	width: '2',
	height: '2',
	borderRadius: 'full',
	backgroundColor: 'bg.accent',
} as const;
