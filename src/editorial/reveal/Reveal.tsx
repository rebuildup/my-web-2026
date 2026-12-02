import { type ElementType, type ReactNode, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { SCROLL_REVEAL_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * Reveal — the wave-4 scroll / entrance reveal primitive
 * (Issue #1355, `docs/visual/art-direction-2026.md` §7.2, motion
 * infrastructure audit `docs/verification/design/1354-motion-infra-audit.md`
 * §6.3).
 *
 * Contract shape (the audit's recommended path, zero new deps):
 *
 *   - The resting document is COMPLETE. SSR markup carries no
 *     animation class, so the no-JS and reduced-motion renders are
 *     the same readable page — nothing is hidden waiting for JS.
 *   - After mount, an IntersectionObserver (the `SectionSpy`
 *     pattern) reports the block entering the viewport; only then is
 *     the `revealRise` animation class applied and the wipe plays
 *     once. Elements already in view at load — the hero — reveal
 *     immediately, which is the page's entrance choreography.
 *   - `delay` staggers siblings (canon §7.2: 40–80 ms steps, bounded
 *     by the caller).
 *   - Reduced motion never applies the class: the render-time branch
 *     below reads `usePrefersReducedMotion()`, the `data-motion`
 *     hook lets `src/styles.css` opt the same element out, and
 *     `data-motion-state` publishes which side rendered — the same
 *     contract `CounterTile` / `AdSlot` already keep.
 *
 * The animation itself is transform only (`revealRise` in
 * `panda.config.ts`): no opacity (the axe contrast scan reads a
 * translucent entrance as a violation), no layout property, so a
 * reveal can never move the page's height — and deliberately NO
 * `clip-path`: clip-path clips painting and hit-testing to the
 * animated element's own border box even at `inset(0)`, which
 * silently cut `Breakout` descendants that escape the measure
 * (the hero's viewport-wide media band lost its outer edges —
 * found via Playwright `elementFromPoint` probing).
 */
export interface RevealProps {
	/** Wrapper element. Default `div`. */
	as?: ElementType;
	/** Stagger delay in milliseconds (canon: 40–80 ms per sibling). */
	delay?: number;
	className?: string;
	children?: ReactNode;
	/** Pass-through `data-*` attributes for E2E/integration selectors. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

export function Reveal({ as, delay = 0, className, children, ...rest }: RevealProps) {
	const reducedMotion = usePrefersReducedMotion();
	const ref = useRef<HTMLElement | null>(null);
	const [revealed, setRevealed] = useState(false);

	useEffect(() => {
		if (reducedMotion) return;
		const element = ref.current;
		if (!element || typeof IntersectionObserver === 'undefined') {
			// No observer (very old engine, test DOM): reveal at once —
			// the resting state is already correct, this only decides
			// whether the decoration plays.
			setRevealed(true);
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setRevealed(true);
						observer.disconnect();
						break;
					}
				}
			},
			// Trigger while the block is still entering (canon §7.2 —
			// reveal is aligned with scroll direction, not a footer
			// surprise), and unobserve after the first hit: the reveal
			// is one-time, never a scroll-linked loop.
			{ threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, [reducedMotion]);

	const Tag: ElementType = as ?? 'div';
	const animated = revealed && !reducedMotion;
	return (
		<Tag
			ref={ref}
			{...rest}
			data-motion={SCROLL_REVEAL_MOTION}
			data-motion-state={reducedMotion ? 'reduced' : animated ? 'animated' : 'pending'}
			className={cx(
				className,
				// The declarations stay LITERAL inside this component's
				// own region on purpose — the reduced-motion gate pairs
				// the animation with the preference read and the
				// data-motion hook written in the SAME top-level region
				// (the `AdSlot` precedent in `src/home/ads/units.tsx`).
				// Panda extracts the utility class statically from this
				// object; `animationDelay` is the one dynamic value, so
				// it rides the inline style below instead.
				animated
					? css({
							animationName: 'revealRise',
							animationDuration: '720ms',
							animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
							animationFillMode: 'both',
						})
					: undefined,
			)}
			style={animated && delay > 0 ? { animationDelay: `${delay}ms` } : undefined}
		>
			{children}
		</Tag>
	);
}
