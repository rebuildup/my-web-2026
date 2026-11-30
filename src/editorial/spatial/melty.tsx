import { type RefObject, useContext, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { SPATIAL_MELTY_MOTION, usePrefersReducedMotion } from '../reduced-motion';
import { SpatialContext, viewportProgress } from './stage';

/**
 * One-actor-per-viewport presence (Issue #1386 — the PR #1385
 * rejection defect "multiple Melty instances visible simultaneously").
 *
 * Every actor claims its `data-spatial-section` ancestor's viewport
 * progress on the stage bus; the claim closest to the reading band's
 * centre wins and every other actor sets `visibility: hidden` — a
 * paint property, so the swap costs no transition and cannot animate.
 * Scrolling back re-elects the previous actor, so hand-offs are
 * reversible like every other scrub in the composition.
 *
 * Without a bus (reduced motion, or a `MeltySprite` outside a
 * `SpatialStage`) the fallback is an IntersectionObserver on a thin
 * central band (`-44% / -44%`): the actor is present exactly while
 * its section owns the middle of the viewport, which is the same
 * rule evaluated statically.
 */
let meltyPresenceSeq = 0;

function useMeltyPresence(rootRef: RefObject<HTMLElement | null>): void {
	const bus = useContext(SpatialContext);
	const reducedMotion = usePrefersReducedMotion();
	const idRef = useRef(0);
	if (idRef.current === 0) idRef.current = ++meltyPresenceSeq;
	useEffect(() => {
		const el = rootRef.current;
		if (el === null) return;
		const section = el.closest('[data-spatial-section]');
		if (!(section instanceof HTMLElement)) return;
		const id = idRef.current;
		if (bus !== null && !reducedMotion) {
			// The actor registers its element and reports only its
			// claim; the bus arbitrates once per frame AFTER every
			// claim is in (`stage.tsx` `emit`). Deciding visibility
			// inside this callback would read last frame's claims for
			// every actor subscribed before this one.
			bus.meltyActors.set(id, el);
			const unsubscribe = bus.subscribe(({ vh }) => {
				const t = viewportProgress(section.getBoundingClientRect(), vh);
				bus.meltyClaims.set(id, t);
			});
			return () => {
				bus.meltyActors.delete(id);
				unsubscribe();
			};
		}
		if (typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					el.style.visibility = entry.isIntersecting ? 'visible' : 'hidden';
				}
			},
			{ rootMargin: '-44% 0px -44% 0px', threshold: 0 },
		);
		observer.observe(section);
		return () => {
			observer.disconnect();
			bus?.meltyClaims.delete(id);
		};
	}, [bus, reducedMotion, rootRef]);
	// Bus path cleanup: the claim must not outlive the actor.
	useEffect(() => {
		if (bus === null) return;
		const id = idRef.current;
		return () => {
			bus.meltyClaims.delete(id);
		};
	}, [bus]);
}

/**
 * MeltyActor — the protagonist walking the spatial composition
 * (Issue #1384; `docs/visual/spatial-direction-2026.md` §3.4 and
 * `1379-spatial/poses.md`).
 *
 * One actor per placement. It reads the scroll frame from the
 * enclosing `SpatialStage` and picks its pose strip from a
 * `schedule` — ordered `{ until, strip }` segments over the progress
 * of its `data-spatial-section` ancestor (the wrapper
 * `SpatialSection` renders). The strip itself frame-steps through a
 * CSS `steps()` animation, the same mechanism `PetSprite` uses, so
 * the motion is visible to the reduced-motion gate.
 *
 * The schedule makes the traverse explicit and reversible: scrolling
 * back up retraces poses in reverse order — there is no one-shot
 * state anywhere. Outside a `SpatialStage` (or with no section
 * ancestor) the actor holds its FIRST schedule entry — a resting
 * pose, still alive via the strip loop.
 *
 * Reduced motion: the strip animation is not emitted and the pose
 * subscription is never registered — the resting frame (first frame
 * of the first strip) IS the complete design. The `data-motion`
 * hook pairs with the `styles.css` backstop selector.
 */

