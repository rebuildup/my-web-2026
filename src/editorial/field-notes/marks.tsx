import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FIELD_NOTE_ASSETS } from './assets';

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
