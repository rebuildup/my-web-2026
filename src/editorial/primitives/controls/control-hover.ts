import { animate } from 'animejs';
import { type PointerEvent, useRef } from 'react';

/*
 * Shared hover choreography for floating controls (Button primitive,
 * reaction chips, …). On pointer-enter a `[data-btn-fill]` layer
 * sweeps out from the pointer's entry point while each
 * `[data-btn-char]` glyph pops upward and settles back — a wave that
 * starts at the glyph nearest the entry point and travels outward —
 * and a `[data-btn-icon]` slot follows one tempo later with a
 * centred scale. Pointer-leave runs the mirror: the fill collapses
 * back to its origin and the glyphs drop, jump above and drop back
 * in, again on the entry-point wave.
 *
 * Under `prefers-reduced-motion` the handlers return before touching
 * animejs and the stylesheet keeps the plain hover fill, so the
 * resting document is also the reduced document.
 *
 * The DOM contract is three data attributes inside the control root:
 *   [data-btn-fill]  — the sweep layer (positioned by the handler)
 *   [data-btn-char]  — one wave unit per element (glyph or digit)
 *   [data-btn-icon]  — optional leading slot that scale-pops
 */
const CHAR_POP_LIFT = -2;
const CHAR_POP_RISE_MS = 110;
const CHAR_POP_SETTLE_MS = 260;
/**
 * Leave-phase glyph travel. Must exceed the clip band's half-height
 * (~0.85em) plus half the glyph height or the glyph never fully
 * exits and the "clip" reads as unclipped motion — 34px clears the
 * 1.7em band at both `sm` and `md` sizes with margin.
 */
const CHAR_LEAVE_FALL = 34;
const CHAR_LEAVE_ABOVE = -34;
const CHAR_LEAVE_FALL_MS = 150;
// Short enough to read as a cut, not a visible whip through the clip.
const CHAR_LEAVE_RISE_MS = 40;
const CHAR_LEAVE_SETTLE_MS = 200;
/** Total glyph-wave sweep across the whole label, in ms. */
const CHAR_SWEEP_MS = 200;
/**
 * Shape of the sweep's spacing curve. Successive pops are NOT
 * uniformly spaced: the delay between neighbours is wide at the
 * start and finish of the sequence and tight through the middle —
 * `g(u) = u + c·sin(2πu)` has slope `1 ± 2πc`, so `c < 1/2π` keeps
 * the curve monotonic. The wave reads as a travelling ripple that
 * rushes through the label's centre, not a metronome.
 */
const SWEEP_EASE = 0.08;
const ICON_ANIMATE_DELAY = 0;
const ICON_SETTLE_DELAY = 50;

/**
 * Per-glyph delays. Glyphs are ordered by distance from the pointer's
 * entry point so the wave still radiates outward from where the
 * pointer arrived, but the delay MAGNITUDE comes from the eased rank
 * curve above — computed dynamically from the glyph count, so a long
 * label subdivides the same 240ms sweep into tighter middle spacing
 * instead of stretching a linear per-px delay into a lag.
 */
function glyphDelays(chars: HTMLElement[], x: number, y: number): number[] {
	const delays = new Array<number>(chars.length).fill(0);
	if (chars.length < 2) return delays;
	const order = chars
		.map((char, index) => {
			const rect = char.getBoundingClientRect();
			return {
				index,
				distance: Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y),
			};
		})
		.sort((a, b) => a.distance - b.distance);
	order.forEach(({ index }, rank) => {
		const u = rank / (chars.length - 1);
		delays[index] = Math.round(CHAR_SWEEP_MS * (u + SWEEP_EASE * Math.sin(2 * Math.PI * u)));
	});
	return delays;
}

