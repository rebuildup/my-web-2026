import {
	type CSSProperties,
	type PointerEvent as ReactPointerEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { css } from '../../../../styled-system/css';
import { ANALYTICS_CONSENT_OFFSET_PROPERTY } from '../../measurement/consent.ts';
import { rawTokens } from '../../type/tokens.ts';
import {
	PET_DRAG_THRESHOLD_PX,
	type PetPose,
	dragPose,
	lookPose,
	scrollPose,
} from '../behavior/reactions.ts';
import {
	PET_FRAME_HEIGHT,
	PET_FRAME_WIDTH,
	PET_POSITION_MARGIN,
	PET_REST_SCALE,
	PET_TRAVEL_INSETS,
	type PetPositionPixels,
	type PetTravelInsets,
	browserPetPositionStorage,
	clampPosition,
	positionToRatio,
	ratioToPosition,
	readStoredPosition,
	restingBlockEndInset,
	writeStoredPosition,
} from './position.ts';

/**
 * PetSprite — Melty, the platform's companion character (Issue #274).
 *
 * What it is
 * ----------
 * A page-level overlay, not a section. The owner's second instruction
 * (2026-11-01) replaced the first design — a Home section and an
 * `/about` hero column — with a free-floating character:
 *
 *   > ペットはセクションに制限せず、自由に上から重ねる形式にする。
 *   > 実際のCodexペットのように、ドラッグすると移動画像などになるように。
 *   > そしてユーザーの操作に対して自動で反応するように。ボタンなどを使わずに。
 *
 * `docs/domain/pet-companion.md` §5.2-§5.9 is the contract this file
 * implements; §5.9 records which reference behaviours were adopted and
 * which were rejected, with the primary-source evidence for each.
 *
 * What it deliberately does NOT do
 * --------------------------------
 *   - No full-screen layer. The fixed box is exactly the sprite, so the
 *     links, buttons and scrolling underneath are never captured.
 *   - No buttons, tooltips or settings. Reactions are driven by what
 *     the reader is already doing (arrival, scroll, pointer approach,
 *     drag) and the drag is direct manipulation.
 *   - No fake state. The running strip plays only while the character
 *     is actually being moved; the gaze never claims travel; the
 *     desktop overlay's "working / waiting / failed" states are not
 *     drawn because this site has no such state.
 *   - The resting pose is the idle LOOP (Issue #1044): the six-frame
 *     breathing / blink strip plays continuously so the character
 *     reads as alive rather than a pasted image. It is the only
 *     ambient motion — every other reaction stays finite (0.7 s
 *     greeting, 0.9 s gaze) or bound to an interaction (drag). The
 *     loop is decorative (`aria-hidden`), carries no information, and
 *     never moves the sprite's position. It plays unconditionally
 *     (Issue #1534): `prefers-reduced-motion: reduce` does not stop it.
 *   - No JS frame-stepping. Multi-frame poses are committed strips
 *     translated by a CSS `steps()` animation, so the motion is
 *     visible to the motion gate and cannot be stopped by the
 *     stylesheet either.
 *
 * Accessibility
 * -------------
 * The character is decoration. The root is `aria-hidden="true"` with no
 * `role` and no `tabindex`, every image is `alt=""`, and nothing inside
 * is focusable — the owner asked for no button, and a focusable element
 * inside `aria-hidden` would be an invalid tree. That is also why this
 * file must never grow a control: a keyboard path would have to undo
 * both choices at once.
 *
 * Position
 * --------
 * The state is the visitor's, not the page's: a dragged position is
 * persisted as a ratio of the travel box (`./position.ts`) and restored
 * on the next visit. Storage is optional in every direction — the
 * server renders the resting corner, and a browser without storage
 * simply keeps that position.
 */

/** Local aliases for the geometry owned by `./position.ts`. */
const FRAME_WIDTH = PET_FRAME_WIDTH;
const FRAME_HEIGHT = PET_FRAME_HEIGHT;
const REST_SCALE = PET_REST_SCALE;

/** The greeting, played once when the character first appears. */
const ARRIVAL_MS = 700;

/** How long a gaze is held before the character returns to resting. */
const GAZE_HOLD_MS = 900;

/** Silence before the character goes back to its resting scale. */
const REST_AFTER_MS = 12_000;

/**
 * The `xl` breakpoint from `src/editorial/type/tokens.ts`, in CSS px. Below
 * it the page reserves a corridor sized to the resting footprint
 * (`./safe-area.ts`), so the active pose must not grow past that
 * footprint (Issue #767). From `xl` up the centred reading column
 * clears the full box and the growth returns.
 *
 * This is read from the token rather than written as a media query:
 * `scripts/check/a11y/reflow.mjs` judges every `min-width` declaration
 * in shipped source as a fixed box width, and a media-query string is
 * not a box width. Comparing `window.innerWidth` keeps the same
 * threshold without claiming a `min-width` on any box.
 */
const WIDE_VIEWPORT_MIN_WIDTH_PX = Number.parseInt(rawTokens.breakpoints.xl, 10);

function subscribeWideViewport(onStoreChange: () => void): () => void {
	if (typeof window === 'undefined') {
		return () => {};
	}
	window.addEventListener('resize', onStoreChange);
	return () => window.removeEventListener('resize', onStoreChange);
}

/** `false` on the server / in a Node test — the resting footprint. */
function getWideViewportSnapshot(): boolean {
	if (typeof window === 'undefined') return false;
	return window.innerWidth >= WIDE_VIEWPORT_MIN_WIDTH_PX;
}

const getWideViewportServerSnapshot = () => false;

function useWideViewport(): boolean {
	return useSyncExternalStore(
		subscribeWideViewport,
		getWideViewportSnapshot,
		getWideViewportServerSnapshot,
	);
}

/**
 * The custom property that carries this overlay's footprint to the
 * document's focus compensation.
 *
 * WCAG 2.2 SC 2.4.11 (Focus Not Obscured — Minimum) is enforced for
 * every author-created fixed overlay by
 * `scripts/check-a11y/visible.mjs`: the overlay's own file
 * publishes the offset it occupies, and `src/styles.css` consumes it as
 * the document's `scroll-padding` and as the room at the end of the
 * document. This file is the publishing end; the chain is closed only
 * when both ends exist, which is why the property is listed in
 * `src/styles.css` and not only here.
 *
 * The value is the overlay's LAYOUT footprint measured from the bottom
 * edge — the current bottom inset plus the full 96 x 104 box — rather
 * than its shrunken resting render: the character grows to full size
 * whenever it reacts, and the compensation must clear the largest form
 * it takes. It is published while the component is mounted and removed
 * with it, so a page without the companion reserves nothing. It is
 * re-published when the consent surface changes shape, because the
 * character's own footprint moves with it.
 */
const FOCUS_OFFSET_PROPERTY = '--pet-overlay-offset';

/**
 * Read the height the analytics-consent surface occupies (Issue #783).
 *
 * The consent surface publishes `--analytics-consent-offset` on `:root`
 * and keeps it current through a `ResizeObserver`, so this component
 * only has to notice the property changing. That is a
 * `MutationObserver` on the root's `style` attribute plus a `resize`
 * listener; both are dropped with the component.
 *
 * Reading it is a convenience, never a dependency: with no consent
 * surface on the page (or before hydration) the value is absent and the
 * resting inset falls back to its own constant. A malformed value is
 * treated the same way as an absent one.
 */
function useConsentOffset(): number {
	const [offset, setOffset] = useState(0);
	useEffect(() => {
		const root = document.documentElement;
		const read = () => {
			const raw = getComputedStyle(root).getPropertyValue(ANALYTICS_CONSENT_OFFSET_PROPERTY).trim();
			const parsed = Number.parseFloat(raw);
			const next = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			setOffset((previous) => (previous === next ? previous : next));
		};
		read();
		const observer = new MutationObserver(read);
		observer.observe(root, { attributeFilter: ['style'], attributes: true });
		window.addEventListener('resize', read);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', read);
		};
	}, []);
	return offset;
}

