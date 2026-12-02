import { css, cx } from '../../../styled-system/css';

/**
 * workshop/melty — Melty, the workshop's resident. The character is
 * the committed sprite set under `public/pets/melty/`; this component
 * places a STATIC pose of it as part of the scene (the interactive
 * companion overlay is a separate obligation — `src/editorial/pet/`).
 *
 * The pose is the context: `working` while the bench is busy,
 * `patrol` while the visitor looks around, `break` when the scene
 * rests. A pose the sprite set does not carry falls back to `idle`,
 * so a renamed file degrades to the resting frame rather than a
 * broken image.
 */

export type MeltyPose = 'working' | 'patrol' | 'break' | 'idle';

const POSE_SRC: Record<MeltyPose, string> = {
	working: '/pets/melty/look-down.webp',
	patrol: '/pets/melty/look-left.webp',
	break: '/pets/melty/idle.webp',
	idle: '/pets/melty/idle.webp',
};

export interface MeltyFigureProps {
	pose?: MeltyPose;
	/** Rendered width in px; height follows the sprite's own ratio. */
	size?: number;
	className?: string;
}

/**
 * Melty at a fixed pose. Decorative by default contract — callers
 * that want the figure announced pass their own labelled wrapper;
 * the bare figure is `aria-hidden` because the companion's accessible
 * presence is owned by the overlay, not by scene dressing.
 */
export function MeltyFigure({ pose = 'idle', size = 96, className }: MeltyFigureProps) {
	return (
		<img
			aria-hidden="true"
			src={POSE_SRC[pose]}
			alt=""
			width={size}
			height={Math.round(size * 1.1)}
			loading="lazy"
			decoding="async"
			style={{ width: size, height: 'auto' }}
			className={cx(
				css({
					display: 'block',
					// A soft contact shadow grounds the figure on the bench.
					filter: 'drop-shadow(0 8px 10px rgba(11, 16, 32, 0.28))',
					userSelect: 'none',
				}),
				className,
			)}
		/>
	);
}
