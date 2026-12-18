import type { ComponentPropsWithoutRef } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { BUTTON_POP_MOTION, usePrefersReducedMotion } from '../../reduced-motion.ts';
import { controlMotionClass, focusRing } from '../type/shared-styles';
import { useControlHoverMotion } from './control-hover.ts';

/**
 * ControlLink — a link-shaped control surface (layout-system.md C-6).
 *
 * TextLink owns the inline-link affordance (ink + underline); Button
 * owns the boxed control. ControlLink is the third shape: an anchor
 * whose CONTENT is not text but media — the hero portrait + handle
 * lockup, a social glyph, a cover frame, an identity mark. It binds
 * the shared control interaction contract (`controlMotionClass`: the
 * 150ms `durations.control` transition step and the 1px activation
 * press, emitted as real generated CSS), the ink focus ring and the
 * `buttonPop` hover one-shot, while the caller owns the content and
 * any outer sizing.
 *
 * The `[data-btn-*]` choreography is opt-in by DOM contract: render
 * `data-btn-fill` / `data-btn-char` / `data-btn-icon` children to get
 * the fill sweep, glyph wave and icon pop from
 * `useControlHoverMotion` — the same hook the Button primitive binds.
 *
 * Promoted from the owner-edited Home (Issue #1484, port of #1478),
 * where this shape carries the hero identity link, the social icon
 * row, the works filmstrip links and the caption link cluster. The
 * pointer passthrough with the touch guard is the shipped Home
 * behavior restored by the regression fixes (Issue #1516 task 4):
 * hover callers can observe enter/leave while touch devices keep the
 * hover one-shot from firing on tap.
 */
export function ControlLink({
	className,
	onPointerEnter,
	onPointerLeave,
	pop = true,
	...props
}: ComponentPropsWithoutRef<'a'> & { pop?: boolean }) {
	const hover = useControlHoverMotion(usePrefersReducedMotion(), { iconPopScale: 0.35 });
	return (
		<a
			{...props}
			ref={hover.rootRef}
			onPointerEnter={(event) => {
				onPointerEnter?.(event);
				if (event.pointerType !== 'touch') hover.onPointerEnter(event);
			}}
			onPointerLeave={(event) => {
				onPointerLeave?.(event);
				if (event.pointerType !== 'touch') hover.onPointerLeave(event);
			}}
			data-motion={BUTTON_POP_MOTION}
			className={cx(
				css({
					position: 'relative',
					color: 'text.default',
					textDecoration: 'none',
					_focusVisible: focusRing,
					_motionSafe: pop
						? {
								_hover: {
									animationName: 'buttonPop',
									animationDuration: '{durations.pop}',
									animationTimingFunction: 'ease-out',
								},
							}
						: undefined,
					_motionReduce: { _hover: { opacity: 0.8 } },
				}),
				// Literal class (not an imported const) so Panda's static
				// extractor emits the 150ms / 1px-press contract into the
				// generated CSS — the earlier `controlTransition` /
				// `controlPress` import consts were silently dropped
				// (Issue #1512 fixed the same defect on the trunk).
				controlMotionClass,
				className,
			)}
		/>
	);
}