const BOX = { width: FRAME_WIDTH, height: FRAME_HEIGHT } as const;

/** Committed files produced by `scripts/build/pet-sprites.mjs`. */
const POSE_SOURCE: Readonly<Record<PetPose, string>> = {
	idle: '/pets/melty/idle.webp',
	wave: '/pets/melty/waving.webp',
	'run-right': '/pets/melty/running-right.webp',
	'run-left': '/pets/melty/running-left.webp',
	'look-up': '/pets/melty/look-up.webp',
	'look-right': '/pets/melty/look-right.webp',
	'look-down': '/pets/melty/look-down.webp',
	'look-left': '/pets/melty/look-left.webp',
};

const POSE_FRAMES: Readonly<Record<PetPose, number>> = {
	idle: 6,
	wave: 4,
	'run-right': 8,
	'run-left': 8,
	'look-up': 1,
	'look-right': 1,
	'look-down': 1,
	'look-left': 1,
};

/** What caused the current pose, so a reaction can end only itself. */
type PoseSource = 'wave' | 'scroll' | 'pointer' | 'drag';

interface DragState {
	pointerId: number;
	readonly offsetX: number;
	readonly offsetY: number;
	readonly startX: number;
	readonly startY: number;
	lastX: number;
	moved: boolean;
	direction: 'run-left' | 'run-right' | null;
}