export interface MeltyStripSpec {
	readonly src: string;
	/** Frames in the horizontal strip. */
	readonly frames: 2 | 4;
}

/**
 * The produced strips (`docs/verification/design/1379-spatial/
 * _assets/`, repacked + squash & stretch derivatives of the owner's
 * Melty atlas — `poses.md` records the recipes; served from
 * `public/pets/melty/` under the existing `pet-melty-sprites`
 * license record, whose `covers` glob already spans the directory).
 */
export const MELTY_SPATIAL_STRIPS = {
	idle: { src: '/pets/melty/spatial-idle2.webp', frames: 2 },
	look: { src: '/pets/melty/spatial-look.webp', frames: 4 },
	peek: { src: '/pets/melty/spatial-peek.webp', frames: 4 },
	'run-left': { src: '/pets/melty/spatial-run-left.webp', frames: 2 },
	'run-right': { src: '/pets/melty/spatial-run-right.webp', frames: 2 },
	'dash-turn': { src: '/pets/melty/spatial-dash-turn.webp', frames: 4 },
	wave: { src: '/pets/melty/spatial-wave.webp', frames: 2 },
	celebrate: { src: '/pets/melty/spatial-celebrate.webp', frames: 4 },
	hop: { src: '/pets/melty/spatial-hop.webp', frames: 4 },
	hover: { src: '/pets/melty/spatial-hover.webp', frames: 4 },
} as const satisfies Record<string, MeltyStripSpec>;

export type MeltyStripName = keyof typeof MELTY_SPATIAL_STRIPS;

export interface MeltyScheduleEntry {
	/** Progress (0–1 of the section's viewport traverse) at which this pose ends. */
	readonly until: number;
	readonly strip: MeltyStripName;
	/** Mirror the sprite horizontally (the strips are directional). */
	readonly flip?: boolean;
}

/** Strip frame size in the source webp files (192 × 208 per frame). */
const FRAME_W = 192;
const FRAME_H = 208;

const actorRootStyle = /*#__PURE__*/ css({
	position: 'absolute',
	pointerEvents: 'none',
	zIndex: '6',
});

const frameBoxStyle = /*#__PURE__*/ css({
	position: 'relative',
	overflow: 'hidden',
});

export interface MeltyActorProps {
	/** Ordered pose segments over the section's scroll progress. */
	readonly schedule: readonly MeltyScheduleEntry[];
	/** Display size of ONE frame in px (default 104 × 113). */
	readonly width?: number;
	readonly height?: number;
	/** Placement classes — position the actor inside its `SpatialSection`. */
	readonly className?: string;
}

