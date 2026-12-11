import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { focusRing } from '../../primitives/type/shared-styles.ts';
import { FIELD_NOTE_ASSETS } from '../assets.ts';

/**
 * The notebook's hand-placed marks (Issue #1266, proposal K):
 * masking tape, the `FIG.n` plate stamp and the margin annotation.
 * All decorative marks are `aria-hidden`; every mark that carries
 * meaning also carries a word.
 */

/**
 * Masking tape — the strip a collector uses to stick a print into
 * the notebook. Decorative only (`aria-hidden`); the committed SVG
 * supplies the fibred edge and the theme pair supplies the colour.
 */
export function Tape({
	className,
	width = '72px',
	rotate = -5,
	position,
}: {
	className?: string;
	/** Strip width; height follows the asset's 64:20 ratio. */
	width?: string;
	/** Rotation in degrees — the hand-placed look. */
	rotate?: number;
	/** When set, the tape pins to a corner of the nearest positioned ancestor. */
	position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}) {
	const positionStyle =
		position === 'top-left'
			? { top: '-10px', left: '16px' }
			: position === 'top-right'
				? { top: '-10px', right: '16px' }
				: position === 'bottom-left'
					? { bottom: '-10px', left: '16px' }
					: position === 'bottom-right'
						? { bottom: '-10px', right: '16px' }
						: {};
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: position ? 'absolute' : 'relative',
					width,
					height: 'auto',
					aspectRatio: '64 / 20',
					backgroundImage: {
						base: `url(${FIELD_NOTE_ASSETS.tapeLight})`,
						_dark: `url(${FIELD_NOTE_ASSETS.tapeDark})`,
					},
					backgroundSize: '100% 100%',
					backgroundRepeat: 'no-repeat',
					pointerEvents: 'none',
					transform: `rotate(${rotate}deg)`,
					...positionStyle,
				}),
				className,
			)}
		/>
	);
}

/**
 * The plate number — `FIG.02` in the margin hand. Mono, tracked,
 * always paired with the section it numbers so it is never colour-
 * or position-only information.
 */
export function FigStamp({ fig, className }: { fig: string; className?: string }) {
	return (
		<span
			className={cx(
				css({
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.12em',
					color: 'note.flag.reference',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'note.flag.reference',
					borderRadius: '2px',
					paddingInline: '2',
					paddingBlock: '1',
					whiteSpace: 'nowrap',
				}),
				className,
			)}
		>
			{fig}
		</span>
	);
}

/**
 * A margin annotation — the pencil note a field researcher writes in
 * the sheet's margin. Mono face, flag-coloured when a `flag` is set,
 * always carrying its own text (never a colour-only cue).
 */
export function MarginNote({
	children,
	flag,
	className,
}: {
	children: ReactNode;
	flag?: 'important' | 'reference' | 'done';
	className?: string;
}) {
	// Token paths are literal per flag — Panda resolves `{colors.*}`
	// references statically, so a computed `note.flag.${flag}` would
	// emit no rule.
	const flagColor =
		flag === 'important'
			? ('note.flag.important' as const)
			: flag === 'reference'
				? ('note.flag.reference' as const)
				: flag === 'done'
					? ('note.flag.done' as const)
					: null;
	return (
		<span
			className={cx(
				css({
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: '1',
					fontFamily: 'mono',
					// Vision-review fix (Issue #1266 v2): `xs` read as a
					// faint pencil smear at arm's length; the margin note
					// is content, so it takes the `sm` step.
					fontSize: 'sm',
					letterSpacing: '0.02em',
					lineHeight: '1.5',
					color: flagColor ?? 'text.muted',
				}),
				className,
			)}
		>
			<span aria-hidden="true">※</span>
			{children}
		</span>
	);
}

/**
 * High-contrast Field Notes action link (Issue #1266, proposal K).
 *
 * Uses cobalt archival ink (`#1d4ed8` / `#ffffff` in light,
 * `#60a5fa` / `#0f172a` in dark — both exceeding WCAG AA/AAA) for
 * the single primary operation, and outlined `note.stock` paper for
 * secondary operations so the primary action is unmistakable without
 * colliding with monochrome `Button` atomic rules.
 */
export interface FieldActionLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
	variant?: 'primary' | 'secondary';
	size?: 'sm' | 'md';
	children?: ReactNode;
}

