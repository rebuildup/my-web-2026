import { useEffect, useState } from 'react';
import { css } from '../../../styled-system/css';
import { SCREENING_ROOM_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * ReelProgress — subtle film-reel scroll progress cue along the top
 * edge of the Screening Room viewport (Issue #1266, proposal J, AC-03).
 *
 * Pure decoration (`aria-hidden="true"`, `pointer-events: none`).
 * Under `prefers-reduced-motion: reduce`, no scroll listener is
 * attached and the rail renders as a quiet, complete hairline rule.
 */
export function ReelProgress() {
	const reducedMotion = usePrefersReducedMotion();
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		if (reducedMotion) return;
		let frame: number | null = null;
		const update = () => {
			frame = null;
			const doc = document.documentElement;
			const scrollable = doc.scrollHeight - window.innerHeight;
			const next = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
			setProgress(next);
		};
		const onScroll = () => {
			if (frame !== null) return;
			frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (frame !== null) cancelAnimationFrame(frame);
		};
	}, [reducedMotion]);

	const scaleX = reducedMotion ? 1 : Math.max(0.03, progress);

	return (
		<div
			aria-hidden="true"
			data-testid="screening-reel-progress"
			className={css({
				position: 'fixed',
				insetBlockStart: '0',
				insetInline: '0',
				height: '3px',
				zIndex: '50',
				pointerEvents: 'none',
				backgroundColor: 'rgba(23, 19, 34, 0.35)',
			})}
		>
			<span
				data-motion={SCREENING_ROOM_MOTION}
				className={css({
					display: 'block',
					width: '100%',
					height: '100%',
					transformOrigin: 'left center',
					backgroundImage: 'linear-gradient(90deg, #dfd6ff 0%, #c5b6ff 65%, #f59e0b 100%)',
					opacity: reducedMotion ? '0.45' : '0.95',
				})}
				style={{ transform: `scaleX(${scaleX})` }}
			/>
		</div>
	);
}
