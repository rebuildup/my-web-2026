import { css, cx } from '../../../styled-system/css';

/**
 * workshop/melty — Melty, the workshop's resident. The character is
 * the committed sprite set under `public/pets/melty/`; this component
 * places a STATIC single-frame pose of it as part of the scene (the
 * interactive companion overlay is a separate obligation —
 * `src/editorial/pet/`).
 *
 * Sprite geometry: every file under `public/pets/melty/` uses a
 * `192×208` (2x of `96×104`) frame cell. Static look files carry 1
 * frame (`192×208`), while strip files like `idle.webp` carry 6
 * horizontal frames (`1152×208`). Wrapping the image in a clipped
 * cell box (`width: size`, `height: round(size * 104 / 96)`,
 * `overflow: hidden`) and sizing the inner `<img>` to `size * frames`
 * with `max-width: none` guarantees that multi-frame strips ALWAYS
 * show exactly one crisp frame rather than squeezing all 6 frames
 * into a tiny row.
 */

export type MeltyPose = 'working' | 'patrol' | 'break' | 'idle';

interface MeltyPoseSpec {
	readonly src: string;
	readonly frames: number;
}

const FRAME_RATIO = 104 / 96;

const POSE_SPEC: Record<MeltyPose, MeltyPoseSpec> = {
	working: { src: '/pets/melty/look-down.webp', frames: 1 },
	patrol: { src: '/pets/melty/look-left.webp', frames: 1 },
	break: { src: '/pets/melty/look-right.webp', frames: 1 },
	idle: { src: '/pets/melty/idle.webp', frames: 6 },
};

const meltyFrameClassName = /*#__PURE__*/ css({
	display: 'inline-block',
	overflow: 'hidden',
	lineHeight: '0',
	flexShrink: '0',
	// A soft contact shadow grounds the figure on the bench.
	filter: 'drop-shadow(0 8px 10px rgba(11, 16, 32, 0.28))',
	userSelect: 'none',
});

export interface MeltyFigureProps {
	pose?: MeltyPose;
	/** Rendered width of one frame cell in px; height follows the 96×104 cell ratio. */
	size?: number;
	className?: string;
}

/**
 * Melty at a fixed single-frame pose. Decorative by default contract
 * — callers that want the figure announced pass their own labelled
 * wrapper; the bare figure is `aria-hidden` because the companion's
 * accessible presence is owned by the overlay, not by scene dressing.
 */
export function MeltyFigure({ pose = 'idle', size = 96, className }: MeltyFigureProps) {
	const spec = POSE_SPEC[pose];
	const cellHeight = Math.round(size * FRAME_RATIO);
	const stripWidth = size * spec.frames;
	return (
		<span
			aria-hidden="true"
			style={{ width: size, height: cellHeight }}
			className={cx(meltyFrameClassName, className)}
		>
			<img
				aria-hidden="true"
				src={spec.src}
				alt=""
				width={stripWidth}
				height={cellHeight}
				loading="lazy"
				decoding="async"
				style={{
					display: 'block',
					width: stripWidth,
					height: cellHeight,
					maxWidth: 'none',
				}}
			/>
		</span>
	);
}
