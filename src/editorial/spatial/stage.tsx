import {
	type ReactNode,
	type RefObject,
	createContext,
	useContext,
	useEffect,
	useMemo,
	useRef,
} from 'react';
import { usePrefersReducedMotion } from '../reduced-motion';

/**
 * SpatialStage — the scroll-progress bus the wave-4 spatial
 * compositions drive their scrubbed motion through (Issue #1384,
 * `docs/visual/spatial-direction-2026.md`).
 *
 * What it owns
 * ------------
 * ONE `scroll` + `resize` listener pair per page, rAF-throttled,
 * fanning out `{ scrollY, vh }` frames to subscribers. Every scrubbed
 * layer (`useSpatialScrub`, `MeltyActor`) registers a callback and
 * maps the frame onto its own element's viewport progress — so a
 * mid-scroll stop or a reverse scroll simply re-evaluates the same
 * pure mapping. There is no one-shot state: the composition is a
 * function of scroll position, reversible and interruptible by
 * construction.
 *
 * Why rAF+scrollY and not CSS scroll-driven animations
 * ----------------------------------------------------
 * `animation-timeline` / `view-timeline` are guarded features in
 * `quality/browser-baseline.json` (Issue #1354 audit §3.2) — below
 * the adoption bar and purely decorative, so they stay guarded. The
 * rAF bus is the zero-dependency mechanism the audit recommends
 * (§6.1: "JS が要るのは IO 検出とごく少数の scroll/RAF 処理のみ").
 *
 * Reduced motion
 * --------------
 * The bus attaches NO listeners when the visitor asked for reduced
 * motion, and `useSpatialScrub` subscribers are never registered —
 * the resting document IS the complete design (every layer's base
 * styles are its resting composition). This is the render-time half
 * of the `src/editorial/reduced-motion.ts` contract; scroll-scrubbed
 * transforms are not `animation` declarations, so the stylesheet
 * floor has nothing to reach — the opt-out lives entirely in the
 * effect branches, which is why both live behind
 * `usePrefersReducedMotion()`.
 */

export interface SpatialFrame {
	readonly scrollY: number;
	readonly vh: number;
}

type SpatialListener = (frame: SpatialFrame) => void;

interface SpatialBus {
	subscribe(listener: SpatialListener): () => void;
	attach(): () => void;
}

function createSpatialBus(): SpatialBus {
	const listeners = new Set<SpatialListener>();
	let raf: number | null = null;
	let attached = false;
	const emit = () => {
		raf = null;
		const frame: SpatialFrame = { scrollY: window.scrollY, vh: window.innerHeight };
		for (const listener of listeners) listener(frame);
	};
	const schedule = () => {
		if (raf === null) raf = requestAnimationFrame(emit);
	};
	const onScroll = () => schedule();
	const onResize = () => schedule();
	return {
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		attach() {
			if (attached) return () => {};
			attached = true;
			window.addEventListener('scroll', onScroll, { passive: true });
			window.addEventListener('resize', onResize);
			schedule();
			return () => {
				attached = false;
				window.removeEventListener('scroll', onScroll);
				window.removeEventListener('resize', onResize);
				if (raf !== null) cancelAnimationFrame(raf);
				raf = null;
			};
		},
	};
}

/**
 * The bus itself, exported for spatial primitives that subscribe
 * directly (`MeltyActor`'s pose schedule). Page code should prefer
 * `useSpatialScrub` / `useSpatialFrame`.
 */
export const SpatialContext = createContext<SpatialBus | null>(null);

export interface SpatialStageProps {
	children?: ReactNode;
}

/**
 * Page-level provider. Render once per spatial page (`/` and
 * `/portfolio`); it renders a plain wrapper div so it can sit inside
 * a route's `<main>` without owning landmarks.
 */
export function SpatialStage({ children }: SpatialStageProps) {
	const bus = useMemo(createSpatialBus, []);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		if (reducedMotion) return;
		return bus.attach();
	}, [bus, reducedMotion]);
	return (
		<SpatialContext.Provider value={bus}>
			<div data-spatial-stage="">{children}</div>
		</SpatialContext.Provider>
	);
}

/**
 * Progress of an element through the viewport, 0 → 1.
 *
 * `0` the first time any part of the element crosses the bottom edge,
 * `1` the moment its bottom edge leaves the top. Both endpoints are
 * inclusive and the mapping is linear, so the same scroll position
 * always produces the same value — scrubbing backwards retraces the
 * composition exactly.
 */
export function viewportProgress(rect: { top: number; height: number }, vh: number): number {
	const span = vh + rect.height;
	if (span <= 0) return 0;
	const t = (vh - rect.top) / span;
	return t < 0 ? 0 : t > 1 ? 1 : t;
}

export type SpatialScrubApply = (progress: number, rect: DOMRect, vh: number) => void;

/**
 * Subscribe `ref`'s element to the stage bus. `apply` runs on every
 * animation frame while the element exists; it should write ONLY
 * paint properties (transform / opacity-free — transforms only, per
 * the platform's no-opacity-animation rule) straight onto the
 * element's `style`, so no React re-render is involved.
 *
 * With no `SpatialStage` ancestor, or under reduced motion, the
 * subscriber is never registered and the element keeps its resting
 * styles — the complete design.
 */
export function useSpatialScrub(
	ref: RefObject<HTMLElement | null>,
	apply: SpatialScrubApply,
): void {
	const bus = useContext(SpatialContext);
	const reducedMotion = usePrefersReducedMotion();
	const applyRef = useRef(apply);
	applyRef.current = apply;
	useEffect(() => {
		if (bus === null || reducedMotion) return;
		return bus.subscribe(({ vh }) => {
			const el = ref.current;
			if (el === null) return;
			const rect = el.getBoundingClientRect();
			applyRef.current(viewportProgress(rect, vh), rect, vh);
		});
	}, [bus, reducedMotion, ref]);
}
