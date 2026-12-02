import { type CSSProperties, type ReactNode, useRef } from 'react';
import { css, cx } from '../../../styled-system/css';
import { useWorkshopCamera } from './camera';
import { workshopTextures } from './textures';

/**
 * workshop/stage — the tilted floor the camera slides across.
 *
 * `WorkshopStage` is the hero's diorama frame: a bench surface with a
 * shallow perspective tilt at its far edge, divided into depth
 * LAYERS. Each layer is a positioned plane; the camera variable
 * `--ws-cam` (0 → 1 across the scroll) translates every layer at a
 * different rate, so near objects pass the viewer first — the
 * "scroll = camera dolly across the bench" motion of Proposal L.
 *
 * Layers are DOM-ordered back → front, which is also the reading
 * order assistive tech gets: the page's own statement sits in the
 * middle layer, evidence at the front, dressing at the back.
 *
 * Motion contract: the camera writes `--ws-cam` only when the
 * visitor did not ask for reduced motion and the pointer is fine
 * (`camera.ts`). The resting document — `--ws-cam` unset, every
 * `var(--ws-cam, 0)` at 0 — IS the reduced-motion frame, so SSR and
 * no-JS visitors get the same composed bench, just without the dolly.
 */

export interface WorkshopStageProps {
	children?: ReactNode;
	className?: string;
	/** Inline style — carries the workshop ink rebinding on the bench. */
	style?: CSSProperties;
	/** `data-testid` passthrough for e2e hooks. */
	testId?: string;
}

/**
 * The stage root. `perspective` lives here so the far edge of the
 * bench compresses slightly — the tilt the concept asks for — while
 * every layer stays a readable plane (objects are never rotated out
 * of plane; only their positions parallact).
 */
export function WorkshopStage({ children, className, style, testId }: WorkshopStageProps) {
	const ref = useRef<HTMLDivElement>(null);
	useWorkshopCamera(ref);
	return (
		<div
			ref={ref}
			data-testid={testId}
			style={style}
			className={cx(
				css({
					position: 'relative',
					overflow: 'hidden',
					perspective: '1400px',
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}

export type WorkshopDepth = 'back' | 'mid' | 'front';

/**
 * One class per depth — `css()` is extracted statically, so the three
 * camera rates are three literal `calc()` strings rather than one
 * interpolated template. Back moves least (it is far away), front
 * moves most (it passes the lens); `--ws-cam` unset reads as 0, which
 * is the resting / reduced-motion / no-JS frame.
 */
const BENCH_LAYER_CLASS: Record<WorkshopDepth, string> = {
	back: css({
		position: 'relative',
		transform:
			'translate3d(0, calc(var(--ws-cam, 0) * -18px), 0) scale(calc(1 - var(--ws-cam, 0) * 0.04))',
		transformOrigin: '50% 100%',
		willChange: 'transform',
	}),
	mid: css({
		position: 'relative',
		transform:
			'translate3d(0, calc(var(--ws-cam, 0) * -46px), 0) scale(calc(1 - var(--ws-cam, 0) * 0.015))',
		transformOrigin: '50% 100%',
		willChange: 'transform',
		// Issue #1266 round-3 vision review — the stage's `overflow:
		// hidden` crops whatever the dolly carries above its top edge,
		// and the mid layer's first row sits exactly on that edge:
		// at the resting camera position (~0.4 on load) the rail
		// label lost its top ~14px and only a bottom sliver painted.
		// The headroom is CONSTANT, not cam-driven: the layer's net
		// upward travel is `46px - 0.015 * height` ≈ 33px at
		// `--ws-cam: 1`, so 40px keeps the day's work inside the
		// frame at every camera position without adding scroll-linked
		// layout shift (a `calc(var(--ws-cam) * …)` padding would grow
		// the stage as the visitor scrolls). Scoped to `md`+ because
		// the camera only runs on fine pointers — coarse-pointer
		// phones never translate, so the band would be dead space
		// there. Keep the value in sync with the translate above.
		paddingBlockStart: { base: '0', md: '10' },
	}),
	front: css({
		position: 'relative',
		transform:
			'translate3d(0, calc(var(--ws-cam, 0) * -96px), 0) scale(calc(1 + var(--ws-cam, 0) * 0.05))',
		transformOrigin: '50% 100%',
		willChange: 'transform',
	}),
};

export interface BenchLayerProps {
	depth: WorkshopDepth;
	children?: ReactNode;
	className?: string;
	style?: CSSProperties;
}

/**
 * One depth plane of the bench. The layer translates AND scales with
 * the camera at its own rate; `will-change` keeps the composite on
 * the GPU during the dolly.
 */
export function BenchLayer({ depth, children, className, style }: BenchLayerProps) {
	return (
		<div className={cx(BENCH_LAYER_CLASS[depth], className)} style={style}>
			{children}
		</div>
	);
}

/**
 * The bench surface itself — the wood/cutting-mat plane everything
 * rests on. Painted once at the back of the stage; its far edge gets
 * the shallow `rotateX` tilt that makes the floor read as a floor
 * receding from the viewer.
 */
export function BenchSurface({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'absolute',
					insetInline: '0',
					top: '8%',
					bottom: '-4%',
					transform: 'rotateX(8deg)',
					transformOrigin: '50% 0%',
					// Wood planks under everything — the workshop floor.
					backgroundColor: 'workshop.bench',
					backgroundImage: workshopTextures.wood,
					backgroundSize: '240px 120px',
					boxShadow: 'inset 0 -40px 80px rgba(11, 16, 32, 0.18)',
				}),
				className,
			)}
		/>
	);
}
