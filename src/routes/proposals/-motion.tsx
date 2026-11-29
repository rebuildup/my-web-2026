import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import type { PetPose } from '../../editorial/pet/reactions';
import { PET_REACTION_MOTION, usePrefersReducedMotion } from '../../editorial/reduced-motion';

/**
 * Issue #1364 — motion primitives for the `/proposals/*`
 * art-direction evaluation surfaces.
 *
 * These are PROTOTYPE implementations of the choreography vocabulary
 * `docs/visual/art-direction-2026.md` §7 asks #1354 to build properly.
 * They deliberately reuse only mechanisms that already exist:
 *
 *   - `Reveal` — IntersectionObserver + a CSS `clip-path`/`transform`
 *     transition. The resting document is fully visible; the hidden
 *     state is armed only after hydration AND only when the visitor
 *     did not ask for reduced motion, so SSR / no-JS / reduced-motion
 *     all render the same complete page (the #1354 audit's SSR-flash
 *     rule).
 *   - `Drift` — scroll-linked parallax via rAF-throttled transform
 *     writes. No listener is attached under reduced motion; the
 *     resting layout IS the final layout.
 *   - `Melty` — inline cameo of the committed pet strips. Animated
 *     poses reuse the shipped `petIdle` / `petRun` / `petReaction`
 *     keyframes and the `pet-reaction` data-motion contract, so the
 *     existing stylesheet opt-out covers them. Single-frame `look-*`
 *     poses are plain images — a still IS the resting state.
 */

/* ------------------------------------------------------------------ */
/* Reveal — IO-armed clip wipe, transform-only, opacity never animates */
/* ------------------------------------------------------------------ */

export function Reveal({
	children,
	className,
	delay = 0,
}: {
	children: ReactNode;
	className?: string;
	/** Stagger offset in ms — applied as transition-delay, not a timer. */
	delay?: number;
}) {
	const ref = useRef<HTMLDivElement | null>(null);
	const reducedMotion = usePrefersReducedMotion();
	const [state, setState] = useState<'rest' | 'pending' | 'shown'>('rest');

	useEffect(() => {
		if (reducedMotion) return;
		const el = ref.current;
		if (!el || typeof IntersectionObserver === 'undefined') {
			setState('shown');
			return;
		}
		// Arm the hidden state only now — post-hydration — so the SSR
		// document never ships content invisible to a no-JS reader.
		setState('pending');
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setState('shown');
						io.disconnect();
					}
				}
			},
			{ rootMargin: '0px 0px -8% 0px' },
		);
		io.observe(el);
		return () => io.disconnect();
	}, [reducedMotion]);

	// `useSyncExternalStore` hydrates with the server snapshot
	// (`false` = motion allowed) and only then re-reads the real
	// preference, so a reduce-motion visitor can pass through a render
	// where `state` is already 'pending' while `reducedMotion` has
	// flipped true — the effect cleanup disconnects the observer and
	// the element would stay clipped forever. The resting document is
	// the complete document: under reduce the attribute is forced to
	// 'rest' at render time, whatever the state machine last saw.
	return (
		<div
			ref={ref}
			className={cx(revealStyle, className)}
			data-reveal={reducedMotion ? 'rest' : state}
			style={delay ? { transitionDelay: `${delay}ms` } : undefined}
		>
			{children}
		</div>
	);
}

const revealStyle = css({
	// `pending` is only ever set post-hydration by Reveal itself;
	// `rest` (SSR / reduced motion / no IO) renders fully visible.
	'&[data-reveal="pending"]': {
		clipPath: 'inset(0 0 100% 0)',
		transform: 'translateY(24px)',
	},
	'&[data-reveal="shown"]': {
		clipPath: 'inset(0 0 0% 0)',
		transform: 'translateY(0)',
		transition:
			'clip-path 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
	},
});

/* ------------------------------------------------------------------ */
/* Drift — scroll-linked layer parallax (transform writes only)        */
/* ------------------------------------------------------------------ */

/**
 * `speed` is the fraction of scroll distance the layer travels
 * relative to the viewport: 0.1 drifts gently, 0.3 noticeably, -0.15
 * counter-drifts. The resting position (no transform) is what SSR and
 * reduced-motion render — the drift is pure decoration ON TOP of a
 * complete layout.
 */
