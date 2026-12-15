import type { ReactNode } from 'react';
import type { ButtonHTMLAttributes, ElementType } from 'react';
import { css, cx } from '../../../../styled-system/css';
import type { SystemStyleObject } from '../../../../styled-system/types';
import { BUTTON_POP_MOTION, usePrefersReducedMotion } from '../../reduced-motion';
import { controlFloat, controlPress, controlTransition } from '../styles/shared';
import { useControlHoverMotion } from './control-hover';

/**
 * Button — the only owner of control chrome (ADR-0022 C-6,
 * layout-system.md §8).
 *
 * `variant` is the closed vocabulary: `primary` is the ink operation
 * fill, `secondary`/`ghost` step through surface roles, `link` is a
 * control that reads as a link. Callers never restyle padding,
 * radius, background or border on a button-like element.
 *
 * `icon` is the leading glyph slot. The slot is ALWAYS rendered at a
 * fixed width — with or without an icon — so labels line up across a
 * control row and adding an icon later never shifts the text.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';
export type ButtonSize = 'sm' | 'md';
export type ButtonShape = 'default' | 'pill';

const VARIANT_STYLES: Record<ButtonVariant, SystemStyleObject> = {
	primary: {
		backgroundColor: 'bg.accent',
		color: 'text.inverse',
		// Floating surface: the shared `controlFloat` chrome — a
		// layered rest shadow that deepens on hover and settles on
		// press.
		...controlFloat,
		// Motion-safe visitors get the radial fill sweep instead of an
		// instant recolour; reduced motion keeps the plain hover fill.
		_motionReduce: {
			_hover: { backgroundColor: 'accent.interactive', color: 'text.inverse' },
		},
	},
	secondary: {
		backgroundColor: 'bg.surface',
		color: 'text.default',
		// No layout border: `secondary`'s frame is an inner overlay
		// (`data-btn-frame`), so every variant shares identical box
		// metrics and the fill sweep can reach the button's edge.
		...controlFloat,
		_motionReduce: { _hover: { backgroundColor: 'bg.subtle' } },
	},
	ghost: {
		backgroundColor: 'transparent',
		color: 'text.default',
		_motionReduce: { _hover: { backgroundColor: 'bg.subtle' } },
	},
	link: {
		backgroundColor: 'transparent',
		color: 'text.accent',
		textDecoration: 'underline',
		// A link reads as text, so it keeps a colour shift rather than a
		// fill sweep — delayed so it follows the glyph pop by a beat.
		_motionSafe: { _hover: { color: 'text.default', transitionDelay: '90ms' } },
		_motionReduce: { _hover: { color: 'text.default' } },
	},
};

/**
 * The sweep fill each variant paints under its label on hover. `link`
 * has no fill — its affordance is the underline, not a surface.
 */
const FILL_COLOR = {
	primary: 'accent.interactive',
	secondary: 'bg.subtle',
	ghost: 'bg.subtle',
	link: null,
} as const;

const SIZE_STYLES: Record<ButtonSize, SystemStyleObject> = {
	sm: { paddingBlock: '2', paddingInline: '4', fontSize: 'sm' },
	md: { paddingBlock: '4', paddingInline: '6', fontSize: 'md' },
};

/**
 * Leave-phase clip band per size. The band is font-relative, but the
 * clip line's POSITION is button-relative — `sm` buttons are barely
 * taller than their text, so a band sized for `md` puts the clip
 * near the bottom edge and the drop reads as unclipped. Tightening
 * the band per size keeps the clip near the vertical middle of the
 * control (~60% of the half-height) at both sizes; `CHAR_LEAVE_FALL`
 * still clears either band with margin.
 */
const LABEL_CLIP_BAND: Record<ButtonSize, { height: string; marginBlock: string }> = {
	sm: { height: '1.35em', marginBlock: '-0.175em' },
	md: { height: '1.7em', marginBlock: '-0.35em' },
};

const BASE_STYLES = {
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '1',
	// The hover fill sweep is an absolutely-positioned layer inside the
	// control; `overflow: hidden` clips it to the button's radius.
	position: 'relative',
	overflow: 'hidden',
	fontFamily: 'sans',
	fontWeight: '600',
	lineHeight: '1',
	cursor: 'pointer',
	textDecoration: 'none',
	// No layout border on ANY variant — `secondary`'s frame is an
	// inner overlay, so bordered and chromeless controls share
	// identical box metrics and the hover fill sweep reaches the
	// button's edge instead of stopping at a padding-box rim.
	borderWidth: '0',
	// Shared interaction contract: every control eases between states
	// and gives a 1px press on activation. The global reduced-motion
	// floor (`src/styles.css`) collapses these transitions for visitors
	// who asked for less motion.
	transition: controlTransition,
	_active: controlPress,
	_focusVisible: {
		outlineWidth: '2px',
		outlineStyle: 'solid',
		outlineColor: 'border.focus',
		outlineOffset: '2px',
	},
	_disabled: {
		backgroundColor: 'bg.subtle',
		color: 'text.muted',
		cursor: 'not-allowed',
	},
} satisfies SystemStyleObject;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	/** `pill` renders the capsule radius (`full`); default keeps `md`. */
	shape?: ButtonShape;
	/**
	 * Weight of `secondary`'s inner frame. `strong` (default) is the
	 * 3:1 identifying rule; `subtle` drops it to a hairline for
	 * lightweight control rows (e.g. the reactions add button, which
	 * sits beside hairline-framed chips). Ignored by other variants —
	 * only `secondary` renders a frame.
	 */
	frame?: 'strong' | 'subtle';
	/**
	 * Leading decorative icon (typically an `<svg>`). The fixed-width
	 * slot is rendered either way; pass nothing and the width is still
	 * reserved.
	 */
	icon?: ReactNode;
	/** Render as another element (e.g. `a` for a link-button). */
	as?: ElementType;
	/** Anchor target when `as="a"` — forwarded through `...rest`. */
	href?: string;
	/** Anchor `target` when `as="a"`. */
	target?: string;
	/** Anchor `rel` when `as="a"`. */
	rel?: string;
	children?: ReactNode;
}

