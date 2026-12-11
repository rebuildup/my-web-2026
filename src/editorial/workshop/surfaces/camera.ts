import { type RefObject, useEffect } from 'react';
import { usePrefersReducedMotion } from '../../reduced-motion.ts';
import { useMediaQuery } from '../../useMediaQuery.ts';

/**
 * workshop/camera — the scroll-driven camera of the Workshop Floor.
 *
 * The concept's core motion is a CAMERA sliding across a tilted
 * floor: as the visitor scrolls, `--ws-cam` travels 0 → 1 across the
 * length of the watched element, and every layer / artifact reads the
 * variable to move at its own depth (the parallax). The variable is
 * written to the element's inline style — Panda classes stay static,
 * the camera is runtime state.
 *
 * Contract:
 *   - `prefers-reduced-motion: reduce` → the camera never writes; the
 *     resting frame IS the reduced frame (WCAG motion policy, the
 *     same rule `usePrefersReducedMotion` documents).
 *   - coarse pointers (touch) → the camera is off: the floor is
 *     touch-first, and a scroll-parallax on a thumb is noise, not
 *     depth.
 *   - The write is `requestAnimationFrame`-throttled and only runs
 *     while the element intersects the viewport.
 */

export const WORKSHOP_CAMERA_VAR = '--ws-cam';

/**
 * Drive `--ws-cam` on `ref`'s element from scroll position.
 * Returns nothing — the styles consume the variable.
 */
export function useWorkshopCamera(ref: RefObject<HTMLElement | null>): void {
	const reducedMotion = usePrefersReducedMotion();
	// Fine pointers only: a mouse/trackpad scroll is the camera's
	// natural input; touch scrolling keeps the floor still.
	const finePointer = useMediaQuery('(pointer: fine)');
	const enabled = !reducedMotion && finePointer;

	useEffect(() => {
		const el = ref.current;
		if (!el || !enabled || typeof IntersectionObserver !== 'function') return;

		let raf = 0;
		let visible = true;

		const write = () => {
			raf = 0;
			const rect = el.getBoundingClientRect();
			const vh = globalThis.innerHeight || 1;
			// Progress: 0 while the element's top sits at the viewport
			// bottom, 1 once its top reaches ~20% of the viewport height.
			// Clamped, so overscroll can never push the camera past the
			// end of the bench.
			const travel = rect.height + vh;
			const p = Math.min(1, Math.max(0, (vh - rect.top) / travel));
			el.style.setProperty(WORKSHOP_CAMERA_VAR, p.toFixed(4));
		};

		const onScroll = () => {
			if (raf === 0) raf = requestAnimationFrame(write);
		};

		const observer = new IntersectionObserver(
			(entries) => {
				visible = entries[0]?.isIntersecting ?? true;
				if (visible) onScroll();
			},
			{ threshold: 0 },
		);
		observer.observe(el);

		globalThis.addEventListener('scroll', onScroll, { passive: true });
		globalThis.addEventListener('resize', onScroll, { passive: true });
		write();

		return () => {
			observer.disconnect();
			globalThis.removeEventListener('scroll', onScroll);
			globalThis.removeEventListener('resize', onScroll);
			if (raf !== 0) cancelAnimationFrame(raf);
			el.style.removeProperty(WORKSHOP_CAMERA_VAR);
		};
	}, [ref, enabled]);
}