export function Drift({
	speed = 0.12,
	children,
	className,
	style,
}: {
	speed?: number;
	children: ReactNode;
	className?: string;
	/**
	 * Inline style for geometry Panda cannot emit — the extractor only
	 * sees literals, so a computed `left: `${x}%`` inside `css()`
	 * produces a class with NO rule and the layer silently parks at
	 * `auto` (the #1374 Atlas overlap). Pass per-node coordinates
	 * here, never through `css()`.
	 */
	style?: CSSProperties;
}) {
	const ref = useRef<HTMLDivElement | null>(null);
	const reducedMotion = usePrefersReducedMotion();

	useEffect(() => {
		if (reducedMotion) return;
		const el = ref.current;
		if (!el) return;
		let raf = 0;
		const update = () => {
			raf = 0;
			const rect = el.getBoundingClientRect();
			const viewportCenter = window.innerHeight / 2;
			const elementCenter = rect.top + rect.height / 2;
			// Distance of the layer's centre from the viewport centre,
			// scaled by speed — layers ahead of centre drift up, behind
			// drift down, giving the stacked-depth read.
			const offset = (elementCenter - viewportCenter) * speed;
			el.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
		};
	}, [reducedMotion, speed]);

	return (
		<div ref={ref} className={className} style={{ willChange: 'transform', ...style }}>
			{children}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Melty — inline cameo from the committed pet strips                  */
/* ------------------------------------------------------------------ */

const MELTY_SOURCE: Readonly<Record<string, string>> = {
	idle: '/pets/melty/idle.webp',
	wave: '/pets/melty/waving.webp',
	'run-left': '/pets/melty/running-left.webp',
	'run-right': '/pets/melty/running-right.webp',
	'look-up': '/pets/melty/look-up.webp',
	'look-right': '/pets/melty/look-right.webp',
	'look-down': '/pets/melty/look-down.webp',
	'look-left': '/pets/melty/look-left.webp',
};

/** Frames per strip — the keyframes' `steps(n)` counts depend on it. */
const MELTY_FRAMES: Readonly<Record<string, number>> = {
	idle: 6,
	wave: 4,
	'run-left': 8,
	'run-right': 8,
	'look-up': 1,
	'look-right': 1,
	'look-down': 1,
	'look-left': 1,
};

/** Source strip pixel size (all strips share the 208 px frame height). */
const STRIP_FRAME_H = 208;

export interface MeltyProps {
	pose?: PetPose;
	/** Rendered frame height in px (the strip is 2×, so widths follow). */
	size?: number;
	className?: string;
}

/**
 * An inline Melty cameo. `idle` loops the breathing strip, `run-*`
 * loops the travel strip, `wave` plays its four frames once, and the
 * `look-*` poses are single-frame stills — the pose IS the resting
 * document, so a still needs no motion contract at all.
 */
export function Melty({ pose = 'idle', size = 120, className }: MeltyProps) {
	const reducedMotion = usePrefersReducedMotion();
	const src = MELTY_SOURCE[pose];
	const frames = MELTY_FRAMES[pose] ?? 1;
	if (!src) return null;

	const frameDisplayW = Math.round(((192 * size) / STRIP_FRAME_H) * 10) / 10;
	const isStrip = frames > 1;

	// Panda's static extractor cannot evaluate a computed `animation`
	// value, so each pose's declaration is a literal style object —
	// the same shape PetSprite uses. Only `animation*` declarations
	// are gated; this component reads the shared preference contract
	// in-region so the gate pairs each declaration with its opt-out,
	// and the stylesheet's `[data-motion="pet-reaction"]` block is the
	// CSS-layer backstop.
	const idleAnim = css({ animation: 'petIdle 3000ms steps(6, jump-none) infinite' });
	const waveAnim = css({ animation: 'petReaction 700ms steps(4, jump-none) 1' });
	const runAnim = css({ animation: 'petRun 1060ms steps(8, jump-none) infinite' });
	let anim: string | null = null;
	if (!reducedMotion && isStrip) {
		if (pose === 'idle') anim = idleAnim;
		else if (pose === 'wave') anim = waveAnim;
		else if (pose === 'run-left' || pose === 'run-right') anim = runAnim;
	}

	return (
		<div
			aria-hidden="true"
			// `size` / `frameDisplayW` are per-call geometry: they MUST be
			// inline styles. A `css({ width: `${n}px` })` template literal
			// produces a class name with no emitted rule (Panda extracts
			// literals only), which collapsed this frame to 0×0 — the
			// same defect class as the Atlas node positions (#1374).
			style={{ width: `${frameDisplayW}px`, height: `${size}px` }}
			className={cx(
				css({
					position: 'relative',
					overflow: 'hidden',
					flexShrink: '0',
				}),
				className,
			)}
		>
			<img
				src={src}
				alt=""
				data-motion={PET_REACTION_MOTION}
				width={192 * frames}
				height={STRIP_FRAME_H}
				draggable={false}
				loading="lazy"
				decoding="async"
				style={{ height: `${size}px` }}
				className={cx(
					css({
						position: 'absolute',
						left: '0',
						top: '0',
						width: 'auto',
						maxWidth: 'none',
						display: 'block',
					}),
					anim,
				)}
			/>
		</div>
	);
}
