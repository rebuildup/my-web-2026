import { type ReactNode, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { usePrefersReducedMotion } from '../../reduced-motion.ts';

/**
 * Reveal — the "pressing the print into the notebook" beat
 * (Issue #1266, proposal K).
 *
 * Contract (same rule every motion surface on this platform obeys):
 *
 *   - The resting document is COMPLETE. `hidden` starts `false`, so
 *     the server document, a no-JS render and the first client paint
 *     all show the final state. The hidden pose is armed only after
 *     mount, only for elements the first IntersectionObserver report
 *     places below the fold, and never under
 *     `prefers-reduced-motion: reduce`.
 *   - The interpolation is a `transition` on transform/opacity —
 *     the universal reduced-motion floor in `src/styles.css` already
 *     reduces it, and because the hidden state is never armed under
 *     the preference there is nothing to interpolate anyway.
 *   - `threshold` keeps the reveal honest: the card finishes its
 *     settle as it crosses into view rather than the moment a
 *     single pixel peeks in.
 */
export function Reveal({
	children,
	className,
	delay = 0,
}: {
	children?: ReactNode;
	className?: string;
	/** Stagger in ms — sibling entries can settle in sequence. */
	delay?: number;
}) {
	const reducedMotion = usePrefersReducedMotion();
	const ref = useRef<HTMLDivElement | null>(null);
	const [hidden, setHidden] = useState(false);

	useEffect(() => {
		if (reducedMotion) {
			setHidden(false);
			return;
		}
		const el = ref.current;
		if (!el || typeof IntersectionObserver !== 'function') return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setHidden(false);
						observer.disconnect();
					} else if (entry.boundingClientRect.top > 0) {
						// First report for an element still below the
						// fold: arm the hidden pose now so the settle
						// plays on arrival instead of flashing past.
						setHidden(true);
					}
				}
			},
			{ threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [reducedMotion]);

	return (
		<div
			ref={ref}
			className={cx(
				css({
					opacity: hidden ? '0' : '1',
					transform: hidden ? 'translateY(12px) rotate(0.6deg)' : 'none',
					transitionProperty: 'opacity, transform',
					transitionDuration: '480ms',
					transitionTimingFunction: 'cubic-bezier(0.22, 0.9, 0.3, 1)',
					transitionDelay: delay > 0 ? `${delay}ms` : '0ms',
					willChange: hidden ? 'transform, opacity' : 'auto',
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}