export function Button({
	variant = 'primary',
	size = 'md',
	shape = 'default',
	frame = 'strong',
	icon,
	as,
	className,
	children,
	type,
	onPointerEnter,
	onPointerLeave,
	...rest
}: ButtonProps) {
	const Tag: ElementType = as ?? 'button';
	const isNativeButton = Tag === 'button';
	// The shared control-hover choreography (fill sweep, glyph wave,
	// icon pop, leave drop) — see `control-hover.ts` for the DOM
	// contract this component renders below. The preference read stays
	// in this component: the reduced-motion gate pairs it with the
	// `buttonPop` declaration emitted below.
	const reducedMotion = usePrefersReducedMotion();
	const hover = useControlHoverMotion(reducedMotion);
	const text = typeof children === 'string' ? children : null;

	const handlePointerEnter = (event: Parameters<typeof hover.onPointerEnter>[0]) => {
		onPointerEnter?.(event);
		hover.onPointerEnter(event);
	};
	const handlePointerLeave = (event: Parameters<typeof hover.onPointerLeave>[0]) => {
		onPointerLeave?.(event);
		hover.onPointerLeave(event);
	};

	return (
		<Tag
			ref={hover.rootRef}
			className={cx(
				css({
					...BASE_STYLES,
					borderRadius: shape === 'pill' ? 'full' : 'md',
					...SIZE_STYLES[size],
					// Hover pop: a one-shot scale bounce on the individual
					// `scale` property — it composes with `transform`, so
					// the `:active` press keeps working while the pop
					// plays. Motion-safe only; reduced motion never emits
					// the animation-name. Spreading the variant AFTER this
					// lets `link`'s own `_motionSafe` hover win — a
					// text-level control does not scale-pop.
					_motionSafe: {
						_hover: {
							animationName: 'buttonPop',
							animationDuration: '200ms',
							animationTimingFunction: 'ease-out',
						},
					},
					...VARIANT_STYLES[variant],
				}),
				className,
			)}
			type={isNativeButton ? (type ?? 'button') : type}
			data-motion={BUTTON_POP_MOTION}
			aria-label={text ?? undefined}
			onPointerEnter={handlePointerEnter}
			onPointerLeave={handlePointerLeave}
			{...rest}
		>
			{FILL_COLOR[variant] ? (
				<span
					data-btn-fill
					aria-hidden="true"
					className={css({
						position: 'absolute',
						borderRadius: '50%',
						backgroundColor: FILL_COLOR[variant],
						opacity: '0',
						pointerEvents: 'none',
					})}
				/>
			) : null}
			{variant === 'secondary' ? (
				<span
					data-btn-frame
					aria-hidden="true"
					className={css({
						position: 'absolute',
						inset: '0',
						borderRadius: 'inherit',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: frame === 'subtle' ? 'border.subtle' : 'border.strong',
						pointerEvents: 'none',
					})}
				/>
			) : null}
			<span
				data-btn-icon
				aria-hidden="true"
				className={css({
					position: 'relative',
					display: 'inline-flex',
					flexShrink: '0',
					alignItems: 'center',
					justifyContent: 'center',
					width: '14px',
					height: '14px',
					transformOrigin: 'center',
					'& svg': { width: '100%', height: '100%' },
				})}
			>
				{icon}
			</span>
			{text !== null ? (
				<span
					aria-hidden="true"
					className={css({
						position: 'relative',
						display: 'inline-flex',
						alignItems: 'center',
						// Clip band for the leave-phase drop — sized per
						// button size so the clip line lands near the
						// control's vertical middle. The negative block
						// margin keeps the button's own height unchanged.
						height: LABEL_CLIP_BAND[size].height,
						marginBlock: LABEL_CLIP_BAND[size].marginBlock,
						overflow: 'hidden',
					})}
				>
					{text.split('').map((char, index) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: glyph order is the identity
							key={index}
							data-btn-char
							className={css({ display: 'inline-block' })}
						>
							{char === ' ' ? ' ' : char}
						</span>
					))}
				</span>
			) : (
				<span
					className={css({
						position: 'relative',
						display: 'inline-flex',
						alignItems: 'center',
					})}
				>
					{children}
				</span>
			)}
		</Tag>
	);
}