const fieldActionBase = {
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '2',
	borderRadius: 'sm',
	borderWidth: '1px',
	borderStyle: 'solid',
	fontFamily: 'sans',
	fontWeight: '700',
	lineHeight: '1.2',
	textDecoration: 'none',
	cursor: 'pointer',
	whiteSpace: 'nowrap',
	_focusVisible: focusRing,
} as const;

const fieldActionPrimaryClass = css({
	...fieldActionBase,
	backgroundColor: { base: '#1d4ed8', _dark: '#60a5fa' },
	borderColor: { base: '#1d4ed8', _dark: '#60a5fa' },
	color: { base: '#ffffff', _dark: '#0f172a' },
	_hover: {
		backgroundColor: { base: '#1e40af', _dark: '#93c5fd' },
		borderColor: { base: '#1e40af', _dark: '#93c5fd' },
	},
});

const fieldActionSecondaryClass = css({
	...fieldActionBase,
	backgroundColor: 'note.stock',
	borderColor: 'border.strong',
	color: 'text.default',
	_hover: {
		backgroundColor: 'bg.subtle',
	},
});

const fieldActionSizeSmClass = css({
	paddingBlock: '2',
	paddingInline: '4',
	fontSize: 'sm',
});

const fieldActionSizeMdClass = css({
	paddingBlock: '3',
	paddingInline: '5',
	fontSize: 'sm',
});

export function FieldActionLink({
	variant = 'primary',
	size = 'md',
	className,
	children,
	...rest
}: FieldActionLinkProps) {
	return (
		<a
			className={cx(
				variant === 'primary' ? fieldActionPrimaryClass : fieldActionSecondaryClass,
				size === 'sm' ? fieldActionSizeSmClass : fieldActionSizeMdClass,
				className,
			)}
			{...rest}
		>
			{children}
		</a>
	);
}

/**
 * FieldSiteMark — the platform's identity SVG motif for Field Notes
 * archival headers (e.g. `/about` dossier). Verbatim geometry and
 * palette from `src/home/mark.tsx`, placed in `editorial` so peer
 * obligations (`about`, `portfolio`) can mount it without importing
 * `home`.
 */
export function FieldSiteMark({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			className={className}
			focusable="false"
			viewBox="92 214 840 570"
			xmlns="http://www.w3.org/2000/svg"
		>
			<path
				fill="#ffd627"
				d="M138,618c-16.57,0-30,13.43-30,30s13.43,30,30,30h222c10.49,0,19,8.51,19,19,0,2.19-.37,4.29-1.05,6.25-2.58,7.42-9.64,12.75-17.95,12.75h-80c-14.36,0-26,11.64-26,26s11.64,26,26,26h448c11.36,0,21.03-7.29,24.56-17.45.93-2.68,1.44-5.55,1.44-8.55,0-14.36-11.64-26-26-26h-19.07.07c-10.49,0-19-8.51-19-19s8.51-19,19-19h.05s176.73,0,176.73,0h.22c13.11,0,24.26-8.41,28.34-20.14,1.07-3.09,1.66-6.41,1.66-9.86,0-16.57-13.43-30-30-30h-29c-49.15,0-89-39.85-89-89v.18-42.18c0-141.94-115.06-257-257-257s-257,115.06-257,257v42.73-.73c0,49.15-39.85,89-89,89h-27Z"
			/>
			<path
				fill="#fff"
				d="M697,417.46c0-43.89-33.81-79.46-77.7-79.46h0c-60.79,0-108.3,50.32-108.3,111.11h0c0,55.73-43.2,102.61-97.88,106.74h0c-17.12,0-31.12,14.03-31.12,31.15s13.88,31,31,31h-.15,119.68l-.06-.08c-5.3-6.53-8.48-14.86-8.48-23.92,0-20.99,17.01-38,38-38h75.5c32.86,0,59.5-26.64,59.5-59.5v-79.04Z"
			/>
			<path
				fill="#000"
				d="M639.79,461.15c-5.44,15.63-20.3,26.85-37.79,26.85-22.09,0-40-17.91-40-40s17.91-40,40-40,40,17.91,40,40c0,4.61-.78,9.03-2.21,13.15"
			/>
			<circle cx="422" cy="448" r="40" fill="#000" />
		</svg>
	);
}