export interface ControlHoverMotionOptions {
	/** Use the display type size rather than the standard button's pixel travel. */
	displayType?: boolean;
	/** Move a framed control by its own height instead of a text line. */
	frameTravel?: boolean;
	/**
	 * Multiplier on the `[data-btn-icon]` pop magnitude — `1` is the
	 * full chip tempo (peak 1.32, settle 1.18). Quieter footnote
	 * controls pass a fraction so the glyph nudges instead of pops.
	 */
	iconPopScale?: number;
}

export interface ControlHoverMotion {
	/**
	 * Callback ref — attach to the control root element. A callback
	 * (not a ref object) so it satisfies `Ref<HTMLButtonElement>`,
	 * `Ref<HTMLAnchorElement>` and polymorphic `as` targets alike.
	 */
	rootRef: (element: HTMLElement | null) => void;
	onPointerEnter: (event: PointerEvent<HTMLElement>) => void;
	onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
}

/**
 * The hover/leave choreography bound to one control root. Attach
 * `rootRef` and the two handlers to the control element; the handler
 * discovers its `[data-btn-*]` layers by query, so any control that
 * renders the contract gets the full interaction for free.
 *
 * `reducedMotion` is passed IN, not read here: the caller must read
 * `usePrefersReducedMotion()` itself so the reduced-motion contract
 * (`script/checkReducedMotion.mjs`) sees the preference check in the
 * same component that emits the animation declaration.
 */
