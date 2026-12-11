import { useCallback, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { SCREENING_ROOM_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * Projectorist — Melty working the booth (Issue #1266, proposal J).
 *
 * The companion sprites under `public/pets/melty/` are committed
 * frame strips (96 × 104 px cells). This component places Melty at
 * the light source of the Screening Room world and switches pose by
 * context:
 *
 *   - `wave`   — once on arrival (the booth lights come up)
 *   - `run-*`  — a fast scroll: the projectionist "runs the reel"
 *   - `look-*` — scroll direction: the booth checks the audience
 *   - `idle`   — the resting breathing loop (`petIdle`, six frames)
 *
 * Everything is decoration: the root is `aria-hidden`, every image
 * is `alt=""`, and under `prefers-reduced-motion: reduce` no
 * `animation-name` is emitted — the static first frame IS the
 * reduced render. The `data-motion` hook pairs with the
 * `screening-room` selector in `src/styles.css`.
 */

type ProjectoristPose =
	| 'idle'
	| 'wave'
	| 'run-left'
	| 'run-right'
	| 'look-up'
	| 'look-down'
	| 'look-left'
	| 'look-right';

const FRAME_WIDTH = 96;
const FRAME_HEIGHT = 104;

const POSE_SOURCE: Readonly<Record<ProjectoristPose, string>> = {
	idle: '/pets/melty/idle.webp',
	wave: '/pets/melty/waving.webp',
	'run-left': '/pets/melty/running-left.webp',
	'run-right': '/pets/melty/running-right.webp',
	'look-up': '/pets/melty/look-up.webp',
	'look-down': '/pets/melty/look-down.webp',
	'look-left': '/pets/melty/look-left.webp',
	'look-right': '/pets/melty/look-right.webp',
};

/** Frames per strip — must match `scripts/build-pet-sprites.mjs`. */
const POSE_FRAMES: Readonly<Record<ProjectoristPose, number>> = {
	idle: 6,
	wave: 4,
	'run-left': 8,
	'run-right': 8,
	'look-up': 1,
	'look-down': 1,
	'look-left': 1,
	'look-right': 1,
};

const ARRIVAL_MS = 700;
const GAZE_MS = 900;
const RUN_MS = 700;
/** A scroll this fast reads as "running the reel", not browsing. */
const RUN_DELTA_PX = 90;

interface ProjectoristProps {
	/** Rendered width in px; height follows the 96:104 frame. */
	size?: number;
	/** Which side the light beam throws toward. */
	beam?: 'left' | 'right';
	className?: string;
	/** Storybook / test override for the preference answer. */
	reducedMotion?: boolean;
}

export function Projectorist({
	size = 120,
	beam = 'left',
	className,
	reducedMotion: override,
}: ProjectoristProps) {
	const systemReduced = usePrefersReducedMotion();
	const reducedMotion = override ?? systemReduced;
	const [pose, setPose] = useState<ProjectoristPose>('idle');
	const poseRef = useRef<ProjectoristPose>('idle');
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const clearTimer = useCallback(() => {
		if (timerRef.current !== null) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
	}, []);

	const showPose = useCallback(
		(next: ProjectoristPose, durationMs: number | null) => {
			clearTimer();
			poseRef.current = next;
			setPose(next);
			if (durationMs === null) return;
			timerRef.current = setTimeout(() => {
				timerRef.current = null;
				poseRef.current = 'idle';
				setPose('idle');
			}, durationMs);
		},
		[clearTimer],
	);

	useEffect(() => () => clearTimer(), [clearTimer]);

	// Arrival: the booth powers up. The live preference is read inside
	// the effect — the first client render still carries the server
	// snapshot, so a render-time guard would greet exactly the visitors
	// who asked for stillness (same contract as `PetSprite`).
	useEffect(() => {
		if (override ?? systemReduced) return;
		showPose('wave', ARRIVAL_MS);
	}, [override, systemReduced, showPose]);

	// Scroll direction → gaze / reel-run.
	useEffect(() => {
		if (reducedMotion) return;
		let last = window.scrollY;
		let frame: number | null = null;
		const onScroll = () => {
			if (frame !== null) return;
			frame = requestAnimationFrame(() => {
				frame = null;
				const current = window.scrollY;
				const delta = current - last;
				if (delta === 0) return;
				last = current;
				if (Math.abs(delta) >= RUN_DELTA_PX) {
					showPose(delta > 0 ? 'run-right' : 'run-left', RUN_MS);
					return;
				}
				showPose(delta > 0 ? 'look-down' : 'look-up', GAZE_MS);
			});
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			if (frame !== null) cancelAnimationFrame(frame);
		};
	}, [reducedMotion, showPose]);

	const frames = POSE_FRAMES[pose];
	const animated =
		!reducedMotion &&
		(pose === 'idle' || pose === 'wave' || pose === 'run-left' || pose === 'run-right');
	// Literal `css()` calls (the `PetSprite` pattern): Panda's static
	// extractor cannot evaluate a computed animation shorthand, so the
	// three strip animations are three classes and the render picks
	// one. Under reduced motion none of them is applied, so the
	// reduced document is the resting first frame.
	const idleAnim = css({ animation: 'petIdle 3000ms steps(6, jump-none) infinite' });
	const waveAnim = css({ animation: 'petReaction 700ms steps(4, jump-none) 1' });
	const runAnim = css({ animation: 'petRun 700ms steps(8, jump-none) 1' });
	const animClass =
		pose === 'wave' ? waveAnim : pose === 'run-left' || pose === 'run-right' ? runAnim : idleAnim;

	// The beam is two literal recipes — a computed `[insetInlineStart]`
	// key would not survive Panda's static extraction. Each is a soft
	// warm trapezoid (clip-path) fading away from the lamp.
	const beamLeft = css({
		position: 'absolute',
		insetBlockStart: '18%',
		insetInlineEnd: '100%',
		width: '180%',
		height: '64%',
		clipPath: 'polygon(100% 38%, 0% 0%, 0% 100%, 100% 62%)',
		backgroundImage: 'linear-gradient(90deg, rgba(245, 158, 11, 0.16), transparent)',
		pointerEvents: 'none',
	});
	const beamRight = css({
		position: 'absolute',
		insetBlockStart: '18%',
		insetInlineStart: '100%',
		width: '180%',
		height: '64%',
		clipPath: 'polygon(0% 38%, 100% 0%, 100% 100%, 0% 62%)',
		backgroundImage: 'linear-gradient(270deg, rgba(245, 158, 11, 0.16), transparent)',
		pointerEvents: 'none',
	});

	const scaledHeight = Math.round((size * FRAME_HEIGHT) / FRAME_WIDTH);
	const scale = size / FRAME_WIDTH;

	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'relative',
					display: 'flex',
					alignItems: 'flex-end',
					flexShrink: '0',
				}),
				className,
			)}
		>
			{/* The projector beam: a warm cone thrown from the lamp toward
			    the screen. Decorative gradient only — no state, so it is
			    static in both motion modes (the flicker would be the
			    only candidate and it is not worth a motion surface). */}
			<span className={beam === 'left' ? beamLeft : beamRight} />
			{/* Exact pixel box + scale stay in inline style: Panda's static
			    extractor drops dynamic template literals inside `css()`, which
			    would break single-frame clipping of the sprite strip. */}
			<span
				className={css({
					position: 'relative',
					display: 'block',
					overflow: 'hidden',
					flexShrink: '0',
				})}
				style={{
					width: `${size}px`,
					height: `${scaledHeight}px`,
				}}
			>
				<span
					className={css({
						position: 'relative',
						display: 'block',
						overflow: 'hidden',
						transformOrigin: 'top left',
					})}
					style={{
						width: `${FRAME_WIDTH}px`,
						height: `${FRAME_HEIGHT}px`,
						transform: `scale(${scale})`,
					}}
				>
					<img
						key={pose}
						src={POSE_SOURCE[pose]}
						alt=""
						aria-hidden="true"
						data-motion={SCREENING_ROOM_MOTION}
						width={FRAME_WIDTH * frames}
						height={FRAME_HEIGHT}
						draggable={false}
						loading="eager"
						decoding="async"
						className={cx(
							css({ display: 'block', maxWidth: 'none' }),
							animated ? animClass : undefined,
						)}
					/>
				</span>
			</span>
		</div>
	);
}
