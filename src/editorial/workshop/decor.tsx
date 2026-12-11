import type { CSSProperties } from 'react';
import { css, cx } from '../../../styled-system/css';

/**
 * workshop/decor — the fasteners that make a thing on the bench read
 * as PLACED rather than laid out: masking tape, push pins and binder
 * clips. Every piece is decorative (`aria-hidden`) and drawn in SVG so
 * it scales without an asset request. Colours come from the
 * `workshop.*` semantic tokens where a material is named; the pin head
 * and clip steel use the `metal` / `lamp` roles.
 *
 * Panda note: `css()` values are extracted statically, so the per-edge
 * geometry (which corner, which way the strip is dragged) is carried
 * by inline `style`, never interpolated into a class.
 */

export type TapeEdge = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

const TAPE_EDGE_STYLE: Record<TapeEdge, CSSProperties> = {
	'top-left': { top: '4px', left: '12px', transform: 'translate(-50%, -50%) rotate(-34deg)' },
	'top-right': {
		top: '4px',
		left: 'calc(100% - 12px)',
		transform: 'translate(-50%, -50%) rotate(34deg)',
	},
	'bottom-left': {
		top: 'calc(100% - 4px)',
		left: '12px',
		transform: 'translate(-50%, -50%) rotate(34deg)',
	},
	'bottom-right': {
		top: 'calc(100% - 4px)',
		left: 'calc(100% - 12px)',
		transform: 'translate(-50%, -50%) rotate(-34deg)',
	},
};

export interface TapeProps {
	/** Which corner of the parent the strip is planted on. */
	edge?: TapeEdge;
	className?: string;
}

const tapeClassName = /*#__PURE__*/ css({
	position: 'absolute',
	width: '72px',
	height: '22px',
	backgroundColor: 'workshop.tape',
	opacity: '0.92',
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.18)',
	transformOrigin: 'center',
	// Tape is slightly translucent — a real strip lets the grain of
	// what is under it show through, and its ends are torn, not cut.
	backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 6px, rgba(0,0,0,0.05) 6px 7px)',
	maskImage: 'linear-gradient(90deg, transparent 0%, black 4%, black 96%, transparent 100%)',
});

/**
 * A strip of masking tape. Absolutely positioned against the nearest
 * positioned ancestor — the parent must be `position: relative`.
 */
export function Tape({ edge = 'top-left', className }: TapeProps) {
	return (
		<span
			aria-hidden="true"
			className={cx(tapeClassName, className)}
			style={TAPE_EDGE_STYLE[edge]}
		/>
	);
}

export interface PinProps {
	/** Pin head colour — `red` reads as the shop's marking pin. */
	color?: 'red' | 'lamp' | 'metal';
	className?: string;
}

const PIN_HEAD_COLOR: Record<NonNullable<PinProps['color']>, string> = {
	red: css({ backgroundColor: 'workshop.toolRed' }),
	lamp: css({ backgroundColor: 'workshop.lamp' }),
	metal: css({ backgroundColor: 'workshop.metal' }),
};

const pinClassName = /*#__PURE__*/ css({
	position: 'absolute',
	top: '10px',
	left: '14px',
	width: '14px',
	height: '14px',
	borderRadius: 'full',
	boxShadow: '0 2px 3px rgba(11, 16, 32, 0.35)',
	// The pin's point — a small steel needle under the head.
	'&::after': {
		content: '""',
		position: 'absolute',
		top: '10px',
		left: '6px',
		width: '2px',
		height: '7px',
		backgroundColor: 'workshop.metal',
		borderRadius: 'full',
	},
});

/**
 * A push pin — the fastener of the cork wall.
 */
export function Pin({ color = 'red', className }: PinProps) {
	return <span aria-hidden="true" className={cx(pinClassName, PIN_HEAD_COLOR[color], className)} />;
}

export interface BinderClipProps {
	className?: string;
}

const clipClassName = /*#__PURE__*/ css({ display: 'block', width: '48px', height: '20px' });

/**
 * A binder clip — the fastener of the job ticket / clipboard. Drawn
 * head-on: steel wings around a black grip bar.
 */
export function BinderClip({ className }: BinderClipProps) {
	return (
		<svg aria-hidden="true" viewBox="0 0 48 20" className={cx(clipClassName, className)}>
			<path d="M4 20 V6 a4 4 0 0 1 8 0 V20 Z" fill="var(--colors-workshop-metal)" opacity="0.9" />
			<path d="M36 20 V6 a4 4 0 0 0 -8 0 V20 Z" fill="var(--colors-workshop-metal)" opacity="0.9" />
			<rect x="10" y="4" width="28" height="7" rx="2" fill="#2b2b30" />
			<rect x="10" y="4" width="28" height="3" rx="1.5" fill="#4a4a52" />
		</svg>
	);
}