export function useControlHoverMotion(
	reducedMotion: boolean,
	options?: ControlHoverMotionOptions,
): ControlHoverMotion {
	const iconPopScale = options?.iconPopScale ?? 1;
	const travel = (root: HTMLElement) => {
		if (options?.frameTravel) return root.offsetHeight;
		return options?.displayType ? Number.parseFloat(getComputedStyle(root).fontSize) : 0;
	};
	const rootElement = useRef<HTMLElement | null>(null);
	// Incremented on every enter/leave so a chained `onComplete` from a
	// superseded gesture cannot fire its settle tween late.
	const motionSeq = useRef(0);

	const handlePointerEnter = (event: PointerEvent<HTMLElement>) => {
		const seq = ++motionSeq.current;
		const root = rootElement.current;
		if (reducedMotion || !root) return;

		// Fill sweep: a circle sized to the control's diagonal, centred
		// on the pointer's entry point, scales up from zero — a true
		// circle, not the control's own rectangle growing.
		const fill = root.querySelector<HTMLElement>('[data-btn-fill]');
		if (fill) {
			const rect = root.getBoundingClientRect();
			// The fill is positioned against the PADDING box, which sits
			// one border-width inside the border box `rect` measures —
			// offset by the computed border or a rim of resting colour
			// survives around the sweep and reads as a frame.
			const rootStyle = getComputedStyle(root);
			const borderX = Number.parseFloat(rootStyle.borderLeftWidth) || 0;
			const borderY = Number.parseFloat(rootStyle.borderTopWidth) || 0;
			const ox = event.clientX - rect.left - borderX;
			const oy = event.clientY - rect.top - borderY;
			// Diameter must reach the FARTHEST corner from the entry
			// point — at a corner that is the full diagonal, not half.
			const reach = Math.max(
				Math.hypot(ox, oy),
				Math.hypot(rect.width - ox, oy),
				Math.hypot(ox, rect.height - oy),
				Math.hypot(rect.width - ox, rect.height - oy),
			);
			const d = Math.ceil(reach * 2) + 8;
			fill.style.width = `${d}px`;
			fill.style.height = `${d}px`;
			fill.style.left = `${ox - d / 2}px`;
			fill.style.top = `${oy - d / 2}px`;
			fill.style.transformOrigin = 'center';
			animate(fill, {
				scale: [0, 1.05],
				opacity: [0, 1],
				duration: 380,
				ease: 'outExpo',
			});
		}

		const chars = Array.from(root.querySelectorAll<HTMLElement>('[data-btn-char]'));
		if (chars.length > 0) {
			// Wave origin = where the pointer entered: each glyph's delay
			// is ranked by its distance from that point, so the pop
			// radiates out from the nearest glyph instead of from the
			// centre. One tween per glyph: animejs resolves a functional
			// `delay` once per animation, not per target, so per-glyph
			// delays have to be separate tweens to actually stagger. The
			// return to rest is chained off `onComplete` — the same
			// plain-tween shape the rest of the surface already uses.
			const delays = glyphDelays(chars, event.clientX, event.clientY);
			const lift = -0.12 * travel(root) || CHAR_POP_LIFT;
			chars.forEach((char, index) => {
				animate(char, {
					y: lift,
					duration: CHAR_POP_RISE_MS,
					delay: delays[index] ?? 0,
					ease: 'outQuad',
					onComplete: () => {
						if (motionSeq.current !== seq) return;
						animate(char, {
							y: 0,
							duration: CHAR_POP_SETTLE_MS,
							ease: 'outBack',
						});
					},
				});
			});
		}
		const iconSlot = root.querySelector<HTMLElement>('[data-btn-icon]');
		if (iconSlot) {
			// Pop past the resting hover scale, then settle back — the
			// overshoot is large enough to read on a 14px glyph. The
			// magnitude scales with `iconPopScale` so quieter controls
			// can run the same choreography at a fraction of the pop.
			const peak = 1 + (1.32 - 1) * iconPopScale;
			const settle = 1 + (1.18 - 1) * iconPopScale;
			animate(iconSlot, {
				scale: peak,
				duration: 160,
				delay: ICON_ANIMATE_DELAY,
				ease: 'outBack',
				onComplete: () => {
					if (motionSeq.current !== seq) return;
					animate(iconSlot, {
						scale: settle,
						duration: 110,
						ease: 'outQuad',
					});
				},
			});
		}
	};

	const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
		const seq = ++motionSeq.current;
		const root = rootElement.current;
		if (reducedMotion || !root) return;

		// The fill collapses back toward the point it grew from.
		const fill = root.querySelector<HTMLElement>('[data-btn-fill]');
		if (fill) {
			animate(fill, {
				scale: 0,
				opacity: 0,
				duration: 240,
				ease: 'inQuad',
			});
		}

		// Glyphs fall, jump back above the line and drop in again — the
		// same entry-point wave as the enter, played in reverse order of
		// feeling: nearest glyph leads.
		const chars = Array.from(root.querySelectorAll<HTMLElement>('[data-btn-char]'));
		if (chars.length > 0) {
			const delays = glyphDelays(chars, event.clientX, event.clientY);
			const drop = 1.25 * travel(root);
			chars.forEach((char, index) => {
				animate(char, {
					y: drop || CHAR_LEAVE_FALL,
					duration: CHAR_LEAVE_FALL_MS,
					delay: delays[index] ?? 0,
					ease: 'inQuad',
					onComplete: () => {
						if (motionSeq.current !== seq) return;
						animate(char, {
							y: -drop || CHAR_LEAVE_ABOVE,
							duration: CHAR_LEAVE_RISE_MS,
							ease: 'outQuad',
							onComplete: () => {
								if (motionSeq.current !== seq) return;
								animate(char, {
									y: 0,
									duration: CHAR_LEAVE_SETTLE_MS,
									// A 26px drop-in should land with weight,
									// not jelly — `outCubic` decelerates
									// cleanly where `outBack` would bounce.
									ease: 'outCubic',
								});
							},
						});
					},
				});
			});
		}
		const iconSlot = root.querySelector<HTMLElement>('[data-btn-icon]');
		if (iconSlot) {
			animate(iconSlot, {
				scale: 1,
				duration: 180,
				delay: ICON_SETTLE_DELAY,
				ease: 'outQuad',
			});
		}
		// Leave always returns to scale 1 regardless of `iconPopScale` —
		// the multiplier only shrinks how far the enter phase travels.
	};

	return {
		rootRef: (element: HTMLElement | null) => {
			rootElement.current = element;
		},
		onPointerEnter: handlePointerEnter,
		onPointerLeave: handlePointerLeave,
	};
}
