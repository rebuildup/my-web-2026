import { Link } from '@tanstack/react-router';
import type { ComponentPropsWithoutRef } from 'react';
import { css, cx } from '../../../../styled-system/css';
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
 * ## Two navigation contracts (Issue #1616)
 *
 * - default — a plain `<a href>`. The browser's own navigation, which
 *   is correct for external URLs, downloads, a `target`-bearing link
 *   and any caller that is not part of the router's tree.
 * - `to` — a TanStack Router `<Link>`. The SAME face and the SAME
 *   interaction contract, but an internal transition: no document
 *   reload, and the surrounding chrome keeps its DOM identity. The
 *   public header needs this (Issue #1616: the shell must not reload
 *   between public pages); every other caller stays router-free, so the
 *   primitive does not couple the design system to the router unless a
 *   caller asks for it.
 *
 * Promoted from the owner-edited Home (Issue #1484, port of #1478),
 * where this shape carries the hero identity link, the social icon
 * row, the works filmstrip links and the caption link cluster. The
 * pointer passthrough with the touch guard is the shipped Home
 * behavior restored by the regression fixes (Issue #1516 task 4):
 * hover callers can observe enter/leave while touch devices keep the
 * hover one-shot from firing on tap.
 *
 * Motion is unconditional (Issue #1534, owner policy change that
 * supersedes the #403 opt-out): the `buttonPop` one-shot plays for
 * every visitor, including environments that report
 * `prefers-reduced-motion: reduce`.
 *
 * ## Variants (Issue #1564 — Home basis)
 *
 * `variant` is a closed vocabulary that owns the two Home text-face
 * link shapes so future callers stop hand-rolling bare underlined
 * links (the standalone `TextLink` rows the Goal retires):
 *
 * - `plain` (default) — today's rendering, unchanged for the
 *   existing callers (hero lockup, filmstrip, tool cards, timeline
 *   covers): no owned surface beyond the interaction contract.
 * - `text` — the Home caption/name text link (src/routes/index.tsx
 *   :775-778 footer name link, :1004-1008 work caption link): no
 *   underline at rest, hover draws the underline `0.2em` below the
 *   baseline, and the `md` radius keeps the focus ring hugging the
 *   text block. Typeface size and weight stay CALLER-owned on
 *   purpose — the two Home text faces deliberately differ
 *   (700/`lg` footer name vs 600/`md` work caption) — and the label
 *   stays inside an overflow-hidden wrapper span exactly as Home
 *   renders it, so long labels clip instead of reflowing.
 * - `chip` — the Home related-link chip (src/routes/index.tsx
 *   :1050-1060): a fixed-height pill-adjacent face
 *   (`minWidth: 9` / `height: 9` / `paddingInline: 2`) at
 *   `fontSize: sm` / `fontWeight: 600` that tints `bg.subtle` on
 *   hover instead of drawing an underline, with the focus ring
 *   tucked inside the chip (`outlineOffset: -2px`) so it does not
 *   collide with neighbouring chips in the scroll row.
 */

export type ControlLinkVariant = 'plain' | 'text' | 'chip';

// Home text-link affordance (src/routes/index.tsx:775-778, :1004-1008):
// quiet at rest, underlined on hover with the 0.2em offset.
const TEXT_VARIANT_STYLES = css({
	borderRadius: 'md',
	_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
});

// Home related-link chip face (src/routes/index.tsx:1050-1060):
// fixed-height tinted chip, inset focus ring.
const CHIP_VARIANT_STYLES = css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '1',
	minWidth: '9',
	height: '9',
	paddingInline: '2',
	borderRadius: 'md',
	fontSize: 'sm',
	fontWeight: '600',
	_hover: { backgroundColor: 'bg.subtle' },
	// The chip sits in a dense scroll row, so the ring tucks inside
	// instead of overlapping the neighbouring chips.
	_focusVisible: { outlineOffset: '-2px' },
});

const VARIANT_STYLES: Record<ControlLinkVariant, string | undefined> = {
	plain: undefined,
	text: TEXT_VARIANT_STYLES,
	chip: CHIP_VARIANT_STYLES,
};

export interface ControlLinkProps extends ComponentPropsWithoutRef<'a'> {
	pop?: boolean;
	variant?: ControlLinkVariant;
	/**
	 * Internal router target. When set, the component renders the
	 * router's `<Link>` (client transition) instead of a plain anchor
	 * — see the module docstring's "Two navigation contracts".
	 */
	to?: string;
}

export function ControlLink({
	className,
	onPointerEnter,
	onPointerLeave,
	pop = true,
	variant = 'plain',
	to,
	href,
	...props
}: ControlLinkProps) {
	const hover = useControlHoverMotion({ iconPopScale: 0.35 });
	const interaction = {
		ref: hover.rootRef,
		onPointerEnter: (event: React.PointerEvent<HTMLAnchorElement>) => {
			onPointerEnter?.(event);
			if (event.pointerType !== 'touch') hover.onPointerEnter(event);
		},
		onPointerLeave: (event: React.PointerEvent<HTMLAnchorElement>) => {
			onPointerLeave?.(event);
			if (event.pointerType !== 'touch') hover.onPointerLeave(event);
		},
	};
	const classes = cx(
		css({
			position: 'relative',
			color: 'text.default',
			textDecoration: 'none',
			_focusVisible: focusRing,
			// The `buttonPop` declaration stays inside this
			// component region on purpose so the animation and
			// its hover trigger are declared together.
			...(pop
				? {
						_hover: {
							animationName: 'buttonPop',
							animationDuration: '{durations.pop}',
							animationTimingFunction: 'ease-out',
						},
					}
				: {}),
		}),
		// Literal class (not an imported const) so Panda's static
		// extractor emits the 150ms / 1px-press contract into the
		// generated CSS — the earlier `controlTransition` /
		// `controlPress` import consts were silently dropped
		// (Issue #1512 fixed the same defect on the trunk).
		controlMotionClass,
		// Owned surface for the opted-in Home faces; `plain`
		// contributes nothing so existing callers render
		// byte-identical markup.
		VARIANT_STYLES[variant],
		className,
	);
	if (to !== undefined) {
		return <Link to={to} {...props} {...interaction} className={classes} />;
	}
	return <a href={href} {...props} {...interaction} className={classes} />;
}
