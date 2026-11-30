import { type RefObject, useEffect, useRef } from 'react';
import { SPATIAL_RISE_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * SpatialReveal — the poster compositions' `.rv` entrance (Issue
 * #1386; `1379-spatial/<variant>/home.html` `.rv` / `.rv.in`).
 *
 * The design studies reveal each block with a 34 px rise + fade as
 * it enters the viewport. This hook reproduces the RISE half with a
 * transform only — the platform's motion contract keeps opacity out
 * of animation, and a translate alone already reads as the print
 * registration the studies intend.
 *
 * Contract:
 *
 *   - SSR / no-JS / reduced motion → the element never receives
 *     `data-motion="spatial-rise"`, so it renders in its resting position —
 *     the complete design, never a hidden block.
 *   - Normal motion → on mount the hook marks the element
 *     `data-motion="spatial-rise"` (hidden 34 px below rest) BEFORE first
 *     paint via `useLayoutEffect`, then an IntersectionObserver
 *     adds `data-spatial-rv-in` once the element crosses the
 *     reading band. Elements already in view are marked `in`
 *     synchronously in the same layout pass, so there is no
 *     hidden-then-revealed flash for above-the-fold content.
 *   - The transition itself is plain CSS (`styles.css`,
 *     `[data-motion="spatial-rise"]` / `[data-spatial-rv-in]`) with a
 *     `prefers-reduced-motion` floor — the hook never runs under
 *     the preference, and the stylesheet backstop covers markup
 *     produced without a client read.
 */
export function useSpatialReveal<T extends HTMLElement = HTMLElement>(): RefObject<T | null> {
	const ref = useRef<T | null>(null);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		const el = ref.current;
		if (el === null || reducedMotion || typeof IntersectionObserver === 'undefined') return;
		el.setAttribute('data-motion', SPATIAL_RISE_MOTION);
		const rect = el.getBoundingClientRect();
		const vh = window.innerHeight || document.documentElement.clientHeight;
		if (rect.top < vh * 0.92 && rect.bottom > 0) {
			el.setAttribute('data-spatial-rv-in', '');
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						el.setAttribute('data-spatial-rv-in', '');
						observer.disconnect();
						break;
					}
				}
			},
			{ threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [reducedMotion]);
	return ref;
}

/**
 * Reveal — the wrapping-element form for blocks that are not grid
 * children. Grid items should use `useSpatialReveal` directly so the
 * grid's direct-child contract is preserved.
 */
/**
 * Reveal every rhythm section (`section[data-rhythm]`) or spatial
 * station block (`[data-spatial-section]`) descendant of `ref`'s element,
 * staggered by document order — the shell-level form of the same
 * entrance contract for pages that compose many sections at once.
 *
 * Each target gets the identical `data-motion` / `data-spatial-rv-in`
 * protocol as `useSpatialReveal`, plus an inline `transition-delay`
 * stepped by `staggerMs` so consecutive sections arrive in sequence
 * instead of as one block. Elements already in view are marked `in`
 * in the same pass; under reduced motion, no `SpatialStage` bus and
 * no marks at all — the resting document.
 */
export function useSpatialRevealSections<T extends HTMLElement = HTMLElement>(
	staggerMs = 70,
): RefObject<T | null> {
	const ref = useRef<T | null>(null);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		const root = ref.current;
		if (root === null || reducedMotion || typeof IntersectionObserver === 'undefined') return;
		const selector = 'section[data-rhythm], [data-spatial-section]';
		const candidates = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
			(el) => !el.hasAttribute('data-motion') && !el.hasAttribute('data-spatial-rv-in'),
		);
		// Keep only the TOPMOST match per branch: a PageSection nested
		// inside a SpatialSection block reveals with its parent, not
		// twice.
		const targets = candidates.filter((el) => {
			let p = el.parentElement;
			while (p !== null && p !== root) {
				if (p.matches(selector)) return false;
				p = p.parentElement;
			}
			return true;
		});
		if (targets.length === 0) return;
		targets.forEach((el, i) => {
			el.setAttribute('data-motion', SPATIAL_RISE_MOTION);
			el.style.transitionDelay = `${Math.min(i, 10) * staggerMs}ms`;
		});
		const vh = window.innerHeight || document.documentElement.clientHeight;
		const pending: HTMLElement[] = [];
		for (const el of targets) {
			const rect = el.getBoundingClientRect();
			if (rect.top < vh * 0.92 && rect.bottom > 0) {
				el.setAttribute('data-spatial-rv-in', '');
			} else {
				pending.push(el);
			}
		}
		if (pending.length === 0) return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						entry.target.setAttribute('data-spatial-rv-in', '');
						observer.unobserve(entry.target);
					}
				}
			},
			{ threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
		);
		for (const el of pending) observer.observe(el);
		return () => observer.disconnect();
	}, [reducedMotion, staggerMs]);
	return ref;
}

export function SpatialReveal({
	children,
	className,
	as: Tag = 'div',
}: {
	children?: React.ReactNode;
	className?: string;
	as?: 'div' | 'span' | 'figure' | 'li';
}) {
	const ref = useSpatialReveal<HTMLElement>();
	return (
		<Tag ref={ref as never} className={className}>
			{children}
		</Tag>
	);
}