export function MeltyActor({ schedule, width = 104, height = 113, className }: MeltyActorProps) {
	const rootRef = useRef<HTMLDivElement | null>(null);
	const bus = useContext(SpatialContext);
	const reducedMotion = usePrefersReducedMotion();
	const [entryIndex, setEntryIndex] = useState(0);
	useMeltyPresence(rootRef);

	const active = schedule[entryIndex] ?? schedule[0];
	const spec = active ? MELTY_SPATIAL_STRIPS[active.strip] : null;

	// Pose selection is a pure function of the section's viewport
	// progress — reversible and interruptible by construction.
	useEffect(() => {
		if (bus === null || reducedMotion || schedule.length === 0) return;
		return bus.subscribe(({ vh }) => {
			const root = rootRef.current;
			if (root === null) return;
			const section = root.closest('[data-spatial-section]');
			if (!(section instanceof HTMLElement)) return;
			const t = viewportProgress(section.getBoundingClientRect(), vh);
			let next = 0;
			for (let i = 0; i < schedule.length; i += 1) {
				if (t <= schedule[i].until) {
					next = i;
					break;
				}
				next = i;
			}
			setEntryIndex((prev) => (prev === next ? prev : next));
		});
	}, [bus, reducedMotion, schedule]);

	if (!spec) return null;
	// The `animation:` declaration lives in THIS region on purpose:
	// `check-reduced-motion.mjs` pairs it with the `data-motion`
	// hook and the `usePrefersReducedMotion` read inside the same
	// top-level declaration — a shared module-level helper would
	// read as an unprotected surface.
	// The two `animation` declarations MUST be these literal strings:
	// Panda extracts `css()` calls statically, so a value assembled
	// from `spec.frames` emits a class with NO rule behind it (the
	// strip would sit on its first frame forever). That is also why
	// there is no per-placement duration override — a dynamic
	// duration cannot be extracted either. Cadence: 2-frame strips
	// loop at 900 ms, 4-frame strips at 1400 ms.
	const stripAnimation = reducedMotion
		? undefined
		: spec.frames === 2
			? css({ animation: 'spatialStrip2 900ms steps(2, jump-none) infinite' })
			: css({ animation: 'spatialStrip4 1400ms steps(4, jump-none) infinite' });

	return (
		<div
			ref={rootRef}
			className={cx(actorRootStyle, className)}
			data-melty-actor={active?.strip ?? 'none'}
			// `visibility: hidden` until the presence election names
			// this actor the viewport's winner — the default-visible
			// resting state let a late-subscribing actor paint next to
			// the winner (the #1385 "multiple Melty" defect). The
			// elected actor flips to `visible` on the next bus frame,
			// which `subscribe` now schedules immediately.
			style={{ width, height, visibility: 'hidden' }}
			data-flip={active?.flip === true ? 'true' : undefined}
			aria-hidden="true"
		>
			<div
				className={frameBoxStyle}
				style={{
					width,
					height,
					transform: active?.flip === true ? 'scaleX(-1)' : undefined,
				}}
			>
				<img
					className={stripAnimation}
					data-motion={SPATIAL_MELTY_MOTION}
					src={spec.src}
					alt=""
					aria-hidden="true"
					width={spec.frames * FRAME_W}
					height={FRAME_H}
					draggable={false}
					loading="lazy"
					decoding="async"
					style={{ display: 'block', height: '100%', width: 'auto', maxWidth: 'none' }}
				/>
			</div>
		</div>
	);
}

/**
 * MeltySprite — a NON-scroll-driven placement: a single strip loop
 * for spots that should stay in one pose (the hero's greeter, a
 * closing wave). Same strip machinery, no schedule, no bus.
 */
export function MeltySprite({
	strip,
	flip = false,
	width = 104,
	height = 113,
	className,
}: {
	strip: MeltyStripName;
	flip?: boolean;
	width?: number;
	height?: number;
	className?: string;
}) {
	const reducedMotion = usePrefersReducedMotion();
	const rootRef = useRef<HTMLDivElement | null>(null);
	useMeltyPresence(rootRef);
	const spec = MELTY_SPATIAL_STRIPS[strip];
	// Same region-scoped pairing and literal-declaration rule as
	// `MeltyActor` — see its comment.
	const animation = reducedMotion
		? undefined
		: spec.frames === 2
			? css({ animation: 'spatialStrip2 900ms steps(2, jump-none) infinite' })
			: css({ animation: 'spatialStrip4 1400ms steps(4, jump-none) infinite' });
	return (
		<div
			ref={rootRef}
			className={cx(actorRootStyle, className)}
			data-melty-sprite={strip}
			// Same hidden-until-elected contract as `MeltyActor` — see
			// its comment.
			style={{ width, height, visibility: 'hidden' }}
			data-flip={flip ? 'true' : undefined}
			aria-hidden="true"
		>
			<div
				className={frameBoxStyle}
				style={{
					width,
					height,
					transform: flip ? 'scaleX(-1)' : undefined,
				}}
			>
				<img
					className={animation}
					data-motion={SPATIAL_MELTY_MOTION}
					src={spec.src}
					alt=""
					aria-hidden="true"
					width={spec.frames * FRAME_W}
					height={FRAME_H}
					draggable={false}
					loading="lazy"
					decoding="async"
					style={{ display: 'block', height: '100%', width: 'auto', maxWidth: 'none' }}
				/>
			</div>
		</div>
	);
}
