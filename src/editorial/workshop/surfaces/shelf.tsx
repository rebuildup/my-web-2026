import type { ReactNode } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { WORKSHOP_INK_REBINDS } from '../ink.tsx';
import { workshopTextures } from './textures';

/**
 * workshop/shelf — the horizontal surfaces work is stored on: a
 * wooden shelf plank, a pegboard wall panel, a counter edge. These
 * are SURFACES, not cards — they carry a material texture, a cast
 * shadow onto the floor below, and a front lip, and their children
 * are the objects resting on them.
 */

export interface ShelfProps {
	children?: ReactNode;
	className?: string;
	/** `aria-hidden` for purely decorative rails. */
	decorative?: boolean;
}

/**
 * A shelf plank — wood top with a darker front edge and a soft shadow
 * cast on the floor beneath. Children sit ON the plank.
 */
export function Shelf({ children, className, decorative }: ShelfProps) {
	return (
		<div
			aria-hidden={decorative || undefined}
			style={WORKSHOP_INK_REBINDS}
			className={cx(
				css({
					position: 'relative',
					// The plank: pale wood top, deep wood front lip.
					backgroundColor: 'workshop.benchPale',
					backgroundImage: workshopTextures.woodPale,
					backgroundSize: '240px 120px',
					borderRadius: '3px',
					padding: '4',
					paddingBlockEnd: '8',
					// Front lip — the plank's thickness.
					'&::after': {
						content: '""',
						position: 'absolute',
						insetInline: '0',
						bottom: '-10px',
						height: '10px',
						backgroundColor: 'workshop.benchDeep',
						borderRadius: '0 0 3px 3px',
						boxShadow: '0 12px 18px rgba(11, 16, 32, 0.25)',
					},
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}

export interface PegboardPanelProps {
	children?: ReactNode;
	className?: string;
}

/**
 * A pegboard wall panel — the surface tools hang on. Children are the
 * hanging tools / pinned notes.
 */
export function PegboardPanel({ children, className }: PegboardPanelProps) {
	return (
		<div
			style={WORKSHOP_INK_REBINDS}
			className={cx(
				css({
					position: 'relative',
					backgroundColor: 'workshop.benchPale',
					backgroundImage: workshopTextures.pegboard,
					backgroundSize: '96px 96px',
					borderRadius: '4px',
					padding: '6',
					boxShadow: '0 8px 20px rgba(11, 16, 32, 0.18)',
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}

export interface CorkboardProps {
	children?: ReactNode;
	className?: string;
}

/**
 * A corkboard — the wall the finished work is pinned to. Children are
 * the pinned artifacts.
 */
export function Corkboard({ children, className }: CorkboardProps) {
	return (
		<div
			style={WORKSHOP_INK_REBINDS}
			className={cx(
				css({
					position: 'relative',
					backgroundColor: 'workshop.cork',
					backgroundImage: workshopTextures.cork,
					backgroundSize: '140px 140px',
					borderRadius: '4px',
					padding: '6',
					boxShadow: '0 10px 24px rgba(11, 16, 32, 0.22)',
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}