export function PetSprite() {
	const boxRef = useRef<HTMLDivElement | null>(null);
	const [pose, setPose] = useState<PetPose>('idle');
	const [position, setPosition] = useState<PetPositionPixels | null>(null);
	const [dragging, setDragging] = useState(false);
	const [active, setActive] = useState(false);
	const consentOffset = useConsentOffset();

	/**
	 * The edges the sprite stays inside. The bottom one follows the
	 * analytics-consent surface, so the character rests above the open band (Issue #783).
	 */
	const insets = useMemo<PetTravelInsets>(
		() => ({ inline: PET_POSITION_MARGIN, blockEnd: restingBlockEndInset(consentOffset) }),
		[consentOffset],
	);

	const poseRef = useRef<PetPose>('idle');
	const poseSourceRef = useRef<PoseSource | null>(null);
	const poseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const restTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const positionRef = useRef<PetPositionPixels | null>(null);
	const dragRef = useRef<DragState | null>(null);
	// The listeners registered once in an effect cannot see a later
	// render's insets, so the current value is mirrored where they read.
	const insetsRef = useRef<PetTravelInsets>(PET_TRAVEL_INSETS);
	useEffect(() => {
		insetsRef.current = insets;
	}, [insets]);

	const clearPoseTimer = useCallback(() => {
		if (poseTimerRef.current !== null) {
			clearTimeout(poseTimerRef.current);
			poseTimerRef.current = null;
		}
	}, []);

	const showPose = useCallback(
		(next: PetPose, durationMs: number | null, source: PoseSource) => {
			clearPoseTimer();
			poseRef.current = next;
			poseSourceRef.current = source;
			setPose(next);
			if (durationMs === null) return;
			poseTimerRef.current = setTimeout(() => {
				poseTimerRef.current = null;
				poseRef.current = 'idle';
				poseSourceRef.current = null;
				setPose('idle');
			}, durationMs);
		},
		[clearPoseTimer],
	);

	/** The character has the reader's attention: full size for a while. */
	const markActive = useCallback(() => {
		setActive(true);
		if (restTimerRef.current !== null) clearTimeout(restTimerRef.current);
		restTimerRef.current = setTimeout(() => {
			restTimerRef.current = null;
			setActive(false);
		}, REST_AFTER_MS);
	}, []);

	useEffect(() => {
		positionRef.current = position;
	}, [position]);

	useEffect(
		() => () => {
			clearPoseTimer();
			if (restTimerRef.current !== null) clearTimeout(restTimerRef.current);
		},
		[clearPoseTimer],
	);

	// The greeting is a reaction to arriving on the page, so it starts
	// after hydration and never in the server document. Motion is
	// unconditional (Issue #1534): the greeting plays for every
	// visitor.
	useEffect(() => {
		showPose('wave', ARRIVAL_MS, 'wave');
	}, [showPose]);

	// Publish the footprint the document reserves so a focused element is
	// never left behind the character (see FOCUS_OFFSET_PROPERTY). The
	// footprint grows with the consent surface, so it is re-published
	// whenever the bottom inset moves.
	useEffect(() => {
		const root = document.documentElement;
		root.style.setProperty(FOCUS_OFFSET_PROPERTY, `${insets.blockEnd + FRAME_HEIGHT}px`);
		return () => {
			root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
		};
	}, [insets.blockEnd]);

	// A saved position is applied once, on the client. The server document
	// and the first client render both draw the resting corner, so this is
	// not a hydration mismatch — it is one deliberate snap after mount.
	useEffect(() => {
		const stored = readStoredPosition(browserPetPositionStorage());
		if (stored === null) return;
		setPosition(
			ratioToPosition(
				stored,
				{ width: window.innerWidth, height: window.innerHeight },
				BOX,
				insetsRef.current,
			),
		);
	}, []);

	// A resized window can leave a stored position outside the viewport.
	useEffect(() => {
		const onResize = () => {
			const current = positionRef.current;
			if (current === null) return;
			setPosition(
				clampPosition(
					current,
					{ width: window.innerWidth, height: window.innerHeight },
					BOX,
					insetsRef.current,
				),
			);
		};
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	}, []);

	// A consent surface that changes shape — the panel collapsing into its
	// in-flow button or opening again — moves the bottom edge
	// after the position is already known. The stored ratio keeps its
	// relative place; the CLAMP is what stops a position that is now below
	// the new edge from resting under the surface.
	useEffect(() => {
		const current = positionRef.current;
		if (current === null) return;
		const next = clampPosition(
			current,
			{ width: window.innerWidth, height: window.innerHeight },
			BOX,
			insets,
		);
		if (next.x !== current.x || next.y !== current.y) setPosition(next);
	}, [insets]);

	// Reaction 2 — the reader's scroll direction. Asking for an animation
	// frame first keeps a fast scroll from flooding React with renders.
	useEffect(() => {
		let last = window.scrollY;
		let frame: number | null = null;
		const onScroll = () => {
			if (frame !== null) return;
			frame = requestAnimationFrame(() => {
				frame = null;
				if (dragRef.current !== null) return;
				const current = window.scrollY;
				const next = scrollPose(current - last);
				if (next === null) return;
				last = current;
				markActive();
				showPose(next, GAZE_HOLD_MS, 'scroll');
			});
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			if (frame !== null) cancelAnimationFrame(frame);
		};
	}, [markActive, showPose]);

	// Reaction 3 — the pointer coming near. This only reads coordinates:
	// the listener is passive and the page keeps every event it had.
	useEffect(() => {
		const onPointerMove = (event: PointerEvent) => {
			if (dragRef.current !== null) return;
			const box = boxRef.current;
			if (box === null) return;
			const next = lookPose({ x: event.clientX, y: event.clientY }, box.getBoundingClientRect());
			if (next === null) {
				if (poseSourceRef.current === 'pointer') showPose('idle', null, 'pointer');
				return;
			}
			markActive();
			if (next !== poseRef.current) showPose(next, null, 'pointer');
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		return () => window.removeEventListener('pointermove', onPointerMove);
	}, [markActive, showPose]);

	const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		const rect = event.currentTarget.getBoundingClientRect();
		// The rendered box is the LAYOUT box multiplied by the resting
		// scale, so a grab point measured in rendered pixels has to be
		// converted back before it can offset a layout position —
		// otherwise grabbing a resting character moves it by the
		// difference (a visible jump on the very first frame of a drag).
		const renderedScale = rect.width / FRAME_WIDTH || 1;
		event.currentTarget.setPointerCapture(event.pointerId);
		dragRef.current = {
			pointerId: event.pointerId,
			offsetX: (event.clientX - rect.left) / renderedScale,
			offsetY: (event.clientY - rect.top) / renderedScale,
			startX: event.clientX,
			startY: event.clientY,
			lastX: event.clientX,
			moved: false,
			direction: null,
		};
		setDragging(true);
		markActive();
	};

	const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		if (drag === null || drag.pointerId !== event.pointerId) return;
		if (
			!drag.moved &&
			Math.abs(event.clientX - drag.startX) < PET_DRAG_THRESHOLD_PX &&
			Math.abs(event.clientY - drag.startY) < PET_DRAG_THRESHOLD_PX
		) {
			return;
		}
		drag.moved = true;
		drag.direction = dragPose(event.clientX - drag.lastX, drag.direction);
		drag.lastX = event.clientX;
		setPosition(
			clampPosition(
				{ x: event.clientX - drag.offsetX, y: event.clientY - drag.offsetY },
				{ width: window.innerWidth, height: window.innerHeight },
				BOX,
				insets,
			),
		);
		markActive();
		if (drag.direction !== null && drag.direction !== poseRef.current) {
			showPose(drag.direction, null, 'drag');
		}
	};

	const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		if (drag === null || drag.pointerId !== event.pointerId) return;
		dragRef.current = null;
		setDragging(false);
		if (poseSourceRef.current === 'drag') showPose('idle', null, 'drag');
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		const current = positionRef.current;
		if (!drag.moved || current === null) return;
		writeStoredPosition(
			browserPetPositionStorage(),
			positionToRatio(
				current,
				{ width: window.innerWidth, height: window.innerHeight },
				BOX,
				insets,
			),
		);
	};

	const overlayStyle = css({
		position: 'fixed',
		zIndex: '30',
		// Literals on purpose: Panda's static extractor does not
		// evaluate imported constants, and a computed width silently
		// produces no class. The JS math uses `PET_FRAME_WIDTH` /
		// `PET_FRAME_HEIGHT`; `safe-area.test.ts` keeps the corridor in
		// step with the same numbers.
		width: '96px',
		height: '104px',
		transformOrigin: '100% 100%',
		transition: 'transform 200ms ease',
		pointerEvents: 'none',
	});

	const boxStyle = css({
		position: 'relative',
		width: '100%',
		height: '100%',
		overflow: 'hidden',
		pointerEvents: 'auto',
		touchAction: 'none',
		userSelect: 'none',
		cursor: dragging ? 'grabbing' : 'grab',
		filter: dragging ? 'drop-shadow(0 4px 12px rgba(11, 16, 32, 0.28))' : 'none',
	});

	const frameStyle = css({
		position: 'absolute',
		left: '0',
		top: '0',
		display: 'block',
		maxWidth: 'none',
		// Literal for the same extractor reason as the overlay above.
		height: '104px',
	});

	// Literal on purpose: Panda's extractor does not evaluate the
	// `ARRIVAL_MS` interpolation, so the duration is spelled out —
	// `ARRIVAL_MS` stays the timing contract for `showPose`.
	const waveStyle = css({ animation: 'petReaction 700ms steps(4, jump-none) 1' });
	// One keyframe for both directions: only the committed strip differs.
	const runStyle = css({ animation: 'petRun 1060ms steps(8, jump-none) infinite' });
	// Issue #1044 — the resting loop. Six 96 px frames in a 576 px
	// strip: -83.3333 % is five frame widths, so `steps(6, jump-none)`
	// shows each frame once and the loop snaps back to the breathing
	// frame. 3 s per cycle keeps the motion calm enough to sit behind
	// a page of text.
	const idleStyle = css({ animation: 'petIdle 3000ms steps(6, jump-none) infinite' });

	let animationStyle: string | null = null;
	if (pose === 'wave') animationStyle = waveStyle;
	else if (pose === 'run-right' || pose === 'run-left') animationStyle = runStyle;
	else if (pose === 'idle') animationStyle = idleStyle;

	// Issue #767 — below `xl` the active pose keeps the resting scale.
	// The page reserves a corridor sized to the resting footprint
	// (`./safe-area.ts`), and growing to 1.0 would push the sprite back
	// into that corridor on narrow screens. From `xl` up the centred
	// reading column leaves the full box clear, so the growth returns.
	const wideViewport = useWideViewport();
	const scale = active && wideViewport ? 1 : REST_SCALE;
	// Follow the actual box, including the consent inset and a saved drag
	// position. Observe reading surfaces as well as controls: a chart is
	// information even when it isn't a link. No per-scroll layout walks.
	const [obscuresContent, setObscuresContent] = useState(false);
	useEffect(() => {
		const box = boxRef.current;
		if (!box || dragging || typeof IntersectionObserver === 'undefined') return;
		const selector = [
			// A surface with its own illustration keeps the whole area clear,
			// including gaps between controls.
			'[data-pet-safe-area], [data-pet-illustration]',
			'a[href], button, input, textarea, select, summary, [role="button"], [contenteditable], output, label',
			'h1,h2,h3,h4,h5,h6,p,li,dt,dd,pre,blockquote,figcaption,th,td,time,small,span,legend',
			'img:not([alt=""]), video, iframe, canvas, [role="img"], [role="alert"], dialog[open]',
		].join(',');
		const overlapping = new Set<Element>();
		const illustrations = new Set<Element>();
		let observer: IntersectionObserver;
		// A closed tooltip still has a box. Only visible content should
		// displace the companion, including when opacity changes in place.
		const refresh = () => {
			if (illustrations.size) {
				setObscuresContent(true);
				return;
			}
			for (const element of overlapping) {
				const style = getComputedStyle(element);
				if (style.visibility === 'visible' && style.opacity !== '0') {
					setObscuresContent(true);
					return;
				}
			}
			setObscuresContent(false);
		};
		function onTransition(event: TransitionEvent) {
			if (
				event.propertyName === 'opacity' &&
				event.target instanceof Element &&
				overlapping.has(event.target)
			)
				refresh();
		}
		// On wide screens both illustrations can be visible without
		// overlapping. Track the cropped frame, not the sprite sheet.
		const inline = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (
						entry.target.isConnected &&
						entry.isIntersecting &&
						entry.intersectionRect.width > 0 &&
						entry.intersectionRect.height > 0
					)
						illustrations.add(entry.target);
					else illustrations.delete(entry.target);
				}
				refresh();
			},
			{ threshold: [0, 0.001] },
		);
		function watch(element: Element) {
			if (element.hasAttribute('data-pet-illustration')) inline.observe(element);
			if (!element.closest('[aria-hidden="true"]')) observer.observe(element);
		}
		const observeCorner = () => {
			observer?.disconnect();
			overlapping.clear();
			const right = position
				? position.x + FRAME_WIDTH
				: document.documentElement.clientWidth - insets.inline;
			const bottom = position
				? position.y + FRAME_HEIGHT
				: document.documentElement.clientHeight - insets.blockEnd;
			// The transform origin is the bottom right. Account for growth
			// before a hover so the animation cannot toggle its own visibility.
			const maxScale = wideViewport ? 1 : REST_SCALE;
			const margin = [
				FRAME_HEIGHT * maxScale - bottom,
				right - document.documentElement.clientWidth,
				bottom - document.documentElement.clientHeight,
				FRAME_WIDTH * maxScale - right,
			];
			observer = new IntersectionObserver(
				(entries, source) => {
					if (source !== observer) return;
					for (const entry of entries) {
						if (!entry.target.isConnected) source.unobserve(entry.target);
						if (
							entry.target.isConnected &&
							entry.isIntersecting &&
							entry.boundingClientRect.width > 0 &&
							entry.boundingClientRect.height > 0
						) {
							overlapping.add(entry.target);
						} else overlapping.delete(entry.target);
					}
					refresh();
				},
				{ rootMargin: margin.map((value) => `${value}px`).join(' ') },
			);
			for (const element of document.querySelectorAll(selector)) watch(element);
		};
		observeCorner();
		const changes = new MutationObserver((records) => {
			for (const element of illustrations) {
				if (!element.isConnected) {
					illustrations.delete(element);
					inline.unobserve(element);
				}
			}
			for (const element of overlapping) {
				if (!element.isConnected) {
					overlapping.delete(element);
					observer.unobserve(element);
				}
			}
			refresh();
			for (const record of records) {
				for (const node of record.addedNodes) {
					if (!(node instanceof Element)) continue;
					if (node.matches(selector)) watch(node);
					for (const child of node.querySelectorAll(selector)) watch(child);
				}
			}
		});
		changes.observe(document.body, { childList: true, subtree: true });
		document.addEventListener('transitionend', onTransition);
		window.addEventListener('resize', observeCorner);
		return () => {
			document.removeEventListener('transitionend', onTransition);
			window.removeEventListener('resize', observeCorner);
			changes.disconnect();
			inline.disconnect();
			observer.disconnect();
		};
	}, [dragging, position, wideViewport, insets.blockEnd, insets.inline]);
	const positionStyle: CSSProperties =
		position === null
			? {
					insetBlockEnd: `${insets.blockEnd}px`,
					insetInlineEnd: `${insets.inline}px`,
				}
			: { left: `${position.x}px`, top: `${position.y}px` };

	return (
		<div
			className={overlayStyle}
			style={{
				...positionStyle,
				transform: `scale(${scale})`,
				visibility: !dragging && obscuresContent ? 'hidden' : undefined,
			}}
			aria-hidden="true"
			// Issue #1162 — the overlay's own box is what the
			// narrow-viewport contract is about (it must rest at the
			// trailing edge and cover no line start), so it needs a
			// stable hook the browser test can measure.
			data-testid="pet-companion"
		>
			<div
				ref={boxRef}
				className={boxStyle}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerEnd}
				onPointerCancel={handlePointerEnd}
			>
				<img
					key={pose}
					className={`${frameStyle} ${animationStyle ?? ''}`}
					src={POSE_SOURCE[pose]}
					alt=""
					aria-hidden="true"
					width={FRAME_WIDTH * POSE_FRAMES[pose]}
					height={FRAME_HEIGHT}
					draggable={false}
					loading="lazy"
					decoding="async"
					fetchPriority="low"
					onAnimationEnd={pose === 'wave' ? () => showPose('idle', null, 'wave') : undefined}
				/>
			</div>
		</div>
	);
}
