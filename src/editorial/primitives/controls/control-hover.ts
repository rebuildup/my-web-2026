import { type PointerEvent, useCallback, useRef } from 'react';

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
	/** Return directly to rest instead of dropping text through the clip. */
	keepLabelVisible?: boolean;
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

type Timeline = typeof import('./hover-timeline.ts');
let loaded: Timeline | undefined;
let loading: Promise<Timeline | undefined> | undefined;

// Animation is enhancement only. A slow or unavailable chunk must
// never delay navigation or disable the native focus/press states.
function requestTimeline() {
	loading ??= import('./hover-timeline.ts').then(
		(timeline) => {
			loaded = timeline;
			return timeline;
		},
		() => {
			loading = undefined;
			return undefined;
		},
	);
	return loading;
}

/**
 * The hover/leave choreography bound to one control root. Attach
 * `rootRef` and the two handlers to the control element; the handler
 * discovers its `[data-btn-*]` layers by query, so any control that
 * renders the contract gets the full interaction for free.
 *
 * Motion is unconditional (Issue #1534, owner policy change that
 * supersedes the #403 opt-out): the choreography runs for every
 * visitor, including environments that report
 * `prefers-reduced-motion: reduce`.
 */
export function useControlHoverMotion(options?: ControlHoverMotionOptions): ControlHoverMotion {
	const rootElement = useRef<HTMLElement | null>(null);
	const generation = useRef(0);
	const entered = useRef(false);
	const rootRef = useCallback((element: HTMLElement | null) => {
		if (rootElement.current === element) return;
		generation.current++;
		rootElement.current = element;
		entered.current = false;
	}, []);
	const frame = ({ clientX, clientY }: PointerEvent<HTMLElement>) => {
		const root = rootElement.current;
		const current = ++generation.current;
		if (!root) return;
		return { root, clientX, clientY, options, isCurrent: () => current === generation.current };
	};
	return {
		rootRef,
		onPointerEnter(event) {
			const next = frame(event);
			if (!next || !next.root.querySelector('[data-btn-fill],[data-btn-char],[data-btn-icon]'))
				return;
			const play = (timeline?: Timeline) => {
				if (!timeline || !next.isCurrent() || !next.root.isConnected) return;
				entered.current = true;
				timeline.enter(next);
			};
			if (loaded) play(loaded);
			else void requestTimeline().then(play);
		},
		onPointerLeave(event) {
			const next = frame(event);
			if (next && entered.current) loaded?.leave(next);
			entered.current = false;
		},
	};
}
