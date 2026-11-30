import {
	type ReactNode,
	type RefObject,
	createContext,
	useContext,
	useEffect,
	useMemo,
	useRef,
} from 'react';
import { css } from '../../../styled-system/css';
import { usePrefersReducedMotion } from '../reduced-motion';
import { useSpatialRevealSections } from './reveal';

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
 * The CSS scroll-driven animation properties are guarded features in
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
	/**
	 * Issue #1386 — the one-actor-per-viewport registry. Every
	 * `MeltyActor` / `MeltySprite` claims its section's viewport
	 * progress here each frame; the actor whose progress sits
	 * closest to the reading band's centre (`0.5`) is the only one
	 * allowed to paint. The map lives on the bus so arbitration is a
	 * pure function of the same scroll frames every scrub reads —
	 * reversible and interruptible, and it degenerates to "all
	 * visible" only when no bus exists (the reduced-motion path uses
	 * an IntersectionObserver band instead, see `melty.tsx`).
	 */
	meltyClaims: Map<number, number>;
	/**
	 * The actor elements the claims belong to. Arbitration runs ONCE
	 * per emitted frame, after every listener has refreshed its
	 * claim — electing inside each listener would let early
	 * subscribers decide on last frame's (stale) claims and leave
	 * two actors painted at once.
	 */
	meltyActors: Map<number, HTMLElement>;
}

function createSpatialBus(): SpatialBus {
	const listeners = new Set<SpatialListener>();
	const meltyClaims = new Map<number, number>();
	const meltyActors = new Map<number, HTMLElement>();
	let raf: number | null = null;
	let attached = false;
	const emit = () => {
		raf = null;
		const frame: SpatialFrame = { scrollY: window.scrollY, vh: window.innerHeight };
		for (const listener of listeners) listener(frame);
		// One-actor-per-viewport arbitration, AFTER every claim for
		// this frame is in: the progress closest to the reading band's
		// centre (`0.5`) is the only actor allowed to paint.
		let winner = -1;
		let best = Number.POSITIVE_INFINITY;
		for (const [id, t] of meltyClaims) {
			const score = Math.abs(t - 0.5);
			if (score < best) {
				best = score;
				winner = id;
			}
		}
		for (const [id, actor] of meltyActors) {
			actor.style.visibility = id === winner ? 'visible' : 'hidden';
		}
	};
	const schedule = () => {
		if (raf === null) raf = requestAnimationFrame(emit);
	};
	const onScroll = () => schedule();
	const onResize = () => schedule();
	return {
		subscribe(listener) {
			listeners.add(listener);
			// A subscriber that arrives AFTER the last emitted frame
			// (a lazily mounted section, a hydration straggler) would
			// otherwise wait for the next scroll event before its
			// first evaluation — and `MeltyActor` presence defaults to
			// visible, so a late joiner could paint next to the elected
			// winner. Re-emit once so every subscriber converges on the
			// same frame's arbitration.
			schedule();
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
				meltyClaims.clear();
			};
		},
		meltyClaims,
		meltyActors,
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
	/**
	 * Proposal A (poster-plate) interior grammar, Issue #1266. When
	 * set, every `PageSection` inside the stage receives a plate
	 * index (`PL.nn`) stamped into its top-end corner — the same
	 * specimen-numbering the flagship plates carry, so secondary
	 * surfaces read as the same print grammar instead of the bare
	 * editorial stack. Flagship pages (`/`, `/portfolio`) compose
	 * their own numbering and leave this off.
	 */
	interior?: boolean;
}

const posterInterior = css({
	counterReset: 'posterPlate',
	'& section[data-rhythm]': {
		counterIncrement: 'posterPlate',
		position: 'relative',
	},
	'& section[data-rhythm]::after': {
		content: '"PL-" counter(posterPlate, decimal-leading-zero)',
		position: 'absolute',
		top: '0',
		insetInlineEnd: '0',
		padding: '1',
		fontFamily: 'mono',
		fontSize: 'xs',
		fontWeight: '700',
		letterSpacing: '0.18em',
		// Proposal A: the plate number is inked like a colophon stamp —
		// a solid inverse chip, not a bare caption, so document-density
		// pages still carry the print grammar at a glance.
		background: 'bg.inverse',
		color: 'text.inverse',
	},
});

/**
 * Page-level provider. Render once per spatial page (`/` and
 * `/portfolio`); it renders a plain wrapper div so it can sit inside
 * a route's `<main>` without owning landmarks.
 */
/**
 * Interior-mode entrance: every `section[data-rhythm]` plate rises in
 * staggered by document order — the same `data-motion` protocol the
 * flagship compositions use, applied to the whole secondary surface
 * at once so document-density pages do not arrive as one block.
 */
function InteriorReveal({ children }: { children?: ReactNode }) {
	const ref = useSpatialRevealSections<HTMLDivElement>(70);
	return <div ref={ref}>{children}</div>;
}

export function SpatialStage({ children, interior = false }: SpatialStageProps) {
	const bus = useMemo(createSpatialBus, []);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		if (reducedMotion) return;
		return bus.attach();
	}, [bus, reducedMotion]);
	return (
		<SpatialContext.Provider value={bus}>
			<div data-spatial-stage="" className={interior ? posterInterior : undefined}>
				{interior ? <InteriorReveal>{children}</InteriorReveal> : children}
			</div>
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
